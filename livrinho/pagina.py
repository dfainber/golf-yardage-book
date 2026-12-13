"""Yardage book. python pagina.py 8 (some holes), python pagina.py (all 18) or python pagina.py azul [8] (from another tee) -> Downloads/<course>-livrinho*.pdf + PNGs.

Size and green scale follow Clarification 4.3a/1: page up to 4.25 x 7 in, green at 1:480 or smaller.
Everything about the course comes from ../courses/<course>; photo.png and relief.npz (optional) are fetched apart (see NOVO-CAMPO.md).
"""
import base64, io, math, random, sys
import contourpy, numpy as np
from PIL import Image
from scipy import ndimage as nd
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box
from shapely.ops import unary_union
from pathlib import Path
from campo import BASE, BOOKS, CLUB, COLORS, COURSE, HERE, PH, PW, PX, RELIEF, TEES, Hole, smooth

# the club's colours: dark, accent (`small` is darker, for small numbers in the sun), paper. Grass, sand and water are the same everywhere.
INK, RED, ORANGE, GREY, PAPER = COLORS["dark"], COLORS["small"], COLORS["accent"], "#74806f", COLORS["paper"]
COLOR = {n: t["color"] for n, t in CLUB["tees"].items()}
EMBLEM = (COURSE / "emblem.txt").read_text().split("\n") if (COURSE / "emblem.txt").exists() else None   # the club's mark: not in the public repository
FONTS = HERE / "fonts"   # Inter and Spectral, from Google Fonts
BOOK = f"{CLUB['id']}-livrinho"   # start of every file written to Downloads


def emblem(x, y, h, fill=INK):
    """Club emblem (emblem.txt: width/height and a path of height 1), top left at x, y."""
    if not EMBLEM: return ""
    return f'<path transform="translate({x:.2f} {y:.2f}) scale({h})" d="{EMBLEM[1]}" fill="{fill}" fill-rule="evenodd"/>'


def svg_path(g, P):
    ring = lambda r: "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in map(P, list(r.coords)[:-1])) + "Z"
    return "".join(ring(r) for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and not p.is_empty for r in (p.exterior, *p.interiors))


def polyline(p, P): return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in map(P, p))


def text(x, y, s, size, fill=INK, w=400, a="start", font="Inter", halo=False, extra=""):
    h = f'stroke="{PAPER}" stroke-width="{size * .28:.2f}" stroke-linejoin="round" paint-order="stroke"' if halo else ""
    return f'<text x="{x:.2f}" y="{y:.2f}" font-family="{font}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}" {h} {extra}>{s}</text>'


def relief(H, u0, u1, v0, v1, k, sigma, gain):
    """Hillshade as a transparent black/white PNG, light from the top left."""
    U, V = np.meshgrid(np.linspace(u0, u1, int((u1 - u0) * k)), np.linspace(v1, v0, int((v1 - v0) * k))); z = H.alt(U, V, sigma)
    gy, gx = np.gradient(z, PX / k); s = np.clip((gx + gy) * gain, -1, 1)
    a = np.zeros((*s.shape, 4), "uint8"); a[..., :3] = np.where(s[..., None] > 0, 255, 22); a[..., 3] = np.abs(s) * 150
    b = io.BytesIO(); Image.fromarray(a).save(b, "PNG"); return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()


def contours(H, u0, u1, v0, v1, step, sigma, P, clip, width=.1, color="#6f7f63", bold=5, minlen=12):
    U, V = np.meshgrid(np.arange(u0, u1 + 1, 1.), np.arange(v0, v1 + 1, 1.)); z = H.alt(U, V, sigma); g = contourpy.contour_generator(U, V, z); out = []
    for i in range(math.ceil(z.min() / step), math.floor(z.max() / step) + 1):
        for l in g.lines(i * step):
            if len(l) < 3: continue
            s = LineString(l).intersection(clip)
            for p in getattr(s, "geoms", [s]):
                if p.geom_type == "LineString" and p.length > minlen:
                    out.append(f'<path d="{polyline(p.simplify(.15).coords, P)}" fill="none" stroke="{color}" stroke-width="{width * (2.1 if bold and i % bold == 0 else 1):.2f}"/>')
    return "".join(out)


def stipple(g, P, gap, r, seed=1):
    rnd = random.Random(seed); a, b, c, d = g.bounds; inner = g.buffer(-gap * .35); out = []
    for x in np.arange(a, c, gap):
        for y in np.arange(b, d, gap):
            p = Point(x + rnd.uniform(-.4, .4) * gap, y + rnd.uniform(-.4, .4) * gap)
            if inner.contains(p): X, Y = P(p.coords[0]); out.append(f'<circle cx="{X:.2f}" cy="{Y:.2f}" r="{r}"/>')
    return f'<g fill="#b48f4a">{"".join(out)}</g>'


def spread(ys, hs):
    """Push tags apart, keeping their order; hs are their heights."""
    o = sorted(range(len(ys)), key=lambda i: ys[i]); y = [ys[i] for i in o]; h = [hs[i] for i in o]
    for _ in range(400):
        for i in range(len(y) - 1):
            e = (h[i] + h[i + 1]) / 2 + .7 - (y[i + 1] - y[i])
            if e > 0: y[i] -= e / 2; y[i + 1] += e / 2
    r = [0.] * len(y)
    for k, i in enumerate(o): r[i] = y[k]
    return r


