#!/usr/bin/env python3
"""NABD OpenScience Intelligence: bounded, provenance-first evidence triage."""
import argparse, datetime as dt, hashlib, html, json, os, re, sys
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit
from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError

VERSION = '0.1.0'
API = 'https://api.firecrawl.dev/v2/'
MAX_RESPONSE = 8_000_000
MAX_TEXT = 120_000

def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()

def stable(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'))

def utc():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')

def canonical(url):
    p = urlsplit(url)
    if p.scheme != 'https' or not p.hostname or p.username or p.password or p.port not in (None,443):
        raise ValueError('HTTPS public source required')
    host = p.hostname.lower().rstrip('.')
    if not re.fullmatch(r'[a-z0-9.-]+',host) or '.' not in host or host.endswith(('.local','.internal','.localhost')) or not re.search(r'[a-z]',host.split('.')[-1]):
        raise ValueError('Public DNS hostname required')
    return urlunsplit(('https',host,p.path or '/',p.query,''))

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a,**k):
        raise ValueError('API redirects are not allowed')

class Firecrawl:
    def __init__(self,key,domains):
        if not key: raise ValueError('Set FIRECRAWL_API_KEY locally; never commit it.')
        self.key=key; self.domains=tuple(domains); self.calls=0
    def allowed(self,url):
        u=canonical(url); h=urlsplit(u).hostname
        return any(h==d or h.endswith('.'+d) for d in self.domains)
    def request(self,endpoint,body):
        if endpoint not in ('search','scrape'): raise ValueError('Unsupported endpoint')
        self.calls+=1
        req=Request(API+endpoint,data=stable(body).encode(),headers={'Authorization':'Bearer '+self.key,'Content-Type':'application/json'},method='POST')
        try:
            with build_opener(NoRedirect()).open(req,timeout=40) as r: raw=r.read(MAX_RESPONSE+1)
        except HTTPError as e: raise ValueError(f'Firecrawl HTTP {e.code}; no automatic retry') from None
        except URLError: raise ValueError('Firecrawl network unavailable; no automatic retry') from None
        if len(raw)>MAX_RESPONSE: raise ValueError('API response exceeds size limit')
        obj=json.loads(raw)
        if not isinstance(obj,dict) or obj.get('success') is not True: raise ValueError('Firecrawl did not confirm success')
        return obj['data']
    def collect(self,query,limit):
        search=self.request('search',{'query':query+' ('+' OR '.join('site:'+d for d in self.domains)+')','limit':limit,'sources':[{'type':'web'}]})
        hits=search.get('web',[]) if isinstance(search,dict) else search
        if not isinstance(hits,list): raise ValueError('Unexpected search response')
        docs=[]; failures=[]; seen=set()
        for hit in hits[:limit]:
            try:
                u=canonical(hit['url'])
                if not self.allowed(u) or u in seen: continue
                seen.add(u)
                data=self.request('scrape',{'url':u,'formats':['markdown'],'onlyMainContent':True,'timeout':25000})
                m=data.get('metadata',{}); resolved=canonical(m.get('sourceURL') or u)
                status=m.get('statusCode')
                if not self.allowed(resolved) or not isinstance(status,int) or not (200<=status<300 or status==304) or m.get('partial') or m.get('error') or m.get('provider'): raise ValueError('Unverified, partial, provider-routed or disallowed page')
                docs.append({'url':resolved,'title':str(m.get('title') or hit.get('title') or resolved),'markdown':data['markdown'],'retrieved_at':utc()})
            except (ValueError,KeyError,TypeError,AttributeError) as e: failures.append({'hit':len(seen),'reason':type(e).__name__})
        return docs,failures,self.calls

def tokens(s): return set(re.findall(r'[^\W_]{3,}',s.lower(),re.UNICODE))

