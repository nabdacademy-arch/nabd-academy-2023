import copy, json, unittest
from pathlib import Path
from unittest.mock import patch
from nabd import build, verify, Firecrawl, report

class AdversarialTests(unittest.TestCase):
    def setUp(self):
        fixture = json.loads((Path(__file__).parents[1] / 'examples/synthetic.json').read_text())
        self.bundle = build(fixture['query'], fixture['documents'], 'synthetic')

    def test_source_identity_changed(self):
        self.bundle['sources'][0]['url'] = 'https://example.org/substitute'
        self.assertTrue(verify(self.bundle))

    def test_offset_changed(self):
        self.bundle['evidence'][0]['start'] += 1
        self.assertTrue(verify(self.bundle))

    def test_duplicate_evidence(self):
        self.bundle['evidence'].append(copy.deepcopy(self.bundle['evidence'][0]))
        self.assertTrue(verify(self.bundle))

    def test_orphaned_review(self):
        self.bundle['review_queue'][0]['a'] = 'E-nonexistent'
        self.assertTrue(verify(self.bundle))

    def test_redirect_outside_allowlist(self):
        fc = Firecrawl('mock', ('nih.gov',))
        hits = {'web': [{'url': 'https://nih.gov/x'}]}
        page = {'markdown': 'Medical education data.', 'metadata': {'sourceURL':'https://other.example.org/x','statusCode':200}}
        with patch.object(fc, 'request', side_effect=[hits, page]):
            docs, failures, _ = fc.collect('medical education', 1)
        self.assertFalse(docs)
        self.assertEqual(len(failures), 1)

    def test_provider_routed_result(self):
        fc = Firecrawl('mock', ('nih.gov',))
        hits = {'web': [{'url': 'https://nih.gov/x'}]}
        page = {'markdown':'Medical education data.', 'metadata':{'sourceURL':'https://nih.gov/x','statusCode':200,'provider':{'id':'mock'}}}
        with patch.object(fc,'request',side_effect=[hits,page]):
            docs, failures, _ = fc.collect('medical education',1)
        self.assertFalse(docs)
        self.assertEqual(len(failures),1)

    def test_context_not_contradiction(self):
        self.assertTrue(all(p['status']=='requires_human_review' for p in self.bundle['review_queue']))
        self.assertIn('Research triage only',report(self.bundle))

if __name__ == '__main__': unittest.main()