def tee_box(p, c, seen, ang):
    ghost = "" if seen else 'stroke-dasharray=".5 .35" fill-opacity=".55"'
    return f'<rect x="{p[0] - 1.45:.2f}" y="{p[1] - .85:.2f}" width="2.9" height="1.7" rx=".25" transform="rotate({ang:.1f} {p[0]:.2f} {p[1]:.2f})" fill="{COLOR[c]}" stroke="{INK}" stroke-width=".22" {ghost}/>'


def crowns(H, P):
    """Woods: one shadow under all crowns, then the crowns from back to front."""
    if not H.crowns: return ""
    k = H.k; o = ['<g fill="#1f3a2c" opacity=".26">' + "".join(f'<circle cx="{P((u, v))[0] + .42:.2f}" cy="{P((u, v))[1] + .5:.2f}" r="{R * k:.2f}"/>' for u, v, R, _ in H.crowns) + "</g>"]
    lo, hi = np.percentile([c[3] for c in H.crowns], [5, 95]); rnd = random.Random(3)
    for u, v, R, l in H.crowns:
        t = min(1, max(0, (l - lo) / (hi - lo + 1e-6))); c = [int(a + (b - a) * t) for a, b in zip((104, 140, 112), (160, 186, 148))]; x, y = P((u, v)); r = R * k; a0 = rnd.random() * 6
        pts = [(x + r * (1 + .1 * rnd.uniform(-1, 1)) * math.cos(a0 + 2 * math.pi * i / 9), y + r * (1 + .1 * rnd.uniform(-1, 1)) * math.sin(a0 + 2 * math.pi * i / 9)) for i in range(9)]
        o.append(f'<path d="M{"L".join(f"{a:.2f} {b:.2f}" for a, b in smooth(pts, 2))}Z" fill="rgb({c[0]},{c[1]},{c[2]})" stroke="#42644f" stroke-width=".09"/>'
                 f'<circle cx="{x - r * .28:.2f}" cy="{y - r * .3:.2f}" r="{r * .42:.2f}" fill="rgb({','.join(str(int(v + .14 * (255 - v))) for v in c)})"/>')   # solid, not opacity: the PDF is far smaller
    return "".join(o)


def rock(x, y):
    return f'<path d="M{x - 1.15:.2f} {y + .75:.2f}l.25 -1.1 .75 -.65 .9 .2 .5 .75 -.1 .8z" fill="#a9a59b" stroke="{INK}" stroke-width=".18" stroke-linejoin="round"/><path d="M{x - .15:.2f} {y - 1:.2f}l.2 .8 .95 .15" fill="none" stroke="{INK}" stroke-width=".12"/>'


def notes(H, P, taken):
    """Drop areas and rocks, each with its distances in the nearest free spot around it."""
    groups = []
    for p in H.rocks:
        g = next((g for g in groups if min(H.yd(p, q) for q in g) < 12), None)
        if g: g.append(p)
        else: groups.append([p])
    marks, out = [([p], "drop") for p in H.drops] + [(g, "pedra" if len(g) == 1 else "pedras") for g in groups], []
    for ps, _ in marks: taken += [Point(P(p)).buffer(1.3) for p in ps]
    for ps, word in marks:
        for p in ps:
            x, y = P(p)
            if word == "drop": out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.3" fill="{PAPER}" stroke="{ORANGE}" stroke-width=".4"/><circle cx="{x:.2f}" cy="{y:.2f}" r=".4" fill="{ORANGE}"/>')
            else: out.append(rock(x, y))
        span = lambda a: f"{max(a):.0f}–{min(a):.0f}" if max(a) - min(a) > 4 else f"{min(a):.0f}"
        tee = [H.yd(H.o, p) for p in ps]; rows = [(f"{word} {span([H.yd(p, H.mid) for p in ps])}", RED)]
        if word != "drop" and 40 <= min(tee) <= 270: rows = [(f"{word} {span(tee[::-1]) if max(tee) - min(tee) <= 4 else f'{min(tee):.0f}–{max(tee):.0f}'}", INK), (rows[0][0].split()[1], RED)]
        w, h = max(len(t) for t, _ in rows) * 1.5 + .6, 2.9 * len(rows); x, y = P(Point(ps[0]).coords[0] if len(ps) == 1 else MultiPoint(ps).centroid.coords[0])
        spots = [(x + s * (2 + d) - (w if s < 0 else 0), y - h / 2 + v) for d in (0, 1.5, 3, 5, 7, 9) for v in (0, 2.5, -2.5, 5, -5) for s in (1, -1)]
        bx, by = next((q for q in spots if 4 < q[0] < PW - 4 - w and not any(box(q[0], q[1], q[0] + w, q[1] + h).intersects(t) for t in taken)), spots[0]); taken.append(box(bx, by, bx + w, by + h))
        out += [text(bx + w / 2, by + 2.3 + i * 2.9, t, 2.5, col, 700, "middle", halo=True) for i, (t, col) in enumerate(rows)]
    for p, rows in H.slopes:
        rows = [t.format(round(H.alt(*H.o, 2) - H.alt(*p, 2))) for t in rows]
        x, y = P(p); w = max(map(len, rows)) * 1.4; spots = [(x + a, y + b) for b in (0, 3, -3, 6, -6, 9, -9) for a in (0, 3, -3, 6, -6)]
        x, y = next((q for q in spots if not any(box(q[0] - w / 2, q[1] - 2.5, q[0] + w / 2, q[1] + 3.5).intersects(t) for t in taken)), spots[0]); taken.append(box(x - w / 2, y - 2.5, x + w / 2, y + 3.5))
        out += [text(x, y + i * 2.9, t, 2.5, INK, 700 if i else 500, "middle", halo=True) for i, t in enumerate(rows)]
    return "".join(out)


