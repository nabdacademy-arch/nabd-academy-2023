import unittest, tempfile, pathlib, datetime, json
from unittest.mock import patch
import intelligence as m
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.old=m.DB; m.DB=pathlib.Path(self.tmp.name)/'test.db'
    def tearDown(self): m.DB=self.old; self.tmp.cleanup()
    def example(self):
        return {'id':'000123-2026','ocid':'ocds-test','tag':['tender'],'date':'2026-12-01','buyer':{'name':'Fixture buyer'},'tender':{'title':'Fixture tender','status':'active','tenderPeriod':{'endDate':(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(days=10)).isoformat()},'value':{'amount':15000,'currency':'GBP'},'items':[{'classification':{'id':'72200000'}}]}}
    def test_uk_valid(self):
        x=m.normalize_uk(self.example()); self.assertEqual(x['sector'],'IT'); self.assertEqual(x['value'],15000); self.assertTrue(x['url'].endswith('000123-2026'))
    def test_uk_cancelled(self):
        r=self.example();r['tender']['status']='cancelled';self.assertIsNone(m.normalize_uk(r))
    def test_uk_expired(self):
        r=self.example();r['tender']['tenderPeriod']['endDate']='2000-01-01T00:00:00Z';self.assertIsNone(m.normalize_uk(r))
    def test_uk_award(self):
        r=self.example();r['tag']=['award'];self.assertIsNone(m.normalize_uk(r))
    def test_uk_malformed_id(self):
        r=self.example();r['id']='../../x';self.assertIsNone(m.normalize_uk(r))
    def test_cache_round_trip(self):
        a,items=m.collect('UK FTS',lambda:[m.normalize_uk(self.example())]);self.assertEqual(a['state'],'fresh'); b,again=m.collect('UK FTS',lambda:None,False);self.assertEqual(b['state'],'cached');self.assertEqual(items,again);self.assertEqual(a['digest'],b['digest'])
    def test_failure_fallback(self):
        m.collect('TED',lambda:[{'id':'fixture'}]);
        def fail():raise TimeoutError()
        a,items=m.collect('TED',fail);self.assertEqual(a['state'],'cached');self.assertEqual(items,[{'id':'fixture'}]);self.assertEqual(a['error'],'TimeoutError')
    def test_no_data_failure(self):
        a,items=m.collect('TED',lambda:1/0);self.assertEqual(a['state'],'unavailable');self.assertEqual(items,[])
    def test_partial_feed(self):
        with patch.object(m,'fetch_uk',side_effect=TimeoutError):
            j=m.feed(lambda:[{'id':'fixture'}]);self.assertEqual(len(j['items']),1);self.assertEqual(j['sources'][1]['state'],'unavailable')
if __name__=='__main__':unittest.main(verbosity=2)
