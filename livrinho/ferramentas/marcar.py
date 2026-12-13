"""Page where someone who plays the course clicks on the photo to place tees and rocks. Writes Downloads/<course>-marcar.html.

The page gives back text such as `1 azul 1545.2,2201.7` in z18 pixels, the unit of trace.json.
`python marcar.py "10:Falta o azul" "11:Tem pedra?"` writes Downloads/<course>-falta.html with only those holes and questions;
there everything already known can be erased or moved, and the text it gives back is the complete state of those holes.
"""
import sys; from pathlib import Path; BASE = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(BASE))
import base64, io, json, time
from PIL import Image
from campo import CARD, CLUB, PHOTO, TEES, YPX, Hole


def panel(H, v0, v1, u0, u1, k):
    """Photo turned so that the hole is played from left to right; m maps panel pixels to z18 pixels."""
    o, a, b = H.inv((u0, v0)), H.inv((u0, v0 + 1 / k)), H.inv((u0 + 1 / k, v0))
    m = (a[0] - o[0], b[0] - o[0], o[0], a[1] - o[1], b[1] - o[1], o[1]); w, h = int((v1 - v0) * k), int((u1 - u0) * k)
    im = PHOTO.transform((w, h), Image.AFFINE, m, Image.BICUBIC).point(lambda v: min(255, int(v * 1.3))); f = io.BytesIO(); im.save(f, "JPEG", quality=84)
    return dict(w=w, h=h, m=m, src="data:image/jpeg;base64," + base64.b64encode(f.getvalue()).decode())


ask = {int(a.split(":", 1)[0]): a.split(":", 1)[1] for a in sys.argv[1:]}; holes, known = [], []
for n in ask or range(1, 19):
    H = Hole(n); t = [p for p, _, _ in H.tees.values()]; us, vs = [p[0] for p in t], [p[1] for p in t]
    L = [p[0] for p in H.line] + us; v0, v1 = min(vs) - 30, H.mid[1] + 45; pad = 55 if ask else 28; a, b = min(vs) - pad, max(vs) + pad; c, d = min(us) - 60, max(us) + 60
    holes.append(dict(n=n, ask=ask.get(n, ""), rocks=[H.inv(p) for p in H.rocks], par=H.par, card={c_: CARD[n]["yards"][k] for c_, k in TEES.items()}, line=[H.inv(p) for p in H.line[1:]],
                      drops=[H.inv(p) for p in H.drops], tees={c_: dict(p=H.inv(p), seen=seen) for c_, (p, seen, _) in H.tees.items()},
                      views=[panel(H, a, b, c, d, min(5, 1400 / (b - a))), panel(H, v0, v1, min(L) - 140, max(L) + 140, 1400 / (v1 - v0))]))
    if ask:
        h = holes[-1]; known += [dict(h=n, c=c_, p=t["p"]) for c_, t in h["tees"].items() if t["seen"]] + [dict(h=n, c=c_, p=p) for c_, k in (("pedra", "rocks"), ("drop", "drops")) for p in h[k]]
        h.update(tees={c_: t for c_, t in h["tees"].items() if not t["seen"]}, rocks=[], drops=[])
    print(n, "falta:", [c_ for c_ in TEES if c_ not in H.tees or not H.tees[c_][1]], flush=True)

out = Path.home() / (f"Downloads/{CLUB['id']}-falta.html" if ask else f"Downloads/{CLUB['id']}-marcar.html")
out.write_text((Path(__file__).parent / "marcar.html").read_text("utf-8").replace("/*DATA*/", f"const TEES={json.dumps({n: t['color'] for n, t in CLUB['tees'].items()})}, HOLES={json.dumps(holes)}, YPX={YPX}, KEY='{CLUB["id"]}-{f'falta-{time.time():.0f}' if ask else 'marcas'}', KNOWN={json.dumps(known)};"), "utf-8")
print(out, out.stat().st_size // 10 ** 6, "MB")
