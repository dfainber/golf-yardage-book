"""Static files on localhost, the Cloudflare tunnel is in front: serve.py <folder> [port]."""
import re
import sys
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

COUNT = Path(sys.argv[1]).resolve().with_suffix(".count")  # next to the site, so publishing does not touch it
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

    def do_POST(self):
        """/conta, the visit counter: keeps the day, one known word and, for a phone's first visit of the week, its city."""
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
