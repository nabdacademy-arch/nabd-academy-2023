const {PGlite}=require(process.env.PGLITE_MODULE||"@electric-sql/pglite");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const ids=[0,1,2,3,4,5].map(x=>"00000000-0000-4000-9000-00000000000"+x);
const specs=[["anatomy","general-anatomy",10,1099],["terminology","medical-terminology",9,13140],["pathology","pathology",8,23662]];
(async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
  create role anon; create role authenticated;create schema auth;create schema nabd_academic_private;create schema nabd_watch_private;
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('fixture.uid',true),'')::uuid$$;
  create table public.profiles(id uuid,role text);create table public.courses(id uuid,slug text,status text);create table public.enrollments(course_id uuid,student_id uuid,status text);
  create table nabd_watch_private.rules(course_id uuid,required_ids text[]);create table nabd_watch_private.media(course_id uuid,video_id text,duration_ms bigint);
  create function nabd_academic_private.course_matches(uuid,boolean) returns boolean language sql as $$ select auth.uid()<>'${ids[4]}'::uuid $$;
  insert into public.profiles values ('${ids[0]}','student'),('${ids[3]}','student'),('${ids[4]}','student'),('${ids[5]}','staff');
  `);
  for(const [[key,slug,n,secs],i] of specs.map((x,i)=>[x,i])){
   const id="00000000-0000-4000-8000-00000000000"+i, fname="nabd_moodle_"+key+"_study_plan";
   await db.exec(`insert into public.courses values ('${id}','${slug}','active');
    insert into public.enrollments values ('${id}','${ids[0]}','active'),('${id}','${ids[4]}','active'),('${id}','${ids[5]}','active');
    insert into nabd_watch_private.rules values ('${id}',array['included','included']);
    insert into nabd_watch_private.media values ('${id}','included',${secs*1000}),('${id}','excluded',99999999);
   `);
   await db.exec(fs.readFileSync(path.resolve(__dirname,"../supabase/migrations","2026120421431"+i+"_"+key+"_applied_plan.sql"),"utf8"));
   const p=(await db.query(`select has_function_privilege('anon','public.${fname}(uuid)','execute') anon,has_function_privilege('authenticated','public.${fname}(uuid)','execute') signed`)).rows[0];
   assert.deepEqual(p,{anon:false,signed:true});
   const read=async(uid,course=id)=>{
    await db.exec(`set role authenticated; select set_config('fixture.uid','${uid}',false)`);
    const result=(await db.query("select public."+fname+"($1) as plan",[course])).rows[0].plan;
    await db.exec("reset role");return result;
   };
   const accepted=await read(ids[0]);assert.equal(accepted.modules.length,n);assert.equal(accepted.required_video_seconds,secs);
   for(const uid of ["",ids[3],ids[4],ids[5]])assert.equal(await read(uid),null);
   assert.equal(await read(ids[0],"00000000-0000-4000-8000-000000000009"),null);
  }
  console.log("3 PostgreSQL companion RPCs: verified scoped student reads, denials, and required-duration calculation");
 }finally{await db.close();}
})().catch(e=>{console.error(e);process.exit(1)});
