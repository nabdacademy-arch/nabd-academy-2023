const { PGlite }=require(process.env.PGLITE_MODULE||"@electric-sql/pglite");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const fixture=fs.readFileSync(require.resolve("../supabase/migrations/20261204213404_physiology_applied_plan.sql"),"utf8");
const F="00000000-0000-4000-8000-000000000005",M="00000000-0000-4000-8000-000000000006";
const ids=[1,2,3,4,5].map(x=>"00000000-0000-4000-9000-00000000000"+x);
(async()=>{
 const db=new PGlite();
 try{
 await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema nabd_academic_private; create schema nabd_watch_private;
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('fixture.uid',true),'')::uuid$$;
  create table public.profiles(id uuid,role text);
  create table public.courses(id uuid,slug text,status text);
  create table public.enrollments(course_id uuid,student_id uuid,status text);
  create table nabd_watch_private.rules(course_id uuid,required_ids text[]);
  create table nabd_watch_private.media(course_id uuid,video_id text,duration_ms bigint);
  create function nabd_academic_private.course_matches(uuid,boolean) returns boolean language sql as $$ select auth.uid() in ('${ids[0]}'::uuid,'${ids[1]}'::uuid,'${ids[3]}'::uuid,'${ids[4]}'::uuid) $$;
  insert into public.profiles values ('${ids[0]}','student'),('${ids[1]}','student'),('${ids[2]}','student'),('${ids[3]}','director'),('${ids[4]}','student');
  insert into public.courses values ('${F}','physiology','active'),('${M}','general-anatomy','active');
  insert into public.enrollments values ('${F}','${ids[0]}','active'),('${F}','${ids[2]}','active'),('${F}','${ids[3]}','active'),('${F}','${ids[4]}','cancelled'),('${M}','${ids[0]}','active');
  insert into nabd_watch_private.rules values ('${F}',array['included','included']);
  insert into nabd_watch_private.media values ('${F}','included',80390500),('${F}','not-required',900000),('${M}','included',500000);
 `);
 await db.exec(fixture);
 const perms=(await db.query("select has_function_privilege('anon','public.nabd_moodle_physiology_study_plan(uuid)','execute') anon, has_function_privilege('authenticated','public.nabd_moodle_physiology_study_plan(uuid)','execute') auth")).rows[0];
 assert.deepEqual(perms,{anon:false,auth:true});
 const access=async (id,c=F)=>{
  await db.exec(`set role authenticated; select set_config('fixture.uid','${id}',false)`);
  const r=(await db.query("select public.nabd_moodle_physiology_study_plan($1) plan",[c])).rows[0].plan;
  await db.exec("reset role");return r;
 };
 const p=await access(ids[0]);assert.equal(p.required_video_seconds,80390);assert.equal(p.modules.length,4);
 for(const id of ["",...ids.slice(1)])assert.equal(await access(id),null);
 assert.equal(await access(ids[0],M),null);
 await db.exec("delete from nabd_watch_private.rules");
 assert.equal((await access(ids[0])).required_video_seconds,0);
 console.log("PostgreSQL: approved access only, rejected anonymous/non-enrolled/cancelled/wrong specialty/different course, recomputed minutes and no duplicates");
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exit(1)});
