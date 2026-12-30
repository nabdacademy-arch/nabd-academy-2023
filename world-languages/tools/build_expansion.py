import csv,json,pathlib,re,collections,hashlib,unicodedata,gzip,sys
R=pathlib.Path(__file__).resolve().parent; src=pathlib.Path(sys.argv[1]); out=R.parent; data=out/'data';data.mkdir(exist_ok=True)
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
ds=src/'flores200_dataset'; ls=sorted((ds/'dev').glob('*.dev')); trans={p.stem:p.read_text(encoding='utf-8').splitlines() for p in ls}; assert len(trans)==204 and all(len(v)==997 for v in trans.values())
meta=list(csv.DictReader((ds/'metadata_dev.tsv').open(),delimiter='\t')); english=trans['eng_Latn']; buckets=collections.defaultdict(list)
seen=set()
for i,m in enumerate(meta):
 topic=m['topic'].lower(); text=english[i]; low=text.lower()
 if i+1 in {509,510,909,911,906,504,391,650,787,955,964,677,842,895,984,986,411,475,444,607,768,729,373}:continue
 if re.search(r'(piracy|disease|influenza|syndrome|neurological|disability|censorship|vpn|conflict|invaded|soldiers|arson|accidents|accident|danger|dangerous)',low):continue
 if m['domain'] not in ('wikibooks','wikivoyage'):continue
 if re.search(r'war|battle|crime|death|funeral|disease|first aid|radiography|medicine|health|race|religion|alchohol|sikhism|monarch|revolution|military|disaster|safety|accident|mysticism|psychology|psycology',topic):continue
 if re.search(r'\b(kill|killed|weapon|bomb|suicide|sex|murder|slave|slaves|racist|rape|drugs|cancer|shooting|gun|guns|attack|assault|died|dead|death|drunk|alcohol|war|battle|violent|religion)\b',low):continue
 if len(text.split())<5 or len(text.split())>32 or len(text)>200:continue
 if text in seen:continue
 seen.add(text)
 if 'language' in topic or 'communication' in topic or 'learning' in topic or 'education' in topic or 'study' in topic or 'internet' in topic: b='communication'
 elif m['domain']=='wikibooks' and re.search(r'science|biology|solar|elements|how.things|computer|photograph|animal|matter|technology',topic):b='science'
 elif 'travel' in topic or 'tourism' in topic or m['domain']=='wikivoyage' and re.search(r'food|work|photograph|sailing|weather|sports',topic):b='travel'
 else:b='culture'
 buckets[b].append(i)
print({k:len(v) for k,v in buckets.items()})
selected=[]
for k in ('travel','communication','science','culture'):
 # Prefer shortest, and alternate source articles to diversify.
 by=collections.defaultdict(list)
 for i in sorted(buckets[k],key=lambda i:(len(english[i].split()),i)):by[meta[i]['URL']].append(i)
 count=0
 while count<40:
  prev=count
  for group in by.values():
   if group and count<40:selected.append((k,group.pop(0)));count+=1
  if count==prev:raise ValueError(k)
assert len(selected)==160 and len({i for _,i in selected})==160
# Require all languages have text for every selected row. Same source text is allowed
# across language/script varieties; count separately and report exact unique within variety.
rows=[{'id':i+1,'topic':k,'url':meta[i]['URL'],'sourceTopic':meta[i]['topic']} for k,i in selected]
dump(data/'sentences.json',rows)
with (src/'selected-english.txt').open('w') as f:
 for k,i in selected:f.write(f"{k} {i+1}: {english[i]}\n")
gl=list(csv.DictReader((src/'glotto-pinned.csv').open()))
atlas=sorted([[r['Glottocode'],r['Name'],r['Level'],r['ISO639P3code'],r['Macroarea']] for r in gl if r['Level'] in ('language','dialect')],key=lambda r:(r[1].casefold(),r[0]))
assert len(atlas)==len(set(r[0] for r in atlas))==22396
dump(data/'glottolog.json',atlas)
# IANA originally parsed directory; name mapping for ISO-3 via Glottolog. Supplement with common aliases.
iso={r[3]:r[1] for r in atlas if r[2]=='language' and r[3]}
names={'eng':'English','arb':'Modern Standard Arabic','apc':'North Levantine Arabic','ajp':'South Levantine Arabic','zho':'Chinese','yue':'Cantonese','pes':'Western Persian','prs':'Dari','cmn':'Mandarin Chinese'}
codes=list(trans); packs=[]
for ix in range(0,len(codes),8):
 subset=codes[ix:ix+8]; name=f'pack-{ix//8:02d}.json'
 payload={c:[trans[c][i] for _,i in selected] for c in subset};assert all(len(v)==160 and all(s.strip() for s in v) for v in payload.values());dump(data/name,payload)
 for c in subset:
  code,script=c.split('_');packs.append([c,names.get(code,iso.get(code,code)),script,name])
unique=sum(len({unicodedata.normalize('NFC',trans[c][i]).strip() for _,i in selected}) for c in codes)
manifest={'version':'2026-12-30-v2','varieties':packs,'nSentences':160,'nEntries':len(codes)*160,'uniqueWithinVariety':unique,'nRoutes':len(codes)*(len(codes)-1),'nISO':len({c.split('_')[0] for c in codes}),'glottolog':{'count':len(atlas),'language':sum(r[2]=='language' for r in atlas),'dialect':sum(r[2]=='dialect' for r in atlas),'version':'5.4','doi':'https://doi.org/10.5281/zenodo.24101243'},'sources':{'floresSha256':hashlib.sha256((src/'flores.tar.gz').read_bytes()).hexdigest(),'glottologSha256':hashlib.sha256((src/'glotto-pinned.csv').read_bytes()).hexdigest()}}
dump(data/'manifest.json',manifest);print(manifest['nEntries'],manifest['uniqueWithinVariety'],manifest['nRoutes'],manifest['nISO']);print(collections.Counter(k for k,i in selected))

for p in data.glob('*.json'):
 if p.name in ('manifest.json','sentences.json'):continue
 p.with_suffix('.json.gz').write_bytes(gzip.compress(p.read_bytes(),mtime=0,compresslevel=9));p.unlink()
