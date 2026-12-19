"""Bounded Crossref metadata pilot: reported update relationships, not article versions."""
import json, re, hashlib, datetime, sys
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode
DOI=re.compile(r"^10\.\d{4,9}/\S+$",re.I)
def extract(items):
    pairs=set()
    for item in items:
        notice=item.get("DOI","")
        if not isinstance(notice,str) or not DOI.fullmatch(notice):continue
        for u in item.get("update-to",[]):
            original=u.get("DOI","");typ=u.get("type","")
            if isinstance(original,str) and DOI.fullmatch(original) and typ in ("correction","retraction","expression-of-concern","reinstatement","withdrawal","partial-retraction") and notice.lower()!=original.lower():
                pairs.add((notice.lower(),original.lower(),typ))
    return [{"notice_doi":a,"original_doi":b,"reported_update_type":c} for a,b,c in sorted(pairs)]
def run(out):
    query=urlencode({"filter":"update-type:correction,from-pub-date:2024-01-01,until-pub-date:2024-12-31","rows":20,"select":"DOI,update-to","sort":"published","order":"asc"})
    url="https://api.crossref.org/works?"+query
    request=Request(url,headers={"User-Agent":"NABD-SEI-research-preview/0.7 (bounded academic metadata pilot)"})
    with urlopen(request,timeout=30) as res:raw=res.read(2_000_001)
    if len(raw)>2_000_000:raise ValueError("Response too large")
    items=json.loads(raw)["message"]["items"];pairs=extract(items)
    result={"source":"Crossref REST API","query_url":url,"retrieved_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),"response_sha256":hashlib.sha256(raw).hexdigest(),"records_returned":len(items),"relationships":pairs,"limitations":"Reported metadata relationships only; no article text, no independently verified correction, not a representative sample. Crossref records may include Retraction Watch metadata; credit both."}
    out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,indent=2))
    print("METADATA PILOT "+json.dumps({"records":len(items),"relationships":len(pairs),"types":{t:sum(p["reported_update_type"]==t for p in pairs) for t in sorted({p["reported_update_type"] for p in pairs})},"response_sha256":result["response_sha256"]}))
    if not pairs:raise ValueError("No eligible relationships")
if __name__=="__main__":
    run(Path(sys.argv[1] if len(sys.argv)>1 else "output/crossref-pilot.json"))
