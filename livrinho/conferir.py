"""Checks a course before anything is drawn: python conferir.py. ERRO stops the book; PERGUNTE goes to someone who plays there.

In the order the data is made: club.json, card.json, then lines.json and trace.json, so it already helps with half the files missing.
"""
import math, sys
from itertools import combinations
from holes import CLUB, COURSE, SHADES, mix, read, rgb

NEAR = 25            # yards between the tracing and the card; the worst hole of the first course was 21


def contrast(a, b):
    """WCAG contrast ratio, from 1 to 21."""
    def light(c): return sum(w * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for w, v in zip((.2126, .7152, .0722), (x / 255 for x in rgb(c))))
    hi, lo = sorted((light(a), light(b)), reverse=True); return (hi + .05) / (lo + .05)


def colors(c=CLUB["colors"]):
    """The two colours of any club, as long as they can be read."""
    if lost := [k for k in (*SHADES, "names") if k not in c]: yield "ERRO", f"cores: falta {', '.join(lost)} em club.json"; return
    for a, b, least, what in (("dark", "paper", 7, "texto sobre o papel"), ("accent", "dark", 3, "título da capa e ícone"), ("small", "paper", 3.8, "números pequenos"), ("accent", "#000000", 4.5, "botões")):
        got = contrast(c[a], c.get(b, b))
        if got >= least: continue
        tip = next((mix(c["accent"], "#000000", t / 20) for t in range(20) if contrast(mix(c["accent"], "#000000", t / 20), c["paper"]) >= 4.5), "") if a == "small" else ""
        yield "ERRO", f"cores: {a} {c[a]} sobre {b} {c.get(b, b)} não dá leitura em {what} (contraste {got:.1f}, mínimo {least})" + (f"; use {tip}" if tip else "")


def card(d=None):
    d = d or read("card.json"); H = d["holes"]; tees = [(n, t["key"]) for n, t in CLUB["tees"].items()]
    if [h["n"] for h in H] != list(range(1, 19)): yield "ERRO", "cartão: precisa dos buracos 1 a 18, em ordem"; return
    if sorted(h["si"] for h in H) != list(range(1, 19)): yield "ERRO", "cartão: o índice tem de ir de 1 a 18 sem repetir"
    if sum(h["par"] for h in H) != d["par"]: yield "ERRO", f"cartão: os pares somam {sum(h['par'] for h in H)}, o total diz {d['par']}"
    if len(tees) > 4: yield "ERRO", f"cartão: cabem 4 tees na página, há {len(tees)}"
    for name, key in tees:
        t, y = d["tees"][key], [h["yards"][key] for h in H]
        if not (55 <= t["slope"] <= 155 and 55 <= t["rating"] <= 85): yield "ERRO", f"cartão: slope {t['slope']} ou rating {t['rating']} do {name} fora do possível"
        for part, label, total in ((y[:9], "ida", t.get("out")), (y[9:], "volta", t.get("in")), (y, "total", t.get("total"))):
            if None in part: yield "PERGUNTE", f"cartão: falta jarda do {name} na {label}" if label != "total" else f"cartão: total do {name} não pôde ser conferido"
            elif total and sum(part) != total: yield "ERRO", f"cartão: {label} do {name} soma {sum(part)}, o cartão diz {total}"
    for (a, ka), (b, kb) in zip(tees, tees[1:]):
        if bad := [h["n"] for h in H if h["yards"][ka] and h["yards"][kb] and h["yards"][ka] < h["yards"][kb]]: yield "PERGUNTE", f"cartão: {b} mais longo que {a} no buraco {bad}; confira a leitura"


def swaps(length, want):
    """Pairs of holes whose greens could be exchanged and still agree with the card."""
    return [(a, b) for a, b in combinations(want, 2) if abs(length(a, b) - want[a]) <= NEAR and abs(length(b, a) - want[b]) <= NEAR]


def covered(place, name, marks):
    """Greens and tees under the picture or the name of a building, on the two maps of the whole course."""
    from shapely.geometry import box
    from campo import MAP_BOX, PW
    x, y = place[-2:]; x0, y0, x1, y1 = MAP_BOX; far = len(place) == 4; out = set()
    for k, wide, high, font in ((min(97 / (x1 - x0), 138 / (y1 - y0)), 2.1, 1.7, 2.3), (100 / (x1 - x0 + 60), 2.4, 2, 3.5)):   # capa.course_map, mapa.main
        half = len(name) * font * .28; label = (y - (high + .8 + font) / k, y - high / k) if far else (y + high / k, y + (high + .9 + font) / k)
        mine = box(x - wide / k, y - high / k, x + wide / k, y + high / k).union(box(x - half / k, label[0], x + half / k, label[1]))
        out |= {what for what, g in marks.items() if g.intersects(mine)}
    return sorted(out)


