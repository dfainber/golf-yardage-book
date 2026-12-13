"""Geometry of the course: tracing (trace.json), terrain (relief.npz, 1 m, optional), card, and one Hole in its own frame."""
import json, math, random
from pathlib import Path
import contourpy, numpy as np, shapely
from PIL import Image
from scipy import ndimage as nd
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import substring, unary_union
from shapely.prepared import prep
from holes import CLUB, COLORS, COURSE, G, ORDER, V, ll, read, yd

HERE = Path(__file__).parent
PW, PH = 107.95, 177.8                       # mm, 4.25 x 7 in
PHOTO = Image.open(COURSE / "photo.png").convert("RGB"); _c = PHOTO.width / 2, PHOTO.height / 2
YPX = round(yd(_c, (_c[0] + 1, _c[1])), 4)     # yards in one z18 pixel at the latitude of the course
PX = YPX * .9144                             # metres
TEES = {n: t["key"] for n, t in CLUB["tees"].items()}         # name in the book -> key in card.json
BOOKS = CLUB["books"]; BASE = BOOKS[0]        # tees that get a book; the first is the one the holes are drawn from
_lat, _lon = ll(_c); L0, NORTH = math.floor(_lon / 6) * 6 + 3, _lat > 0   # UTM zone


def utm(lat, lon, l0=L0):
    """SIRGAS 2000 (the same as WGS 84 here) / UTM."""
    a, f, k0 = 6378137, 1 / 298.257222101, .9996
    e2 = f * (2 - f); ep = e2 / (1 - e2); p = np.radians(lat); A = np.radians(lon - l0) * np.cos(p)
    N = a / np.sqrt(1 - e2 * np.sin(p) ** 2); t = np.tan(p) ** 2; C = ep * np.cos(p) ** 2
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * p)
             + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * p) - (35 * e2 ** 3 / 3072) * np.sin(6 * p))
    x = k0 * N * (A + (1 - t + C) * A ** 3 / 6) + 500000
    y = k0 * (M + N * np.tan(p) * (A * A / 2 + (5 - t + 9 * C + 4 * C * C) * A ** 4 / 24)) + (0 if NORTH else 1e7)
    return x, y


def smooth(p, it=3, closed=True):
    p = [tuple(q) for q in p]
    for _ in range(it):
        pairs = list(zip(p, p[1:] + p[:1])) if closed else list(zip(p, p[1:]))
        q = [r for a, b in pairs for r in ((.75 * a[0] + .25 * b[0], .75 * a[1] + .25 * b[1]), (.25 * a[0] + .75 * b[0], .25 * a[1] + .75 * b[1]))]
        p = q if closed else [p[0]] + q + [p[-1]]
    return p


def rounded(p):
    f = lambda r: smooth(list(r.simplify(.45).coords)[:-1], 3)
    return Polygon(f(p.exterior), [f(i) for i in p.interiors]).buffer(0)


def poly(p): return Polygon(smooth(p)).buffer(0)


CAMPO = read("trace.json")
CARD = {h["n"]: h for h in read("card.json")["holes"]}
RELIEF = (COURSE / "relief.npz").exists()     # without it the ground is flat and the book says nothing about heights
if RELIEF: _m = np.load(COURSE / "relief.npz"); Z, BOX = _m["cm"] / 100., _m["box"]
else: Z, BOX = np.zeros((2, 2)), (0, 0, 2, 2)
GREENS = {int(h): poly(p) for h, p in CAMPO["greens"].items()}
WATER = [poly(p).difference(unary_union([poly(i) for i in CAMPO["islands"]])) for p in CAMPO["water"]]
CREEKS = [LineString(smooth(p, 2, False)).buffer(2.6) for p in CAMPO["creeks"]]
ROUTE = {h: LineString([CAMPO["tees"][str(h)][BASE], *V.get(h, []), GREENS[h].centroid.coords[0]]) for h in range(1, 19)}
MAP_BOX = CLUB.get("map_box") or unary_union([*ROUTE.values(), *GREENS.values()]).buffer(60).bounds


