import copy
import tempfile
import unittest
from pathlib import Path
from nabd import build
from scientific_ledger import new, import_bundle, propose, append, replay, sha
from federation import *

class FederationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory()
        cls.keys={}
        members=[]
        for actor,org,roles in [
            ("collector","org-a",["collector"]),
            ("author","org-a",["proposer"]),
            ("review-a","org-b",["reviewer"]),
            ("review-b","org-c",["reviewer"]),
            ("resolver","org-d",["resolver"]),
            ("witness-a","org-e",["witness"]),
            ("witness-b","org-f",["witness"])]:
            p=Path(cls.tmp.name)/actor;pub=generate_key(p);cls.keys[actor]=p
            members.append({"actor":actor,"organization":org,"roles":roles,"public_key":pub,"key_id":fingerprint(pub)})
        cls.r={"schema":"nabd-trust/1","network":"synthetic-pilot","members":members};cls.rd=sha(cls.r)
        b=build("fictional medical research",[{"url":"https://example.org/fictional","title":"Fictional","markdown":"Fictional medical research result; not an empirical finding.","retrieved_at":"synthetic"}],"synthetic")
        l,_=import_bundle(new(),b,"collector")
        vid=next(iter(replay(l)["snapshots"]))
        l,c=propose(l,"author",vid,0,9,"Synthetic case","Fictional wording")
        for a in ("review-a","review-b"):l=append(l,a,"review",{"case_id":c,"disposition":"support","rationale":"Synthetic exercise"})
        l=append(l,"resolver","resolve",{"case_id":c,"disposition":"ready_for_external_review","rationale":"Synthetic only"})
        cls.l=l;cls.a=[attest_event(cls.r,cls.rd,e,cls.keys[e["actor"]]) for e in l["events"]]
        cls.w=[witness(l,cls.r,cls.rd,a,cls.keys[a]) for a in ("witness-a","witness-b")]
    @classmethod
    def tearDownClass(cls):cls.tmp.cleanup()
    def test_real_signatures(self):
        result=verify_federation(self.l,self.r,self.rd,self.a,self.w)
        self.assertEqual(result["verified_events"],5);self.assertEqual(result["witness_organizations"],2)
    def test_signature_tamper(self):
        a=copy.deepcopy(self.a);s=a[0]["signature"];a[0]["signature"]=("B" if s[0]=="A" else "A")+s[1:]
        with self.assertRaises(ValueError):verify_federation(self.l,self.r,self.rd,a,self.w)
    def test_registry_substitution(self):
        r=copy.deepcopy(self.r);r["members"][0]["organization"]="fake"
        with self.assertRaises(ValueError):verify_federation(self.l,r,self.rd,self.a,self.w)
    def test_replayed_attestation(self):
        a=self.a.copy();a[1]=a[0]
        with self.assertRaises(ValueError):verify_federation(self.l,self.r,self.rd,a,self.w)
    def test_witness_quorum(self):
        with self.assertRaises(ValueError):verify_federation(self.l,self.r,self.rd,self.a,self.w[:1])
    def test_duplicate_witness(self):
        with self.assertRaises(ValueError):verify_federation(self.l,self.r,self.rd,self.a,[self.w[0],self.w[0]])
    def test_witness_tamper(self):
        w=copy.deepcopy(self.w);w[0]["statement"]["checkpoint"]["count"]=1
        with self.assertRaises(ValueError):verify_federation(self.l,self.r,self.rd,self.a,w)
    def test_unauthorized_signing(self):
        with self.assertRaises(ValueError):attest_event(self.r,self.rd,self.l["events"][0],self.keys["author"])
    def test_missing_event(self):
        with self.assertRaises(ValueError):verify_federation(self.l,self.r,self.rd,self.a[:-1],self.w)
    def test_duplicate_keys(self):
        r=copy.deepcopy(self.r);r["members"][1]["public_key"]=r["members"][0]["public_key"];r["members"][1]["key_id"]=r["members"][0]["key_id"]
        with self.assertRaises(ValueError):registry_index(r,sha(r))
    def test_same_org_review(self):
        r=copy.deepcopy(self.r);r["members"][3]["organization"]="org-b";rd=sha(r)
        a=[attest_event(r,rd,e,self.keys[e["actor"]]) for e in self.l["events"]]
        w=[witness(self.l,r,rd,x,self.keys[x]) for x in ("witness-a","witness-b")]
        with self.assertRaises(ValueError):verify_federation(self.l,r,rd,a,w)
    def test_merkle_all_sizes(self):
        for n in range(1,34):
            values=[sha({"i":i}) for i in range(n)];root=tree(values)
            for i,v in enumerate(values):self.assertTrue(verify_proof(v,i,n,proof(values,i),root))
    def test_merkle_wrong_value(self):
        v=[sha({"i":i}) for i in range(5)]
        self.assertFalse(verify_proof(v[1],0,5,proof(v,0),tree(v)))
    def test_merkle_wrong_index(self):
        v=[sha({"i":i}) for i in range(5)]
        self.assertFalse(verify_proof(v[0],1,5,proof(v,0),tree(v)))
    def test_merkle_extra_path(self):
        v=[sha({"i":i}) for i in range(5)];p=proof(v,0)
        self.assertFalse(verify_proof(v[0],0,5,p+p,tree(v)))
    def test_fork(self):
        s=self.w[0]["statement"]["checkpoint"];t=copy.deepcopy(s);t["head"]="1"*64
        self.assertTrue(detect_fork(s,t));self.assertFalse(detect_fork(s,s))
    def test_private_key_no_overwrite(self):
        with self.assertRaises(FileExistsError):generate_key(self.keys["author"])
