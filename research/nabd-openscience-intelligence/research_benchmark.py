"""Deterministic synthetic integrity benchmark. Not a scientific accuracy study."""
import copy, json, random, tempfile, time, statistics, platform
from pathlib import Path
from nabd import build
from scientific_ledger import new, import_bundle, replay, checkpoint, sha
from federation import generate_key, fingerprint, sign, verify_sig, tree, proof, verify_proof

SEED=20261219
N=100
METHODS=("latest_snapshot_hash","unanchored_history","anchored_history","signed_checkpoint")
SCENARIOS=("unchanged_control","old_content_rewritten","history_truncated","latest_content_rewritten","event_reordered","signature_corrupted")

def fixture(i,version,value):
    return build("fictional study measure",[{"url":f"https://example.org/synthetic-study-{i}","title":f"Synthetic study {i}","retrieved_at":"fictional fixture","markdown":f"Fictional study measure version {version}: {value} percent. This is not an empirical finding."}],"synthetic")

def make_history(i,a,b):
    l,_=import_bundle(new(),fixture(i,1,a),"collector")
    l,_=import_bundle(l,fixture(i,2,b),"collector")
    return l

def summary(l):
    s=replay(l)
    return next(iter(s["sources"].values()))["content_hash"]

def statement(l):
    c=checkpoint(l)
    return {"schema":"nabd-benchmark-checkpoint/1","count":c["count"],"head":c["head"],"merkle_root":tree([e["hash"] for e in l["events"]])}

def accepts(fn):
    try:return bool(fn())
    except (ValueError,KeyError,TypeError,AttributeError,IndexError):return False

def run():
    rng=random.Random(SEED)
    rows=[];proof_bytes=[];proof_times=[]
    with tempfile.TemporaryDirectory() as tmp:
        key=Path(tmp)/"witness.pem";pub=generate_key(key)
        for i in range(N):
            a=rng.randrange(10,40);b=a+1
            good=make_history(i,a,b);head=checkpoint(good);current=summary(good);signed=statement(good);sig=sign(key,signed)
            # Full rewrites recompute event hashes; attacker does not possess pinned witness key.
            truncated,_=import_bundle(new(),fixture(i,2,b),"collector")
            reorder=copy.deepcopy(good);reorder["events"].reverse()
            badsig=("B" if sig[0]=="A" else "A")+sig[1:]
            cases=[(SCENARIOS[0],good,sig),(SCENARIOS[1],make_history(i,a+2,b),sig),(SCENARIOS[2],truncated,sig),(SCENARIOS[3],make_history(i,a,b+2),sig),(SCENARIOS[4],reorder,sig),(SCENARIOS[5],good,badsig)]
            for name,l,signature in cases:
                # Latest-only baseline deliberately checks only the newest retained text, not sequence/history.
                funcs={
                    "latest_snapshot_hash":lambda: l["events"][-1]["payload"]["content_hash"]==current and __import__("scientific_ledger").text_hash(l["events"][-1]["payload"]["text"])==current,
                    "unanchored_history":lambda: bool(replay(l)),
                    "anchored_history":lambda: bool(replay(l,head)),
                    "signed_checkpoint":lambda: verify_sig(pub,statement(l),signature),
                }
                for method,fn in funcs.items():
                    start=time.perf_counter_ns();accepted=accepts(fn);elapsed=time.perf_counter_ns()-start
                    rows.append({"case":i,"scenario":name,"method":method,"accepted":accepted,"expected_accept":name=="unchanged_control" or (name=="signature_corrupted" and method!="signed_checkpoint"),"elapsed_ns":elapsed})
            hashes=[e["hash"] for e in good["events"]];p=proof(hashes,0);start=time.perf_counter_ns()
            assert verify_proof(hashes[0],0,len(hashes),p,tree(hashes))
            proof_times.append(time.perf_counter_ns()-start);proof_bytes.append(len(json.dumps(p,separators=(",",":")).encode()))
    metrics={}
    for method in METHODS:
        rr=[r for r in rows if r["method"]==method]
        # Signature-specific attack reported separately; common attacks share the same denominator.
        attack=[r for r in rr if r["scenario"] not in ("unchanged_control","signature_corrupted")]
        controls=[r for r in rr if r["scenario"]=="unchanged_control"]
        metrics[method]={"common_attacks_detected":sum(not r["accepted"] for r in attack),"common_attacks":len(attack),"controls_accepted":sum(r["accepted"] for r in controls),"controls":len(controls),"signature_attack_rejected":sum(not r["accepted"] for r in rr if r["scenario"]=="signature_corrupted") if method=="signed_checkpoint" else None,"median_ms":round(statistics.median(r["elapsed_ns"] for r in rr)/1e6,4)}
    return {"schema":"nabd-benchmark/1","seed":SEED,"synthetic_histories":N,"comparisons":len(rows),"environment":{"python":platform.python_version(),"platform":platform.platform()},"metrics":metrics,"proof":{"two_event_median_json_bytes":statistics.median(proof_bytes),"median_verification_ms":round(statistics.median(proof_times)/1e6,4)},"rows":rows,"limitations":"Synthetic, fixed-history threat model; independently trusted current digest/checkpoint/key where applicable. No key compromise, false scientific claim detection, real-world prevalence, or comparative evaluation of external products. Timing includes local implementation overhead; signed verification invokes OpenSSL subprocess."}

if __name__=="__main__":
    import sys
    out=Path(sys.argv[1] if len(sys.argv)>1 else "output/benchmark.json")
    out.parent.mkdir(parents=True,exist_ok=True)
    result=run();out.write_text(json.dumps(result,indent=2))
    print("BENCHMARK "+json.dumps({k:v for k,v in result.items() if k!="rows"},sort_keys=True))
