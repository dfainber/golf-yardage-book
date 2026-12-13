"""Cover, how-to-read page, course map and back cover of the yardage book."""
import math
import numpy as np
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union
from campo import CAMPO, CARD, CLUB, COLORS, CREEKS, GREENS, MAP_BOX, PH, PHOTO, PW, RELIEF, ROUTE, SAND, TEES, WATER, Hole, ll, poly, smooth, utm
from holes import mix
import pagina as pg
from pagina import COLOR, GREY, INK, ORANGE, PAPER, RED, polyline, rock, svg_path, text

LINES, FAINT = COLORS.get("cover_lines") or mix(INK, PAPER, .2), COLORS.get("cover_faint") or mix(INK, PAPER, .7)
K = .085; CENTRE = PHOTO.width / 2 - PW / K / 2, PHOTO.height / 2 - PH / K / 2   # where the contour lines of the covers start, unless the club says


class Course(Hole):
    """The whole course in plain photo pixels, north up; only the terrain lookup is reused."""
    def __init__(self):
        o, a, b = (np.array(utm(*ll(p))) for p in ((0, 0), (500, 0), (0, 500))); self.aff = o, (a - o) / 500, (b - o) / 500


def lines(x0, y0, x1, y1, P, step, color, width): return pg.contours(Course(), x0, x1, y0, y1, step, 6, P, box(x0, y0, x1, y1), width, color, 5, 60)


def cover(tee):
    k = K; x0, y0 = CLUB.get("cover_origin", CENTRE); P = lambda p: ((p[0] - x0) * k, (p[1] - y0) * k); x1, y1 = x0 + PW / k, y0 + PH / k
    o = [f'<rect width="{PW}" height="{PH}" fill="{INK}"/><g opacity=".75">{lines(x0, y0, x1, y1, P, 2, LINES, .13)}</g>']
    c = PW / 2; t = lambda y, s, size, fill, **kw: text(c, y, s, size, fill, a="middle", font="Spectral", **kw)
    o.append(f'<rect x="0" y="26" width="{PW}" height="82" fill="{INK}" opacity=".88"/>' + pg.emblem(c - 13, 30, 25, PAPER))
    o.append(t(75, CLUB["cover"][0], min(12, 108 / len(CLUB["cover"][0])), ORANGE, extra='letter-spacing="1.1"') + t(85, CLUB["cover"][1], 7, PAPER, extra='font-style="italic"') + f'<path d="M{c - 12} 91.5h24" stroke="{ORANGE}" stroke-width=".3"/>' + t(100, "Yardage Book", 5, PAPER))
    o.append(text(c, 165, f"tee {tee}  ·  18 buracos  ·  par {sum(h['par'] for h in CARD.values())}", 2.8, PAPER, a="middle", extra='letter-spacing=".25"'))
    return f'<svg viewBox="0 0 {PW} {PH}">{"".join(o)}</svg>'


def back():
    k = K; x0, y0 = CLUB.get("back_origin", CENTRE); P = lambda p: ((p[0] - x0) * k, (p[1] - y0) * k); c = PW / 2
    return (f'<svg viewBox="0 0 {PW} {PH}"><rect width="{PW}" height="{PH}" fill="{INK}"/><g opacity=".75">{lines(x0, y0, x0 + PW / k, y0 + PH / k, P, 2, LINES, .13)}</g>'
            f'<rect x="0" y="150" width="{PW}" height="18" fill="{INK}" opacity=".88"/>' + text(c, 157, CLUB["credits"][0], 2.1, PAPER, a="middle")
            + text(c, 161.5, CLUB["credits"][1], 2.1, FAINT, a="middle") + "</svg>")


