"""Synthetic end-to-end demonstration; no actual scientific claim or network access."""
import json
from pathlib import Path
from nabd import build
from scientific_ledger import *

def run(out):
    def fake(t):
        return build("fictional medical education", [{"url":"https://example.org/versioned-fictional-source","title":"Synthetic research scenario","retrieved_at":"fictional","markdown":t}],"synthetic")
    first="Fictional medical education result: 15% after four weeks."
    second="Fictional medical education result: 8% after two weeks."
    l,_=import_bundle(new(),fake(first),"demo-collector")
    anchor=checkpoint(l)
    old=next(iter(replay(l)["snapshots"]))
    l,_=import_bundle(l,fake(second),"demo-collector")
    new_id=next(iter(replay(l)["sources"].values()))["snapshot_id"]
    l,cid=propose(l,"demo-proposer",new_id,0,len(second),"Clarify fictional outcome and measurement timing.","Fictional example; not an empirical result.")
    for actor in ("demo-reviewer-a","demo-reviewer-b"):
        l=append(l,actor,"review",{"case_id":cid,"disposition":"support","rationale":"Synthetic exercise only."})
    l=append(l,"demo-resolver","resolve",{"case_id":cid,"disposition":"ready_for_external_review","rationale":"Synthetic workflow demonstration; no real reviewer."})
    replay(l,anchor)
    out.mkdir(parents=True,exist_ok=True)
    for name,obj in [("ledger.json",l),("checkpoint.json",anchor),("summary.json",public_summary(l)),("diff.json",compare(l,old,new_id))]:
        save(out/name,obj)
    print(json.dumps(public_summary(l),indent=2))
if __name__=="__main__":
    import sys
    run(Path(sys.argv[1] if len(sys.argv)>1 else "output/scientific-ledger"))
