#!/usr/bin/env python3
"""Build a source-metadata-screened candidate catalog; no clinical review implied."""
import collections
import html
import json
import pathlib
import re
import time
import urllib.parse
import urllib.request
import urllib.error
SEEDS = [["X-ray","chest","X-rays of the chest"],["X-ray","bone","X-rays of the hands"],["MRI","brain","MRI brain images"],["CT","neck","Computed tomography of paranasal sinuses"],["Ultrasound","renal","Ultrasound images of kidneys"],["Ultrasound","breast","Ultrasound images of breast"],["Ultrasound","neck","Ultrasound images of the thyroid gland"],["CT","abdomen","CT images of a normal abdomen and pelvis"],["CT","heart","Computed tomography images of the heart"],["CT","spine","Computed tomography images of the spine"],["Ultrasound","pelvis","Ultrasound images of uterus"],["Ultrasound","liver","Ultrasound images of livers"],["MRI","bone","Magnetic resonance imaging of the knee"],["X-ray","pelvis","X-rays of the male pelvis"],["X-ray","pelvis","X-rays of the female pelvis"],["X-ray","bone","X-rays of the feet"],["CT","chest","Computed tomography images of the thorax"],["CT","brain","CT images of brain"],["Ultrasound","liver","Ultrasound images of gallbladder"],["Ultrasound","heart","Echocardiography"],["CT","bone","CT images of the lower extremities"],["MRI","brain","Magnetic resonance imaging of the brain"],["CT","neck","Computed tomography images of the neck"],["X-ray","chest","X-rays of normal chest"]]

TARGET=1200
REGIONS={
"brain":"brain OR cerebral OR intracranial OR head",
"spine":"spine OR vertebra OR spinal OR lumbar OR cervical",
"chest":"chest OR lung OR thorax OR pulmonary",
"heart":"heart OR cardiac OR coronary OR aorta OR vascular",
"bone":"fracture OR bone OR knee OR hip OR shoulder OR wrist OR ankle OR femur",
"abdomen":"abdomen OR bowel OR stomach OR intestine OR appendix OR colon",
"liver":"liver OR hepatic OR gallbladder OR biliary OR pancreas OR spleen",
"renal":"kidney OR renal OR bladder OR ureter",
"pelvis":"pelvis OR uterus OR ovary OR prostate OR fetal OR pregnancy",
"breast":"breast OR mammography OR mammogram",
"neck":"thyroid OR neck OR sinus OR orbital OR salivary"}
MODES={
"X-ray":["Medical X-rays by body part or organ","X-rays of human diseases and disorders"],
"CT":["Computed tomography images by region","CT images of human diseases and disorders"],
"MRI":["Magnetic resonance imaging by body part or organ","MRI of human diseases and disorders"],
"Ultrasound":["Medical ultrasound by body part or organ","Ultrasound images of human diseases and disorders"],
"PET":["PET images","PET-CT images"],
"Scintigraphy":["Scintigraphy images","Scintigraphy images of diseases and disorders"]}
BAD=re.compile(r"\b(logo|icon|diagram|schematic|machine|scanner|equipment|room|facility|portrait|photograph|poster|certificate|animal|dog|cat|mouse|rat|horse|veterinary|canine|feline|zebrafish|murine|rabbit|macaque|monkey|phantom|simulation|synthetic)\b",re.I)
LIC=re.compile(r"^(CC BY(?:-SA)?(?:\s|$)|CC0(?:\s|$)|Public domain$)",re.I)
def plain(s):
    return ' '.join(html.unescape(re.sub('<[^>]*>',' ',str(s or ''))).split())
def url(s,host=None):
    try:
        p=urllib.parse.urlparse(s or '')
        return s if p.scheme=='https' and (not host or p.hostname==host) else ''
    except (TypeError,ValueError): return ''