def tracing():
    from shapely.geometry import Point
    from campo import BASE, CAMPO, CARD, GREENS, PHOTO, PX, RELIEF, ROUTE, TEES, WATER, V, yd
    tees = CAMPO["tees"]; mid = {h: g.centroid.coords[0] for h, g in GREENS.items()}; inside = lambda p: 0 <= p[0] < PHOTO.width and 0 <= p[1] < PHOTO.height
    def length(h, green, name=BASE):
        l = [tees[str(h)][name], *V.get(h, []), mid[green]]
        if name != BASE: l = [l[0], *[p for p in l[1:-1] if yd(p, l[-1]) < yd(l[0], l[-1])], l[-1]]   # a forward tee may be past the bend
        return sum(yd(a, b) for a, b in zip(l, l[1:]))
    want = {h: c["yards"][TEES[BASE]] for h, c in CARD.items()}
    for h in want:
        if abs(d := length(h, h) - want[h]) > NEAR: yield "ERRO", f"buraco {h}: medido {d:+.0f} jardas do cartão no {BASE}; green trocado, tee errado ou falta uma curva"
        for name, p in tees[str(h)].items():
            if not inside(p): yield "ERRO", f"buraco {h}: tee {name} fora da foto"
            if name != BASE and (y := CARD[h]["yards"][TEES[name]]) and abs(d := length(h, h, name) - y) > NEAR: yield "PERGUNTE", f"buraco {h}: tee {name} medido {d:+.0f} jardas do cartão"
        if gone := [n for n in TEES if n not in tees[str(h)]]: yield "PERGUNTE", f"buraco {h}: onde fica o tee {' e o '.join(gone)}? Sai calculado pelo cartão, tracejado"
        g = GREENS[h]; m2 = g.area * PX ** 2
        if not 150 <= m2 <= 1500: yield "PERGUNTE", f"buraco {h}: green de {m2:.0f} m², confira o contorno"
        if any(w.contains(Point(mid[h])) for w in WATER): yield "ERRO", f"buraco {h}: green dentro da água"
    for a, b in combinations(GREENS, 2):
        if GREENS[a].intersects(GREENS[b]): yield "PERGUNTE", f"os greens do {a} e do {b} se tocam: é um green duplo?"
    for a, b in swaps(length, want): yield "PERGUNTE", f"o green do {a} e o do {b} estão certos? Trocados, o cartão também bateria"
    marks = {f"green do {h}": g for h, g in GREENS.items()} | {f"tee do {h}": Point(r.coords[0]).buffer(9) for h, r in ROUTE.items()}
    for name, p in CAMPO["places"].items():
        if name != "_" and (hit := covered(p, name, marks)): yield "ERRO", f"{name} cobre {', '.join(hit)}; ponha mais dois números em places: onde desenhar o ícone"
    if not RELIEF: yield "AVISO", "sem relief.npz: o livro sai sem quedas, curvas e desnível"


def found():
    yield from colors(); yield from card()
    if gone := [f for f in ("photo.png", "photo.json", "lines.json", "trace.json") if not (COURSE / f).exists()]: yield "AVISO", f"ainda sem {', '.join(gone)}: traçado não conferido"
    else: yield from tracing()


def stop():
    """Called by pagina.py before it draws."""
    if bad := [t for k, t in found() if k == "ERRO"]: sys.exit("\n".join(["Nao desenhei. Rode conferir.py. Erros:", *bad]))


def check():
    """The mistakes it has to catch, some of them made on the first course."""
    ok = dict(dark="#0f3d2e", accent="#f07f1e", small="#c9560a", paper="#fdf9ea", names=["a", "b"]); assert not list(colors(ok)) and contrast("#000000", "#ffffff") == 21
    assert not list(colors(dict(dark="#0b2545", accent="#d4a017", small="#8a6508", paper="#fdf9ea", names=["a", "b"])))                   # navy and gold
    assert "use #" in "".join(t for _, t in colors(ok | dict(small="#ffd43b"))) and list(colors(ok | dict(accent="#123456")))
    import copy; d = read("card.json"); bad = copy.deepcopy(d); bad["holes"][0]["yards"][CLUB["tees"][CLUB["books"][0]]["key"]] += 10; assert any(k == "ERRO" for k, _ in card(bad))
    bad = copy.deepcopy(d); bad["holes"][0]["si"] = bad["holes"][1]["si"]; assert any("índice" in t for _, t in card(bad))
    far = {1: {1: 400, 2: 300}, 2: {1: 410, 2: 390}}; assert swaps(lambda a, b: far[a][b], {1: 400, 2: 390}) == [] and swaps(lambda a, b: 395, {1: 400, 2: 390}) == [(1, 2)]


if __name__ == "__main__":
    check(); all_ = list(found())
    for kind in ("ERRO", "PERGUNTE", "AVISO"):
        for k, t in all_:
            if k == kind: print(f"{k:9}{t}")
    n = sum(k == "ERRO" for k, _ in all_); print(f"\n{CLUB['name']}: {n} erros, {sum(k == 'PERGUNTE' for k, _ in all_)} perguntas"); sys.exit(bool(n))
