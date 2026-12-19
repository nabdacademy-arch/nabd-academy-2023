"""Verifiable evidence federation: signed events, witnessed checkpoints and inclusion proofs.

Prototype. Trust roots are supplied independently. Signatures authenticate keys,
not the human behind a key, scientific accuracy, or a trusted clock.
Uses OpenSSL Ed25519, not custom cryptography. No network or API calls.
"""
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
from scientific_ledger import replay, checkpoint, encode, sha, require, HEX, ACTOR

DOMAIN = b"NABD-FEDERATION-V1\x00"
MAX_MEMBERS = 100
ROLES = {"collector","proposer","reviewer","resolver","witness"}

def h(data):
    return hashlib.sha256(data).digest()

def leaf(value):
    require(isinstance(value,str) and HEX.fullmatch(value),"Invalid event digest")
    return h(b"\x00"+bytes.fromhex(value))

def node(left,right):
    return h(b"\x01"+left+right)

def tree(values):
    require(len(values)<=500,"Tree too large")
    level=[leaf(v) for v in values]
    if not level:return h(b"").hex()
    while len(level)>1:
        level=[node(level[i],level[i+1]) if i+1<len(level) else level[i] for i in range(0,len(level),2)]
    return level[0].hex()

def proof(values,index):
    require(type(index) is int and 0<=index<len(values)<=500,"Invalid proof index")
    level=[leaf(v) for v in values];p=[];j=index
    while len(level)>1:
        sibling=j^1
        if sibling<len(level):p.append({"side":"left" if j%2 else "right","hash":level[sibling].hex()})
        level=[node(level[i],level[i+1]) if i+1<len(level) else level[i] for i in range(0,len(level),2)]
        j//=2
    return p

def verify_proof(value,index,count,path,root):
    try:
        require(type(index) is int and type(count) is int and 0<=index<count<=500 and isinstance(path,list) and len(path)<=9,"Invalid proof shape")
        require(isinstance(root,str) and HEX.fullmatch(root),"Invalid root")
        x=leaf(value);j=index;n=count;k=0
        while n>1:
            if (j^1)<n:
                p=path[k];k+=1
                require(set(p)=={"side","hash"} and p["side"]==("left" if j%2 else "right") and HEX.fullmatch(p["hash"]),"Invalid proof sibling")
                y=bytes.fromhex(p["hash"]);x=node(y,x) if j%2 else node(x,y)
            j//=2;n=(n+1)//2
        return k==len(path) and x.hex()==root
    except (ValueError,TypeError,KeyError,IndexError,AttributeError):
        return False

def _run(args):
    result=subprocess.run(["openssl",*args],capture_output=True,timeout=8,check=False)
    require(result.returncode==0,"OpenSSL operation failed")
    return result.stdout

def generate_key(private_path):
    """Generate a NEW private key locally; never overwrite or publish it."""
    import os
    p=Path(private_path)
    fd=os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    try:
        with os.fdopen(fd,"wb") as f:
            f.write(_run(["genpkey","-algorithm","ED25519"]))
        return public_key(p)
    except Exception:
        p.unlink(missing_ok=True);raise

def public_key(private_path):
    return _run(["pkey","-in",str(private_path),"-pubout"]).decode("ascii")

def fingerprint(pem):
    require(isinstance(pem,str) and len(pem)<=256 and pem.startswith("-----BEGIN PUBLIC KEY-----"),"Invalid public key")
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/"pub.pem";p.write_text(pem,encoding="ascii")
        der=_run(["pkey","-pubin","-in",str(p),"-outform","DER"])
        # RFC 8410 Ed25519 SPKI: OID 1.3.101.112, no parameters, 32-byte key.
        require(len(der)==44 and der[:12]==bytes.fromhex("302a300506032b6570032100"),"Ed25519 public key required")
        return hashlib.sha256(der).hexdigest()

def sign(private_path,statement):
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/"message";p.write_bytes(DOMAIN+encode(statement))
        sig=_run(["pkeyutl","-sign","-rawin","-inkey",str(private_path),"-in",str(p)])
        require(len(sig)==64,"Invalid Ed25519 signature")
        return base64.b64encode(sig).decode("ascii")

def verify_sig(pem,statement,signature):
    try:
        require(isinstance(signature,str) and len(signature)==88,"Invalid signature encoding")
        sig=base64.b64decode(signature,validate=True);require(len(sig)==64,"Invalid signature")
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp);(p/"pub").write_text(pem,encoding="ascii");(p/"msg").write_bytes(DOMAIN+encode(statement));(p/"sig").write_bytes(sig)
            _run(["pkeyutl","-verify","-rawin","-pubin","-inkey",str(p/"pub"),"-in",str(p/"msg"),"-sigfile",str(p/"sig")])
        return True
    except (ValueError,TypeError,OSError,subprocess.TimeoutExpired):
        return False

