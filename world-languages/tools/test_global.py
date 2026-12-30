from playwright.sync_api import sync_playwright
import json,gzip,itertools,collections,pathlib,unicodedata,os
root=pathlib.Path(__file__).resolve().parent.parent/'data'
m=json.loads((root/'manifest.json').read_text()); rows=json.loads((root/'sentences.json').read_text())
v=m['varieties']; assert len(v)==204 and len({r[0] for r in v})==204
packs={}
for c,name,script,f in v:
 if f not in packs:packs[f]=json.loads(gzip.decompress((root/(f+'.gz')).read_bytes()))
 assert len(packs[f][c])==160 and all(isinstance(s,str) and s.strip() for s in packs[f][c])
 assert all('\ufffd' not in s for s in packs[f][c])
assert len(rows)==160 and len({r['id'] for r in rows})==160 and collections.Counter(r['topic'] for r in rows)==dict(travel=40,communication=40,science=40,culture=40)
assert all(r['url'].startswith('https://en.wiki') for r in rows)
texts={c:packs[f][c] for c,_,_,f in v}
assert len(list(itertools.permutations(texts,2)))==m['nRoutes']==41412
# Exhaustively assert every route has aligned 160 pairs, and different varieties.
for source,target in itertools.permutations(texts,2):
 assert source!=target and len(texts[source])==len(texts[target])==160
assert sum(len(x) for x in texts.values())==m['nEntries']==32640
assert sum(len({unicodedata.normalize('NFC',s).strip() for s in x}) for x in texts.values())==m['uniqueWithinVariety']==32638
atlas=json.loads(gzip.decompress((root/'glottolog.json.gz').read_bytes())); assert len(atlas)==len({r[0] for r in atlas})==22396
assert collections.Counter(r[2] for r in atlas)==dict(language=8623,dialect=13773)
print('PASS data: 204 varieties, all 41,412 ordered pairs, 32,640 entries, 22,396 identifiers')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote','--single-process'])
 ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
 page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('NABD_TEST_URL','http://127.0.0.1:8768/world-languages/global.html'),wait_until='networkidle')
 page.locator('#global-card .phrase').wait_for(timeout=15000)
 assert page.locator('#source option').count()==204 and page.locator('#target option').count()==204
 assert page.locator('#source').input_value()=='arb_Arab'
 assert page.locator('#target').input_value()=='eng_Latn'
 page.get_by_role('button',name='اكشف المعنى',exact=True).click(); assert page.locator('.phrase-meaning').inner_text()==texts['arb_Arab'][0]
 page.get_by_role('button',name='اختبار المعنى',exact=True).click()
 page.locator('.answer-choices button').filter(has_text=texts['arb_Arab'][0]).click()
 assert 'صحيح' in page.locator('#global-card .feedback').inner_text()
 assert '1 / 160' in page.locator('#pair-progress').inner_text()
 page.get_by_role('button',name='كتابة',exact=True).click()
 page.locator('.writing').fill(texts['eng_Latn'][0]);page.get_by_role('button',name='تحقق',exact=True).click();assert 'صحيح' in page.locator('#global-card .feedback').inner_text()
 page.locator('#global-next').click();page.locator('.writing').fill('incorrect answer');page.get_by_role('button',name='تحقق',exact=True).click();assert 'النص المعتمد' in page.locator('#global-card .feedback').inner_text()
 page.get_by_role('button',name='المراجعة المستحقة',exact=False).click();assert page.locator('#global-card .phrase').inner_text()==texts['eng_Latn'][1]
 page.locator('#source').select_option('jpn_Jpan');page.locator('#target').select_option('yor_Latn');page.wait_for_function("document.getElementById('pair-status').textContent.includes('yor_Latn')");assert page.locator('#global-card .phrase').inner_text()==texts['yor_Latn'][0]
 page.locator('#swap').click();page.wait_for_function("document.getElementById('pair-status').textContent.includes('jpn_Jpan')");assert page.locator('#global-card .phrase').inner_text()==texts['jpn_Jpan'][0]
 page.locator('#topic').select_option('2');page.locator('#lesson').select_option('3');assert page.locator('#global-card .phrase').inner_text()==texts['jpn_Jpan'][110]
 page.locator('#target').select_option('yor_Latn');assert 'مختلفتين' in page.locator('#pair-status').inner_text();page.locator('#target').select_option('jpn_Jpan');page.wait_for_function("document.getElementById('pair-status').textContent.includes('jpn_Jpan')")
 page.locator('#load-atlas').click();page.wait_for_function("document.getElementById('glotto-status').textContent.includes('13,773')",timeout=20000)
 assert page.locator('#glotto-list .atlas-row').count()==24
 page.locator('#glotto-search').fill('cent2045');assert page.locator('#glotto-list .atlas-row').count()==1
 page.locator('#glotto-list button').filter(has_text='دفتر').click()
 assert 'cent2045' in page.locator('#note-lang').input_value()
 page.locator('#note-text').fill('Example <script>');page.locator('#note-meaning').fill('معنى');page.locator('#note-source').fill('Teacher');page.get_by_role('button',name='أضف البطاقة').click()
 assert page.locator('#note-list .note-card').count()==1
 page.locator('#note-list button').filter(has_text='اكشف المعنى').click();assert 'معنى' in page.locator('#note-list').inner_text()
 page.locator('#global-switch').click();assert page.locator('html').get_attribute('dir')=='ltr'
 with page.expect_download() as dl:page.locator('#export-global').click()
 export=json.load(open(dl.value.path()));assert export['credential']==False and len(export['notes'])==1
 page.locator('#download-pair').click();page.wait_for_function("document.getElementById('pair-offline-status').textContent.includes('available offline')",timeout=20000)
 ctx.set_offline(True);page.reload(wait_until='domcontentloaded');page.locator('#global-card .phrase').wait_for(timeout=15000);assert page.locator('#target').input_value()=='jpn_Jpan';assert page.locator('#note-list .note-card').count()==1
 ctx.set_offline(False)
 # Exercise every actual target variety as a browser selection, covering every pack.
 page.locator('#source').select_option('eng_Latn');page.wait_for_function("document.getElementById('pair-status').textContent.includes('eng_Latn')")
 for code in texts:
  if code=='eng_Latn':continue
  page.locator('#target').select_option(code)
  page.wait_for_function("(code)=>document.getElementById('pair-status').textContent.includes(code)&&document.querySelector('#global-card .phrase')!==null",arg=code,timeout=15000)
  assert page.locator('#global-card .phrase').text_content()==texts[code][0],code
 print('PASS 203 actual target selectors in Chromium; all packs loaded')
 page.locator('#target').select_option('rus_Cyrl');page.wait_for_function("document.getElementById('pair-status').textContent.includes('rus_Cyrl')")
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 page.screenshot(path='preview-global-desktop.png',full_page=False)
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path='preview-global-mobile.png',full_page=False)
 assert not errors,errors
 print('PASS browser: Arabic/English, 204 selectors, pair swap, topic/unit, quiz, writing, review, catalog, notebook, export, offline reload, 4 display widths; no JS exceptions')
 browser.close()
