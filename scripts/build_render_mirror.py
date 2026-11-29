"""Build a public-only Render mirror, with the existing Pages path preserved."""
from pathlib import Path, PurePosixPath
import shutil, subprocess, json, re
root = Path(__file__).resolve().parents[1]
out = root / "render-public"
prefix = out / "nabd-academy-2023"
extensions = {".html",".htm",".css",".js",".mjs",".png",".jpg",".jpeg",".webp",".avif",".gif",".svg",".ico",".woff",".woff2",".ttf",".otf",".mp4",".webm",".mp3",".ogg",".wav",".glb",".gltf",".wasm",".webmanifest",".json"}
blocked = {"supabase","scripts","tests","test","docs","node_modules","render-public","private","secrets","backups","backup"}
def allowed(name):
    p = PurePosixPath(name)
    return (not p.is_absolute() and all(not x.startswith(".") and x.lower() not in blocked for x in p.parts)
        and p.suffix.lower() in extensions
        and not re.search(r"(^|[._-])(secret|credentials?|service.role|private.key|dump|backup)([._-]|$)", p.name, re.I)
        and (p.suffix.lower() != ".json" or p.parts[0] in {"assets","data","learning","infinity","v11"}))
assert allowed("index.html") and allowed("assets/js/config.js")
assert not allowed(".github/workflows/file.yml") and not allowed("supabase/functions/file.js")
assert not allowed("assets/credentials.json") and not allowed("student-records.pdf")
if out.exists():
    if out.is_symlink(): raise SystemExit("Unsafe output path")
    shutil.rmtree(out)
out.mkdir()
prefix.mkdir()
files = subprocess.check_output(["git","ls-files","-z"],cwd=root).decode().split("\0")
count = 0
for name in files:
    if not name or not allowed(name): continue
    src = root / name
    if not src.is_file() or src.is_symlink() or not src.resolve().is_relative_to(root): continue
    for dest in (out / name,prefix / name):
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(src,dest)
    count += 1
for path in ("index.html","nabd-cortex.html","assets/js/config.js"):
    if not (prefix/path).is_file(): raise SystemExit("Missing required public asset: "+path)
# Distinct entry point: never changes the existing homepage or handles credentials.
entry = """<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>بوابة استمرارية أكاديمية نبض للعلوم الطبية</title><style>body{font:18px system-ui,sans-serif;margin:2rem auto;padding:1rem;max-width:42rem;line-height:1.8}a{display:block;margin:1rem 0;color:#075985}</style><h1>أكاديمية نبض للعلوم الطبية</h1><p id="state" role="status">جارٍ فحص الموقع الرئيسي. النسخة الاحتياطية متاحة مباشرة.</p><a id="primary" href="https://nabdacademy-arch.github.io/nabd-academy-2023/">الموقع الرئيسي</a><a href="/nabd-academy-2023/">النسخة الاحتياطية</a><p>قد تتطلب بعض الخدمات تسجيل الدخول مجددًا؛ لا يتم نقل بيانات تسجيل الدخول بين الموقعين.</p><script>
(async()=>{const main=document.getElementById('primary').href;const status=document.getElementById('state');const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),5000);try{const r=await fetch(main,{mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',signal:abort.signal});if(!r.ok||!(await r.text()).includes('nabdNeoHome'))throw Error('unverified');status.textContent='الموقع الرئيسي متاح';location.replace(main);}catch(e){status.textContent='تعذر التحقق من الموقع الرئيسي؛ الانتقال إلى النسخة الاحتياطية';location.replace('/nabd-academy-2023/');}finally{clearTimeout(timer);}})();
</script></html>"""
(out/"continuity.html").write_text(entry,encoding="utf-8")
revision=subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip()
(out/"nabd-mirror-health.json").write_text(json.dumps({"status":"built","revision":revision,"public_files":count}),encoding="utf-8")
print(f"Mirror build validated: {count} tracked public assets; revision {revision}")

# Cloudflare Pages: only the routing endpoint uses a Function; static files remain static.
(out/"_routes.json").write_text(json.dumps({"version":1,"include":["/continuity"],"exclude":[]}),encoding="utf-8")
if sum(1 for f in out.rglob("*") if f.is_file()) > 20000:
    raise SystemExit("Mirror exceeds Cloudflare Pages free file limit")
for f in out.rglob("*"):
    if f.is_file() and f.stat().st_size > 25*1024*1024:
        raise SystemExit("Mirror asset exceeds Cloudflare Pages file limit: "+str(f.relative_to(out)))
