'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const project='https://dpgoaghwukfdjrlrecof.supabase.co', id='10000000-0000-4000-8000-000000000001';
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
  const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');
  fs.createReadStream(p).pipe(res);
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const width of [320,390,1440]){
      const page=await browser.newPage({viewport:{width,height:850}});
      const url='http://127.0.0.1:'+server.address().port+'/lingua/admissions/index.html';
      const configPattern='**/lingua/admissions/config.js?*';
      await page.route(configPattern,r=>r.fulfill({contentType:'application/javascript',body:'window.NABD_LINGUA_ADMISSIONS={enabled:false}'}));
      await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Mock YouTube player</title><p>Mock playback</p>'}));
      await page.route('https://www.youtube.com/iframe_api',r=>r.fulfill({contentType:'application/javascript',body:'window.YT={Player:function(el,config){this.destroy=()=>el.remove();this.getPlaylist=()=>["qOlTicOMK3I","hQqklVDsjno"];this.getPlaylistIndex=()=>0;this.playVideoAt=i=>{window.mockEpisode=i};setTimeout(()=>config.events.onReady(),0)}};window.onYouTubeIframeAPIReady()'}));
      await page.goto(url);
      assert.equal(await page.locator('#director-entry').isVisible(),true);
      assert.equal(await page.locator('#director-entry').getAttribute('href'),'?view=director');
      assert.equal(await page.locator('#lecture-library').isVisible(),false);
      assert.equal(await page.locator('#lecture-nav').isVisible(),false);
      assert.equal(await page.locator('#lecture-catalog .lecture-card').count(),0);
      assert.equal(await page.locator('#lecture-frame iframe').count(),0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.equal(await page.locator('#email-form').isVisible(),false);
      assert.equal(await page.locator('#academic-campus').isVisible(),false);
      await page.unroute(configPattern);
      await page.route(configPattern,r=>r.fulfill({contentType:'application/javascript',body:`window.NABD_LINGUA_ADMISSIONS={enabled:true,url:'${project}',key:'fixture',terms:{t:'terms-preview.html'}}`}));
      let otpCount=0, verifyCount=0, failOTP=false, selfRegistrations=0; let state=null, stored=false, reviewer=false, passwordSet=false, refreshCount=0, waived=false, issued=false, issuedPercent=100; const learningRows=new Map(); let placement=null; const waiver='NABD-'+ 'A'.repeat(32);
      const res={fee_ils:50,fee_usd:17,fee_amount:null,currency:null,refund_policy:'استرداد كامل إذا لم يُقبل الطلب'};
      await page.route(project+'/**',async r=>{
        const req=r.request(), p=new URL(req.url()), method=req.method();
        const headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,authorization,content-type,prefer,x-upsert','access-control-allow-methods':'GET,POST,PATCH,PUT,OPTIONS'};
        if(method==='OPTIONS')return r.fulfill({status:204,headers});
        const send=(x,status=200)=>r.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(x)});
        if(p.pathname.endsWith('/lingua-self-register')){const d=req.postDataJSON();assert.equal(d.consent,true);assert.equal(d.policy,'2026-12-29');assert.equal(d.email,'test@example.invalid');assert.equal(d.password,'Fixture-password-123');selfRegistrations++;passwordSet=true;return send({ok:true},201);}
        if(p.pathname.endsWith('/otp')){otpCount++;return failOTP?send({},500):send({});}
        const fixture={access_token:'fixture-session',refresh_token:'fixture-refresh',expires_in:3600,user:{id,email:'test@example.invalid',email_confirmed_at:'2026-12-17'}};
        if(p.pathname.endsWith('/verify')){verifyCount++;return send(fixture);}
        if(p.pathname.endsWith('/user')&&method==='PUT'){passwordSet=req.postDataJSON().password==='Fixture-password-123';return send(fixture.user);}
        if(p.pathname.endsWith('/token')){
          if(p.searchParams.get('grant_type')==='password')return passwordSet&&req.postDataJSON().password==='Fixture-password-123'?send(fixture):send({},400);
          if(p.searchParams.get('grant_type')==='refresh_token'){refreshCount++;return send(fixture);}
        }
        if(p.pathname.endsWith('/lingua_issue_waiver')){
          if(!reviewer)return send({},403);
          issuedPercent=req.postDataJSON().p_percent;assert.ok(issuedPercent>=10&&issuedPercent<=100&&issuedPercent%10===0);issued=true;return send(waiver);
        }
        if(p.pathname.endsWith('/lingua_redeem_waiver')){
          if(!issued||state!=='draft'||stored||req.postDataJSON().p_code!==waiver)return send(false);
          issued=false;waived=true;state=issuedPercent===100?'approved':'draft';return send(true);
        }
        if(p.pathname.endsWith('lingua_admissions_config'))return send([{...res,terms_version:'t',registration_open:true}]);
        if(p.pathname.endsWith('lingua_admissions_reviewers'))return send(reviewer?[{user_id:id}]:[]);
        if(p.pathname.endsWith('lingua_admissions_payment_methods'))return send([{code:'jawwal',label:'جوال باي',destination:'0590000000',recipient:'متلقٍ تجريبي',currency:'ILS'}]);
        if(p.pathname.includes('/storage/')&&method==='POST'){stored=true;return send({});}
        if(p.pathname.includes('/storage/')&&method==='GET')return stored&&reviewer?r.fulfill({status:200,headers,contentType:'application/pdf',body:'%PDF-1.4 fixture'}):send({},403);
        if(p.pathname.endsWith('lingua_placement_results')){
          if(state!=='approved'&&!reviewer)return send([],403);
          if(method==='POST'){if(reviewer||state!=='approved')return send({},403);if(placement)return send({},409);const d=req.postDataJSON();assert.equal(d.user_id,id);assert.equal(d.answers.length,24);placement={user_id:id,score:18,level:'B2',completed_at:'2026-12-17T12:00:00Z'};return send(null,201);}
          return send(placement?[placement]:[]);
        }
        if(p.pathname.endsWith('lingua_learning_progress')){
          if(state!=='approved'&&!reviewer)return send([],403);
          if(method==='POST'){const d=req.postDataJSON();if(learningRows.has(d.day))return send({},409);learningRows.set(d.day,d);return send([d],201);}
          if(method==='PATCH'){const day=Number(p.searchParams.get('day')?.replace('eq.',''));const d={...learningRows.get(day),...req.postDataJSON()};learningRows.set(day,d);return send([d]);}
          return send([...learningRows.values()]);
        }
        if(p.pathname.endsWith('lingua_admissions_applications')){
          if(method==='POST'){state='draft';return send(null,201);}
          if(method==='PATCH'){
            const next=req.postDataJSON().status;
            if(next==='pending'&&!stored)return send({},403);
            state=next;return send([{status:state}]);
          }
          if(p.searchParams.get('status')==='eq.approved')return send(state==='approved'&&reviewer?[{user_id:id,display_name:'طالب تجريبي',status:state,goal:'study',fee_amount:waived?0:50,currency:'ILS',payment_method:'jawwal',waiver_percent:waived?issuedPercent:0}]:[]);
          if(p.searchParams.get('status')==='in.(pending,approved,declined)')return send(reviewer&&['pending','approved','declined'].includes(state)?[{user_id:id,display_name:'طالب تجريبي',status:state,goal:'study',fee_amount:waived?0:50,currency:'ILS',payment_method:'jawwal',waiver_percent:waived?issuedPercent:0}]:[]);
          if(p.searchParams.get('status')==='eq.pending')return send(state==='pending'&&reviewer?[{user_id:id,display_name:'متقدم تجريبي',goal:'study',fee_amount:50,currency:'ILS',payment_method:'jawwal'}]:[]);
          return send(state?[{...res,status:state,fee_amount:state==='draft'?null:waived?0:50,currency:state==='draft'?null:'ILS',waiver_id:waived?'fixture-waiver':null,waiver_percent:waived?issuedPercent:0,fee_ils:waived&&issuedPercent<100?50*(100-issuedPercent)/100:50,fee_usd:waived&&issuedPercent<100?17*(100-issuedPercent)/100:17}]:[]);
        }
        return send({});
      });
      await page.reload();
      await page.locator('#direct-password-login').waitFor();
      await page.locator('#direct-register').click();
      await page.locator('#signup-email').fill('test@example.invalid');
      await page.locator('#signup-password').fill('Fixture-password-123');
      await page.locator('#signup-repeat').fill('Fixture-password-123');
      await page.locator('#signup-consent').check();
      await page.locator('#signup-form button[type=submit]').click();
      await page.locator('#display-name').waitFor();
      assert.equal(selfRegistrations,1);
      assert.equal(otpCount,0);assert.equal(verifyCount,0);
      await page.locator('#signout').click();
      passwordSet=false;
      await page.locator('#direct-password-login').waitFor();
      assert.match(await page.locator('#direct-password-login').innerText(),/دون رمز تحقق/);
      await page.locator('#first-login').click();
      await page.locator('#email').fill('test@example.invalid');
      await page.locator('#otp-remember').check();
      failOTP=true;
      await page.locator('#email-form button[type=submit]').click();
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('لم نتمكن'));
      await page.locator('#back-password').click();
      assert.equal(await page.locator('#login-email').inputValue(),'test@example.invalid');
      assert.equal(await page.locator('#remember').isChecked(),true);
      assert.equal(verifyCount,0);
      await page.locator('#login-password').fill('wrong-password');
      await page.locator('#direct-password-login').click();
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('تعذّر'));
      assert.equal(await page.locator('#profile').isVisible(),false);
      failOTP=false;
      await page.locator('#first-login').click();
      await page.locator('#email-form button[type=submit]').click();
      await page.locator('#otp-back-password').click();
      assert.equal(await page.locator('#login-email').inputValue(),'test@example.invalid');
      assert.equal(verifyCount,0);
      assert.equal(await page.locator('#otp-form').isVisible(),false);
      await page.locator('#first-login').click();
      await page.locator('#email').fill('test@example.invalid');
      await page.locator('#otp-remember').check();
      await page.locator('#new-account').check();
      await page.locator('#email-form button[type=submit]').click();
      await page.locator('#otp').fill('123456');
      await page.locator('#otp-form button[type=submit]').click();
      await page.locator('#new-password').fill('Fixture-password-123');
      await page.locator('#repeat-password').fill('Fixture-password-123');
      await page.locator('#setup-password button[type=submit]').click();
      await page.locator('#display-name').waitFor();
      assert.equal(passwordSet,true);
      await page.reload();
      await page.locator('#display-name').waitFor();
      assert.equal(refreshCount,1);
      assert.equal(await page.evaluate(()=>Object.values(localStorage).join().includes('Fixture-password-123')),false);
      await page.locator('#display-name').fill('متقدم تجريبي');
      await page.locator('#english-level').selectOption('b1');
      await page.locator('#goal').selectOption('study');
      await page.locator('#agree').check();
      await page.locator('#apply-form button').click();
      await page.locator('#method').selectOption('jawwal');
      assert.match(await page.locator('#fee').innerText(),/50 شيكل أو 17 USDT/);
      assert.match(await page.locator('#refund').innerText(),/استرداد كامل/);
      await page.locator('#receipt').setInputFiles({name:'receipt.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nfixture')});
      await page.locator('#payment-form button').click();
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('تم إرسال الطلب'));
      assert.equal(state,'pending');
      assert.equal(await page.locator('#accepted-link').isVisible(),false);
      assert.equal(await page.locator('#academic-campus').isVisible(),false);
      assert.equal(await page.locator('#lingua-placement').count(),0);
      assert.equal(await page.locator('#lecture-library').isVisible(),false);
      assert.equal(await page.locator('#lecture-nav').isVisible(),false);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.equal(await page.evaluate(()=>Object.values(localStorage).join().includes('fixture-session')),false);
      reviewer=true;
      await page.locator('#signout').click();
      assert.equal(await page.evaluate(()=>Object.values(localStorage).join().includes('fixture-refresh')),false);
      await page.locator('#director-entry').click();
      await page.waitForURL(u=>u.searchParams.get('view')==='director');
      await page.waitForFunction(()=>document.querySelector('#page-title').textContent==='بوابة الإدارة المستقلة');
      assert.equal(await page.locator('#director-entry').isVisible(),false);
      await page.locator('#login-email').fill('test@example.invalid');
      await page.locator('#login-password').fill('Fixture-password-123');
      await page.locator('#password-form button[type=submit]').click();
      await page.locator('#queue li').waitFor();
      await page.locator('#queue button').first().waitFor();
      page.once('dialog',d=>d.accept());
      await page.getByRole('button',{name:'قبول',exact:true}).click();
      await page.waitForFunction(()=>document.querySelector('#review-status').textContent.includes('لا توجد طلبات'));
      assert.equal(state,'approved');
      await page.waitForFunction(()=>document.querySelector('#review-status').textContent.includes('تم حفظ القبول'));
      await page.locator('[data-registry-view="approved"]').click();
      await page.locator('#queue li').waitFor();
      assert.match(await page.locator('#queue').innerText(),/طالب تجريبي/);
      assert.equal(await page.getByRole('button',{name:'قبول',exact:true}).count(),0);
      const downloadPromise=page.waitForEvent('download');
      await page.getByRole('button',{name:'تنزيل إشعار الدفع',exact:true}).click();
      const download=await downloadPromise;
      assert.match(download.suggestedFilename(),/lingua-receipt-.*\.pdf$/);
      await page.locator('[data-registry-view="archive"]').click();
      await page.locator('#queue li').waitFor();
      assert.match(await page.locator('#queue').innerText(),/مقبول/);
      await page.locator('[data-registry-view="finance"]').click();
      await page.locator('#queue li').waitFor();
      assert.match(await page.locator('#queue').innerText(),/50 ILS/);
      assert.equal(await page.locator('#waiver-percent option').count(),11);
      await page.locator('#waiver-percent').selectOption('100');
      await page.locator('#issue-waiver button[type=submit]').click();
      await page.locator('#issued-code').waitFor();
      assert.equal(await page.locator('#issued-code').inputValue(),waiver);
      await page.locator('#signout').click();
      assert.equal(await page.locator('#issued-code').inputValue(),'');
      reviewer=false;state=null;stored=false;
      await page.goto(url);
      const beforeDirect=[otpCount,verifyCount];
      await page.locator('#login-email').fill('test@example.invalid');
      await page.locator('#login-password').fill('Fixture-password-123');
      await page.locator('#direct-password-login').click();
      await page.locator('#display-name').fill('طالب إعفاء');
      assert.deepEqual([otpCount,verifyCount],beforeDirect);
      await page.locator('#english-level').selectOption('a1');
      await page.locator('#goal').selectOption('study');
      await page.locator('#agree').check();
      await page.locator('#apply-form button').click();
      await page.locator('#waiver-code').fill(waiver);
      await page.locator('#waiver-form button').click();
      await page.waitForFunction(()=>document.querySelector('#result').textContent.includes('إعفاء كامل'));
      assert.equal(await page.locator('#accepted-link').isVisible(),true);
      assert.equal(await page.locator('#payment').isVisible(),false);
      assert.equal(stored,false);
      assert.equal(waived,true);
      await page.locator('#lingua-placement form').waitFor();
      assert.equal(await page.locator('#academic-campus').isVisible(),false);
      assert.equal(await page.locator('#lingua-placement fieldset').count(),24);
      assert.equal(await page.locator('#lecture-library').isVisible(),false);
      assert.equal(await page.locator('#lecture-nav').isVisible(),false);
      for(let i=0;i<24;i++)await page.locator('#lingua-placement input[name="q'+i+'"]').first().check();
      await page.locator('#lingua-placement button[type=submit]').click();
      await page.locator('#academic-campus').waitFor();
      assert.equal(placement.score,18);
      assert.match(await page.locator('#lingua-placement').innerText(),/B2/);
      assert.equal(await page.locator('#campus-video-slot #lecture-library').count(),1);
      assert.equal(await page.locator('#public-video-slot').count(),0);
      assert.equal(await page.locator('#lecture-nav').isVisible(),true);
      await page.locator('#campus-open-videos').click();
      await page.locator('#campus-tab-videos').waitFor();
      assert.equal(await page.locator('#lecture-library').isVisible(),true);
      assert.equal(await page.locator('#lecture-frame iframe').count(),0);
      assert.equal(await page.locator('#lecture-catalog .lecture-card').count(),23);
      await page.locator('#lecture-level').selectOption('A1');
      await page.locator('#lecture-catalog .lecture-card').first().getByRole('button',{name:'مشاهدة المحاضرة'}).click();
      await page.locator('#lecture-frame iframe').waitFor();
      const frameSrc=await page.locator('#lecture-frame iframe').getAttribute('src');
      assert.match(frameSrc,/youtube-nocookie\.com\/embed\/qOlTicOMK3I/);
      assert.match(frameSrc,/autoplay=1/);
      assert.match(frameSrc,/list=PLQzPhdgPsfyf-eUeKWm37zwqbKEPAteuB/);
      await page.locator('#lecture-episodes-panel').waitFor();
      assert.match(await page.locator('#lecture-inventory').innerText(),/23 معرّف فيديو فريد/);
      assert.match(await page.locator('#lecture-inventory').innerText(),/1\/5/);
      await page.locator('#lecture-episodes').selectOption('1');
      await page.locator('#lecture-episode-play').click();
      assert.equal(await page.evaluate(()=>window.mockEpisode),1);
      await page.locator('#lecture-close').click();
      assert.equal(await page.locator('#lecture-frame iframe').count(),0);
      await page.locator('#lecture-level').selectOption('C1');
      assert.equal(await page.locator('#lecture-catalog').innerText().then(t=>t.includes('أحمد ياغي')),false);
      assert.match(await page.locator('#lecture-catalog').innerText(),/يسر ياسر/);
      await page.locator('#lecture-level').selectOption('A1');
      await page.locator('#lecture-catalog .lecture-card').first().getByRole('button',{name:'مشاهدة المحاضرة'}).click();
      await page.locator('#campus-tab-videos #lecture-frame iframe').waitFor();
      assert.equal(new URL(page.url()).pathname,new URL(url).pathname);
      await page.locator('#video-review').click();
      assert.equal(await page.locator('#video-quick-check fieldset').count(),2);
      await page.locator('[data-campus-tab="lesson"]').click();
      assert.equal(await page.locator('#lecture-frame iframe').count(),0);
      assert.equal(await page.locator('#campus-tab-videos').isVisible(),false);
      await page.waitForFunction(()=>document.querySelector('#campus-unit-title').textContent==='التعريف بالنفس');
      assert.equal(await page.evaluate(()=>window.NABD_ACADEMIC_LESSONS.length),60);
      assert.equal(await page.evaluate(()=>window.NABD_ASSESSMENT_BANK.length),300);
      assert.equal(await page.locator('#lesson-quick-check fieldset').count(),2);
      await page.locator('[data-campus-tab="listen"]').click();
      assert.equal(await page.locator('#listening-quick-check fieldset').count(),1);
      assert.equal(await page.locator('#speaking-quick-check input').count(),3);
      await page.locator('[data-campus-tab="final"]').click();
      await page.locator('#final-start').click();
      assert.equal(await page.locator('#final-questions fieldset').count(),60);
      await page.locator('#final-mode').selectOption('all');
      await page.locator('#final-start').click();
      assert.equal(await page.locator('#final-questions fieldset').count(),300);
      await page.locator('[data-campus-tab="quiz"]').click();
      for(let i=0;i<4;i++){
        const correct=await page.evaluate(i=>{const l=window.NABD_ACADEMIC_LESSONS[0];return i===0?l.answer:l.vocab[i-1][0]},i);
        const radio=page.locator('#campus-quiz input').filter({visible:true});
        await page.locator('input[name="campus-q-'+i+'"]').evaluateAll((nodes,correct)=>nodes.find(n=>n.dataset.answer===correct).click(),correct);
      }
      await page.locator('#campus-quiz button[type=submit]').click();
      assert.match(await page.locator('#campus-quiz-feedback').innerText(),/4\/4/);
      await page.locator('#campus-save-consent').check();
      await page.locator('#campus-save').click();
      await page.waitForFunction(()=>document.querySelector('#campus-days').textContent==='1 / 60');
      assert.equal(learningRows.get(1).practice_correct,4);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await page.locator('#signout').click();
      assert.equal(await page.locator('#academic-campus').isVisible(),false);
      assert.equal(await page.locator('#lecture-library').isVisible(),false);
      assert.equal(await page.locator('#lecture-nav').isVisible(),false);
      assert.equal(await page.locator('#lecture-catalog .lecture-card').count(),0);
      assert.equal(await page.locator('#lecture-frame iframe').count(),0);
      reviewer=true;
      await page.goto(url+'?view=director');
      await page.locator('#login-email').fill('test@example.invalid');
      await page.locator('#login-password').fill('Fixture-password-123');
      await page.locator('#password-form button[type=submit]').click();
      await page.waitForFunction(()=>document.querySelector('#academic-admin-list').textContent.includes('1/60'));
      await page.locator('#waiver-percent').selectOption('50');
      await page.locator('#issue-waiver button[type=submit]').click();
      await page.locator('#issued-code').waitFor();
      await page.locator('#signout').click();
      reviewer=false;state=null;stored=false;waived=false;
      await page.goto(url);
      await page.locator('#login-email').fill('test@example.invalid');
      await page.locator('#login-password').fill('Fixture-password-123');
      await page.locator('#password-form button[type=submit]').click();
      await page.locator('#display-name').fill('طالب إعفاء جزئي');
      await page.locator('#english-level').selectOption('a1');
      await page.locator('#goal').selectOption('study');
      await page.locator('#agree').check();
      await page.locator('#apply-form button').click();
      await page.locator('#waiver-code').fill(waiver);
      await page.locator('#waiver-form button').click();
      await page.waitForFunction(()=>document.querySelector('#fee').textContent.includes('إعفاء 50%'));
      assert.match(await page.locator('#fee').innerText(),/25 شيكل أو 8.5 USDT/);
      assert.equal(await page.locator('#accepted-link').isVisible(),false);
      assert.equal(await page.locator('#waiver-panel').isVisible(),false);
      assert.equal(await page.locator('#payment-form').isVisible(),true);
      assert.equal(state,'draft');
      assert.equal(await page.locator('#academic-campus').isVisible(),false);
      await page.close();
      console.log('passed at '+width+'px');
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