def sand_polygons():
    """Sand outlines at sub-pixel precision; only the traced spots, because roads look like sand too."""
    A = np.asarray(PHOTO).astype(float); r, g, _ = (nd.gaussian_filter(A[..., i], .55) for i in range(3))
    X, Y = np.meshgrid(np.arange(A.shape[1]) + .5, np.arange(A.shape[0]) + .5); polys = []
    level = np.minimum(np.minimum(r - 1.02 * g, 12) * 2 + 150, r)
    for pts, off in zip(*contourpy.contour_generator(X, Y, level, fill_type="OuterOffset").filled(158, 1e4)):
        rings = [pts[i:j] for i, j in zip(off, off[1:])]
        p = Polygon(rings[0], [q for q in rings[1:] if Polygon(q).area > 18]).buffer(0)
        if p.area > 40: polys.append(rounded(p.buffer(1.2).buffer(-1.2)))
    out = [min(polys, key=lambda p: p.distance(Point(s))) for s in CAMPO["sand"]]
    assert all(p.distance(Point(s)) < 4 for p, s in zip(out, CAMPO["sand"])), "bunker sem contorno"
    return out


SAND = sand_polygons()


def owner(p):
    """The hole a bunker belongs to: its green if it is beside one, else the closest line of play."""
    near = [h for h in GREENS if GREENS[h].distance(p) < 16]
    return near[0] if near else min(ROUTE, key=lambda h: ROUTE[h].distance(p))


