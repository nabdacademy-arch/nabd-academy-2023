"""Chromium DOM tests; no live services, no tracking or purchase."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re
ROOT=Path(__file__).resolve().parent
OUT=ROOT.parent
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((ROOT/'landing.html').read_text(),wait_until='domcontentloaded')
    assert page.locator('#demoScore').inner_text()=='70%'
    assert page.locator('#gross').inner_text()=='$455'
    assert page.locator('#net').inner_text()=='$356'
    page.screenshot(path=str(OUT/'Tender_Radar_V8_Desktop.png'))
    page.locator('#sector').select_option('health')
    assert 'المرضى' in page.locator('#demoTitle').inner_text()
    page.locator('#keywords').fill('equipment,equipment,monitoring')
    assert page.locator('#demoScore').inner_text()=='70%'
    page.locator('#experience').select_option('no')
    assert 'مانع محتمل' in page.locator('#demoChecks').inner_text()
    page.locator('#lang').click()
    assert page.locator('html').get_attribute('dir')=='ltr'
    assert 'Patient' in page.locator('#demoTitle').inner_text()
    page.locator('#rate').fill('0');assert page.locator('#net').inner_text()=='-$99'
    assert 'not be right' in page.locator('#roiMessage').inner_text()
    page.locator('#rate').fill('25');page.locator('#roiPlan').select_option('299');assert page.locator('#net').inner_text()=='$156'
    page.locator('#roiPlan').select_option('99')
    page.locator('#roi').screenshot(path=str(OUT/'Tender_Radar_V8_ROI.png'))
    assert page.locator('a[href="portal.html?plan=professional"]').count()==1
    page.set_viewport_size({'width':390,'height':844});page.locator('#lang').click();page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(350)
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    page.screenshot(path=str(OUT/'Tender_Radar_V8_Mobile.png'))
    page.locator('#demo').screenshot(path=str(OUT/'Tender_Radar_V8_Demo.png'))
    assert not errors,errors
    browser.close()
print('V8 browser: initial calculation, sector, duplicate keywords, eligibility warning, language, negative ROI, plan price, link and mobile fit passed.')