def guide(tee, screen=False):
    """How to read the book. On the phone there is no page "beside", no scale and nothing to print: those lines tell how to move around instead."""
    side = lambda paper, phone: phone if screen else paper
    o = [f'<rect width="{PW}" height="{PH}" fill="{PAPER}"/>', text(7, 16, "Como ler", 8, INK, 400, font="Spectral")]; y = 28; dark, accent = COLORS["names"]
    tag = lambda x, y, a, b, f=PAPER: f'<rect x="{x}" y="{y - 3.8}" width="7.6" height="7.6" rx="1" fill="{f}" stroke="{INK}" stroke-width=".14"/><path d="M{x + .9} {y}h5.8" stroke="{INK}" stroke-width=".14"/>' + text(x + 3.8, y - .85, a, 2.8, INK, 700, "middle") + text(x + 3.8, y + 2.85, b, 2.8, RED, 700, "middle")
    dot = lambda x, y, s: f'<circle cx="{x}" cy="{y}" r="1.65" fill="{INK}"/>' + text(x, y + .88, s, 2.4, "#fff", 700, "middle")
    arrow = f'<path d="M9 {{0}}h6" stroke="{INK}" stroke-width=".3"/><path d="M15.6 {{0}}l-1.8 -1v2z" fill="{INK}"/>'
    rows = [(tag(8, 0, "201", "262"), f"{dark}: do tee {tee} até ali.", f"{accent}: dali até o meio do green."),
            (tag(8, 0, "196", "248", "#e2f0f3"), "Etiqueta azulada é água.", "Duas etiquetas: onde começa e onde termina."),
            (f'<rect x="6" y="-2.3" width="12" height="4.6" rx="1" fill="{PAPER}" stroke="{INK}" stroke-width=".14"/>' + text(12, 1, "83–69", 2.8, RED, 700, "middle"), "Obstáculo da chegada: quanto falta", "do começo e do fim dele até o meio do green."),
            (dot(12, 0, "A"), "Obstáculo ao alcance da saída, por ordem.", side("Na tabela da direita, a distância de cada tee.", "Na página do green, embaixo: a distância de cada tee.")),
            (f'<circle cx="12" cy="0" r="2.75" fill="{PAPER}" stroke="{ORANGE}" stroke-width=".35"/>' + text(12, .92, "150", 2.6, RED, 700, "middle"), "Faltam 150 jardas para o meio do green.", side("Na página ao lado, quanto isso joga com o desnível.", "Na página do green: quanto isso joga com o desnível.")),
            (arrow.format(0), "Para onde a bola cai no green.", "Seta mais longa, queda mais forte."),
            (rock(9.2, 0) + f'<circle cx="15" cy="0" r="1.3" fill="{PAPER}" stroke="{ORANGE}" stroke-width=".4"/><circle cx="15" cy="0" r=".4" fill="{ORANGE}"/>', "Pedra e drop area.", f"{dark}: do tee até ali. {accent}: até o meio do green.")]
    if not RELIEF: del rows[5]; rows[4] = (*rows[4][:2], f"{accent}, sobre a linha de jogo.")
    for icon, a, b in rows: o.append(f'<g transform="translate(0 {y})">{icon}</g>' + text(25, y - .5, a, 2.9, INK, 600) + text(25, y + 3.6, b, 2.7, GREY)); y += 15.4
    o.append(f'<path d="M7 {y - 3}H101" stroke="#d8d4c0" stroke-width=".15"/>')
    for s in ("Seta no alto do mapa: quantos metros o green está abaixo ou acima do tee.", "Desnível: regra de bolso de 1 jarda a mais para cada jarda de subida.", side("Green em escala 1:480 e página até 10,8 × 17,8 cm: limites da regra 4.3a.", "Para ver o green, toque em ↓ Green ou deslize o dedo para cima."),
              "As quedas do green são a forma geral, medida de avião; não leem o putt fino.", side("Imprima em tamanho real, sem ajustar à página.", "Para mudar de buraco, deslize para o lado ou toque no nome dele, embaixo.")):
        if not RELIEF and s.startswith(("Seta", "Desnível", "As quedas")): continue
        o.append(text(7, y + 3, s, 2.6, INK)); y += 5
    return f'<svg viewBox="0 0 {PW} {PH}">{"".join(o)}</svg>'


def on_map():
    """Scale of the map page and where the corner of MAP_BOX falls, in mm: also used by tela.py to know which hole was touched."""
    x0, y0, x1, y1 = MAP_BOX; k = min(97 / (x1 - x0), 138 / (y1 - y0)); return k, (PW - (x1 - x0) * k) / 2, 37


