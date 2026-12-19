"""Scientific Evidence Intelligence: local, versioned provenance and correction ledger.

Hash chaining is tamper-evident relative to an independently trusted checkpoint,
not proof of authorship, scientific correctness, or an immutable timestamp.
"""
import argparse
import copy
import datetime as dt
import difflib
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
from nabd import canonical, verify as verify_bundle

SCHEMA = "nabd-scientific-ledger/1"
ZERO = "0" * 64
MAX_EVENTS = 500
MAX_FILE = 24_000_000
MAX_TEXT = 120_000
HEX = re.compile(r"^[0-9a-f]{64}$")
ACTOR = re.compile(r"^[A-Za-z0-9_.@-]{1,80}$")
EVENT_FIELDS = {"seq","prev","timestamp","actor","kind","payload","hash"}

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def encode(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",",":"), allow_nan=False).encode("utf-8")

def sha(obj):
    return hashlib.sha256(encode(obj)).hexdigest()

def text_hash(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()

def timestamp():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="microseconds")

def time_value(s):
    require(isinstance(s,str) and len(s)<=40,"Invalid timestamp")
    value=dt.datetime.fromisoformat(s)
    require(value.tzinfo is not None and value.utcoffset()==dt.timedelta(0),"UTC timestamp required")
    return value

def fields(p, names):
    require(isinstance(p,dict) and set(p)==set(names.split()),"Unexpected payload fields")

def bounded(s,n,minimum=1):
    return isinstance(s,str) and minimum<=len(s)<=n

def hexhash(s):
    return isinstance(s,str) and HEX.fullmatch(s) is not None

def source_id(url):
    return "S-"+text_hash(url)[:16]

def snapshot_id(sid,content_hash,previous):
    return sha({"source":sid,"content":content_hash,"previous":previous})

def new():
    return {"schema":SCHEMA,"events":[]}

def checkpoint(ledger):
    state=replay(ledger)
    return {"schema":"nabd-checkpoint/1","count":len(ledger["events"]),"head":state["head"]}

def replay(ledger, trusted=None):
    require(isinstance(ledger,dict) and set(ledger)=={"schema","events"} and ledger["schema"]==SCHEMA,"Invalid ledger schema")
    events=ledger["events"]
    require(isinstance(events,list) and len(events)<=MAX_EVENTS,"Event limit exceeded")
    if trusted is not None:
        fields(trusted,"schema count head")
        require(trusted["schema"]=="nabd-checkpoint/1" and type(trusted["count"]) is int and 0<=trusted["count"]<=len(events) and hexhash(trusted["head"]),"Invalid or truncated trusted checkpoint")
    sources,snapshots,cases={}, {}, {}
    head=ZERO
    last_time=None
    if trusted is not None and trusted["count"]==0:
        require(trusted["head"]==ZERO,"Checkpoint mismatch")
    for i,e in enumerate(events,1):
        require(isinstance(e,dict) and set(e)==EVENT_FIELDS,"Malformed event")
        require(type(e["seq"]) is int and e["seq"]==i and e["prev"]==head,"Broken event sequence")
        require(isinstance(e["actor"],str) and ACTOR.fullmatch(e["actor"]),"Invalid actor label")
        t=time_value(e["timestamp"])
        require(last_time is None or t>=last_time,"Nonmonotonic timestamp")
        last_time=t
        h=sha({k:v for k,v in e.items() if k!="hash"})
        require(e["hash"]==h,"Event hash mismatch")
        p=e["payload"]
        if e["kind"]=="snapshot":
            fields(p,"source_id snapshot_id previous url title retrieved_at text content_hash mode")
            u=p["url"]; require(isinstance(u,str) and len(u)<=2048 and canonical(u)==u,"Invalid source URL")
            sid=source_id(u); require(p["source_id"]==sid,"Source identity mismatch")
            require(bounded(p["title"],300) and bounded(p["text"],MAX_TEXT) and bounded(p["retrieved_at"],100) and p["mode"] in ("synthetic","live"),"Invalid snapshot")
            ch=text_hash(p["text"]); require(ch==p["content_hash"],"Snapshot content mismatch")
            old=sources.get(sid)
            require(old is None or (old["url"]==u and old["mode"]==p["mode"]),"Source identity or mode conflict")
            prev=old["snapshot_id"] if old else ZERO
            require(p["previous"]==prev and (old is None or old["content_hash"]!=ch),"Stale or unchanged snapshot")
            vid=snapshot_id(sid,ch,prev)
            require(vid==p["snapshot_id"] and vid not in snapshots,"Invalid snapshot identity")
            sources[sid]=p; snapshots[vid]=p
        elif e["kind"]=="propose":
            fields(p,"case_id snapshot_id start end excerpt reason proposed_text")
            s=snapshots.get(p["snapshot_id"])
            require(s is not None,"Unknown snapshot")
            a,b=p["start"],p["end"]
            require(type(a) is int and type(b) is int and 0<=a<b<=len(s["text"]) and b-a<=2000,"Invalid evidence offsets")
            require(p["excerpt"]==s["text"][a:b] and bounded(p["reason"],2000) and bounded(p["proposed_text"],2000),"Invalid correction evidence")
            cid=sha({"proposer":e["actor"],"payload":{k:v for k,v in p.items() if k!="case_id"}})
            require(cid==p["case_id"] and cid not in cases,"Duplicate or invalid proposal")
            cases[cid]={"proposal":p,"proposer":e["actor"],"mode":s["mode"],"status":"proposed","reviews":{},"resolution":None}
        elif e["kind"]=="review":
            fields(p,"case_id disposition rationale")
            c=cases.get(p["case_id"])
            require(c is not None and c["status"]=="proposed","Case not open")
            require(e["actor"]!=c["proposer"] and e["actor"] not in c["reviews"],"Distinct reviewer label required")
            require(p["disposition"] in ("support","oppose","needs_evidence") and bounded(p["rationale"],2000),"Invalid review")
            c["reviews"][e["actor"]]=p
        elif e["kind"]=="resolve":
            fields(p,"case_id disposition rationale")
            c=cases.get(p["case_id"])
            require(c is not None and c["status"]=="proposed","Case not open")
            require(e["actor"]!=c["proposer"] and e["actor"] not in c["reviews"],"Distinct resolver label required")
            require(p["disposition"] in ("ready_for_external_review","withdrawn") and bounded(p["rationale"],2000),"Invalid resolution")
            if p["disposition"]=="ready_for_external_review":
                votes=[r["disposition"] for r in c["reviews"].values()]
                require(len(votes)>=2 and all(v=="support" for v in votes),"Two supporting reviewer labels and no unresolved dissent required")
                snap=snapshots[c["proposal"]["snapshot_id"]]
                require(sources[snap["source_id"]]["snapshot_id"]==snap["snapshot_id"],"Source superseded; create a new proposal")
            c["status"]=p["disposition"];c["resolution"]=p
        else:
            raise ValueError("Unknown event kind")
        head=h
        if trusted is not None and i==trusted["count"]:
            require(head==trusted["head"],"Checkpoint mismatch")
    return {"head":head,"sources":sources,"snapshots":snapshots,"cases":cases}

