import os,tempfile,unittest,json,base64,io,hmac,hashlib,time
from unittest.mock import patch
os.environ.pop('DATABASE_URL',None)
import commerce as c
from pypdf import PdfWriter
class CommerceTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.old=c.DATA;c.DATA=__import__('pathlib').Path(self.tmp.name);c.init();self.a=c.account(c.register({'email':'a@example.test','company':'Alpha','password':'a-strong-pass-123'}));self.b=c.account(c.register({'email':'b@example.test','company':'Beta','password':'b-strong-pass-123'}))
 def tearDown(self):c.DATA=self.old;self.tmp.cleanup()
 def test_login_logout(self):
  tok=c.login({'email':'a@example.test','password':'a-strong-pass-123'});self.assertEqual(c.account(tok)['id'],self.a['id']);c.logout(tok)
  with self.assertRaises(c.APIError):c.account(tok)
 def test_wrong_password(self):
  with self.assertRaises(c.APIError):c.login({'email':'a@example.test','password':'wrong'})
 def test_workspace_isolation(self):
  c.workspace(self.a['id'],{'workspace':{'sector':'health'}});self.assertEqual(c.workspace(self.b['id'])['workspace'],{});self.assertEqual(c.workspace(self.a['id'])['workspace']['sector'],'health')
 def test_radar_isolation(self):
  c.radar_state(self.a['id'],{'state':{'saved':{'one':True}}});self.assertEqual(c.radar_state(self.b['id'])['state'],{});self.assertTrue(c.radar_state(self.a['id'])['state']['saved']['one'])
 def test_invoice_no_entitlement(self):
  r=c.invoice(self.a['id'],{'plan':'professional','amount':0});self.assertEqual(r['amount'],99);self.assertEqual(c.entitlement(self.a['id'])['plan'],'free');self.assertEqual(c.invoices(self.b['id']),[])
 def test_manual_verified_activation(self):
  r=c.invoice(self.a['id'],{'plan':'starter'});c.activate_invoice(r['id'],'fixture-receipt',30);self.assertEqual(c.entitlement(self.a['id'])['plan'],'starter');self.assertEqual(c.entitlement(self.b['id'])['plan'],'free')
 def test_pdf(self):
  from reportlab.pdfgen import canvas
  f=io.BytesIO();p=canvas.Canvas(f);p.drawString(40,750,'Submission deadline: 15 February 2027');p.showPage();p.drawString(40,750,'Technical specification and required certificate');p.save();r=c.analyze_pdf(self.a['id'],{'pdf':base64.b64encode(f.getvalue()).decode()});self.assertEqual(r['page_count'],2);self.assertTrue(any(e['page']==2 for e in r['evidence']))
 def test_invalid_pdf(self):
  with self.assertRaises(c.APIError):c.extract_pdf(b'not PDF')
 def test_consent(self):
  with self.assertRaises(c.APIError) as e:c.generate(self.a['id'],{});
  self.assertEqual(e.exception.status,400)
 def test_ai_quote_validation(self):
  r=c.invoice(self.a['id'],{'plan':'starter'});c.activate_invoice(r['id'],'fixture-receipt',30)
  output={'summary':'review','requirements':[{'page':1,'quote':'deadline 10 June','category':'deadline'},{'page':1,'quote':'invented','category':'deadline'}]}
  with patch.dict(os.environ,{'OPENAI_API_KEY':'fixture','OPENAI_MODEL':'fixture'}),patch.object(c,'json_request',return_value={'output':[{'type':'message','content':[{'type':'output_text','text':json.dumps(output)}]}]}):
   result=c.generate(self.a['id'],{'consent':True,'pages':[{'page':1,'text':'deadline 10 June'}]});self.assertEqual(len(result['requirements']),1);self.assertEqual(result['discarded_unverified'],1)
 def test_signature(self):
  t=int(time.time());body=b'{"id":"test"}';sig=hmac.new(b'secret',str(t).encode()+b'.'+body,hashlib.sha256).hexdigest();self.assertTrue(c.check_signature(body,f't={t},v1={sig}','secret'));self.assertFalse(c.check_signature(body+b'x',f't={t},v1={sig}','secret'))
 def test_invite(self):
  with patch.dict(os.environ,{'RADAR_PUBLIC':'1','RADAR_INVITE_CODE':'real-secret'}):
   with self.assertRaises(c.APIError):c.register({'email':'new@example.test','company':'New','password':'secure-long-password'})
if __name__=='__main__':unittest.main(verbosity=2)
