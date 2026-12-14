"""Static files on localhost, the Cloudflare tunnel is in front: serve.py <folder> [port]."""
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

COUNT = Path(sys.argv[1]).resolve().with_suffix(".count")  # next to the site, so publishing does not touch it
MAX_PHOTO = 3_000_000
if os.environ.get("ANTHROPIC_API_KEY"): import leitor   # without a key the app does not offer to read cards
else: leitor = None
MAX_COUNT = 5_000_000  # shortcut: stops counting at 5 MB (some 300,000 lines); start a new file if it ever gets there


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webp": "image/webp", ".webmanifest": "application/manifest+json"}

    def end_headers(self):
        # only hashed files may be kept: an old service worker would freeze the app on an old version
        self.send_header("Cache-Control", "public, max-age=31536000, immutable" if self.path.startswith("/assets/") else "private, no-cache, no-transform")   # no-transform: Cloudflare must not inject its analytics
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Robots-Tag", "noindex")
        self.send_header("Permissions-Policy", "geolocation=(self)")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def place(self):
        """The city Cloudflare guesses from the network ("Add visitor location headers"); empty without it."""
        city, state, country = (re.sub(r"[^\w .'-]", "", self.headers.get(h, "").encode("latin-1", "ignore").decode("utf-8", "ignore"))[:40].strip() for h in ("Cf-Ipcity", "Cf-Region-Code", "Cf-Ipcountry"))
        return f"{city}, {state if country == 'BR' else country}" if city else ""

    def do_GET(self):
        """/cartao says whether paper cards can be read here."""
        if self.path != "/cartao": return super().do_GET()
        if not leitor: return self.send_error(404)
        self.send_response(204)
        self.end_headers()

    def read_card(self):
        """The photo of a paper card in, its numbers out. The photo is not written anywhere."""
        size = self.headers.get("Content-Length", "")
        if not leitor: return self.send_error(404)
        if not size.isdecimal() or not 0 < int(size) <= MAX_PHOTO or self.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin": return self.send_error(400)
        photo = self.rfile.read(int(size))
        if not photo.startswith(b"\xff\xd8"): return self.send_error(400)
        try: found = leitor.read(photo, self.headers.get("Cf-Connecting-Ip", "")).encode()
        except leitor.Full: return self.send_error(429)
        except Exception as error:   # whatever happens to the reader, the app offers to type the numbers
            print("leitor:", type(error).__name__, getattr(error, "status_code", ""), file=sys.stderr, flush=True)
            return self.send_error(502)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(found)))
        self.end_headers()
        self.wfile.write(found)

    def do_POST(self):
        """/conta, the visit counter: keeps the day, one known word and, for a phone's first visit of the week, its city."""
        if self.path == "/cartao": return self.read_card()
        size = self.headers.get("Content-Length", "")
        word = self.rfile.read(int(size)).decode("ascii", "replace") if self.path == "/conta" and size.isdecimal() and int(size) < 100 else ""
        if word not in {"abriu", "primeira", *(p.name for p in Path(self.directory, "pdfs").glob("*.pdf"))}: return self.send_error(400)
        if COUNT.stat().st_size < MAX_COUNT:
            day = datetime.now(timezone(timedelta(hours=-3))).date()  # Brasília; Brazil has no summer time
            city = self.place() if word == "primeira" else ""
            with COUNT.open("a", encoding="utf-8", newline="\n") as f: f.write(f"{day} {word} {city}".rstrip() + "\n")
        self.send_response(204)
        self.end_headers()

    def log_message(self, *args): pass           # no visitor log


COUNT.touch()
ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2]) if len(sys.argv) > 2 else 8876), partial(Handler, directory=sys.argv[1])).serve_forever()
