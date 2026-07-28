#!/usr/bin/env python3
"""Serve the static Lithos proof without a Next.js development runtime."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from urllib.parse import urlsplit


class LithosProofHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        request_path = urlsplit(self.path).path
        if request_path == "/material-reveal-proof":
            self.path = "/material-reveal-proof/index.html"
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("usage: serve_lithos_proof.py ROOT PORT")

    root = Path(sys.argv[1]).expanduser().resolve()
    port = int(sys.argv[2])
    handler = partial(LithosProofHandler, directory=str(root))
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    server.serve_forever()


if __name__ == "__main__":
    main()
