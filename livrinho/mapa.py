"""The whole course as a menu for the two apps, with a number in the middle of each hole, big enough to read on the phone.

python mapa.py -> courses/<course>/course-map.json, for the GPS: strong colours, to be read in the sun. tela.py asks for draw(BOOK), in the colours of the printed map.
"""
import json
from shapely.geometry import box
from shapely.ops import unary_union
from campo import CAMPO, CLUB, COURSE, CREEKS, GREENS, MAP_BOX, ROUTE, SAND, WATER, poly, smooth
from pagina import INK, ORANGE, PAPER, polyline, svg_path

X0, Y0, X1, Y1 = MAP_BOX; X0 -= 30; Y0 -= 30; X1 += 30; Y1 = CLUB.get("menu_bottom", Y1 + 30)
K = 100 / (X1 - X0); W, H = 100, round((Y1 - Y0) * K, 2); R = 3.9          # a number is 2R wide, some 26 px on a phone
P = lambda p: ((p[0] - X0) * K, (p[1] - Y0) * K)
SUN = dict(ground="#cfdcae", play="#b3cf86", fairway="#8fc65a", path="#e8dcc0", water="#7fc0dc", shore="#0b4f8a", sand="#fff0b8", green="#4fae4f", edge=INK, name="#000", halo="#fff", dash=".35")
BOOK = dict(ground=PAPER, play="#dfe7cc", fairway="#b4cf95", path="#d9cbb0", water="#bcd8e0", shore="#3f7488", sand="#f3dfae", green="#6fae62", edge="#1f5a3a", name=INK, halo=PAPER, dash=".2")   # as in capa.course_map


def spots(fixed):
    """Where along each hole its number goes: as far as possible from the other numbers and from the buildings."""
    at = {h: .5 for h in ROUTE}; xy = lambda h, t: P(ROUTE[h].interpolate(t, normalized=True).coords[0])
    for _ in range(12):
        for h in ROUTE:
            others = [xy(o, t) for o, t in at.items() if o != h] + fixed
            room = lambda t: min(12, min(((a - x) ** 2 + (b - y) ** 2) ** .5 for x, y in others for a, b in [xy(h, t)])) - 4 * abs(t - .5)
            at[h] = max([i / 20 for i in range(4, 17)], key=room)
    return {h: xy(h, t) for h, t in at.items()}


def draw(c):
    frame = box(X0, Y0, X1, Y1); wet = unary_union(WATER + CREEKS).intersection(frame); places = {n: p for n, p in CAMPO["places"].items() if n != "_"}
    play = unary_union([r.buffer(62) for r in ROUTE.values()] + [g.buffer(45) for g in GREENS.values()]).buffer(25).buffer(-25).simplify(2)
    fill = lambda g, color, extra="": f'<path d="{svg_path(g, P)}" fill="{color}"{extra}/>'
    o = [f'<rect width="{W}" height="{H}" fill="{c["ground"]}"/>']
    if c is BOOK:
        import capa; o.append(capa.lines(X0, Y0, X1, Y1, P, 5, "#dcdcc9", .12))
    o += [fill(play, c["play"]), *(fill(poly(p), c["fairway"]) for p in CAMPO["fairways"].values())]
    o += [f'<path d="{polyline(smooth(p, 3, False), P)}" fill="none" stroke="{c["path"]}" stroke-width=".5"/>' for p in CAMPO["paths"]]
    o += [fill(wet.simplify(.6), c["water"], f' stroke="{c["shore"]}" stroke-width=".15"'), *(fill(s.simplify(.5), c["sand"], ' stroke="#a8843f" stroke-width=".1"') for s in SAND), *(fill(g, c["green"], f' stroke="{c["edge"]}" stroke-width=".25"') for g in GREENS.values())]
    for r in ROUTE.values():
        (tx, ty), (gx, gy) = P(r.coords[0]), P(r.coords[-1]); o.append(f'<path d="{polyline(r.coords, P)}" fill="none" stroke="{INK}" stroke-width="{c["dash"]}" stroke-dasharray="1.3 .9"/><circle cx="{tx:.2f}" cy="{ty:.2f}" r=".9" fill="#fff" stroke="{INK}" stroke-width=".35"/>'
            f'<path d="M{gx:.2f} {gy:.2f}v-4" stroke="{INK}" stroke-width=".35"/><path d="M{gx:.2f} {gy - 4:.2f}l2.6 .9-2.6 .9z" fill="{ORANGE}"/>')
    icons = []
    for name, p in places.items():
        x, y = P(p[-2:]); tx, ty = P(p[:2]); house = name == "clubhouse"
        body = f"M{x - 1.7:.2f} {y:.2f}h3.4v2h-3.4z" if house else f"M{x - 1.7:.2f} {y:.2f}h.6v2h-.6zM{x + 1.1:.2f} {y:.2f}h.6v2h-.6z"; icons += [(x, y), (x - 4, y + (4 if len(p) == 2 else -4)), (x + 4, y + (4 if len(p) == 2 else -4))]
        if len(p) == 4: o.append(f'<path d="M{x + 1.4:.2f} {y + 1.2:.2f}L{tx:.2f} {ty:.2f}" stroke="{ORANGE}" stroke-width=".5"/><circle cx="{tx:.2f}" cy="{ty:.2f}" r=".7" fill="{ORANGE}" stroke="#fff" stroke-width=".25"/>')
        o.append(f'<path d="M{x - 2.4:.2f} {y:.2f}L{x:.2f} {y - 2:.2f}L{x + 2.4:.2f} {y:.2f}Z{body}" fill="{ORANGE}" stroke="{PAPER}" stroke-width=".6" paint-order="stroke"/>'
                 f'<text x="{x:.2f}" y="{y - 2.8 if len(p) == 4 else y + 5.4:.2f}" text-anchor="middle" font-size="3.5" font-weight="700" fill="{c["name"]}" stroke="{c["halo"]}" stroke-width=".8" paint-order="stroke">{name}</text>')
    for h, (x, y) in spots(icons).items(): o.append(f'<g data-hole="{h}" role="button" tabindex="0" aria-label="Buraco {h}"><circle cx="{x:.2f}" cy="{y:.2f}" r="{R}"/><text x="{x:.2f}" y="{y + 1.75:.2f}">{h}</text></g>')
    routes = [[[round(c, 1) for c in P(p)] for p in ROUTE[h].coords] for h in range(1, 19)]; photo = json.loads((COURSE / "photo.json").read_text("utf-8"))
    return json.dumps(dict(width=W, height=H, z=photo["z"], x0=photo["x0"] + X0, y0=photo["y0"] + Y0, k=K, routes=routes, svg="".join(o)), separators=(",", ":"))


def main(): out = COURSE / "course-map.json"; out.write_text(draw(SUN), "utf-8"); print(out, out.stat().st_size // 1024, "KB", W, H)


if __name__ == "__main__": main()
