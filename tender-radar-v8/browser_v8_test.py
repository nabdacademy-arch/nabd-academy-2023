"""DOM integration via bridge to real local HTTP API; direct navigation is restricted in this environment."""
from playwright.sync_api import sync_playwright
import threading,tempfile,urllib.request,urllib.error,http.cookiejar,json
from pathlib import Path
import commerce,app
from http.server import ThreadingHTTPServer
with tempfile.TemporaryDirectory() as tmp:
 commerce.DATA=Path(tmp);commerce.init();s=ThreadingHTTPServer(('127.0.0.1',0),app.CommercialHandler);threading.Thread(target=s.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{s.server_port}'
 opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 def bridge(path,options):
  raw=options.get('body');req=urllib.request.Request(origin+path,data=raw.encode() if raw else None,headers={'Origin':origin,'X-Radar-Request':'1','Content-Type':'application/json'} if raw else {})
  try:
   with opener.open(req,timeout=10) as r:return {'status':r.status,'body':r.read().decode()}
  except urllib.error.HTTPError as e:return {'status':e.code,'body':e.read().decode()}
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.expose_function('bridge',bridge)
  html=Path(__file__).with_name('portal.html').read_text().replace('new URLSearchParams(location.search)', "new URLSearchParams('?plan=professional')").replace('<script>','<script>window.fetch=async(path,options={})=>{const r=await window.bridge(path,options);return {ok:r.status>=200&&r.status<300,json:async()=>JSON.parse(r.body)}};</script><script>',1)
  page.set_content(html,wait_until='domcontentloaded');page.locator('#co').fill('Atlas Research — Demo');page.locator('#re').fill('atlas@example.test');page.locator('#rp').fill('Example-Secure-Password-123');page.locator('#register button').click();page.locator('#app').wait_for(state='visible',timeout=10000);page.wait_for_function("!document.getElementById('billing').hidden");assert 'PROFESSIONAL' in page.locator('#selectedOffer').inner_text();assert 'لا توجد طلبات' in page.locator('#invoices').inner_text();page.locator('[data-tab=work]').click();page.locator('#sector').fill('Health technology');page.locator('#market').fill('EU, UK');page.locator('#notes').fill('Illustrative pilot account — no real procurement data.');page.locator('#save').click();page.wait_for_function("document.getElementById('notice').textContent.includes('تم الحفظ')");page.screenshot(path='/mnt/data/Tender_Radar_V8_Portal_Company.png',full_page=True);page.locator('[data-tab=billing]').click();page.locator('#plans .primary').first.click();page.wait_for_function("document.getElementById('invoices').textContent.includes('requested')");page.screenshot(path='/mnt/data/Tender_Radar_V8_Portal_Billing.png',full_page=True);page.set_viewport_size({'width':390,'height':844});page.screenshot(path='/mnt/data/Tender_Radar_V8_Portal_Mobile.png',full_page=True);assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth');assert not errors,errors;print('Chromium DOM + actual local API bridge: selected plan, no automatic invoice, registration, save, explicit invoice and mobile passed');browser.close()
 s.shutdown()