def tags(H, P, taken):
    """Distance tags: green numbers from the chosen tee, orange to the middle of the green."""
    out, L = [], []
    for z in H.haz:
        us = [p[0] for p in z["pts"]]; lx = H.route.interpolate(H.route.project(Point(z["at"]))).x; right = z["at"][0] >= lx
        if z["cross"]: right = lx < H.u0 + (H.u1 - H.u0) * .6
        edge = max(us) if right else min(us); n, f = z["tee"]; a, b = z["left"]; two = lambda p: ((f"{H.yd(H.o, p):.0f}", INK), (f"{H.yd(p, H.mid):.0f}", RED))
        side = z["at"] if z["cross"] else (max if right else min)(z["pts"], key=lambda p: p[0])
        if H.par == 3: L.append((right, edge, side, 4.6, 13.8, ((f"{n:.0f}–{f:.0f}", INK),), z))
        elif z["letter"] and f - n > 8: L += [(right, edge, p, 7.6, 7.6, two(p), z) for p in ((z["far"], z["near"]) if f < 300 else (z["near"],))]   # a lake that runs on past the tee shot: only where it starts
        elif z["letter"]: L.append((right, edge, z["at"], 7.6, 7.6, two(z["at"]), z))
        else: L.append((right, edge, side, 4.6, 13.8, ((f"{a:.0f}–{b:.0f}" if a - b > 4 else f"{b:.0f}", RED),), z))
    badge = {}
    for right in (True, False):
        S = [t for t in L if t[0] == right]; ys = spread([P(t[2])[1] for t in S], [t[3] for t in S])
        for (_, e, p, h, w, rows, z), y in zip(S, ys):
            y = min(162, max(26, y)); x0, y0 = P(p); ex = P((e, 0))[0]; m = 8 if z["letter"] else 4; bx = min(PW - m - w, ex + 5) if right else max(m, ex - 5 - w)
            free = lambda b: m <= b <= PW - m - w and not any(b - 2.2 < P(t[0])[0] < b + w + 2.2 and abs(P(t[0])[1] - y) < h / 2 + 1.6 for t in H.tees.values())
            bx = next((bx + s * d for d in range(17) for s in (1, -1) if free(bx + s * d)), bx); jx = bx if right else bx + w
            out.append(f'<path d="M{x0:.2f} {y0:.2f}L{jx:.2f} {y:.2f}" stroke="{INK}" stroke-width=".2"/><circle cx="{x0:.2f}" cy="{y0:.2f}" r=".42" fill="{INK}"/>'
                       f'<rect x="{bx:.2f}" y="{y - h / 2:.2f}" width="{w}" height="{h}" rx="1" fill="{PAPER if z["kind"] == "sand" else "#e2f0f3"}" stroke="{INK}" stroke-width=".14"/>')
            taken += [box(bx, y - h / 2, bx + w, y + h / 2), LineString([(x0, y0), (jx, y)]).buffer(.3)]
            if len(rows) == 2:
                out.append(f'<path d="M{bx + .9:.2f} {y:.2f}h{w - 1.8}" stroke="{INK}" stroke-width=".14"/>' + text(bx + w / 2, y - .85, rows[0][0], 2.8, rows[0][1], 700, "middle") + text(bx + w / 2, y + 2.85, rows[1][0], 2.8, rows[1][1], 700, "middle"))
            else: out.append(text(bx + w / 2, y + 1, rows[0][0], 2.8, rows[0][1], 700, "middle"))
            if z["letter"]: badge.setdefault(z["letter"], []).append((bx + w + 2.2 if right else 2.2 - bx, y, 1 if right else -1))
    for l, q in badge.items(): x, y = q[0][2] * max(t[0] for t in q), sum(t[1] for t in q) / len(q); taken.append(Point(x, y).buffer(1.7)); out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.65" fill="{INK}"/>' + text(x, y + .88, l, 2.4, "#fff", 700, "middle"))
    return "".join(out)