def append(ledger,actor,kind,payload,at=None):
    state=replay(ledger)
    require(len(ledger["events"])<MAX_EVENTS,"Event limit reached")
    e={"seq":len(ledger["events"])+1,"prev":state["head"],"timestamp":at or timestamp(),"actor":actor,"kind":kind,"payload":copy.deepcopy(payload)}
    e["hash"]=sha(e)
    result={"schema":SCHEMA,"events":ledger["events"]+[e]}
    replay(result)
    return result

def import_bundle(ledger,bundle,actor):
    require(isinstance(bundle,dict) and bundle.get("schema")=="nabd-evidence/1" and bundle.get("mode") in ("synthetic","live"),"Unsupported evidence bundle")
    require(isinstance(bundle.get("sources"),list) and len(bundle["sources"])<=50,"Invalid source count")
    require(not verify_bundle(bundle),"Evidence bundle integrity failure")
    result=ledger
    changes=0
    for s in bundle["sources"]:
        state=replay(result)
        u=canonical(s["url"]); require(s["url"]==u and s["id"]==source_id(u),"Noncanonical source")
        sid=s["id"]; old=state["sources"].get(sid); ch=s["sha256"]
        if old:
            require(old["mode"]==bundle["mode"] and old["url"]==u,"Source mode or identity conflict")
            if old["content_hash"]==ch:
                continue
        prev=old["snapshot_id"] if old else ZERO
        p={"source_id":sid,"snapshot_id":snapshot_id(sid,ch,prev),"previous":prev,"url":u,"title":s["title"],"retrieved_at":s["retrieved_at"],"text":s["text"],"content_hash":ch,"mode":bundle["mode"]}
        result=append(result,actor,"snapshot",p);changes+=1
    return result,changes

def propose(ledger,actor,vid,start,end,reason,proposed_text):
    state=replay(ledger); s=state["snapshots"].get(vid)
    require(s is not None,"Unknown snapshot")
    require(state["sources"][s["source_id"]]["snapshot_id"]==vid,"Use latest snapshot for new proposals")
    p={"snapshot_id":vid,"start":start,"end":end,"excerpt":s["text"][start:end],"reason":reason,"proposed_text":proposed_text}
    p["case_id"]=sha({"proposer":actor,"payload":p})
    return append(ledger,actor,"propose",p),p["case_id"]

def compare(ledger,older,newer):
    s=replay(ledger)["snapshots"]
    a,b=s.get(older),s.get(newer)
    require(a is not None and b is not None and a["source_id"]==b["source_id"],"Snapshots must refer to the same source")
    # Linear bounded input, no quadratic SequenceMatcher on untrusted documents.
    al,bl=a["text"].splitlines(),b["text"].splitlines()
    require(len(al)<=2500 and len(bl)<=2500,"Comparison line limit exceeded")
    matcher=difflib.SequenceMatcher(None,al,bl,autojunk=True)
    edits=[]
    for tag,i,j,k,l in matcher.get_opcodes():
        if tag!="equal":
            edits.append({"operation":tag,"old_lines":[i+1,j],"new_lines":[k+1,l],"old_preview":al[i:j][:5],"new_preview":bl[k:l][:5],"preview_truncated":j-i>5 or l-k>5})
    return {"source_id":a["source_id"],"older":older,"newer":newer,"old_hash":a["content_hash"],"new_hash":b["content_hash"],"changed_blocks":len(edits),"edits":edits,"disclaimer":"Text changes are not necessarily scientific corrections."}

