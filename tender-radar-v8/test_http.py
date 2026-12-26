import os, tempfile, threading, json, urllib.request, urllib.error, http.cookiejar, unittest
from pathlib import Path
import commerce as c
import app
from http.server import ThreadingHTTPServer
class HTTPTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.temp=tempfile.TemporaryDirectory();c.DATA=Path(cls.temp.name);c.init();cls.server=ThreadingHTTPServer(('127.0.0.1',0),app.CommercialHandler);cls.origin='http://127.0.0.1:'+str(cls.server.server_port);threading.Thread(target=cls.server.serve_forever,daemon=True).start()
 @classmethod
 def tearDownClass(cls):cls.server.shutdown();cls.server.server_close();cls.temp.cleanup()
 def browser(self):return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 def request(self,b,route,data=None,origin=None):
  raw=json.dumps(data).encode() if data is not None else None;headers={'Origin':origin or self.origin,'X-Radar-Request':'1','Content-Type':'application/json'} if raw else {};r=b.open(urllib.request.Request(self.origin+route,data=raw,headers=headers),timeout=10);return r
 def test_flow(self):
  a,b=self.browser(),self.browser();api='/api/commercial/'
  for client,email in [(a,'a@http.test'),(b,'b@http.test')]:self.request(client,api+'register',{'email':email,'company':email,'password':'secure-password-123'}).close()
  self.request(a,api+'radar-state',{'state':{'bids':{'secret':'<script>test</script>'}}}).close()
  with self.request(a,'/company-radar') as r: page=r.read().decode();self.assertIn('window.RADAR_CLOUD_STATE=',page);self.assertIn('\\u003cscript>',page)
  with self.request(b,'/company-radar') as r:self.assertNotIn('secret',r.read().decode().split('window.RADAR_CLOUD_STATE=')[1].split('</script>')[0])
  self.request(a,api+'logout',{}).close()
  with self.assertRaises(urllib.error.HTTPError) as ex:self.request(a,'/company-radar')
  self.assertEqual(ex.exception.code,401)
 def test_origin(self):
  with self.assertRaises(urllib.error.HTTPError) as ex:self.request(self.browser(),'/api/commercial/login',{'email':'a@http.test','password':'x'},'https://foreign.test')
  self.assertEqual(ex.exception.code,403)
if __name__=='__main__':unittest.main(verbosity=2)
