#!/usr/bin/env python3
"""iDroid-Mod website + update service.

Serves the static community site and the JSON update endpoint on port 2697:

  GET /                         website (index.html)
  GET /update                   latest-version JSON (also accepts CORS)
  GET /downloads/*.apk          direct APK download
  GET /health                   liveness check

For HTTPS at https://idroidmod.pgrm.top put a TLS reverse proxy (nginx/Caddy)
in front of 127.0.0.1:2697, or pass --cert/--key to terminate TLS here.
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import ssl
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

HERE = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    server_version = "iDroidMod/2.0"
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".apk": "application/vnd.android.package-archive",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(HERE), **kwargs)

    def _json(self, obj, status=200):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/update":
            try:
                info = json.loads((HERE / "update.json").read_text(encoding="utf-8"))
            except Exception as e:
                self._json({"error": "update data unavailable", "detail": str(e)}, 503)
                return
            self._json(info)
            return
        if path == "/health":
            self._json({"ok": True, "service": "idroid-mod", "port": self.server.server_port})
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.path.startswith("/downloads/"):
            self.send_header("Content-Disposition", "attachment")
        super().end_headers()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="0.0.0.0")
    ap.add_argument("--port", type=int, default=2697)
    ap.add_argument("--cert", help="TLS certificate path (optional; reverse proxy is preferred)")
    ap.add_argument("--key", help="TLS private key path (optional)")
    args = ap.parse_args()
    httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    if args.cert and args.key:
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(args.cert, args.key)
        httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
    print(f"iDroid-Mod site+update listening on http://{args.host}:{args.port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
