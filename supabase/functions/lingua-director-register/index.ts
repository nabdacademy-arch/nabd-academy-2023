// Director-only account provisioning; no passwords or tokens are logged.
const origin='https://nabdacademy-arch.github.io';
const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:cors});
Deno.serve(async(req)=>{
 if(req.headers.get('origin') && req.headers.get('origin')!==origin)return reply(403,{error:'Forbidden origin'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
 const url=Deno.env.get('SUPABASE_URL'), secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), anon=Deno.env.get('SUPABASE_ANON_KEY');
 if(!url||!secret||!anon)return reply(503,{error:'Configuration unavailable'});
 const bearer=req.headers.get('authorization')||'';
 if(!/^Bearer [^ ]+$/.test(bearer))return reply(401,{error:'Unauthorized'});
 const call=async(path:string,key:string,authorization:string,method='GET',body?:unknown,prefer?:string)=>{
  const headers:Record<string,string>={apikey:key,Authorization:authorization,'Content-Type':'application/json'};
  if(prefer)headers.Prefer=prefer;
  const res=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  const data=await res.json().catch(()=>null);
  if(!res.ok)throw new Error('upstream:'+res.status);
  return data;
 };
 let director:any;
 try{
  director=await call('/auth/v1/user',anon,bearer);
  if(!director?.id||!director.email_confirmed_at||director.is_anonymous)return reply(403,{error:'Forbidden'});
  const role=await call('/rest/v1/lingua_admissions_reviewers?select=user_id&user_id=eq.'+encodeURIComponent(director.id),anon,bearer);
  if(!Array.isArray(role)||role.length!==1)return reply(403,{error:'Forbidden'});
 }catch{return reply(403,{error:'Forbidden'});}
 let b:any;try{b=await req.json();}catch{return reply(400,{error:'Invalid request'});}
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():'', name=typeof b.name==='string'?b.name.trim():'', password=b.password;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||name.length<2||name.length>100||typeof password!=='string'||password.length<12||password.length>128||!['payment','approved'].includes(b.mode)||b.consent!==true)return reply(400,{error:'Invalid input'});
 const sb='Bearer '+secret;let created:string|null=null, studentToken:string|null=null, completed=false;
 try{
  const settings=await call('/rest/v1/lingua_admissions_config?select=registration_open,terms_version',secret,sb);
  const cfg=settings?.[0];
  if(!cfg?.registration_open||!cfg.terms_version||cfg.terms_version!==b.terms_version)return reply(409,{error:'Registration closed or terms changed'});
  // Create only new users. Never overwrite a pre-existing account or reset its password.
  let user:any;
  try{user=await call('/auth/v1/admin/users',secret,sb,'POST',{email,password,email_confirm:true,app_metadata:{lingua_provisioned_by:director.id,lingua_consent_attested_at:new Date().toISOString(),lingua_terms_version:cfg.terms_version}});}
  catch{return reply(409,{error:'Account creation failed; email may already exist or password may not meet policy'});}
  created=user?.id||user?.user?.id;
  if(!created)throw new Error('No user id');
  await call('/rest/v1/lingua_admissions_applications',secret,sb,'POST',{user_id:created,display_name:name,goal:'other',english_level:'unsure',terms_version:cfg.terms_version});
  if(b.mode==='approved'){
   const code=await call('/rest/v1/rpc/lingua_issue_waiver',anon,bearer,'POST',{p_email:email,p_percent:100});
   const login=await call('/auth/v1/token?grant_type=password',anon,'Bearer '+anon,'POST',{email,password});
   studentToken=login?.access_token;
   if(!studentToken||login?.user?.id!==created)throw new Error('Student login failed');
   const ok=await call('/rest/v1/rpc/lingua_redeem_waiver',anon,'Bearer '+studentToken,'POST',{p_code:code});
   if(ok!==true)throw new Error('Waiver failed');
  }
  completed=true;
  return reply(200,{ok:true,status:b.mode==='approved'?'approved':'draft'});
 }catch{
  // Check committed state before compensating for an ambiguous upstream error.
  if(created){
   try{
    const rows=await call('/rest/v1/lingua_admissions_applications?select=status&user_id=eq.'+encodeURIComponent(created),secret,sb);
    if(rows?.[0]?.status===(b.mode==='approved'?'approved':'draft')){completed=true;return reply(200,{ok:true,status:rows[0].status});}
   }catch{return reply(503,{error:'Outcome unknown; verify registry before retrying'});}
  }
  return reply(502,{error:'Provisioning failed'});
 }finally{
  if(studentToken)try{await call('/auth/v1/logout?scope=local',anon,'Bearer '+studentToken,'POST');}catch{}
  if(created&&!completed)try{await call('/auth/v1/admin/users/'+encodeURIComponent(created),secret,sb,'DELETE');}catch{}
 }
});