import unittest, copy, tempfile, json
from pathlib import Path
from unittest.mock import patch
from nabd import build, verify, canonical, report, write_bundle, Firecrawl

class Tests(unittest.TestCase):
    def setUp(self):
        f=json.loads((Path(__file__).parents[1]/'examples/synthetic.json').read_text());self.f=f; self.b=build(f['query'],f['documents'],'synthetic')
    def test_spans(self): self.assertEqual(verify(self.b),[]);self.assertGreater(len(self.b['evidence']),0)
    def test_queue(self): self.assertGreater(len(self.b['review_queue']),0);self.assertTrue(all(p['status']=='requires_human_review' for p in self.b['review_queue']))
    def test_tamper(self): self.b['sources'][0]['text']+='x';self.assertTrue(verify(self.b))
    def test_excerpt_tamper(self): self.b['evidence'][0]['excerpt']='made up';self.assertTrue(verify(self.b))
    def test_dedup(self): self.assertEqual(len(build(self.f['query'],self.f['documents']*2,'synthetic')['sources']),3)
    def test_urls(self):
        for url in ['javascript:alert(1)','http://example.org','https://127.0.0.1','https://a.internal','https://user@example.org','https://example.org:81']:
            with self.subTest(url=url), self.assertRaises(ValueError): canonical(url)
    def test_report_xss(self):
        self.b['sources'][0]['title']='<script>alert(1)</script>';self.assertNotIn('<script>',report(self.b));self.assertIn('SYNTHETIC DEMONSTRATION',report(self.b))
    def test_bundle(self):
        with tempfile.TemporaryDirectory() as d:
            write_bundle(self.b,Path(d));self.assertEqual(len(json.loads((Path(d)/'manifest.json').read_text())),2)
    def test_live_mock(self):
        fc=Firecrawl('test',('nih.gov',)); data={'web':[{'url':'https://pubmed.ncbi.nlm.nih.gov/123/'},{'url':'https://example.org/x'}]};scrape={'markdown':'Medical education learning outcomes need independent assessment.','metadata':{'sourceURL':'https://pubmed.ncbi.nlm.nih.gov/123/','statusCode':200}}
        with patch.object(fc,'request',side_effect=[data,scrape]) as call:
            docs,fail,_=fc.collect('medical education',2);self.assertEqual(len(docs),1);self.assertFalse(fail);self.assertEqual(call.call_count,2)
    def test_bad_status(self):
        fc=Firecrawl('test',('nih.gov',));data={'web':[{'url':'https://nih.gov/x'}]};scrape={'markdown':'Not found','metadata':{'statusCode':404}}
        with patch.object(fc,'request',side_effect=[data,scrape]):
            docs,fail,_=fc.collect('medical education',1);self.assertFalse(docs);self.assertEqual(len(fail),1)
    def test_domain_boundary(self):
        fc=Firecrawl('test',('nih.gov',));self.assertFalse(fc.allowed('https://nih.gov.example.org/'));self.assertTrue(fc.allowed('https://pubmed.ncbi.nlm.nih.gov/'))
if __name__=='__main__': unittest.main()
