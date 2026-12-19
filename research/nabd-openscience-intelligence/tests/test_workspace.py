import os, unittest, threading
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from urllib.parse import urlencode
from unittest.mock import patch
from workspace import Workspace

class WorkspaceTests(unittest.TestCase):
    def setUp(self):
        self.server = Workspace(0)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.url = f"http://127.0.0.1:{self.server.server_port}"
    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
    def post(self, mode="demo", token=None, origin=None, **extra):
        body = dict(mode=mode, query="offline medical education learning retention", token=self.server.token if token is None else token, **extra)
        request = Request(self.url+"/research", data=urlencode(body).encode(), headers={"Origin":self.url if origin is None else origin})
        with urlopen(request, timeout=3) as response:
            return response.read().decode()
    def test_home(self):
        with urlopen(self.url, timeout=3) as r:
            self.assertIn("OpenScience Intelligence",r.read().decode())
            self.assertEqual(r.headers["Cache-Control"],"no-store")
    def test_demo(self):
        self.assertIn("SYNTHETIC DEMONSTRATION", self.post())
        self.assertEqual(self.server.remaining,4)
    def test_csrf(self):
        with self.assertRaises(HTTPError) as error:
            self.post(token="invalid")
        self.assertEqual(error.exception.code,403)
    def test_cross_origin(self):
        with self.assertRaises(HTTPError) as error:
            self.post(origin="https://example.org")
        self.assertEqual(error.exception.code,403)
    def test_live_requires_permission(self):
        with patch.dict(os.environ,{"FIRECRAWL_API_KEY":"mock"}):
            with self.assertRaises(HTTPError) as error:
                self.post(mode="live")
        self.assertEqual(error.exception.code,403)
        self.assertEqual(self.server.remaining,4)
    def test_live_mock_and_budget(self):
        from workspace import demo
        s=demo("offline medical education")["sources"][0]
        document={"url":s["url"],"title":s["title"],"markdown":s["text"],"retrieved_at":s["retrieved_at"]}
        with patch.dict(os.environ,{"FIRECRAWL_API_KEY":"mock"}), patch("workspace.Firecrawl.collect",return_value=([document],[],2)):
            self.assertIn("Research triage only",self.post(mode="live",authorize="yes"))
            self.assertEqual(self.server.remaining,3)
            self.server.remaining=0
            with self.assertRaises(HTTPError) as error:
                self.post(mode="live",authorize="yes")
            self.assertEqual(error.exception.code,403)