def build(query,docs,mode,failures=None,calls=0):
    terms=tokens(query); sources=[]; evidence=[]; seen=set(); rejected=0
    for d in docs:
        u=canonical(d['url']); raw=d['markdown']
        if not isinstance(raw,str) or not raw.strip() or len(raw)>MAX_TEXT: rejected+=1; continue
        sha=digest(raw)
        if u in seen: continue
        seen.add(u); sid='S-'+digest(u)[:16]
        sources.append({'id':sid,'url':u,'title':str(d['title'])[:300],'retrieved_at':d['retrieved_at'],'sha256':sha,'characters':len(raw),'text':raw})
        candidates=[]
        for match in re.finditer(r'[^\n]+',raw):
            line=match.group(); overlap=len(terms & tokens(line))
            if overlap and 40<=len(line)<=1200:
                candidates.append((overlap,match.start(),match.end(),line))
        for score,start,end,line in sorted(candidates,key=lambda x:(-x[0],x[1]))[:4]:
            evidence.append({'id':'E-'+digest(f'{sid}:{sha}:{start}:{end}')[:16],'source_id':sid,'start':start,'end':end,'excerpt':line[:500],'score':score,'status':'unreviewed'})
    # Pairs are lexical co-occurrence prompts, never conclusions or contradiction detection.
    pairs=[]
    for i,a in enumerate(evidence):
        for b in evidence[i+1:]:
            if a['source_id']==b['source_id']: continue
            shared=(tokens(a['excerpt']) & tokens(b['excerpt'])) - {'the','and','with','for','from','that','this','were','are','was'}
            nums=lambda x:set(re.findall(r'\b\d+(?:\.\d+)?\s*(?:%|mmhg|mg|days|weeks)\b|\b\d+(?:\.\d+)?%',x.lower()))
            na,nb=nums(a['excerpt']),nums(b['excerpt'])
            if len(shared)>=3 and na and nb and na!=nb:
                pairs.append({'a':a['id'],'b':b['id'],'shared_terms':sorted(shared)[:12],'reason':'Different numerical expressions in lexically related excerpts; compare populations, endpoints, units and timing.','status':'requires_human_review'})
    return {'schema':'nabd-evidence/1','version':VERSION,'mode':mode,'query':query,'created_at':utc(),'api_calls':calls,'rejected_sources':rejected,'failures':failures or [],'sources':sources,'evidence':evidence,'review_queue':pairs[:100]}

def verify(bundle):
    errors=[]; sources={s['id']:s for s in bundle['sources']}
    if len(sources)!=len(bundle['sources']): errors.append('duplicate source ID')
    for s in sources.values():
        if digest(s['text'])!=s['sha256'] or len(s['text'])!=s['characters'] or s['id']!='S-'+digest(s['url'])[:16]: errors.append(s['id']+': source mismatch')
    ids=set()
    for e in bundle['evidence']:
        s=sources.get(e['source_id']); a,b=e['start'],e['end']
        if e['id'] in ids: errors.append('duplicate evidence ID')
        ids.add(e['id'])
        if not s or not (0<=a<b<=len(s['text'])) or s['text'][a:b][:500]!=e['excerpt'] or e['id']!='E-'+digest(f"{e['source_id']}:{s['sha256']}:{a}:{b}")[:16]: errors.append(e['id']+': evidence mismatch')
    for p in bundle['review_queue']:
        if p['a'] not in ids or p['b'] not in ids or p['a']==p['b']: errors.append('invalid review reference')
    return errors

