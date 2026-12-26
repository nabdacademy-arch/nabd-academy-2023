"""V3 public procurement adapters and persistent source cache. No credentials required."""
import json, sqlite3, re, math, hashlib
from datetime import datetime, timezone, timedelta
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
DB=Path(__file__).with_name('radar-cache.sqlite3')
FTS='https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages'
SOURCES={'TED':'https://ted.europa.eu/','UK FTS':'https://www.find-tender.service.gov.uk/'}
def now(): return datetime.now(timezone.utc).isoformat()
def connect():
    db=sqlite3.connect(DB,timeout=10); db.execute('CREATE TABLE IF NOT EXISTS feed(source TEXT PRIMARY KEY, retrieved TEXT, payload TEXT, digest TEXT)'); return db
def normalize_uk(r):
    if not isinstance(r,dict): return None
    t=r.get('tender') or {}; rid=str(r.get('id','')); ocid=str(r.get('ocid',''))
    if not isinstance(t,dict) or not re.fullmatch(r'\d{1,9}-\d{4}',rid) or not t.get('title'): return None
    if t.get('status')!='active' or not any(x in ('tender','tenderUpdate','tenderAmendment') for x in r.get('tag',[])): return None
    end=(t.get('tenderPeriod') or {}).get('endDate','')
    try:
        dt=datetime.fromisoformat(end.replace('Z','+00:00'))
        if dt.tzinfo is None or dt <= datetime.now(timezone.utc): return None
    except (ValueError,TypeError,AttributeError): return None
    cpvs=[str(i.get('classification',{}).get('id','')) for i in t.get('items',[]) if isinstance(i,dict)]
    groups={'72':'IT','48':'IT','33':'Health','85':'Health','45':'Construction','80':'Education','79':'Services'}
    buyer=r.get('buyer') or {}; val=t.get('value') or {}; amount=val.get('amount'); cur=val.get('currency','')
    if isinstance(amount,bool) or not isinstance(amount,(int,float)) or not math.isfinite(amount) or amount<0 or not re.fullmatch('[A-Z]{3}',str(cur)): amount=None; cur=''
    return {'id':rid,'ocid':ocid,'title':str(t['title'])[:500],'ar':'','buyer':str(buyer.get('name',''))[:300], 'country':'GBR','sector':next((groups[c[:2]] for c in cpvs if c[:2] in groups),'Other'),'deadline':end[:10],'deadlineExact':end,'published':str(r.get('date',''))[:10],'value':amount,'currency':cur,'desc':str(t.get('description') or '')[:20000],'source':'UK FTS','url':f'https://www.find-tender.service.gov.uk/Notice/{rid}','licence':'Contains public sector information licensed under the Open Government Licence v3.0.'}
def fetch_uk():
    n=datetime.now(timezone.utc); params={'limit':100,'stages':'tender','updatedFrom':(n-timedelta(days=14)).strftime('%Y-%m-%dT%H:%M:%S'),'updatedTo':n.strftime('%Y-%m-%dT%H:%M:%S')}
    req=Request(FTS+'?'+urlencode(params),headers={'Accept':'application/json','User-Agent':'TenderRadar/3.0'})
    with urlopen(req,timeout=12) as res: package=json.load(res)
    if not isinstance(package.get('releases'),list): raise ValueError('Unexpected FTS response')
    # Latest retrieved release per procurement, including cancellations before filtering.
    newest={}
    for r in package['releases']:
        if not isinstance(r,dict): continue
        k=r.get('ocid') or r.get('id'); old=newest.get(k)
        if old is None or str(r.get('date',''))>str(old.get('date','')): newest[k]=r
    return [t for r in newest.values() if (t:=normalize_uk(r))]
def collect(source,fetch,refresh=True):
    error=None
    if refresh:
        try:
            items=fetch(); retrieved=now(); payload=json.dumps(items,ensure_ascii=False,sort_keys=True,allow_nan=False); digest=hashlib.sha256(payload.encode()).hexdigest()
            with connect() as db: db.execute('INSERT OR REPLACE INTO feed VALUES (?,?,?,?)',(source,retrieved,payload,digest))
            return {'source':source,'state':'fresh','retrieved':retrieved,'count':len(items),'digest':digest},items
        except Exception as e: error=type(e).__name__
    with connect() as db: row=db.execute('SELECT retrieved,payload,digest FROM feed WHERE source=?',(source,)).fetchone()
    if row:
        retrieved,payload,digest=row; items=json.loads(payload)
        if hashlib.sha256(payload.encode()).hexdigest()==digest:
            return {'source':source,'state':'cached','retrieved':retrieved,'count':len(items),'digest':digest,'error':error},items
    return {'source':source,'state':'unavailable','retrieved':None,'count':0,'error':error},[]
def feed(ted,refresh=True):
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures=[pool.submit(collect,s,f,refresh) for s,f in [('TED',ted),('UK FTS',fetch_uk)]]
        pairs=[f.result() for f in futures]
    return {'sources':[s for s,_ in pairs],'items':[dict(t,retrieved=s['retrieved'],freshness=s['state']) for s,items in pairs for t in items]}
