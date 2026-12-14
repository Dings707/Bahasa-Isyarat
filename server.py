"""Server lokal untuk aplikasi Isyarat (tanpa cache, supaya selalu memuat berkas terbaru)."""
import http.server, socketserver, webbrowser, threading, os, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()
    def log_message(self, *a): pass

H.extensions_map.update({".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json"})
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), H) as s:
    url = f"http://localhost:{PORT}"
    print(f"Isyarat berjalan di {url}\nTekan Ctrl+C untuk berhenti.")
    threading.Timer(1, lambda: webbrowser.open(url)).start()
    try: s.serve_forever()
    except KeyboardInterrupt: print("\nBerhenti.")