def report(bundle):
    h=lambda x:html.escape(str(x),quote=True)
    src={s['id']:s for s in bundle['sources']}; cards=[]
    for e in bundle['evidence']:
        s=src[e['source_id']]; cards.append(f'<article class="evidence" id="{h(e["id"])}"><small>{h(e["id"])} · UNREVIEWED</small><h3>{h(s["title"])}</h3><p>{h(e["excerpt"])}</p><a href="{h(canonical(s["url"]))}" rel="noreferrer noopener">Source ↗</a><small> · offsets {e["start"]}–{e["end"]} · SHA-256 {h(s["sha256"][:16])}…</small></article>')
    queue=''.join(f'<article><small>REQUIRES HUMAN REVIEW</small><p>{h(p["reason"])}</p><a href="#{h(p["a"])}">Evidence A</a> · <a href="#{h(p["b"])}">Evidence B</a></article>' for p in bundle['review_queue']) or '<p>No lexical numerical review prompts generated.</p>'
    return f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'"><title>NABD OpenScience Intelligence</title><style>body{{margin:0;background:#eef3f6;color:#183044;font:16px system-ui}}main{{max-width:1050px;margin:auto;padding:30px 18px}}header{{background:#102e42;color:#fff;padding:28px;border-radius:16px}}h1{{margin:10px 0;font-size:clamp(28px,5vw,48px)}}small{{color:#4f687b;overflow-wrap:anywhere}}header small{{color:#b9dce2}}.stats{{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:18px 0}}.stat,article{{background:white;border:1px solid #d9e4eb;border-radius:12px;padding:16px;margin-bottom:10px}}.stat b{{display:block;font-size:30px;color:#086b71}}a{{color:#00656a}}p{{line-height:1.6}}.notice{{border-left:4px solid #b56b14;padding:12px;background:#fff7e8}}footer{{font-size:13px;color:#4f687b}}</style><main><header><small>NABD ACADEMY FOR MEDICAL SCIENCES · RESEARCH ENGINEERING</small><h1>OpenScience Intelligence</h1><p>Traceable evidence. Human judgment. Offline access.</p><small>v{VERSION} · {h(bundle['mode'].upper())} · {h(bundle['created_at'])}</small></header><p class="notice">{'SYNTHETIC DEMONSTRATION — not real research findings. ' if bundle['mode']=='synthetic' else ''}Research triage only. No clinical advice, error verdicts, or proof of citation accuracy. Source hashes detect changes relative to this bundle, not authenticity.</p><h2>{h(bundle['query'])}</h2><div class="stats"><div class="stat"><b>{len(src)}</b>Sources</div><div class="stat"><b>{len(cards)}</b>Evidence spans</div><div class="stat"><b>{len(bundle['review_queue'])}</b>Review prompts</div><div class="stat"><b>{bundle['api_calls']}</b>API requests</div></div><h2>Review queue</h2>{queue}<h2>Source-linked evidence</h2>{''.join(cards)}<footer>MOHAMMED K.S.ALRJA · Independent educational initiative · Generated locally, no external scripts.</footer></main></html>'''

def write_bundle(bundle,out):
    out.mkdir(parents=True,exist_ok=True)
    (out/'evidence.json').write_text(json.dumps(bundle,ensure_ascii=False,indent=2),encoding='utf-8')
    (out/'report.html').write_text(report(bundle),encoding='utf-8')
    manifest={name:hashlib.sha256((out/name).read_bytes()).hexdigest() for name in ('evidence.json','report.html')}
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')

def main():
    p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest='cmd',required=True)
    d=sub.add_parser('demo');d.add_argument('--out',type=Path,default=Path('output'))
    l=sub.add_parser('live');l.add_argument('query');l.add_argument('--limit',type=int,default=5,choices=range(1,11));l.add_argument('--out',type=Path,default=Path('output'));l.add_argument('--allow-live',action='store_true')
    v=sub.add_parser('verify');v.add_argument('directory',type=Path)
    a=p.parse_args()
    try:
        if a.cmd=='verify':
            root=a.directory; b=json.loads((root/'evidence.json').read_text()); m=json.loads((root/'manifest.json').read_text()); errs=verify(b)
            for n in ('evidence.json','report.html'):
                if hashlib.sha256((root/n).read_bytes()).hexdigest()!=m.get(n): errs.append(n+': manifest mismatch')
            print('PASS: local integrity' if not errs else '\n'.join(errs));return bool(errs)
        if a.cmd=='demo':
            f=json.loads((Path(__file__).parent/'examples'/'synthetic.json').read_text());b=build(f['query'],f['documents'],'synthetic')
        else:
            if not a.allow_live: raise ValueError('Live mode may spend credits; pass --allow-live explicitly')
            if not 3<=len(a.query)<=300: raise ValueError('Query must be 3–300 characters; do not include personal data')
            fc=Firecrawl(os.environ.get('FIRECRAWL_API_KEY'),('who.int','nih.gov','plos.org','europepmc.org'))
            docs,fail,calls=fc.collect(a.query,a.limit);b=build(a.query,docs,'live',fail,calls)
            if not b['sources']: raise ValueError('No eligible source content; no evidence report generated')
        write_bundle(b,a.out);print(f"{len(b['sources'])} sources | {len(b['evidence'])} evidence spans | {len(b['review_queue'])} review prompts | {b['api_calls']} API requests")
        return 0
    except (ValueError,OSError,KeyError,TypeError) as e:
        print('Stopped:',str(e),file=sys.stderr);return 1
if __name__=='__main__': sys.exit(main())