def page_hole(H, ground=False):
    """The left page; with `ground`, only the drawing, without numbers or relief: the phone may not show elevation (rule 4.3a)."""
    k = H.k; P = lambda p: ((p[0] - H.u0) * k, (H.v1 - p[1]) * k); o = []
    sand, wat, crk = unary_union(H.sand), unary_union(H.water), unary_union(H.creeks); wet = unary_union([wat, crk]); cut = unary_union([sand.buffer(1.5), wet.buffer(1.5)])
    fw = unary_union([p for mine, p in H.fw if mine] or [Polygon()]).difference(cut)
    o.append(f'<rect width="{PW}" height="{PH}" fill="{PAPER}"/><g{"" if ground else f' mask="url(#fade{H.n})"'}><rect width="{PW}" height="{PH}" fill="#e6ead6"/>')
    for mine, p in H.fw:
        if not mine and p.intersects(H.frame): o.append(f'<path d="{svg_path(p.difference(cut), P)}" fill="#dbe4c6"/>')
    if not fw.is_empty:
        cx, cy = P(fw.centroid.coords[0]); ang = math.degrees(math.atan2(*H.D)) + 38
        o.append(f'<path d="{svg_path(fw, P)}" fill="#c5d9a6"/><g clip-path="url(#fw{H.n})"><g transform="rotate({ang:.1f} {cx:.1f} {cy:.1f})">'
                 + "".join(f'<rect x="{cx - 110 + i * 5:.1f}" y="{cy - 130:.1f}" width="2.5" height="260" fill="#fff" opacity=".13"/>' for i in range(44)) + "</g></g>")
    for p in H.pads: o.append(f'<path d="{svg_path(p, P)}" fill="#d3dfba"/>')
    if not ground: o.append(f'<image href="{relief(H, H.u0, H.u1, H.v0, H.v1, 8 * k, 1.1, 2.1)}" width="{PW}" height="{PH}" preserveAspectRatio="none" opacity=".62"/>')
    if not ground: o.append(f'<g opacity=".6">{contours(H, H.u0, H.u1, H.v0, H.v1, 1, 4, P, H.frame.difference(unary_union([wet, sand, H.green])), .09)}</g>')
    for p in H.paths:
        s = polyline(p.coords, P); w = max(.8, 3.8 * k)
        o.append(f'<path d="{s}" fill="none" stroke="#b9a685" stroke-width="{w + .25:.2f}" stroke-linecap="round"/><path d="{s}" fill="none" stroke="#f1e8d4" stroke-width="{w:.2f}" stroke-linecap="round"/>')
    if not wet.is_empty: o.append(f'<path d="{svg_path(wet, P)}" fill="#bcd8e0" stroke="#3f7488" stroke-width=".22"/>')
    for i, w in enumerate((.45, 1., 1.8, 2.8, 4.)): o.append(f'<path d="{svg_path(wat.buffer(-w / k), P)}" fill="none" stroke="#3f7488" stroke-width="{.13 - i * .018:.3f}" opacity=".75"/>')
    for p in H.others: o.append(f'<path d="{svg_path(p, P)}" fill="#b5cf98" stroke="#7d9a66" stroke-width=".14"/>')
    for i, s in enumerate(H.sand): o.append(f'<path d="{svg_path(s, P)}" fill="#f7e8c0" stroke="#a8843f" stroke-width=".2"/>' + stipple(s, P, .6 / k, .085, i))
    g = contourpy.contour_generator(H.U[::3, ::3], H.V[::3, ::3], nd.gaussian_filter(H.wood.astype(float), 5)[::3, ::3], fill_type="OuterOffset").filled(.5, 2)
    rings = [[Polygon(q[i:j]).buffer(0) for i, j in zip(f, f[1:])] for q, f in zip(*g)]
    wood = unary_union([r[0].difference(unary_union(r[1:])) for r in rings]).difference(unary_union([wet.buffer(3), sand.buffer(3), H.green.buffer(8)] + [p.buffer(3) for p in H.paths] + [p.buffer(-3) for p in H.pads] + [p.buffer(14) for p in H.hidden]))
    o.append(f'<path d="{svg_path(wood, P)}" fill="#8aa688"/>{crowns(H, P)}')
    for p in H.boxes: x, y = P(p.coords[0]); o.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r=".5" fill="#b5cf98" stroke="#7d9a66" stroke-width=".14"/>')
    o.append(f'</g><path d="{svg_path(H.green, P)}" fill="#8fc07c" stroke="#1f5a3a" stroke-width=".28"/>')
    if ground: return "".join(o), f'<clipPath id="fw{H.n}"><path d="{svg_path(fw, P)}"/></clipPath>'
    mx, my = P(H.mid); s = polyline(H.line, P)
    o.append(f'<path d="{s}" fill="none" stroke="#fff" stroke-width=".75" opacity=".7"/><path d="{s}" fill="none" stroke="{INK}" stroke-width=".22" stroke-dasharray="1.5 1"/>')
    o.append(f'<path d="M{mx} {my}v-5.4" stroke="{INK}" stroke-width=".25"/><path d="M{mx} {my - 5.4}l3 1-3 1z" fill="{ORANGE}"/><circle cx="{mx}" cy="{my}" r=".4" fill="{INK}"/>')
    for p in H.line[1:-1]: x, y = P(p); o.append(f'<circle cx="{x}" cy="{y}" r=".75" fill="{PAPER}" stroke="{INK}" stroke-width=".22"/>')
    taken, rings = [], []
    for r in (100, 150, 200, 250):
        if H.par > 3 and r < H.total() - 60:
            q = H.left(r); x, y = X, Y = P(q); hz = [z for z in H.haz if not z["cross"] and len(z["pts"]) > 3]
            hit = [Point(P(t[0])).buffer(1.6) for t in H.tees.values()] + [Polygon([P(a) for a in z["pts"]]).buffer(0) for z in hz]
            if min(Point(x, y).distance(g) for g in hit) < 2.9:
                near = [z for z, g in zip(hz, hit[len(H.tees):]) if Point(x, y).distance(g) < 2.9]   # away from the tags of that bunker, else to the emptier side
                x = X + (-6.5 if near[0]["at"][0] >= q[0] else 6.5) if near else max((X - 6.5, X + 6.5), key=lambda x: min(Point(x, Y).distance(g) for g in hit)); o.append(f'<path d="M{X:.2f} {Y:.2f}L{x:.2f} {Y:.2f}" stroke="{ORANGE}" stroke-width=".35"/><circle cx="{X:.2f}" cy="{Y:.2f}" r=".5" fill="{ORANGE}"/>')
            taken.append(Point(x, y).buffer(2.9)); rings.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="2.75" fill="{PAPER}" stroke="{ORANGE}" stroke-width=".35"/>' + text(x, y + .92, r, 2.6, RED, 700, "middle"))
    ang = math.degrees(math.atan2(H.line[1][0] - H.line[0][0], H.line[1][1] - H.line[0][1]))
    spot = []
    for c in sorted(TEES, key=lambda c: c != H.tee):
        if c not in H.tees: continue
        (x, y), seen = P(H.tees[c][0]), H.tees[c][1]
        while any(abs(x - a) < 3.1 and abs(y - b) < 1.9 for a, b in spot): x += .4 if x >= max(a for a, b in spot if abs(y - b) < 1.9) else -.4   # side by side when two markers share one tee
        spot.append((x, y)); taken.append(Point(x, y).buffer(1.6)); o.append(tee_box((x, y), c, seen, ang))
    o.append(tags(H, P, taken) + "".join(rings) + notes(H, P, taken + [LineString([P(q) for q in H.line]).buffer(.2)]))
    n = H.to((H.inv((0, 0))[0], H.inv((0, 0))[1] - 100)); a = math.atan2(n[0], n[1])
    o.append(text(101, 8.2, CLUB["cover"][0], 3.1, RED, 500, "end", "Spectral", extra='letter-spacing=".42"') + emblem(67.6, 2.9, 8.2))
    o.append(f'<g transform="translate(97.5 17.4) rotate({math.degrees(a):.1f})"><path d="M0 -4L1.2 0H-1.2Z" fill="{INK}"/><path d="M0 4L1.2 0H-1.2Z" fill="{PAPER}" stroke="{INK}" stroke-width=".15"/></g>'
             + text(97.5 + 5.4 * math.sin(a), 17.4 - 5.4 * math.cos(a) + .8, "N", 2.2, INK, 600, "middle"))
    nx = 18.4 if H.n < 10 else 27.
    o.append(text(7, 18.5, H.n, 18, font="Spectral") + text(nx, 10.4, f"Par {H.par}", 4.6, INK, 500, font="Spectral") + text(nx + 14, 10.4, f'índice {H.card["si"]}', 2.6, GREY))
    rise = round(H.alt(*H.mid, 2) - H.alt(*H.o, 2)); ax = nx + (26 if H.card["si"] < 10 else 27.5)   # green above or below this tee
    if rise: o.append(f'<path transform="translate({ax} 9.5) scale(1 {1 if rise < 0 else -1})" d="M0 -1.1V.9M-.8 .1L0 1L.8 .1" fill="none" stroke="{INK}" stroke-width=".35"/>' + text(ax + 1.7, 10.4, f"{abs(rise)} m", 2.6, INK, 700))
    for i, (c, key) in enumerate(TEES.items()):
        x = nx + 1.3 + i * 12.4; o.append(f'<circle cx="{x}" cy="16.3" r="1.25" fill="{COLOR[c]}" stroke="{INK}" stroke-width=".18"/>' + text(x + 2.2, 17.4, H.card["yards"][key] or "—", 3, INK, 700 if c == H.tee else 400))
    o.append(text(7, 172.2, f"do tee {H.tee}", 2.3, INK, 700) + text(28, 172.2, "até o meio do green", 2.3, RED, 700) + (text(101, 172.2, "curvas a cada 1 m", 2.1, GREY, a="end") if RELIEF else ""))
    if not all(t[1] for t in H.tees.values()): o.append(text(101, 175.2, "tee tracejado: posição calculada pelo cartão", 1.9, GREY, a="end"))
    defs = f'''<defs><clipPath id="fw{H.n}"><path d="{svg_path(fw, P)}"/></clipPath><filter id="bl{H.n}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>
    <mask id="fade{H.n}"><rect x="9" y="22" width="{PW - 18}" height="{PH - 35}" rx="8" fill="#fff" filter="url(#bl{H.n})"/></mask></defs>'''
    return f'<svg viewBox="0 0 {PW} {PH}">{defs}{"".join(o)}</svg>'