class Hole:
    """Everything is turned to the hole frame: origin at the BASE tee, v toward the green, u to the right, in z18 pixels."""
    _soft = {}

    def __init__(self, h, tee=BASE):
        self.n, self.card, self.tee = h, CARD[h], tee; self.par = self.card["par"]; tees = CAMPO["tees"][str(h)]; tee = tees[BASE]; g = G[ORDER[h - 1]]
        n = math.hypot(g[0] - tee[0], g[1] - tee[1]); e = (g[0] - tee[0]) / n, (g[1] - tee[1]) / n; r = -e[1], e[0]
        self.to = lambda p: ((p[0] - tee[0]) * r[0] + (p[1] - tee[1]) * r[1], (p[0] - tee[0]) * e[0] + (p[1] - tee[1]) * e[1])
        self.inv = lambda q: (tee[0] + q[0] * r[0] + q[1] * e[0], tee[1] + q[0] * r[1] + q[1] * e[1])
        self.turn = lambda s: shapely.transform(s, lambda a: np.column_stack(self.to(a.T)))
        self.green = self.turn(GREENS[h]); self.mid = self.green.centroid.coords[0]
        self.line = [self.to(p) for p in ROUTE[h].coords][:-1] + [self.mid]; self.route = LineString(self.line)
        # the frame is a rotation, so three points give the whole u,v -> grid transform
        o, a, b = (np.array(utm(*ll(self.inv(p)))) for p in ((0, 0), (500, 0), (0, 500))); self.aff = o, (a - o) / 500, (b - o) / 500
        # tees: seen on the photo, or placed from the card along the line of play
        self.tees = {}; (x0, y0), (x1, y1) = self.line[:2]; m = math.hypot(x1 - x0, y1 - y0); white = self.card["yards"][TEES[BASE]]
        for c, key in TEES.items():
            card = self.card["yards"][key]
            if c in tees: self.tees[c] = self.to(tees[c]), True, card
            elif card:
                d = (white - card) / YPX
                self.tees[c] = (self.at(white - card) if d > 0 else (x0 + (x1 - x0) / m * d, y0 + (y1 - y0) / m * d)), False, card
                if any(w.contains(Point(self.inv(self.tees[c][0]))) for w in WATER): del self.tees[c]   # the card alone put it in a pond: unknown
        self.drops, self.rocks = ([self.to(p) for p in CAMPO[k].get(str(h), [])] for k in ("drops", "rocks"))
        self.slopes = [(self.to(p[:2]), p[2:]) for p in CAMPO["slopes"].get(str(h), []) if RELIEF or "{}" not in "".join(p[2:])]   # {} = metres below this tee
        self.o = self.line[0] = self.tees[self.tee][0]; self.base = self.route; self.route = LineString(self.line)   # every distance starts at the chosen tee
        self.fw = [(int(k) % 100 == h, self.turn(poly(p))) for k, p in CAMPO["fairways"].items()]
        own = unary_union([p for mine, p in self.fw if mine] + [self.route, self.green] + [Point(t[0]) for t in self.tees.values()]); a, b, c, d = own.bounds
        k = min(130 / (d - b), 76 / (c - a), PX / 1.35); self.scale = math.ceil(PX / k * 1000 / 50) * 50; k = self.k = PX / self.scale * 1000
        self.u0 = (a + c) / 2 - PW / 2 / k; self.u1 = self.u0 + PW / k
        slack = 134 - (d - b) * k; self.v1 = d + (30 + slack / 2) / k; self.v0 = self.v1 - PH / k
        self.frame = Polygon([(self.u0, self.v0), (self.u1, self.v0), (self.u1, self.v1), (self.u0, self.v1)]); vis = self.frame.buffer(20)
        keep = lambda items: [q for q in map(self.turn, items) if q.intersects(vis)]
        self.sand, self.water, self.creeks = keep(SAND), keep(WATER), keep(CREEKS)
        self.others = keep([p for i, p in GREENS.items() if i != h]); self.paths = keep([LineString(smooth(p, 3, False)) for p in CAMPO["paths"]])
        self.pads = keep([Point(p).buffer(11) for t in CAMPO["tees"].values() for p in t.values()])
        self.boxes = keep([Point(p) for i, t in CAMPO["tees"].items() if int(i) != h for p in t.values()])
        self.find_woods()
        self.hidden = [w for w in self.water if self.par == 3 and w.distance(self.route) >= 45]; self.water = [w for w in self.water if w not in self.hidden]   # a neighbour's lake only confuses; after the woods, so it is not taken for trees
        self.haz = self.hazards(self.tee)

    def yd(self, a, b): return yd(self.inv(a), self.inv(b))

    def alt(self, u, v, sigma=0):
        o, a, b = self.aff; u, v = np.asarray(u, float), np.asarray(v, float)
        if sigma not in self._soft: self._soft[sigma] = nd.gaussian_filter(Z, sigma) if sigma else Z
        at = BOX[3] - (o[1] + u * a[1] + v * b[1]) - .5, o[0] + u * a[0] + v * b[0] - BOX[0] - .5
        r = nd.map_coordinates(self._soft[sigma], [np.atleast_1d(i) for i in at], order=1, mode="nearest")
        return r if u.ndim else float(r[0])

    def find_woods(self, K=3):
        w, h = int((self.u1 - self.u0) * K), int((self.v1 - self.v0) * K)
        o, a, b = self.inv((self.u0, self.v1)), self.inv((self.u0 + 1 / K, self.v1)), self.inv((self.u0, self.v1 - 1 / K))
        im = PHOTO.transform((w, h), Image.AFFINE, (a[0] - o[0], b[0] - o[0], o[0], a[1] - o[1], b[1] - o[1], o[1]), Image.BICUBIC)
        grey = np.asarray(im).astype(float).mean(axis=2); out = grey < 3; grey[out] = np.random.default_rng(1).uniform(30, 90, out.sum())   # outside the photo counts as woods; noise, because a flat value makes every pixel a peak
        self.U, self.V = np.meshgrid(self.u0 + (np.arange(w) + .5) / K, self.v1 - (np.arange(h) + .5) / K); wet = unary_union(self.water + self.creeks)
        tr = (nd.gaussian_filter(grey, 1.7 * K) < 78) | shapely.contains_xy(unary_union([self.turn(poly(p)) for p in CAMPO["bushes"]]), self.U, self.V)
        tr &= ~shapely.contains_xy(unary_union([p.buffer(4) for p in self.pads + self.others] + [wet.buffer(1)]), self.U, self.V)
        n, c = nd.label(tr); tr = self.wood = np.isin(n, 1 + np.flatnonzero(nd.sum(tr, n, range(1, c + 1)) > 60 * K * K))
        f = nd.gaussian_filter(grey, 1.6 * K); peaks = np.argwhere((f == nd.maximum_filter(f, int(4.6 * K))) & tr).tolist(); rnd = random.Random(8); rnd.shuffle(peaks)
        keep = prep(unary_union([self.green.buffer(9), wet.buffer(3)] + [s.buffer(4) for s in self.sand] + [p.buffer(1) for p in self.paths] + [p.buffer(-4) for p in self.pads]))
        got = []
        for y, x in peaks:
            u, v, R = float(self.U[y, x]), float(self.V[y, x]), rnd.uniform(5.4, 8.6)
            if not keep.intersects(Point(u, v).buffer(R * .6)): got.append((u, v, R, float(f[y, x])))
        # fill what the maxima left empty (shaded edges) with smaller crowns
        spots = np.argwhere(nd.binary_erosion(tr, iterations=2 * K)); seen = np.array([g[:3] for g in got] or [(1e6, 1e6, 1.)])
        for y, x in spots[np.random.default_rng(8).choice(len(spots), min(len(spots), 14000), replace=False)]:
            u, v, R = float(self.U[y, x]), float(self.V[y, x]), rnd.uniform(3.8, 6.4)
            if (np.hypot(seen[:, 0] - u, seen[:, 1] - v) < .78 * (R + seen[:, 2])).any() or keep.intersects(Point(u, v).buffer(R * .6)): continue
            got.append((u, v, R, float(f[y, x]))); seen = np.vstack([seen, (u, v, R)])
        self.crowns = sorted(got, key=lambda t: -t[1])

    def at(self, dist):
        for p, q in zip(self.line, self.line[1:]):
            g = self.yd(p, q)
            if dist <= g: t = dist / g; return p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t
            dist -= g
        return self.mid

    def total(self): return sum(self.yd(p, q) for p, q in zip(self.line, self.line[1:]))

    def left(self, x):
        """Point of the line whose straight distance to the middle of the green is x."""
        return min((self.at(s) for s in np.arange(1, self.total(), .5)), key=lambda p: abs(self.yd(p, self.mid) - x))

    def ends(self, pts, o): return min(pts, key=lambda p: self.yd(o, p)), max(pts, key=lambda p: self.yd(o, p))

    def hazards(self, tee):
        """Sand and water in play from one tee, with near and far points; `src` is the same for every tee."""
        o = self.tees[tee][0]; route = LineString([o, *(p for p in self.line[1:] if p[1] > o[1] + 5)]); out = []   # a forward tee may be past the first bend
        ax, ay = self.line[-2]; m = math.hypot(self.mid[0] - ax, self.mid[1] - ay); self.D = D = (self.mid[0] - ax) / m, (self.mid[1] - ay) / m
        proj = lambda p: (p[0] - self.mid[0]) * D[0] + (p[1] - self.mid[1]) * D[1]
        for i, raw in enumerate(SAND):
            if owner(raw) != self.n: continue
            p = self.turn(raw); pts = list(p.exterior.coords); beside = p.distance(self.green) < 16
            if p.distance(self.base) > 70 or self.yd(o, self.ends(pts, o)[0]) < 40 or (beside and max(map(proj, pts)) > 3): continue
            out.append(dict(src=("sand", i), kind="sand", pts=pts, at=p.representative_point().coords[0], beside=beside, cross=False))
        own = substring(route, 8 / YPX, route.length)
        corr = substring(self.base, min(40 / YPX, self.base.length * .3), self.base.length)   # from the white tee, so a pond beside the line is the same from every tee
        wide = CAMPO["reach"].get(str(self.n), 62)   # px to each side; more where the ground runs down to the water
        for i, p in enumerate(self.water + self.creeks):
            x = own.intersection(p); pts = [c for q in getattr(x, "geoms", [x]) if not q.is_empty for c in q.coords]; cross = bool(pts)
            if cross: at = LineString(self.ends(pts, o)).interpolate(.5, normalized=True)
            else:
                q = p.intersection(corr.buffer(wide, cap_style="flat"))
                if q.is_empty or q.area < 80: continue
                if self.yd(self.base.coords[0], self.ends(list(q.exterior.coords) if q.geom_type == "Polygon" else [c for g in q.geoms for c in g.exterior.coords], self.base.coords[0])[0]) < 60: q = p.intersection(self.base.buffer(wide, cap_style="flat"))   # cut by the 40 yd start, not by its own edge
                q = max(getattr(q, "geoms", [q]), key=lambda s: s.area); pts = list(q.exterior.coords); at = q.representative_point()
            if max(p[1] for p in pts) < o[1] + 15 or min(map(proj, pts)) > 12 or (self.par == 3 and not cross): continue
            out.append(dict(src=("water", i), kind="water", pts=pts, at=at.coords[0], beside=False, cross=cross))
        for z in out:
            z["near"], z["far"] = self.ends(z["pts"], o); z["tee"] = self.yd(o, z["near"]), self.yd(o, z["far"])
            a, b = self.ends(z["pts"], self.mid); z["left"] = self.yd(b, self.mid), self.yd(a, self.mid)
        out.sort(key=lambda z: z["tee"][0]); names = iter("ABCDEFGHIJ")
        for z in out: z["letter"] = next(names) if self.par == 3 or (z["tee"][0] <= 270 and not z["beside"]) else ""
        return out
