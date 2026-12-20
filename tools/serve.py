"""단일 스레드 정적 서버 (스레드 제한 환경용) — python3 tools/serve.py [port] [dir]"""
import sys, os
from http.server import SimpleHTTPRequestHandler, HTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8093
ROOT = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)


class Handler(SimpleHTTPRequestHandler):
    def handle_one_request(self):
        try:
            super().handle_one_request()
        except Exception:
            try:
                self.close_connection = True
            except Exception:
                pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(HTTPServer):
    allow_reuse_address = True


if __name__ == '__main__':
    srv = Server(('127.0.0.1', PORT), Handler)
    print('serving', ROOT, 'on', PORT, flush=True)
    srv.serve_forever()