def green_panel(H):
    """The green at 1:480, turned so that the approach comes from the bottom."""
    k = PX / 480 * 1000; D = H.D; u, v = H.mid; yard = .9144 / .48
    turn = lambda p: (((p[0] - u) * D[1] - (p[1] - v) * D[0]) * k, -((p[0] - u) * D[0] + (p[1] - v) * D[1]) * k)
    q = np.array([turn(p) for p in H.green.exterior.coords]); cx = 48 - (q[:, 0].min() + q[:, 0].max()) / 2; cy = 49.5 - (q[:, 1].min() + q[:, 1].max()) / 2
    P = lambda p: (cx + turn(p)[0], cy + turn(p)[1]); back = lambda x, y: (u + (x * D[1] + y * D[0]) / k, v + (-x * D[0] + y * D[1]) / k)
    lef, top = q.min(axis=0) + (cx, cy); rig, bot = q.max(axis=0) + (cx, cy); FR, BK = (bot - cy) / yard, (cy - top) / yard
    o = [f'<rect width="{PW}" height="{PH}" fill="{PAPER}"/>', text(7, 10.4, "O green", 4.6, INK, 500, font="Spectral"), text(101, 8.4, f"{BK + FR:.0f} jd de fundo × {(rig - lef) / yard:.0f} de largura", 2.5, GREY, a="end")]
    R = 75; corner = P((u - R, v + R)); side = 2 * R * k; area = Polygon([(u - R, v - R), (u + R, v - R), (u + R, v + R), (u - R, v + R)]); wet = unary_union(H.water + H.creeks).intersection(area)
    o.append(f'<g mask="url(#fadeg{H.n})"><rect width="{PW}" height="110" fill="#e1e8cf"/>')
    for _, p in H.fw: o.append(f'<path d="{svg_path(p.intersection(area).difference(unary_union([H.green.buffer(3), wet])), P)}" fill="#cfdeb2"/>')
    o.append(f'<g transform="rotate({-math.degrees(math.atan2(D[0], D[1])):.2f} {corner[0]:.2f} {corner[1]:.2f})"><image href="{relief(H, u - R, u + R, v - R, v + R, 5, 1.7, 1.7)}" x="{corner[0]:.2f}" y="{corner[1]:.2f}" width="{side:.2f}" height="{side:.2f}" opacity=".5"/></g>')
    near = [s for s in H.sand if s.distance(H.green) < 45]
    o.append(contours(H, u - R, u + R, v - R, v + R, .5, 1.6, P, area.difference(unary_union([H.green, wet] + near)), .12, "#74876a", 2, 5))
    if not wet.is_empty:
        o.append(f'<path d="{svg_path(wet, P)}" fill="#bcd8e0" stroke="#3f7488" stroke-width=".3"/>' + "".join(f'<path d="{svg_path(wet.buffer(-w / k), P)}" fill="none" stroke="#3f7488" stroke-width=".13" opacity=".7"/>' for w in (.8, 1.9, 3.4, 5.4)))
    for i, s in enumerate(near): o.append(f'<path d="{svg_path(s, P)}" fill="#f7e8c0" stroke="#a8843f" stroke-width=".28"/>' + stipple(s, P, 1.25, .13, i))
    o.append(f'</g><path d="{svg_path(H.green, P)}" fill="#a5cf92" stroke="#1f5a3a" stroke-width=".45"/>' + contours(H, u - R, u + R, v - R, v + R, .2, 1.8, P, H.green.buffer(-1), .16, "#2f6b43", 0, 4))
    five, inner, f = 5 * yard, H.green.buffer(-3), lambda a, b: H.alt(*back(a, b), 2)
    for i in range(-6, 7) if RELIEF else ():
        for j in range(-6, 7):
            a, b = i * five, j * five
            if not inner.contains(Point(back(a, b))): continue
            x, y = cx + a, cy - b; gx, gy = f(a + 3, b) - f(a - 3, b), f(a, b + 3) - f(a, b - 3); s = math.hypot(gx, gy) or 1; ux, uy = -gx / s, gy / s; l = min(3.2, .9 + 30 * s / (6 * PX))
            o.append(f'<path d="M{x - ux * l:.2f} {y - uy * l:.2f}L{x + ux * l:.2f} {y + uy * l:.2f}" stroke="{INK}" stroke-width=".25" marker-end="url(#ar{H.n})"/>')
    rx = 101.5; o.append(f'<path d="M{rx} {top:.2f}V{bot:.2f}M{rx - 1.2} {top:.2f}h2.4M{rx - 1.2} {cy:.2f}h2.4M{rx - 1.2} {bot:.2f}h2.4" stroke="{INK}" stroke-width=".25" fill="none"/>')
    for y, t in ((top - 1.2, f"+{BK:.0f}"), (bot + 3.4, f"−{FR:.0f}")): o.append(text(rx, y, t, 3, INK, 700, "middle", halo=True))
    o.append(text(rx - 2, cy + .9, "0", 2.6, INK, 600, "end", halo=True) + f'<path d="M{lef:.2f} 90H{rig:.2f}M{lef:.2f} 88.8v2.4M{rig:.2f} 88.8v2.4" stroke="{INK}" stroke-width=".25"/><path d="M{cx:.2f} 91.2V{max(bot + 1.5, 84):.2f}" stroke="{ORANGE}" stroke-width=".4" marker-end="url(#ao{H.n})"/>'
             + text(lef - 1.2, 91, f"{(cx - lef) / yard:.0f}", 3, INK, 700, "end", halo=True) + text(rig + 1.2, 91, f"{(rig - cx) / yard:.0f}", 3, INK, 700, halo=True) + text(cx - 1.6, 87.2, "sua chegada", 2.3, INK, 500, "end", halo=True))
    if not RELIEF: H.fall = "?", "?"; return "".join(o)
    # where the green falls, from a plane fitted to the terrain
    a, b, c, d = inner.bounds; g = np.array([(x, y) for x in np.arange(a, c, 2) for y in np.arange(b, d, 2) if inner.contains(Point(x, y))]); z = H.alt(g[:, 0], g[:, 1], 1.5)
    s = np.linalg.lstsq(np.column_stack([g, np.ones(len(g))]), z, rcond=None)[0]; gx, gy = -(s[0] * D[1] - s[1] * D[0]), -(s[0] * D[0] + s[1] * D[1])
    way = ["o fundo", "o fundo, à direita", "a direita", "a frente, à direita", "a frente", "a frente, à esquerda", "a esquerda", "o fundo, à esquerda"][round(math.degrees(math.atan2(gx, gy)) / 45) % 8]
    H.fall = f"{z.max() - z.min():.1f}".replace(".", ",") + " m", way
    o.append(text(7, 96.6, f'<tspan font-weight="700" fill="{INK}">Cai para {way}</tspan>: {H.fall[0]} de diferença no green. Curvas a cada 20 cm.', 2.3, GREY))
    return "".join(o)