def normalize(p,mode,region):
    i=next(iter(p.get('imageinfo',[])),{})
    m=i.get('extmetadata',{})
    def val(k): return plain(m.get(k,{}).get('value',''))
    w,h=i.get('width',0),i.get('height',0)
    title=p.get('title','').removeprefix('File:').replace('_',' ')
    if i.get('mime') not in ('image/jpeg','image/png','image/webp') or min(w,h)<720 or max(w,h)<1080 or not i.get('sha1') or not title or BAD.search(title): return
    license=val('LicenseShortName'); artist=val('Artist'); licurl=url(m.get('LicenseUrl',{}).get('value'))
    if not LIC.match(license) or (license.startswith('CC BY') and (not artist or not licurl)): return
    original=url(i.get('url'),'upload.wikimedia.org'); source=url(i.get('descriptionurl'),'commons.wikimedia.org')
    if not original or not source: return
    return dict(id=str(p['pageid']),sha1=i['sha1'],title=title,mod=mode,region=region,width=w,height=h,url=original,thumb=url(i.get('thumburl'),'upload.wikimedia.org') or original,source=source,license=license,licenseUrl=licurl,artist=artist,credit=val('Credit'))
def search(query,continuation):
    params=dict(action='query',format='json',formatversion='2',prop='imageinfo',iiprop='url|size|sha1|mime|extmetadata',iiurlwidth='400',iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist|Credit',maxlag='5')
    if query.startswith('Category:'):
        params.update(generator='categorymembers',gcmtitle=query,gcmtype='file',gcmnamespace='6',gcmlimit='50')
    else:
        params.update(generator='search',gsrnamespace='6',gsrlimit='50',gsrsearch=query)
    params.update(continuation)
    req=urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params),headers={'User-Agent':'NABD-Open-Imaging-Atlas/1.0 (https://github.com/nabdacademy-arch/nabd-academy-2023)'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req,timeout=45) as response: data=json.load(response)
            if 'error' in data:
                if data['error'].get('code')=='maxlag': raise OSError('maxlag')
                print('API rejected search:',data['error'].get('code'),flush=True); return {}
            return data
        except (OSError,ValueError) as e:
            print('Retry:',type(e).__name__,str(e)[:100],flush=True);time.sleep(3*(attempt+1))
    return {}
def main():
    seen=set();ids=set();records=[];counts=collections.Counter();attempted=0
    jobs=[(mode,region,'Category:'+cat) for mode,region,cat in SEEDS]
    # Fallback: simple search terms, no recursive-category or numeric search syntax.
    synonyms={'X-ray':'radiograph','CT':'CT scan','MRI':'MRI','Ultrasound':'ultrasound','PET':'PET scan','Scintigraphy':'scintigraphy'}
    for pos in range(3):
        for region,terms in REGIONS.items():
            word=terms.split(' OR ')[min(pos,len(terms.split(' OR '))-1)]
            for mode,term in synonyms.items(): jobs.append((mode,region,term+' '+word+' filetype:bitmap'))
    # Round-robin pages across organ/modalities to avoid one dominant category.
    pending=collections.deque((m,r,q,{},0) for m,r,q in jobs)
    while pending and len(records)<TARGET:
        mode,region,q,cont,round_no=pending.popleft()
        if counts[region]>=180: continue
        result=search(q,cont)
        pages=result.get('query',{}).get('pages',[]); attempted+=len(pages)
        for p in pages:
            row=normalize(p,mode,region)
            if not row or row['sha1'] in seen or row['id'] in ids or counts[region]>=180: continue
            records.append(row);seen.add(row['sha1']);ids.add(row['id']);counts[region]+=1
            if len(records)>=TARGET: break
        if result.get('continue') and counts[region]<180 and round_no<9: pending.append((mode,region,q,result['continue'],round_no+1))
        print('Indexed',len(records),'scanned',attempted,'region',region,'mode',mode,'query',q,'returned',len(pages),flush=True);time.sleep(.6)
    destination=pathlib.Path('assets/data/nabd-imaging-catalog.json')
    destination.parent.mkdir(parents=True,exist_ok=True)
    destination.write_text(json.dumps(dict(version=2,source='Wikimedia Commons',status='source metadata screened; independent clinical review pending',target=TARGET,records=records,region_counts=dict(counts),scanned=attempted),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print('Final',len(records),'organ groups',dict(counts),flush=True)
    if len(records)<1000 or len([n for n in counts.values() if n>=10])<9: raise SystemExit('Quality/coverage gate not met; catalog must not be advertised as complete.')
if __name__=='__main__': main()
