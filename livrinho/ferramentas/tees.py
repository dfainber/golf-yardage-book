"""Reads the tees marked on the course (the text sent from #/tees in the GPS app) and compares them with trace.json.

`python tees.py marcas.txt` only shows the comparison.
`python tees.py marcas.txt --gravar 12:azul 17:azul` writes those tees; `--gravar tudo` writes all of them.
Then: conferir.py, pagina.py, grafica.py, app.py, mapa.py and the two deploys.
"""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import math, re
from statistics import median
from holes import CLUB, COURSE, Z, ll, read, t, yd

LINE = re.compile(r"\b(\d{1,2}) (\w+) (-?\d+\.\d+) (-?\d+\.\d+) (\d+) (\d{4}-\d\d-\d\d)")


def px(lat: float, lon: float) -> tuple[float, float]:
    """Inverse of holes.ll."""
    return (lon + 180) / 360 * Z - t["x0"], (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * Z - t["y0"]


def parse(text: str) -> dict[tuple[int, str], tuple[tuple[float, float], int]]:
    out = {(int(h), c): (px(float(la), float(lo)), int(acc)) for h, c, la, lo, acc, _ in LINE.findall(text)}
    if bad := [k for k in out if k[0] not in range(1, 19) or k[1] not in CLUB["tees"]]: sys.exit(f"nao conheco: {bad}")
    return out


def write(source: str, hole: int, tee: str, p: tuple[float, float]) -> str:
    """Changes two numbers and leaves the rest of the file as it is."""
    new, n = re.subn(rf'("tees": \{{.*?\n  "{hole}": \{{[^}}]*?"{tee}": )\[[^\]]*\]', rf"\g<1>[{p[0]:.1f},{p[1]:.1f}]", source, count=1, flags=re.S)
    if n != 1: sys.exit(f"buraco {hole}, {tee}: nao esta em trace.json; ponha a mao: [{p[0]:.1f},{p[1]:.1f}]")
    return new


def main() -> None:
    got = parse(Path(sys.argv[1]).read_text("utf-8")); old = read("trace.json")["tees"]
    if not got: sys.exit("nenhuma marca no texto")
    from campo import Hole                           # slow, and only for the length of the hole
    print("buraco tee       andou  precisao  no mapa  medido  cartao"); east, north = [], []
    for (h, c), (p, acc) in sorted(got.items()):
        H = Hole(h); was = old[str(h)].get(c); card = H.card["yards"][CLUB["tees"][c]["key"]]
        size = lambda q: (lambda l: sum(H.yd(a, b) for a, b in zip(l, l[1:])))([H.to(q)] + H.line[1:])
        moved = yd(was, p) if was else math.nan; limit = max(acc / .9144, 5)   # under this the phone cannot tell
        if was: east.append(p[0] - was[0]); north.append(p[1] - was[1])
        print(f"{h:>6} {c:9}{moved:6.0f}{acc / .9144:8.0f}{size(was) if was else math.nan:10.0f}{size(p):8.0f}{card or 0:8}  {'' if moved <= limit else 'CONFERIR' if moved > 30 else 'mudou'}")
    if len(east) > 5: print(f"desvio comum a todos: {yd((0, 0), (median(east), median(north))):.0f} jardas (acima de 3, a foto e o GPS nao batem: nao gravar sem olhar)")
    if "--gravar" in sys.argv:
        want = sys.argv[sys.argv.index("--gravar") + 1:]; keys = list(got) if want == ["tudo"] else [(int(a), b) for a, b in (w.split(":") for w in want)]
        if lost := [k for k in keys if k not in got]: sys.exit(f"nao esta no texto: {lost}")
        f = COURSE / "trace.json"; s = f.read_text("utf-8")
        for k in keys: s = write(s, *k, got[k][0])
        f.write_text(s, "utf-8", newline="\n"); print(len(keys), "tees gravados em", f)


def check() -> None:
    p = (1541.4, 2190.3); q = px(*ll(p)); assert math.dist(p, q) < 1e-3
    assert parse("Tees x\n[14/12 10:00] 12 azul -22.923289 -46.905208 4 2026-12-14")[12, "azul"][1] == 4
    s = (COURSE / "trace.json").read_text("utf-8"); import json; a, b = json.loads(s), json.loads(write(s, 12, "azul", (1.04, 2))); assert b["tees"]["12"].pop("azul") == [1.0, 2.0] and a["tees"]["12"].pop("azul") and a == b


if __name__ == "__main__": check(); main()