def signed(e): e = round(e); return "0 m" if e == 0 else f"{'+' if e > 0 else '−'}{abs(e)} m"


def like(d, e): return f"{d + e / .9144:.0f}"


def heights(H, tot, s, z, lo, zg, zt, rs):
    """Profile from the tee to the green and what the height does to the last yards."""
    o = []
    # elevation profile along the line of play
    y0, hh, xl, xr = 124., 12., 12., 97.; X = lambda a: xl + (xr - xl) * a / tot; Y = lambda e: y0 - (e - lo) / max(8, z.max() - lo) * hh; pts = "L".join(f"{X(a):.2f} {Y(e):.2f}" for a, e in zip(s, z))
    o.append(text(7, 104.5, "O desnível", 4.6, INK, 500, font="Spectral") + text(101, 104.5, f"do tee {H.tee} ao green: {signed(zg - zt)}", 2.5, GREY, a="end"))
    o.append(f'<path d="M{xl} {y0 + 2.5}L{pts}L{xr} {y0 + 2.5}Z" fill="#dbe5c5"/><path d="M{pts}" fill="none" stroke="#1f5a3a" stroke-width=".35"/>')
    for a, t, c in [(0, "tee", INK)] + [(next(a for a in np.arange(tot, 0, -.5) if H.yd(H.at(a), H.mid) >= r), r, RED) for r in rs] + [(tot, "green", INK)]:
        e = H.alt(*H.at(a), 2); o.append(f'<path d="M{X(a):.2f} {Y(e):.2f}V{y0 + 2.5}" stroke="{c}" stroke-width=".16" stroke-dasharray=".6 .5"/><circle cx="{X(a):.2f}" cy="{Y(e):.2f}" r=".55" fill="{c}"/>' + text(X(a), y0 + 5.6, t, 2.4, c, 700, "middle"))
    # plays-like: one yard for each yard of height, the usual rule of thumb
    y = 136.2;
    if rs:
        o.append(text(7, y, "até o meio", 2.5, GREY) + text(7, y + 4.4, "altura do green", 2.5, GREY) + text(7, y + 9, "joga como*", 2.5, GREY))
        for j, r in enumerate(rs): e = zg - H.alt(*H.left(r), 2); x = 36 + j * 19; o.append(text(x, y, r, 3.3, RED, 700, "middle") + text(x, y + 4.4, signed(e), 2.6, GREY, 400, "middle") + text(x, y + 9, like(r, e), 3.3, INK, 700, "middle"))
    return o


