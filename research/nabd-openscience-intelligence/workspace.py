"""Local-only browser workspace. Never expose this server on a public interface."""
import argparse, html, json, os, secrets
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from nabd import Firecrawl, build, verify, report

DOMAINS = ("who.int", "nih.gov", "plos.org", "europepmc.org")
FIXTURE = Path(__file__).parent / "examples" / "synthetic.json"
MAX_LIVE_RUNS = 4

def demo(query):
    f = json.loads(FIXTURE.read_text(encoding="utf-8"))
    return build(query, f["documents"], "synthetic")

def home(token, remaining, ready):
    h = html.escape
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NABD | Research workspace</title><style>
    *{{box-sizing:border-box}}body{{margin:0;background:#edf2f6;color:#173347;font:16px system-ui}}header{{padding:24px max(20px,calc((100vw - 1060px)/2));background:#102e42;color:#fff}}header p{{color:#b9dce2}}main{{max-width:1060px;margin:28px auto;padding:0 20px}}h1{{font-size:clamp(30px,5vw,50px);margin:10px 0}}h2{{font-size:22px}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}}section,form{{background:white;padding:22px;border-radius:14px;border:1px solid #d6e2e9;margin-bottom:16px}}small{{color:#4b6576}}label{{display:block;margin:10px 0}}input[type=text]{{width:100%;font:inherit;padding:12px;border:1px solid #8ca1b1;border-radius:8px}}button{{background:#00676c;border:0;border-radius:8px;color:white;font:inherit;font-weight:bold;padding:12px 20px;cursor:pointer}}button:disabled{{opacity:.45;cursor:not-allowed}}.warning{{background:#fff4de;padding:12px;border-left:4px solid #b86c13}}footer{{font-size:13px;color:#4b6576}}p{{line-height:1.55}}
    </style><header><small style="color:#b9dce2">NABD RESEARCH ENGINEERING / WORKSPACE 0.3</small><h1>OpenScience Intelligence</h1><p>Discover evidence. Inspect provenance. Review with human judgment.</p></header><main><div class="grid"><section><small>FIRECRAWL</small><h2>{"Key configured" if ready else "Offline mode"}</h2><p>Credentials remain server-side.</p></section><section><small>SESSION BUDGET</small><h2>{remaining} live searches left</h2><p>At most 3 API requests per search; actual credits may differ.</p></section><section><small>SCIENTIFIC STATUS</small><h2>Review required</h2><p>Lexical prompts are not scientific findings.</p></section></div><form method="post" action="/research"><h2>Research question</h2><input type="hidden" name="token" value="{h(token,quote=True)}"><label for="q">Enter a non-sensitive research query</label><input id="q" name="query" type="text" maxlength="300" required value="offline medical education learning retention"><label><input type="checkbox" name="authorize" value="yes"> I authorize this bounded live search and understand it may consume credits.</label><p class="warning">Only public sources. Do not enter patient identifiers, confidential manuscripts or invention details.</p><button name="mode" value="demo">Run synthetic demo</button> <button name="mode" value="live" {"disabled" if not ready or remaining==0 else ""}>Run live research</button></form><section><h2>Evidence pipeline</h2><p>Allowlisted discovery → bounded extraction → source snapshots → exact excerpt offsets and hashes → human review queue.</p><p>Live source text is held in memory for the result only. No analytics, external scripts, or automatic publication.</p></section><footer>MOHAMMED K.S.ALRJA · NABD Academy for Medical Sciences · Research prototype, not medical advice or Firecrawl endorsement.</footer></main></html>"""

class Workspace(HTTPServer):
    def __init__(self, port=8765):
        super().__init__(("127.0.0.1", port), Handler)
        self.token = secrets.token_urlsafe(32)
        self.remaining = MAX_LIVE_RUNS

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def valid_host(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"
    def send_page(self, status, body):
        raw = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(raw)
    def reject(self, status=400):
        self.send_page(status, '<!doctype html><meta charset="utf-8"><p>Request stopped safely. No response body or secret was logged.</p><a href="/">Return to workspace</a>')
    def do_GET(self):
        if not self.valid_host() or self.path != "/":
            return self.reject(404)
        self.send_page(200, home(self.server.token, self.server.remaining, bool(os.environ.get("FIRECRAWL_API_KEY"))))
    def do_POST(self):
        origin = self.headers.get("Origin")
        if not self.valid_host() or self.path != "/research" or origin != f"http://127.0.0.1:{self.server.server_port}":
            return self.reject(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 1 <= size <= 4096 or self.headers.get("Content-Type", "").split(";")[0] != "application/x-www-form-urlencoded":
                return self.reject()
            data = parse_qs(self.rfile.read(size).decode("utf-8"), max_num_fields=8)
            if not secrets.compare_digest(data.get("token", [""])[0], self.server.token):
                return self.reject(403)
            query = data.get("query", [""])[0].strip()
            mode = data.get("mode", [""])[0]
            if not 3 <= len(query) <= 300 or mode not in ("demo", "live"):
                return self.reject()
            if mode == "demo":
                bundle = demo(query)
            else:
                key = os.environ.get("FIRECRAWL_API_KEY")
                if not key or not self.server.remaining or data.get("authorize") != ["yes"]:
                    return self.reject(403)
                self.server.remaining -= 1
                fc = Firecrawl(key, DOMAINS)
                docs, failures, calls = fc.collect(query, 2)
                bundle = build(query, docs, "live", failures, calls)
                if not bundle["sources"]:
                    return self.reject(502)
            if verify(bundle):
                return self.reject(500)
            page = report(bundle).replace("</main>", '<p><a href="/">Return to research workspace</a></p></main>')
            self.send_page(200, page)
        except (ValueError, OSError, KeyError, TypeError, AttributeError):
            self.reject(400)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    with Workspace(args.port) as server:
        print(f"Local workspace: http://127.0.0.1:{server.server_port}/")
        server.serve_forever()