def course_map():
    x0, y0, x1, y1 = MAP_BOX; k, ox, oy = on_map(); P = lambda p: (ox + (p[0] - x0) * k, oy + (p[1] - y0) * k)
    wet = unary_union(WATER + CREEKS).intersection(box(x0, y0, x1, y1)); play = unary_union([r.buffer(62) for r in ROUTE.values()] + [g.buffer(45) for g in GREENS.values()]).buffer(25).buffer(-25)
    o = [f'<rect width="{PW}" height="{PH}" fill="{PAPER}"/>', text(7, 16, "O campo", 8, INK, 400, font="Spectral"), f'<g opacity=".55">{lines(x0, y0, x1, y1, P, 5, "#b9c3a6", .1)}</g>']
    o.append(f'<path d="{svg_path(play, P)}" fill="#dfe7cc"/>' + "".join(f'<path d="{svg_path(poly(p), P)}" fill="#b4cf95"/>' for p in CAMPO["fairways"].values()))
    for p in CAMPO["paths"]: o.append(f'<path d="{polyline(smooth(p, 3, False), P)}" fill="none" stroke="#d9cbb0" stroke-width=".3"/>')
    o.append(f'<path d="{svg_path(wet, P)}" fill="#bcd8e0" stroke="#3f7488" stroke-width=".12"/>' + "".join(f'<path d="{svg_path(s, P)}" fill="#f3dfae" stroke="#a8843f" stroke-width=".07"/>' for s in SAND) + "".join(f'<path d="{svg_path(g, P)}" fill="#6fae62" stroke="#1f5a3a" stroke-width=".15"/>' for g in GREENS.values()))
    for r in ROUTE.values(): o.append(f'<path d="{polyline(r.coords, P)}" fill="none" stroke="{INK}" stroke-width=".18" stroke-dasharray=".9 .6"/>')
    for h, r in ROUTE.items():
        x, y = P(r.interpolate(.0).coords[0]); o.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="2.1" fill="{INK}"/>' + text(x, y + .95, h, 2.6, PAPER, 700, "middle"))
        x, y = P(r.coords[-1]); o.append(f'<path d="M{x:.2f} {y:.2f}v-3.2" stroke="{INK}" stroke-width=".2"/><path d="M{x:.2f} {y - 3.2:.2f}l1.9 .65-1.9 .65z" fill="{ORANGE}"/>')
    for name, p in CAMPO["places"].items():
        if name == "_": continue
        x, y = P(p[-2:]); (tx, ty) = P(p[:2])
        if len(p) == 4: o.append(f'<path d="M{x + 1:.2f} {y + 1:.2f}L{tx:.2f} {ty:.2f}" stroke="{ORANGE}" stroke-width=".35"/><circle cx="{tx:.2f}" cy="{ty:.2f}" r=".6" fill="{ORANGE}" stroke="{PAPER}" stroke-width=".2"/>')
        roof = f"M{x - 2.1:.2f} {y:.2f}L{x:.2f} {y - 1.7:.2f}L{x + 2.1:.2f} {y:.2f}Z"; posts = f"M{x - 1.5:.2f} {y:.2f}h3v1.7h-3z" if name == "clubhouse" else f"M{x - 1.5:.2f} {y:.2f}h.45v1.7h-.45zM{x + 1.05:.2f} {y:.2f}h.45v1.7h-.45z"
        o.append(f'<path d="{roof}{posts}" fill="{ORANGE}" stroke="{PAPER}" stroke-width=".5" paint-order="stroke"/>' + text(x, y - 2.5 if len(p) == 4 else y + 4.1, name, 2.3, INK, 700, "middle", halo=True))
    tot = {c: sum(CARD[h]["yards"][k_] or 0 for h in CARD) for c, k_ in TEES.items()}; tot.update(CLUB.get("totals", {}))   # totals read from the card where some holes were not
    for i, c in enumerate(TEES): x = 8.3 + i * 24; o.append(f'<circle cx="{x}" cy="170.6" r="1.25" fill="{COLOR[c]}" stroke="{INK}" stroke-width=".18"/>' + text(x + 2.4, 171.6, f"{tot[c]:,}".replace(",", "."), 2.9, INK, 600) + text(x + 11.5, 171.6, c, 2.2, GREY))
    o.append(f'<g transform="translate(98 14)"><path d="M0 -4L1.2 0H-1.2Z" fill="{INK}"/><path d="M0 4L1.2 0H-1.2Z" fill="{PAPER}" stroke="{INK}" stroke-width=".15"/></g>' + text(98, 8.6, "N", 2.2, INK, 600, "middle"))
    return f'<svg viewBox="0 0 {PW} {PH}">{"".join(o)}</svg>'
