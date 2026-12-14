"""The book as one self-contained page for the screen: python tela.py [azul|amarelo] -> Downloads/<course>-livrinho*-tela.html (after pagina.py)."""
import base64, hashlib, io, json, re, shutil, subprocess, sys
from pathlib import Path
import fitz
from PIL import Image, ImageDraw, ImageFont
import capa, mapa
from campo import BASE, BOOKS, CARD, CLUB, MAP_BOX, PW
from holes import skin
from pagina import BOOK, COLOR, EMBLEM, FONTS, INK, ORANGE, PAPER, HERE, head

source = lambda name: skin((Path(__file__).parent / name).read_text("utf-8"))


def icon(cover, round_cut=False, side=1024) -> Image.Image:
    """The cover in a square: the club's dark colour, the emblem, the name. `round_cut` keeps it inside the circle Android may cut to."""
    w = cover.rect.width; top = cover.search_for(CLUB["cover"][0])[0].y0 - 2 * 72 / 25.4 - w * .34
    q = cover.get_pixmap(clip=fitz.Rect(w * .33, top, w * .67, top + w * .34), dpi=1200); mark = Image.frombytes("RGB", (q.width, q.height), q.samples).convert("L").point(lambda v: max(0, min(255, (v - 110) * 3)))  # drops the contour lines
    out = Image.new("RGB", (side, side), INK)
    if EMBLEM: mark = mark.crop(mark.getbbox()); h = round(side * .54); mark = mark.resize((round(h * mark.width / mark.height), h), Image.LANCZOS); out.paste(PAPER, ((side - mark.width) // 2, round(side * .14)), mark)
    ImageDraw.Draw(out).text((side / 2, side * .80), CLUB["cover"][0], ORANGE, ImageFont.truetype(str(FONTS / "Spectral-Medium.ttf"), round(side * min(.128, 1.152 / len(CLUB["cover"][0])))), "mm")
    if round_cut: small = out.resize((round(side * .8),) * 2, Image.LANCZOS); out.paste(INK, (0, 0, side, side)); out.paste(small, (round(side * .1), round(side * .09)))
    return out


def page_to_menu():
    """[a, x, y]: a point of the map page, in widths of the page, times a plus x, y is a point of the menu map."""
    k, ox, oy = capa.on_map(); s = mapa.K / k; return json.dumps([round(v, 4) for v in (PW * s, (MAP_BOX[0] - mapa.X0) * mapa.K - ox * s, (MAP_BOX[1] - mapa.Y0) * mapa.K - oy * s)])


def phone_guide(tee):
    """"Como ler" in the words of the phone; the printed one stays in the PDF."""
    from playwright.sync_api import sync_playwright
    tmp = HERE / "_tela.html"; tmp.write_text(head() + capa.guide(tee, screen=True), "utf-8")
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome"); pg = br.new_page(); pg.goto(tmp.as_uri()); pg.evaluate("document.fonts.ready"); doc = fitz.open(stream=pg.pdf(prefer_css_page_size=True, print_background=True)); br.close()
    tmp.unlink(); assert len(doc) == 1 and "Na página do green" in doc[0].get_text(); return doc


def main(tee=BASE):
    down = Path.home() / "Downloads"; name = BOOK + ("" if tee == BASE else f"-{tee}")
    book = fitz.open(down / f"{name}.pdf"); assert len(book) == 40, "rode pagina.py antes"; src = []; phone = phone_guide(tee)
    for page in (book[0], phone[0], *book.pages(2)):
        q = page.get_pixmap(dpi=300); out = io.BytesIO(); Image.frombytes("RGB", (q.width, q.height), q.samples).save(out, "webp", quality=80, method=6); src.append(base64.b64encode(out.getvalue()).decode())
    spreads = [("Capa", [0], ["Capa"]), ("Como ler", [1, 2], ["Como ler", "Mapa do campo"])] + [(f"Buraco {h}", [2 * h + 1, 2 * h + 2], [f"Mapa do buraco {h}", f"Green do buraco {h}"]) for h in range(1, 19)] + [("Contracapa", [39], ["Contracapa"])]
    assert "índice" in book[3].get_text() and "O green" in book[4].get_text()
    body = "".join(f'<section data-name="{n}"{" class=dark" if len(p) == 1 else ""}>' + "".join(f'<img alt="{a}" decoding="async" src="data:image/webp;base64,{src[i]}">' for i, a in zip(p, alt)) + "</section>" for n, p, alt in spreads)
    pic = icon(book[0]); here = Path(__file__).parent; png = io.BytesIO(); pic.resize((180, 180), Image.LANCZOS).save(png, "png")
    pic.save(here / "livro.ico", sizes=[(n, n) for n in (16, 32, 48, 64, 128, 256)])
    page = source("tela.html").replace("{{CARTAO}}", source("../shared/cartao.js").replace("\nexport ", "\n")).replace("{{EDIT}}", source("../shared/score-edit.js").replace("\nexport ", "\n")).replace("{{CAMPO}}", source("../shared/campo.js").replace("\nexport ", "\n")).replace("{{MAP}}", mapa.draw(mapa.BOOK)).replace("{{PAGE}}", page_to_menu()).replace("{{TEE}}", tee).replace("{{CLUB}}", json.dumps({k: CLUB[k] for k in ("id", "name", "email") if k in CLUB}, ensure_ascii=False)).replace("{{PAR}}", json.dumps([h["par"] for h in CARD.values()])).replace("{{SI}}", json.dumps([h["si"] for h in CARD.values()])).replace("{{PAGES}}", body); uri = f"data:image/png;base64,{base64.b64encode(png.getvalue()).decode()}"
    script = "\n".join(re.findall(r"<script[^>]*>(.*?)</script>", page, re.S)); subprocess.run(["node", "--check", "-"], input=script, text=True, encoding="utf-8", check=True)   # the shared files are pasted in: a name used twice would stop the whole page
    out = down / f"{name}-tela.html"; out.write_text(page.replace("{{HEAD}}", f'<link rel="icon" href="{uri}">').replace("{{INSTALL}}", ""), "utf-8"); print(out, out.stat().st_size // 2 ** 20, "MB")
    # the same page as an installable app: home-screen icon on iPhone and Android, works offline
    app = here / "app-livro" / tee; app.mkdir(parents=True, exist_ok=True); (app / "icon-180.png").write_bytes(png.getvalue())
    for n in (192, 512): pic.resize((n, n), Image.LANCZOS).save(app / f"icon-{n}.png")
    icon(book[0], True).resize((512, 512), Image.LANCZOS).save(app / "icon-round.png")
    card = source("../shared/instalar.html")
    for k, v in dict(NAME="Yardage Book", TEXT=f"{CLUB['name']}. Instale no celular: abre em tela cheia e funciona sem internet no campo.", LATER="Só ver agora", EXTRA='<a class="link" href="/pdfs/">Baixar em PDF</a>', WHEN="true", REGISTER="navigator.serviceWorker.register('/sw.js').catch((e) => log('ERRO no worker:', e));").items(): assert "{{" + k + "}}" in card; card = card.replace("{{" + k + "}}", v)
    (app / "teste").mkdir(exist_ok=True); (app / "teste/index.html").write_text('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Teste de instalação</title><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">' + card, "utf-8")
    page = page.replace("{{HEAD}}", '<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="manifest" href="manifest.webmanifest">').replace("{{INSTALL}}", card); (app / "index.html").write_text(page, "utf-8")
    (app / "manifest.webmanifest").write_text(json.dumps({"id": "/", "name": f"{CLUB['short']} Yardage Book", "short_name": "Yardage Book", "lang": "pt-BR", "start_url": "/", "scope": "/", "display": "fullscreen", "orientation": "any", "background_color": INK, "theme_color": INK,
        "icons": [{"src": f"icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png"} for n in (192, 512)] + [{"src": "icon-round.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, ensure_ascii=False), "utf-8")
    (app / "sw.js").write_text((here / "tela-sw.js").read_text("utf-8").replace("{{VERSION}}", hashlib.sha256(page.encode()).hexdigest()[:12]), "utf-8")

    if "--sem-pdfs" not in sys.argv: write_pdfs(app / "pdfs", down)


def write_pdfs(pdfs, down):
    """/pdfs: for each tee a light copy to read on the phone and the file for the print shop."""
    pdfs.mkdir(exist_ok=True); blocks = []
    for tee in BOOKS:
        end = "" if tee == BASE else f"-{tee}"; book = fitz.open(down / f"{BOOK}{end}.pdf"); light = fitz.open(); assert len(book) == 40 and f"do tee {tee}" in book[3].get_text()
        for page in book: light.new_page(width=page.rect.width, height=page.rect.height).insert_image(page.rect, stream=page.get_pixmap(dpi=300).tobytes("jpeg", jpg_quality=85))
        names = f"{CLUB['id']}-yardage-book{end}.pdf", f"{CLUB['id']}-yardage-book-grafica-A3{end}.pdf"; light.save(pdfs / names[0], garbage=4, deflate=True)
        press = fitz.open(down / f"{BOOK}{end}-grafica-A3.pdf"); assert len(press) == 20 and f"tee {tee}" in press[0].get_text(), "rode grafica.py"
        shutil.copyfile(down / f"{BOOK}{end}-grafica-A3.pdf", pdfs / names[1])
        links = "".join(f'<a href="{f}" download aria-label="Tee {tee}: {what}"><b>{what}</b>{round((pdfs / f).stat().st_size / 2 ** 20)} MB</a>' for f, what in zip(names, ("Ler no celular", "Para a gráfica")))
        blocks.append(f'<section><h2><i style="background:{COLOR[tee]}"></i>Tee {tee}</h2><div>{links}</div></section>')
    (pdfs / "index.html").write_text(source("tela-pdfs.html").replace("{{LIST}}", "\n".join(blocks)), "utf-8")


if __name__ == "__main__": main(*[a for a in sys.argv[1:] if not a.startswith("--")])