def public_summary(ledger):
    s=replay(ledger)
    return {"checkpoint":checkpoint(ledger),"source_count":len(s["sources"]),"snapshot_count":len(s["snapshots"]),"cases":[{"id":k,"snapshot_id":v["proposal"]["snapshot_id"],"mode":v["mode"],"status":v["status"],"review_count":len(v["reviews"])} for k,v in s["cases"].items()],"disclaimer":"Actor labels are self-asserted. External identity and checkpoint trust are required. No raw texts or reviewer notes included."}

def unique_pairs(pairs):
    obj={}
    for k,v in pairs:
        require(k not in obj,"Duplicate JSON key")
        obj[k]=v
    return obj

def load(path):
    with open(path,"rb") as f:
        raw=f.read(MAX_FILE+1)
    require(len(raw)<=MAX_FILE,"Input exceeds size limit")
    return json.loads(raw,object_pairs_hook=unique_pairs)

def save(path,obj):
    raw=encode(obj)+b"\n"; require(len(raw)<=MAX_FILE,"Output exceeds size limit")
    path=Path(path)
    fd,tmp=tempfile.mkstemp(prefix=".nabd-",dir=path.parent)
    try:
        with os.fdopen(fd,"wb") as f:
            f.write(raw);f.flush();os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def mutate(path,operation):
    # Exclusive lock prevents concurrent local writers. No stale-lock auto-deletion.
    path=Path(path);lock=path.with_name(path.name+".lock")
    try:
        fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    except FileExistsError:
        raise ValueError("Ledger locked; inspect any interrupted writer") from None
    try:
        os.close(fd)
        old=load(path) if path.exists() else new()
        result,summary=operation(old)
        replay(result);save(path,result)
        return summary
    finally:
        lock.unlink()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="cmd",required=True)
    for name in ("import","verify","checkpoint","summary","diff","propose","review","resolve"):
        q=sub.add_parser(name);q.add_argument("ledger",type=Path)
        if name=="import":
            q.add_argument("bundle",type=Path);q.add_argument("--actor",required=True)
        if name=="verify":q.add_argument("--trusted-checkpoint",type=Path)
        if name=="checkpoint":q.add_argument("--out",type=Path,required=True)
        if name=="diff":q.add_argument("older");q.add_argument("newer")
        if name in ("propose","review","resolve"):q.add_argument("--actor",required=True)
        if name=="propose":
            q.add_argument("snapshot");q.add_argument("start",type=int);q.add_argument("end",type=int);q.add_argument("--reason",required=True);q.add_argument("--proposed-text",required=True)
        if name in ("review","resolve"):
            q.add_argument("case");q.add_argument("disposition",choices=("support","oppose","needs_evidence") if name=="review" else ("ready_for_external_review","withdrawn"));q.add_argument("--rationale",required=True)
    a=p.parse_args()
    try:
        if a.cmd=="import":
            def operation(old):
                result,n=import_bundle(old,load(a.bundle),a.actor);return result,{"new_snapshots":n,**public_summary(result)}
            result=mutate(a.ledger,operation)
        elif a.cmd=="propose":
            def operation(old):
                result,cid=propose(old,a.actor,a.snapshot,a.start,a.end,a.reason,a.proposed_text);return result,{"case_id":cid}
            result=mutate(a.ledger,operation)
        elif a.cmd in ("review","resolve"):
            result=mutate(a.ledger,lambda old:(append(old,a.actor,a.cmd,{"case_id":a.case,"disposition":a.disposition,"rationale":a.rationale}),{"recorded":a.cmd}))
        else:
            ledger=load(a.ledger)
            if a.cmd=="verify":
                replay(ledger,load(a.trusted_checkpoint) if a.trusted_checkpoint else None)
                result={"verified":"trusted prefix and internal chain" if a.trusted_checkpoint else "internal chain only",**checkpoint(ledger)}
            elif a.cmd=="checkpoint":
                result=checkpoint(ledger);require(a.out.resolve()!=a.ledger.resolve(),"Checkpoint cannot overwrite ledger");save(a.out,result)
            elif a.cmd=="summary":result=public_summary(ledger)
            else:result=compare(ledger,a.older,a.newer)
        print(json.dumps(result,ensure_ascii=False,indent=2));return 0
    except (ValueError,TypeError,KeyError,AttributeError,OSError,IndexError) as exc:
        # Do not print user-supplied raw JSON, source text or credentials.
        print("Ledger operation rejected:",type(exc).__name__)
        return 1
if __name__=="__main__":
    raise SystemExit(main())