def page_green(H):
    o = [green_panel(H)]; tot = H.total(); s = np.arange(0, tot + 1, 2.); q = [H.at(a) for a in s]; z = H.alt([p[0] for p in q], [p[1] for p in q], 2); lo = z.min(); zg, zt = H.alt(*H.mid, 2), H.alt(*H.o, 2)
    three = H.par == 3; hz = [z for z in H.haz if z["letter"]][:4]; hx = [(72 if three and RELIEF else 60) + i * 13.5 for i in range(len(hz))]; rs = [r for r in (250, 200, 150, 100) if H.par > 3 and r < tot - 60]
    if RELIEF: o += heights(H, tot, s, z, lo, zg, zt, rs)
    else: o.append(text(7, 104.5, "De cada tee", 4.6, INK, 500, font="Spectral"))
    # every tee: card, height of the green and the hazards in reach
    y = 115. if not RELIEF else 151.4 if rs else 139.
    o.append(f'<path d="M7 {y - 3.6}H101" stroke="#d8d4c0" stroke-width=".15"/>')
    for t, x in [("jardas", 33)] + ([("green", 45)] if RELIEF else []) + ([("joga como*", 58)] if three and RELIEF else []): o.append(text(x, y, t, 2.2, GREY, a="middle"))
    for z, x in zip(hz, hx): o.append(f'<circle cx="{x}" cy="{y - .8}" r="1.5" fill="{INK}"/>' + text(x, y, z["letter"], 2.2, "#fff", 700, "middle"))
    for i, c in enumerate(TEES):
        yy = y + 4.4 + i * 4.1; o.append(f'<circle cx="8.3" cy="{yy - .95:.2f}" r="1.2" fill="{COLOR[c]}" stroke="{INK}" stroke-width=".18"/>' + text(11, yy, c, 2.6, INK, 500))
        if c not in H.tees: o.append(text(33, yy, H.card["yards"][TEES[c]] or "—", 2.9, INK, 700, "middle")); continue
        p, seen, card = H.tees[c]; L = [p] + H.line[1:]; d = card or sum(H.yd(a, b) for a, b in zip(L, L[1:])); e = zg - H.alt(*p, 2)
        seen = seen and not (three and card and abs(H.yd(p, H.mid) - card) > 15)   # card and photo disagree: do not derive numbers
        o.append(text(33, yy, card or f"~{d:.0f}", 2.9, INK, 700, "middle") + (text(45, yy, signed(e) if seen else "—", 2.6, GREY, a="middle") if RELIEF else ""))
        if three and RELIEF: o.append(text(58, yy, like(d, e) if seen else "—", 2.9, INK, 700, "middle"))
        mine = {} if three and c not in BOOKS and not seen else {w["src"]: w["tee"] for w in H.hazards(c)}
        for w, x in zip(hz, hx):
            a, b = mine.get(w["src"], (0, 0)); o.append(text(x, yy, "—" if not b else f"{a:.0f}–{b:.0f}" if b - a > 8 else f"{(a + b) / 2:.0f}", 2.6, INK, 500, "middle"))
    if RELIEF: o.append(text(7, 172.6, "* conta de bolso: 1 jd a mais para cada jarda de subida, a menos na descida", 2, GREY))
    o.append(text(7, 175.4, "Rascunho, não conferido no campo. " + CLUB["sources"], 1.9, GREY))
    arrow = lambda i, c: f'<marker id="{i}{H.n}" viewBox="0 0 6 6" refX="4.5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 .6L5.4 3L0 5.4Z" fill="{c}"/></marker>'
    defs = f'''<defs>{arrow("ar", INK)}{arrow("ao", ORANGE)}<filter id="blg{H.n}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
    <mask id="fadeg{H.n}"><rect x="8" y="17" width="{PW - 16}" height="71" rx="8" fill="#fff" filter="url(#blg{H.n})"/></mask></defs>'''
    H.note = f"{tot:.0f}/{H.card['yards'][TEES[H.tee]]} jd 1:{H.scale} tee-green {zg - zt:+.0f} m, green {H.fall[0]} p/ {H.fall[1]} | " + " ".join(f"{z['letter'] or '.'}{z['kind'][0]}{z['tee'][0]:.0f}-{z['tee'][1]:.0f}" for z in H.haz)
    return f'<svg viewBox="0 0 {PW} {PH}">{defs}{"".join(o)}</svg>'


