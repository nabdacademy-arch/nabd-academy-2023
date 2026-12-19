import copy,json,tempfile,unittest
from pathlib import Path
from nabd import build
from scientific_ledger import *

def bundle(text="Fictional medical education retention measure was 15% after four weeks.", mode="synthetic"):
    return build("medical education retention", [{"url":"https://example.org/fictional","title":"Fictional study","markdown":text,"retrieved_at":"fictional fixture"}],mode)

class LedgerTests(unittest.TestCase):
    def setUp(self):
        self.l,_=import_bundle(new(),bundle(),"collector")
        self.v=next(iter(replay(self.l)["snapshots"]))
    def case(self):
        return propose(self.l,"proposer",self.v,0,15,"Review wording","Revised fictional wording")
    def review(self,l,cid,actor="reviewer-1",vote="support"):
        return append(l,actor,"review",{"case_id":cid,"disposition":vote,"rationale":"Fictional review"})
    def resolve(self,l,cid,actor="resolver"):
        return append(l,actor,"resolve",{"case_id":cid,"disposition":"ready_for_external_review","rationale":"External assessment required"})
    def test_initial(self):
        self.assertEqual(len(replay(self.l)["snapshots"]),1)
    def test_duplicate_unchanged(self):
        l,n=import_bundle(self.l,bundle(),"collector");self.assertEqual(n,0);self.assertEqual(l,self.l)
    def test_version_and_diff(self):
        l,n=import_bundle(self.l,bundle("Fictional medical education retention measure was 8% after two weeks."),"collector")
        self.assertEqual(n,1);s=replay(l);self.assertEqual(len(s["snapshots"]),2)
        current=next(iter(s["sources"].values()))["snapshot_id"]
        self.assertEqual(compare(l,self.v,current)["changed_blocks"],1)
    def test_mode_isolation(self):
        with self.assertRaises(ValueError):import_bundle(self.l,bundle(mode="live"),"collector")
    def test_tamper(self):
        bad=copy.deepcopy(self.l);bad["events"][0]["payload"]["text"]="changed"
        with self.assertRaises(ValueError):replay(bad)
    def test_reorder(self):
        l,_=import_bundle(self.l,bundle("Fictional second medical education retention version."),"collector")
        l["events"].reverse()
        with self.assertRaises(ValueError):replay(l)
    def test_truncate(self):
        with self.assertRaises(ValueError):replay(new(),checkpoint(self.l))
    def test_checkpoint_extension(self):
        l,_=import_bundle(self.l,bundle("Fictional second medical education retention version."),"collector")
        replay(l,checkpoint(self.l))
    def test_rewritten_history_rejected_by_checkpoint(self):
        alternative,_=import_bundle(new(),bundle("Fictional alternative medical education retention history."),"collector")
        replay(alternative)
        with self.assertRaises(ValueError):replay(alternative,checkpoint(self.l))
    def test_bad_bundle(self):
        b=bundle();b["sources"][0]["text"]="tampered"
        with self.assertRaises(ValueError):import_bundle(new(),b,"collector")
    def test_proposal_offsets(self):
        with self.assertRaises(ValueError):propose(self.l,"proposer",self.v,0,10000,"reason","proposal")
    def test_self_review(self):
        l,c=self.case()
        with self.assertRaises(ValueError):self.review(l,c,"proposer")
    def test_duplicate_review(self):
        l,c=self.case();l=self.review(l,c)
        with self.assertRaises(ValueError):self.review(l,c)
    def test_quorum(self):
        l,c=self.case();l=self.review(l,c)
        with self.assertRaises(ValueError):self.resolve(l,c)
    def test_dissent(self):
        l,c=self.case();l=self.review(l,c);l=self.review(l,c,"reviewer-2","oppose")
        with self.assertRaises(ValueError):self.resolve(l,c)
    def test_resolution_and_closed_case(self):
        l,c=self.case();l=self.review(l,c);l=self.review(l,c,"reviewer-2");l=self.resolve(l,c)
        self.assertEqual(replay(l)["cases"][c]["status"],"ready_for_external_review")
        with self.assertRaises(ValueError):self.review(l,c,"reviewer-3")
    def test_resolver_distinct(self):
        l,c=self.case();l=self.review(l,c);l=self.review(l,c,"reviewer-2")
        with self.assertRaises(ValueError):self.resolve(l,c,"reviewer-1")
    def test_superseded_source(self):
        l,c=self.case();l=self.review(l,c);l=self.review(l,c,"reviewer-2")
        l,_=import_bundle(l,bundle("Fictional updated medical education retention measure."),"collector")
        with self.assertRaises(ValueError):self.resolve(l,c)
    def test_summary_redaction(self):
        l,c=self.case();s=json.dumps(public_summary(l))
        self.assertNotIn("Review wording",s);self.assertNotIn("Fictional medical education",s)
    def test_lock(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"ledger.json";p.with_name(p.name+".lock").touch()
            with self.assertRaises(ValueError):mutate(p,lambda old:(old,None))
    def test_atomic_save_and_load(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"ledger.json"
            mutate(p,lambda old:(self.l,None))
            self.assertEqual(load(p),self.l);self.assertFalse(p.with_name(p.name+".lock").exists())
    def test_duplicate_json_keys(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"x";p.write_text('{"x":1,"x":2}')
            with self.assertRaises(ValueError):load(p)
    def test_time_order(self):
        with self.assertRaises(ValueError):append(self.l,"proposer","unknown",{},at="2000-01-01T00:00:00+00:00")
