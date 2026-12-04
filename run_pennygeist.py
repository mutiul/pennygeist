#!/usr/bin/env python3
"""
Zero-Dependency Local Server for PennyGeist (http://localhost:5174)
"""
import functools
import http.server
import socketserver
from pathlib import Path

PORT = 5174
WEB_DIR = Path(__file__).resolve().parent / "web"

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(WEB_DIR))

if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
        print(f"👻 PennyGeist Live App running at http://localhost:{PORT} (Press Ctrl+C to stop)")
        httpd.serve_forever()