def registry_index(registry,expected_digest):
    require(isinstance(registry,dict) and set(registry)=={"schema","network","members"} and registry["schema"]=="nabd-trust/1","Invalid trust registry")
    require(isinstance(registry["network"],str) and ACTOR.fullmatch(registry["network"]),"Invalid network ID")
    require(isinstance(expected_digest,str) and HEX.fullmatch(expected_digest) and sha(registry)==expected_digest,"Untrusted registry digest")
    members=registry["members"];require(isinstance(members,list) and 1<=len(members)<=MAX_MEMBERS,"Invalid member count")
    index={};keys=set()
    for m in members:
        require(isinstance(m,dict) and set(m)=={"actor","organization","roles","public_key","key_id"},"Malformed member")
        require(isinstance(m["actor"],str) and ACTOR.fullmatch(m["actor"]) and isinstance(m["organization"],str) and ACTOR.fullmatch(m["organization"]),"Invalid member identity")
        require(isinstance(m["roles"],list) and m["roles"] and set(m["roles"])<=ROLES,"Invalid role")
        fp=fingerprint(m["public_key"])
        require(fp==m["key_id"] and fp not in keys and m["actor"] not in index,"Duplicate identity or public key")
        index[m["actor"]]=m;keys.add(fp)
    return index

def event_statement(network,registry_digest,event):
    return {"schema":"nabd-event-attestation/1","network":network,"registry":registry_digest,"event_hash":event["hash"],"sequence":event["seq"],"actor":event["actor"],"kind":event["kind"]}

def attest_event(registry,registry_digest,event,private_path):
    index=registry_index(registry,registry_digest);m=index.get(event["actor"])
    require(m is not None and fingerprint(public_key(private_path))==m["key_id"],"Signing key is not registered for actor")
    s=event_statement(registry["network"],registry_digest,event)
    return {"statement":s,"key_id":m["key_id"],"signature":sign(private_path,s)}

def checkpoint_statement(ledger,registry,registry_digest):
    c=checkpoint(ledger)
    return {"schema":"nabd-witnessed-checkpoint/1","network":registry["network"],"registry":registry_digest,"count":c["count"],"head":c["head"],"merkle_root":tree([e["hash"] for e in ledger["events"]])}

def witness(ledger,registry,registry_digest,actor,private_path):
    index=registry_index(registry,registry_digest);m=index.get(actor)
    require(m is not None and "witness" in m["roles"] and fingerprint(public_key(private_path))==m["key_id"],"Unauthorized witness")
    s=checkpoint_statement(ledger,registry,registry_digest)
    # Witness identity is signed too.
    signed={"checkpoint":s,"actor":actor}
    return {"statement":signed,"key_id":m["key_id"],"signature":sign(private_path,signed)}

def verify_attestation(record,expected,member):
    require(isinstance(record,dict) and set(record)=={"statement","key_id","signature"} and record["statement"]==expected and record["key_id"]==member["key_id"],"Attestation context mismatch")
    require(verify_sig(member["public_key"],expected,record["signature"]),"Signature invalid")

def verify_federation(ledger,registry,registry_digest,attestations,witnesses,minimum_witness_orgs=2):
    require(type(minimum_witness_orgs) is int and 2<=minimum_witness_orgs<=10,"Invalid witness threshold")
    index=registry_index(registry,registry_digest);state=replay(ledger)
    require(ledger["events"],"Empty ledger is not a research result")
    require(isinstance(attestations,list) and len(attestations)==len(ledger["events"]),"Exactly one attestation per event required")
    role={"snapshot":"collector","propose":"proposer","review":"reviewer","resolve":"resolver"}
    case_org={}
    for e,a in zip(ledger["events"],attestations):
        m=index.get(e["actor"]);require(m is not None and role[e["kind"]] in m["roles"],"Unauthorized event actor")
        verify_attestation(a,event_statement(registry["network"],registry_digest,e),m)
        p=e["payload"];org=m["organization"]
        if e["kind"]=="propose":case_org[p["case_id"]]={"proposer":org,"reviewers":set()}
        if e["kind"] in ("review","resolve"):
            co=case_org[p["case_id"]]
            require(org!=co["proposer"] and org not in co["reviewers"],"Review governance requires distinct registered organizations")
            if e["kind"]=="review":co["reviewers"].add(org)
    s=checkpoint_statement(ledger,registry,registry_digest)
    require(isinstance(witnesses,list) and len(witnesses)<=MAX_MEMBERS,"Invalid witness records")
    orgs=set();actors=set()
    for w in witnesses:
        a=w["statement"]["actor"];m=index.get(a)
        require(m is not None and "witness" in m["roles"] and a not in actors,"Unauthorized or repeated witness")
        verify_attestation(w,{"checkpoint":s,"actor":a},m);orgs.add(m["organization"]);actors.add(a)
    require(len(orgs)>=minimum_witness_orgs,"Witness organization quorum not met")
    return {"schema":"nabd-federation-result/1","verified_events":len(attestations),"witness_organizations":len(orgs),"checkpoint":s,"cases":len(state["cases"]),"limitations":"Verified against supplied trust registry; organizational identity and witness independence must be established externally."}

def detect_fork(first,second):
    """Compare authenticated checkpoints. Caller must verify signatures first."""
    return all(first[k]==second[k] for k in ("schema","network","registry","count")) and (first["head"]!=second["head"] or first["merkle_root"]!=second["merkle_root"])
