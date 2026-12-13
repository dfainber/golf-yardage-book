"""Hole maps for the phone: python app.py -> courses/<course>/map.json and web/public/mapa/NN.webp."""
import io, json
from campo import BOOKS, CLUB, COURSE, HERE, PH, PW, TEES, YPX, Hole, ll
from pagina import page_hole
from PIL import Image, ImageEnhance

TOP, BOTTOM = 20, 14                          # mm of the page that only hold the header and the footer
SUN = {"#e6ead6": "#cfdcae", "#dbe4c6": "#bcd394", "#c5d9a6": "#8fc65a", "#d3dfba": "#b3cf86", "#b5cf98": "#86b85e", "#8fc07c": "#4fae4f", "#f7e8c0": "#fff0b8", "#bcd8e0": "#7fc0dc", "#8aa688": "#5f8f63"}   # stronger than the book, to be read in the sun
OUT = HERE / "../web/public/mapa"


def geometry(H):
    P = lambda p: ((p[0] - H.u0) * H.k, (H.v1 - p[1]) * H.k - TOP); r = lambda p: [round(c, 2) for c in P(p)]
    lat0, lon0 = ll(H.inv((0, 0))); geo = lambda q: (lambda a: (a[0] - lat0, a[1] - lon0))(ll(H.inv(q)))
    (a, b), (c, d) = geo((400, 0)), geo((0, 400)); det = a * d - b * c; du, dv = (P((400, 0))[i] - P((0, 0))[i] for i in (0, 1)), (P((0, 400))[i] - P((0, 0))[i] for i in (0, 1))
    (ux, uy), (vx, vy) = du, dv; x0, y0 = P((0, 0))
    m = [(ux * d - vx * b) / det, (vx * a - ux * c) / det, x0, (uy * d - vy * b) / det, (vy * a - uy * c) / det, y0]
    for q in (H.mid, (H.u0, H.v0), (H.u1, H.v1)):                # the flat approximation must hold over the whole drawing
        la, lo = geo(q); x, y = P(q); assert abs(m[0] * la + m[1] * lo + m[2] - x) < .1 and abs(m[3] * la + m[4] * lo + m[5] - y) < .1, H.n
    src = {}                                                     # what is in play from any tee that has a book
    for t in BOOKS: src.update({z["src"]: z["kind"] for z in H.hazards(t)})
    ponds = H.water + H.creeks; from campo import SAND; box = H.frame; hz = []
    for (kind, i), _ in sorted(src.items()):
        s = (H.turn(SAND[i]) if kind == "sand" else ponds[i]).simplify(.8).intersection(box)
        s = max(getattr(s, "geoms", [s]), key=lambda g: g.area); hz.append(dict(kind=kind, pts=[r(p) for p in s.exterior.coords[:-1]]))
        if s.interiors: hz[-1]["island"] = [r(p) for p in s.interiors[0].coords[:-1]]
    return dict(yd=round(YPX / H.k, 5), origin=[lat0, lon0], affine=m, tees={TEES[c]: r(t[0]) for c, t in H.tees.items()}, line=[r(p) for p in H.line[1:]],
                green=[r(p) for p in H.green.simplify(.3).exterior.coords[:-1]], hazards=hz)


def main():
    from playwright.sync_api import sync_playwright
    OUT.mkdir(parents=True, exist_ok=True); holes = []; h = PH - TOP - BOTTOM
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome"); pg = br.new_page(device_scale_factor=3, viewport=dict(width=432, height=round(432 * h / PW))); pg.set_default_timeout(120000)
        for n in range(1, 19):
            H = Hole(n); holes.append(geometry(H)); body, defs = page_hole(H, ground=True)
            for a, b in SUN.items(): body = body.replace(a, b)
            pg.set_content(f'<style>body{{margin:0}}svg{{display:block;width:100vw}}</style><svg viewBox="0 {TOP} {PW} {h}"><defs>{defs}</defs>{body}</svg>')
            im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB"); im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.15)).enhance(1.08); im.save(OUT / f"{n:02}.webp", quality=74, method=6); print(n, im.size, (OUT / f"{n:02}.webp").stat().st_size // 1024, "kB", len(holes[-1]["hazards"]), flush=True)
        br.close()
    (OUT / "course.txt").write_text(CLUB["id"], "utf-8")   # web/vite.config.ts stops if these pictures are of another course
    (COURSE / "map.json").write_text(json.dumps(dict(width=PW, height=round(h, 2), holes=holes), separators=(",", ":")), "utf-8")


if __name__ == "__main__": main()
