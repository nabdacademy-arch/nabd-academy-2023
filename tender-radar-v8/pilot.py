"""Free public market-validation preview. No accounts, uploads, billing, or paid API calls."""
import os, json, threading, time
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs
from html import escape
from pathlib import Path
from server import Handler, ROOT, get_tenders
import intelligence

intelligence.DB=Path('/tmp/tender-radar-pilot-cache.sqlite3')
lock=threading.Lock()
last_refresh=0.0
cached=None
banner='<div style="background:#e0bd78;color:#09111d;padding:12px 18px;text-align:center;font:600 14px system-ui;line-height:1.6">نسخة اختبار مجانية — لا ترفع معلومات سرية. البيانات المحلية قد تُفقد. | Free pilot preview — no confidential data. No charges or account registration. <a style="color:#09111d;text-decoration:underline" href="/pilot-feedback">ملاحظات التجربة / Pilot feedback</a></div>'
feedback='''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tender Radar Pilot</title><style>body{background:#09111d;color:#f2f5fa;font:16px system-ui;max-width:680px;margin:40px auto;padding:20px;line-height:1.7}h1{color:#e0bd78}a{color:#78dbc5}label{display:block;margin:16px 0}select,textarea,button{box-sizing:border-box;width:100%;padding:12px;background:#14273a;color:#fff;border:1px solid #62758a;border-radius:8px;font:inherit}button{background:#e0bd78;color:#09111d;cursor:pointer}textarea{min-height:100px}</style><h1>Founding Partners — تجربة الشركات</h1><p>جرّب الرادار مجانًا. لا بطاقة ولا اشتراك تلقائي. أرسل ملاحظاتك إلى الشخص الذي دعاك.</p><p>Free preview. No payment, no account. Share your feedback with your invitation contact. No data is transmitted by this form.</p><a href="/index.html">فتح الرادار / Open radar</a> · <a href="/">الصفحة الرئيسية / Home</a><label>القطاع / Sector<select id="sector"><option>IT</option><option>Healthcare</option><option>Construction</option><option>Consulting</option><option>Supply / Logistics</option><option>Other</option></select></label><label>الاستعداد للدفع / Willingness to pay<select id="price"><option>Not yet</option><option>29 USD/month</option><option>99 USD/month</option><option>299 USD/month</option><option>Need a custom offer</option></select></label><label>ملاحظات غير سرية / Non-confidential feedback<textarea id="notes" maxlength="2000"></textarea></label><button id="save">تنزيل الملاحظات / Download feedback</button><p>التنزيل محلي فقط. أرسل الملف إلى من دعاك للتجربة. Download is local only; send it to your invitation contact.</p><script>document.getElementById('save').onclick=function(){const data={sector:document.getElementById('sector').value,willingness:document.getElementById('price').value,notes:document.getElementById('notes').value};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='tender-radar-feedback.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};</script></html>'''
class PilotHandler(Handler):
    def setup(self):
        self.request.settimeout(20)
        super().setup()
    def log_message(self,fmt,*args):
        print(self.command,urlsplit(self.path).path,flush=True)
    def reply(self,status,body,mime):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Robots-Tag','noindex, nofollow')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(body)
    def page(self,name):
        page=(ROOT/name).read_text(encoding='utf-8')
        import re
        page=re.sub(r'(<body[^>]*>)',lambda m:m.group(1)+banner,page,count=1,flags=re.I)
        page=re.sub(r'(?<![\\w])/?portal\\.html(?:\\?plan=[a-z]+)?','/pilot-feedback',page)
        self.reply(200,page.encode(),'text/html; charset=utf-8')
    def do_POST(self):
        self.json(403,{'error':'Read-only free pilot; accounts, uploads and payments disabled'})
    def do_GET(self):
        global cached,last_refresh
        p=urlsplit(self.path).path
        if p=='/healthz': return self.json(200,{'status':'ok','version':'8','mode':'free-preview','accounts':False,'payments':False})
        if p in ('/','/landing.html'): return self.page('landing.html')
        if p=='/index.html': return self.page('index.html')
        if p in ('/portal.html','/pilot-feedback'): return self.reply(200,feedback.encode(),'text/html; charset=utf-8')
        if p=='/legal.html': return self.page('legal.html')
        if p=='/robots.txt': return self.reply(200,b'User-agent: *\\nDisallow: /\\n','text/plain; charset=utf-8')
        if p in ('/api/feed','/api/cache','/api/tenders'):
            try:
                with lock:
                    if p!='/api/cache' and (cached is None or time.monotonic()-last_refresh>300):
                        cached=intelligence.feed(get_tenders,True)
                        last_refresh=time.monotonic()
                    result=cached if cached is not None else intelligence.feed(get_tenders,False)
                return self.json(200,result)
            except Exception: return self.json(503,{'error':'Public sources temporarily unavailable'})
        return self.json(404,{'error':'Not found'})
class PilotServer(ThreadingHTTPServer):
    daemon_threads=True
    slots=threading.BoundedSemaphore(12)
    def process_request(self,request,client_address):
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try: super().process_request(request,client_address)
        except BaseException:
            self.slots.release()
            raise
    def process_request_thread(self,request,client_address):
        try: super().process_request_thread(request,client_address)
        finally: self.slots.release()
if __name__=='__main__':
    print('Tender Radar free read-only pilot',flush=True)
    PilotServer(('0.0.0.0',int(os.getenv('PORT','10000'))),PilotHandler).serve_forever()
