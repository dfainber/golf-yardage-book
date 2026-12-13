"""Static files on localhost, the Cloudflare tunnel is in front: serve.py <folder> [port]."""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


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

    def log_message(self, *args): pass           # no visitor log


ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2]) if len(sys.argv) > 2 else 8876), partial(Handler, directory=sys.argv[1])).serve_forever()
