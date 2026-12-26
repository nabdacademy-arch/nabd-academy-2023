"""Local, dependency-free MVP server. Run: python3 server.py"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from datetime import datetime, timezone, timedelta
from pathlib import Path
import json, re, threading, time
from intelligence import feed
ROOT=Path(__file__).resolve().parent
URL='https://api.ted.europa.eu/v3/notices/search'
CACHE={'time':0,'items':[]}; LOCK=threading.Lock()

def flatten(value):
    if isinstance(value,dict):
        if 'eng' in value: return flatten(value['eng'])
        if 'en' in value: return flatten(value['en'])
        return [s for x in value.values() for s in flatten(x)]
    if isinstance(value,list): return [s for x in value for s in flatten(x)]
    return [str(value)] if value is not None else []
def first(v):
    return next((s for s in flatten(v) if s.strip()),'')
def normalized(n):
    i=first(n.get('publication-number'))
    if not re.fullmatch(r'\d{1,9}-\d{4}',i): return None
    cpvs=flatten(n.get('classification-cpv'))
    groups={'72':'IT','48':'IT','33':'Health','85':'Health','45':'Construction','80':'Education','79':'Services'}
    sector=next((groups[c[:2]] for c in cpvs if c[:2] in groups),'Other')
    dates=sorted({m.group() for d in flatten(n.get('deadline-receipt-tender-date-lot')) if (m:=re.search(r'\d{4}-\d{2}-\d{2}',d))})
    # Earliest disclosed deadline, not a guarantee that any lot is currently open.
    title=first(n.get('notice-title')) or first(n.get('title-proc')) or ('TED '+i)
    return {'id':i,'title':title,'ar':'','buyer':first(n.get('buyer-name')),'country':first(n.get('buyer-country')),'sector':sector,'deadline':dates[0] if dates else '', 'published':first(n.get('publication-date'))[:10],'value':None,'currency':'','desc':'CPV: '+', '.join(cpvs[:12]) if cpvs else '', 'source':'TED','url':f'https://ted.europa.eu/en/notice/-/detail/{i}'}

def get_tenders():
    with LOCK:
        now=datetime.now(timezone.utc).date(); since=(now-timedelta(days=30)).strftime('%Y%m%d'); today=now.strftime('%Y%m%d')
        payload={'query':f'notice-type=cn-standard AND publication-date>={since} AND deadline-receipt-tender-date-lot>={today}', 'fields':['publication-number','notice-title','buyer-name','buyer-country','publication-date','classification-cpv','deadline-receipt-tender-date-lot'],'limit':50,'page':1}
        req=Request(URL,data=json.dumps(payload).encode(),headers={'Content-Type':'application/json','Accept':'application/json','User-Agent':'TenderRadarMVP/1.0'},method='POST')
        with urlopen(req,timeout=12) as response: result=json.load(response)
        if not isinstance(result.get('notices'),list): raise ValueError('Unexpected TED response shape')
        items={}
        for n in result['notices']:
            t=normalized(n)
            if t: items[t['id']]=t
        CACHE.update(time=time.monotonic(),items=list(items.values()))
        return CACHE['items']

class Handler(BaseHTTPRequestHandler):
    def reply(self,status,body,mime):
        self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(body)));self.send_header('X-Content-Type-Options','nosniff');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(body)
    def json(self,status,obj): self.reply(status,json.dumps(obj,ensure_ascii=False).encode(),'application/json; charset=utf-8')
    def do_GET(self):
        if self.path == '/landing.html': self.reply(200,(ROOT/'landing.html').read_bytes(),'text/html; charset=utf-8')
        elif self.path in ('/','/index.html'): self.reply(200,(ROOT/'index.html').read_bytes(),'text/html; charset=utf-8')
        elif self.path in ('/api/feed','/api/cache'):
            try: self.json(200,feed(get_tenders,self.path=='/api/feed'))
            except (OSError,ValueError) as e: self.json(500,{'error':'Feed cache unavailable'})
        elif self.path=='/api/tenders':
            try: self.json(200,{'source':'TED','items':get_tenders()})
            except HTTPError as e: self.json(502,{'error':f'TED HTTP {e.code}; check source/API query'})
            except (URLError,TimeoutError,ValueError,OSError) as e: self.json(502,{'error':'TED unavailable or unexpected response'})
        else: self.json(404,{'error':'Not found'})
if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8080);args=parser.parse_args()
    print(f'Tender Radar AI: http://127.0.0.1:{args.port}');ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
