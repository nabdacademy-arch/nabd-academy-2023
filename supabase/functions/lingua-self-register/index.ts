// Public new-student registration. Existing users and reviewer roles are never modified.
// Supabase's confirmation flag enables password sessions; actual ownership has NOT been verified.
const origin='https://nabdacademy-arch.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'apikey, content-type, authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
Deno.serve(async(req:Request)=>{
 if(req.headers.get('origin') && req.headers.get('origin')!==origin)return reply(403,{error:'Forbidden'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
 const url=Deno.env.get('SUPABASE_URL'), secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!secret)return reply(503,{error:'Unavailable'});
 if(Number(req.headers.get('content-length')||0)>4096)return reply(413,{error:'Invalid input'});
 let b:any;
 try{const raw=await req.text();if(raw.length>4096)return reply(413,{error:'Invalid input'});b=JSON.parse(raw);}catch{return reply(400,{error:'Invalid input'});}
 const email=typeof b?.email==='string'?b.email.trim().toLowerCase():'',password=b?.password;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||password.length<12||new TextEncoder().encode(password).length>72||b.consent!==true||b.policy!=='2026-12-29')return reply(400,{error:'Invalid input'});
 const adminHeaders={apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'};
 const call=(path:string,method='GET',body?:unknown)=>fetch(url+path,{method,headers:adminHeaders,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
 async function hash(value:string){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret!),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
 }
 try{
  const settings=await call('/rest/v1/lingua_admissions_config?select=registration_open,terms_version');
  if(!settings.ok)return reply(503,{error:'Unavailable'});
  const cfg=(await settings.json())?.[0];
  if(!cfg?.registration_open||cfg.terms_version!==b.terms_version)return reply(409,{error:'Registration closed or terms changed'});
  const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim().slice(0,100);
  const limit=await call('/rest/v1/rpc/lingua_self_signup_allow','POST',{p_email_bucket:'email:'+await hash(email),p_network_bucket:'network:'+await hash(ip)});
  if(!limit.ok)return reply(503,{error:'Unavailable'});
  if(await limit.json()!==true)return reply(429,{error:'Try later'});
  const created=await call('/auth/v1/admin/users','POST',{email,password,email_confirm:true,app_metadata:{lingua_signup_method:'self_password_no_email_verification',lingua_email_ownership_verified:false,lingua_signup_policy:'2026-12-29',lingua_terms_version:cfg.terms_version}});
  if(!created.ok)return reply(created.status===429?429:409,{error:'Unable to create new account'});
  return reply(201,{ok:true});
 }catch{return reply(503,{error:'Unavailable; try signing in before retrying'});}
});
