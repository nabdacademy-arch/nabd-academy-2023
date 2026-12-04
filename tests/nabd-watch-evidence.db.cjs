const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {PGlite}=require(process.env.NABD_PGLITE_PATH||"@electric-sql/pglite");
const migration=fs.readFileSync("supabase/migrations/20261204201000_nabd_watch_evidence.sql","utf8");
const id=n=>"11100000-0000-0000-0000-"+String(n).padStart(12,"0");
const C=id(11),E=id(21),V="o3dUpdKI5UU";
test("Postgres watch coverage and eligible request are isolated and time bounded",async()=>{
const d=new PGlite();
try{
 await d.exec(`
 create role anon;create role authenticated;
 create schema auth;create schema nabd_academic_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.profiles(id uuid primary key,role text);
 create table public.courses(id uuid primary key,slug text);
 create table public.enrollments(student_id uuid,course_id uuid,status text);
 create table public.nabd_os_exams(id uuid primary key,course_id uuid,status text);
 create table public.nabd_os_exam_attempts(student_id uuid,exam_id uuid,passed boolean);
 create table public.nabd_os_certificate_requests(id uuid default gen_random_uuid(),course_id uuid,student_id uuid,status text not null default 'pending',reviewer_id uuid,unique(course_id,student_id));
 create table public.certificates(student_id uuid,course_id uuid);
 create function public.is_admin() returns boolean language sql stable security definer as $$select exists(select 1 from public.profiles where id=auth.uid() and role='admin')$$;
 create function nabd_academic_private.course_matches(uuid,boolean) returns boolean language sql stable as $$select auth.uid()<>'${id(2)}'::uuid$$;
 grant usage on schema auth to authenticated,anon;
 grant insert on public.nabd_os_certificate_requests to authenticated;
 insert into public.profiles values('${id(1)}','student'),('${id(2)}','student'),('${id(3)}','student'),('${id(4)}','admin');
 insert into public.courses values('${C}','medical-terminology');
 insert into public.enrollments values('${id(1)}','${C}','active'),('${id(2)}','${C}','active'),('${id(3)}','${C}','pending');
 insert into public.nabd_os_exams values('${E}','${C}','published');
 `);
 await d.exec(migration);
 const auth=n=>d.exec(`reset role;set request.jwt.claim.sub='${id(n)}';set role authenticated`);
 const root=()=>d.exec('reset role');
 const get=(sql,p=[])=>d.query(sql,p).then(r=>r.rows[0]?.x);
 const course=()=>get('select public.nabd_watch_course_status($1) x',[C]);
 const start=()=>get('select public.nabd_watch_start($1,$2) x',[C,V]);
 const tick=(nonce,pos,credit,end=false)=>get('select public.nabd_watch_tick($1,$2,$3,$4,$5,$6) x',[C,V,nonce,pos,credit,end]);
 const pass=()=>get('select public.nabd_watch_request_review($1) x',[C]);
 async function age(ms){await root();await d.query("update nabd_watch_private.sessions set last_seen=clock_timestamp() - ($1 * interval '1 millisecond') where student_id=$2",[ms,id(1)]);await auth(1);}
 await auth(1);assert.equal((await course()).configured,false);
 await assert.rejects(d.query('select public.nabd_watch_configure($1,$2,$3)',[C,E,[V]]),/ADMIN_REQUIRED/);
 await assert.rejects(d.query('select * from nabd_watch_private.coverage'),/permission denied/);
 await auth(2);await assert.rejects(start(),/ENROLLMENT_REQUIRED/);
 await auth(3);await assert.rejects(start(),/ENROLLMENT_REQUIRED/);
 await auth(4);
 await d.query('select public.nabd_watch_configure($1,$2,$3)',[C,E,[V]]);
 assert.equal((await get('select public.nabd_watch_plan($1) x',[C])).required_ids[0],V);
 await auth(1);await assert.rejects(pass(),/WATCH_AND_ASSESSMENT_REQUIRED/);
 const initial=await start();assert.equal(initial.watched_ms,0);
 await tick(initial.nonce,0,false);await age(5000);
 assert.equal((await tick(initial.nonce,initial.duration_ms,true,true)).completed,false);
 await tick(initial.nonce,0,false);await age(40000);
 assert.equal((await tick(initial.nonce,4000,true)).watched_ms,0);
 const session=await start();assert.deepEqual(await tick(initial.nonce,9000,true),{stale:true});
 await tick(session.nonce,0,false);
 // Fixture simulates an entire song with explicit long ticks and a rewind, without waiting real time.
 for(let pos=10000;pos<initial.duration_ms;pos+=10000){await age(6000);await tick(session.nonce,pos,true);}
 await age(6000);assert.equal((await tick(session.nonce,initial.duration_ms,true,true)).completed,true);
 assert.equal((await course()).ready,false);
 await assert.rejects(d.query('insert into public.nabd_os_certificate_requests(course_id,student_id) values($1,$2)',[C,id(1)]),/WATCH_AND_ASSESSMENT_REQUIRED/);
 await root();await d.query('insert into public.nabd_os_exam_attempts values($1,$2,true)',[id(1),E]);
 await auth(1);assert.equal((await course()).ready,true);
 const r=await pass();assert.ok(r.request_id);assert.equal(r.issued,false);assert.deepEqual(await pass(),r);
 await root();
 await assert.rejects(d.query('insert into public.certificates values($1,$2)',[id(1),C]),/CERTIFICATE_WATCH_ASSESSMENT_AND_REVIEW_REQUIRED/);
 await d.query("update public.nabd_os_certificate_requests set status='eligible',reviewer_id=$1 where student_id=$2",[id(4),id(1)]);
 await d.query('insert into public.certificates values($1,$2)',[id(1),C]);
 await auth(4);await d.query('select public.nabd_watch_configure($1,null,null)',[C]);await auth(1);
 assert.equal((await course()).configured,false);
 await root();assert.equal((await get('select count(*)::int x from public.nabd_os_certificate_requests')),1);
}finally{await d.close()}
});