def head():
    """Fonts and page size, for every page that Chrome prints."""
    faces = ("Inter", "100 900", "Inter.ttf"), ("Spectral", 400, "Spectral-Regular.ttf"), ("Spectral", 500, "Spectral-Medium.ttf"), ("Spectral", "400;font-style:italic", "Spectral-Italic.ttf")
    css = "".join(f"@font-face{{font-family:{n};font-weight:{w};src:url({(FONTS / f).as_uri()})}}" for n, w, f in faces)
    return f"<meta charset=utf-8><style>{css}@page{{size:{PW}mm {PH}mm;margin:0}}body{{margin:0;font-feature-settings:'tnum'}}svg{{width:{PW}mm;height:{PH}mm;display:block;break-after:page}}.s{{display:flex;background:#8c8f86;padding:8mm;gap:.6mm;width:max-content}}</style>"


def main(holes, tee=BASE):
    from playwright.sync_api import sync_playwright
    import conferir, fitz
    conferir.stop()
    style = head()
    tmp = HERE / "_pagina.html"; down = Path.home() / "Downloads"; name = BOOK + ("" if tee == BASE else f"-{tee}"); shots = down / name; shots.mkdir(exist_ok=True); pages = []
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome"); pg = br.new_page(device_scale_factor=3, viewport={"width": 900, "height": 740}); pg.set_default_timeout(300000)
        for h in holes:
            H = Hole(h, tee); assert abs(H.total() - H.card["yards"][TEES[tee]]) < 40, f"buraco {h}: comprimento longe do cartao"
            a, b = page_hole(H), page_green(H); pages += [a, b]; print(h, H.note, flush=True)
            tmp.write_text(style + f"<div class=s>{a}{b}</div>", "utf-8"); pg.goto(tmp.as_uri()); pg.evaluate("document.fonts.ready"); pg.locator(".s").screenshot(path=shots / f"buraco-{h:02}.png")
        if len(holes) == 18:   # 40 pages, so it can be folded and stapled
            import capa
            extra = [capa.cover(tee), capa.guide(tee), capa.course_map(), capa.back()]; pages = extra[:3] + pages + extra[3:]
            for n, pair in (("capa", (extra[3], extra[0])), ("como-ler", extra[1:3])): tmp.write_text(style + f"<div class=s>{''.join(pair)}</div>", "utf-8"); pg.goto(tmp.as_uri()); pg.evaluate("document.fonts.ready"); pg.locator(".s").screenshot(path=shots / f"{n}.png")
        book = fitz.open()
        for i in range(0, len(pages), 2):
            tmp.write_text(style + "".join(pages[i:i + 2]), "utf-8"); pg.goto(tmp.as_uri()); pg.evaluate("document.fonts.ready"); book.insert_pdf(fitz.open(stream=pg.pdf(prefer_css_page_size=True, print_background=True)))
        out = down / (f"{name}.pdf" if len(holes) == 18 else f"{name}-teste.pdf"); save = lambda f: book.save(f, garbage=4, deflate=True, use_objstms=1)
        try: save(out)
        except Exception: out = out.with_stem(out.stem + "-novo"); save(out)   # the old one is open in a reader, which locks it on Windows
        br.close()
    assert len(book) == len(pages), "pagina transbordou"
    tmp.unlink(); print(out)


if __name__ == "__main__": main([int(a) for a in sys.argv[1:] if a.isdigit()] or list(range(1, 19)), next((a for a in sys.argv[1:] if a in TEES), BASE))
