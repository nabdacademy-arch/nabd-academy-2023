"""Cloud-ready single-instance web server; use HTTPS reverse proxy for public pilots."""
import argparse, os, json, logging, re
from http.cookies import SimpleCookie
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit
from pathlib import Path
import commerce as c
import intelligence
from server import Handler, ROOT
intelligence.DB=c.DATA/'radar-cache.sqlite3'
class CommercialHandler(Handler):
    def log_message(self,fmt,*args):
        # Do not log query strings, request bodies or secrets.
        logging.info('%s %s',self.command,urlsplit(self.path).path)
    def reply(self,status,body,mime,cookie=None):
        self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(body)));self.send_header('X-Content-Type-Options','nosniff');self.send_header('Cache-Control','no-store');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        if cookie:self.send_header('Set-Cookie',cookie)
        self.end_headers();self.wfile.write(body)
    def json(self,status,obj,cookie=None):self.reply(status,json.dumps(obj,ensure_ascii=False).encode(),'application/json; charset=utf-8',cookie)
    def token(self):
        try:return SimpleCookie(self.headers.get('Cookie',''))['radar_session'].value
        except Exception:return ''
    def cookie(self,value,maxage):return f'radar_session={value}; Path=/; HttpOnly; SameSite=Strict; Max-Age={maxage}'+('; Secure' if os.getenv('RADAR_PUBLIC')=='1' else '')
    def body(self):
        try:n=int(self.headers.get('Content-Length','0'))
        except ValueError:raise c.APIError(400,'Invalid length')
        if not 0<n<=8*1024*1024:raise c.APIError(413,'Request too large or empty')
        return self.rfile.read(n)
    def data(self,raw):
        try:d=json.loads(raw)
        except Exception:raise c.APIError(400,'Invalid JSON')
        if not isinstance(d,dict):raise c.APIError(400,'Expected object')
        return d
    def error(self,e):
        if isinstance(e,c.APIError):self.json(e.status,{'error':e.message})
        else:logging.exception('Request failed');self.json(500,{'error':'Internal error'})
    def do_GET(self):
        p=urlsplit(self.path).path
        try:
            if p=='/healthz':return self.json(200,{'status':'ok','version':'8','database':'postgresql' if c.DB_URL else 'sqlite'})
            if p=='/company-radar':
                a=c.account(self.token()); state=c.radar_state(a['id'])['state']; payload=json.dumps(state,ensure_ascii=True).replace('<','\\u003c')
                page=(ROOT/'index.html').read_text().replace("<script>\n'use strict';","<script>window.RADAR_CLOUD_STATE="+payload+";</script><script>\n'use strict';",1)
                return self.reply(200,page.encode(),'text/html; charset=utf-8')
            if p=='/portal.html':return self.reply(200,(ROOT/'portal.html').read_bytes(),'text/html; charset=utf-8')
            if p=='/legal.html':return self.reply(200,(ROOT/'legal.html').read_bytes(),'text/html; charset=utf-8')
            if p=='/api/commercial/status':return self.json(200,{'ai_configured':bool(os.getenv('OPENAI_API_KEY') and os.getenv('OPENAI_MODEL')),'stripe_test_configured':bool(os.getenv('STRIPE_SECRET_KEY','').startswith('sk_test_') and os.getenv('STRIPE_WEBHOOK_SECRET')),'public_invite_only':os.getenv('RADAR_PUBLIC')=='1','plans':c.PLANS,'live_payment':False})
            if p.startswith('/api/commercial/'):
                a=c.account(self.token());aid=a['id']
                if p.endswith('/me'):return self.json(200,{'account':a,'subscription':c.entitlement(aid)})
                if p.endswith('/workspace'):return self.json(200,c.workspace(aid))
                if p.endswith('/invoices'):return self.json(200,{'items':c.invoices(aid)})
                return self.json(404,{'error':'Not found'})
            if p in ('/api/feed','/api/tenders'):c.rate('public-feed:'+self.client_address[0],10,60)
            self.path=p;return super().do_GET()
        except Exception as e:self.error(e)
    def do_POST(self):
        p=urlsplit(self.path).path
        try:
            if p=='/api/stripe/webhook':return self.json(200,c.webhook(self.body(),self.headers.get('Stripe-Signature','')))
            if not p.startswith('/api/commercial/'):raise c.APIError(404,'Not found')
            origin=os.getenv('RADAR_ORIGIN') or ('http://'+self.headers.get('Host',''))
            if self.headers.get('Origin')!=origin or self.headers.get('X-Radar-Request')!='1' or not self.headers.get('Content-Type','').startswith('application/json'):raise c.APIError(403,'Same-origin JSON request required')
            c.rate('post:'+self.client_address[0],120,60)
            d=self.data(self.body()); action=p.rsplit('/',1)[1]
            if action in ('register','login'):
                if action=='register':c.rate('register:'+self.client_address[0],5,3600)
                token=(c.register if action=='register' else c.login)(d);return self.json(200,{'ok':True},self.cookie(token,c.SESSION_TTL))
            if action=='logout':c.logout(self.token());return self.json(200,{'ok':True},self.cookie('',0))
            a=c.account(self.token());aid=a['id']
            handlers={'workspace':lambda:c.workspace(aid,d),'radar-state':lambda:c.radar_state(aid,d),'invoice':lambda:c.invoice(aid,d),'pdf':lambda:c.analyze_pdf(aid,d),'generate':lambda:c.generate(aid,d),'checkout':lambda:c.checkout(a,d)}
            if action not in handlers:raise c.APIError(404,'Not found')
            return self.json(200,handlers[action]())
        except Exception as e:self.error(e)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8765);parser.add_argument('--host',default='127.0.0.1');args=parser.parse_args()
    if args.host!='127.0.0.1' and (os.getenv('RADAR_PUBLIC')!='1' or not os.getenv('RADAR_ORIGIN','').startswith('https://') or not os.getenv('RADAR_INVITE_CODE')):raise SystemExit('Public binding requires RADAR_PUBLIC=1, HTTPS RADAR_ORIGIN and invitation code')
    c.init();logging.basicConfig(level=logging.INFO);print(f'Radar: http://{args.host}:{args.port}/portal.html',flush=True);ThreadingHTTPServer((args.host,args.port),CommercialHandler).serve_forever()
