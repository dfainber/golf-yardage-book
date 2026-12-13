"""Print-shop files for a book that opens upward (fold and staples on the top edge).

`python grafica.py` (white tees) or `python grafica.py azul`, after `pagina.py` made that book. Writes to Downloads:
  <book>-grafica-paginas.pdf   40 single pages in reading order, 3 mm bleed, TrimBox set: for a shop that does its own imposition
  <book>-grafica-A3.pdf        10 sheets, front and back, two copies side by side, crop and fold marks: print at 100 %, duplex, flip on the SHORT edge
Trimmed page 105 x 175 mm, a little under the 4.25 x 7 in limit of Clarification 4.3a/1, so a cut 1 mm off is still legal.
"""
import sys
from pathlib import Path
import fitz
from holes import CLUB, COLORS, rgb

MM = 72 / 25.4; W, H, BLEED = 105, 175, 3; INK, PAPER = (tuple(v / 255 for v in rgb(COLORS[k])) for k in ("dark", "paper")); BASE = CLUB["books"][0]
MAP = .965          # maps shrink so the emblem stays 4 mm from the knife; greens keep 1:480
EDGE = 1.2 * MM      # Chrome leaves a dotted hairline where the faded picture meets the page edge


def flat(page, x, y, h, dark):
    """Flat page colour reaching into the bleed; both pages of a side always share it."""
    page.draw_rect(fitz.Rect(x - BLEED, y - BLEED, x + W + BLEED, y + h + BLEED) * MM, color=None, fill=INK if dark else PAPER)


def place(page, src, n, x, y, turn=0):
    """Page n (from 1) centred on its trimmed area, whose top-left corner is x, y in mm."""
    k = MAP if 4 <= n < len(src) and n % 2 == 0 else 1; up, left = (3, 1) if 5 <= n < len(src) and n % 2 else (0, 0)      # green pages move toward the fold, away from the knife
    r = src[n - 1].rect + (EDGE, EDGE + up * MM, -EDGE, -EDGE); w, h = r.width * k / 2, r.height * k / 2; cx, cy = (x + W / 2 - left) * MM, (y + H / 2 - up / 2) * MM
    page.show_pdf_page(fitz.Rect(cx - w, cy - h, cx + w, cy + h), src, n - 1, rotate=turn, clip=r)


def sides(n):
    """(top, bottom) page numbers of each side, from the cover sheet inward. Opened flat, an even page is above the fold."""
    assert n % 4 == 0
    for s in range(n // 4): yield (n - 2 * s, 1 + 2 * s); yield (2 + 2 * s, n - 1 - 2 * s)


def check():
    S = list(sides(40)); assert sorted(p for s in S for p in s) == list(range(1, 41)) and S[0] == (40, 1) and S[-1] == (20, 21)
    for a, b in zip(S[::2], S[1::2]): assert b[0] == a[1] + 1 and a[0] == b[1] + 1      # flipped on the short edge, each page backs the next


def main(tee=BASE):
    check(); down = Path.home() / "Downloads"; name = f"{CLUB['id']}-livrinho" + ("" if tee == BASE else f"-{tee}"); src = fitz.open(down / f"{name}.pdf"); assert len(src) == 40
    one = fitz.open()
    for n in range(1, 41):
        p = one.new_page(width=(W + 2 * BLEED) * MM, height=(H + 2 * BLEED) * MM); flat(p, BLEED, BLEED, H, n in (1, 40)); place(p, src, n, BLEED, BLEED); p.set_trimbox(fitz.Rect(BLEED, BLEED, BLEED + W, BLEED + H) * MM)
    a3 = fitz.open(); SW, SH = 297, 420; gap = 2 * BLEED + 8; x0 = (SW - 2 * W - gap) / 2; y0 = (SH - 2 * H) / 2
    for i, (top, bottom) in enumerate(sides(40)):
        p = a3.new_page(width=SW * MM, height=SH * MM)
        for x in (x0, x0 + W + gap):
            flat(p, x, y0, 2 * H, top == 40); place(p, src, top, x, y0, 180 if top == 40 else 0); place(p, src, bottom, x, y0 + H)   # the back cover reads with the fold up
            for cx in (x, x + W):
                for a, b in ((y0 - BLEED - 5, y0 - BLEED - 1), (y0 + 2 * H + BLEED + 1, y0 + 2 * H + BLEED + 5)): p.draw_line(fitz.Point(cx, a) * MM, fitz.Point(cx, b) * MM, width=.4)
        for a, b in ((x0 - BLEED - 6, x0 - BLEED - 1), (x0 + 2 * W + gap + BLEED + 1, x0 + 2 * W + gap + BLEED + 6)):
            for y in (y0, y0 + 2 * H): p.draw_line(fitz.Point(a, y) * MM, fitz.Point(b, y) * MM, width=.4)
            p.draw_line(fitz.Point(a, y0 + H) * MM, fitz.Point(b, y0 + H) * MM, width=.4, dashes="[2 2]")
        p.insert_text(fitz.Point(x0 + W + 2, 10) * MM, f"folha {i // 2 + 1} {'frente' if i % 2 == 0 else 'verso'}", fontsize=6)
    for doc, what in ((one, "paginas"), (a3, "A3")): out = down / f"{name}-grafica-{what}.pdf"; doc.save(out, garbage=4, deflate=True, use_objstms=1); print(out, len(doc), f"{out.stat().st_size / 1e6:.0f} MB")


if __name__ == "__main__": main(*sys.argv[1:2])
