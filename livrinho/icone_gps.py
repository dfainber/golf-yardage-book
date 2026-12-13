"""Icons of the GPS app: the book's icon with a map pin and "GPS" where the club's name was, green on orange to tell them apart. python icone_gps.py -> web/public"""
from pathlib import Path
import fitz
from PIL import Image, ImageChops, ImageDraw, ImageFont
from pagina import BOOK, FONTS
from tela import icon

ORANGE, GREEN, S = "#f07f1e", "#0f3d2e", 1024


def gps() -> Image.Image:
    out = icon(fitz.open(Path.home() / f"Downloads/{BOOK}.pdf")[0], side=S); d = ImageDraw.Draw(out)
    d.rectangle((0, S * .715, S, S), fill=GREEN); font = ImageFont.truetype(str(FONTS / "Spectral-Medium.ttf"), round(S * .19)); w = d.textlength("GPS", font); r, gap = S * .058, S * .035
    x = (S - w - 2 * r - gap) / 2 + r; y = S * .795                                   # pin and word centred together
    d.ellipse((x - r, y - r, x + r, y + r), fill=ORANGE); d.polygon([(x - r * .9, y + r * .44), (x + r * .9, y + r * .44), (x, y + r * 2.1)], fill=ORANGE); d.ellipse((x - r * .4, y - r * .4, x + r * .4, y + r * .4), fill=GREEN)
    d.text((x + r + gap, S * .815), "GPS", ORANGE, font, "lm")
    ink = ImageChops.difference(out, Image.new("RGB", (S, S), GREEN)).getchannel("R")                     # everything drawn, whatever its colour
    ink = ink.point(lambda v: min(255, v * 255 // 225)); flat = Image.new("RGB", (S, S), ORANGE); flat.paste(GREEN, (0, 0), ink); return flat


def main():
    full = gps(); web = Path(__file__).parent.parent / "web/public"
    for n, f in ((180, "apple-touch-icon"), (192, "icon-192"), (512, "icon-512")): full.resize((n, n), Image.LANCZOS).save(web / f"{f}.png")
    small = Image.new("RGB", (S, S), ORANGE); k = round(S * .8); small.paste(full.resize((k, k), Image.LANCZOS), ((S - k) // 2, round(S * .09))); small.resize((512, 512), Image.LANCZOS).save(web / "icon-round.png")   # inside the circle Android may cut to


if __name__ == "__main__": main()
