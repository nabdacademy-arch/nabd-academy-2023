import unittest
from crossref_pilot import extract
class CrossrefPilotTests(unittest.TestCase):
    def test_reported_correction(self):
        record={"DOI":"10.1234/notice","update-to":[{"DOI":"10.1234/original","type":"correction"}]}
        self.assertEqual(extract([record,record]),[{"notice_doi":"10.1234/notice","original_doi":"10.1234/original","reported_update_type":"correction"}])
    def test_bad_doi_and_self_reference(self):
        record={"DOI":"10.1234/notice","update-to":[{"DOI":"invalid","type":"correction"},{"DOI":"10.1234/NOTICE","type":"correction"},{"DOI":"10.1234/other","type":"unrecognized"}]}
        self.assertEqual(extract([record]),[])
