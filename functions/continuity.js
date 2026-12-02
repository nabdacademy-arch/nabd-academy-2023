const primary = "https://nabdacademy-arch.github.io/nabd-academy-2023/";
const backup = "/nabd-academy-2023/";
export async function onRequestGet({request}) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 4500);
  let target = backup;
  try {
    const response = await fetch(primary, {
      redirect: "error",
      signal: abort.signal,
      headers: {"Accept":"text/html","Cache-Control":"no-cache"},
      cf: {cacheTtl:0, cacheEverything:false}
    });
    if (response.ok && (response.headers.get("content-type") || "").includes("text/html")) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      try {
        while (text.length < 262144) {
          const {done,value} = await reader.read();
          if (done) break;
          text += decoder.decode(value,{stream:true});
          if (text.includes("nabdNeoHome")) { target = primary; break; }
        }
      } finally { reader.cancel().catch(()=>{}); }
    }
  } catch (_) { /* fail closed to the local mirror, not a user supplied host */ }
  finally { clearTimeout(timer); }
  return new Response(null,{status:302,headers:{"Location":target,"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
}
