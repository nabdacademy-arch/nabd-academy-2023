'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const data=require('../lingua/fieldwork-data.js');
const repo=path.resolve(__dirname,'..'), base='/nabd-academy-2023/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
let unplug=false;
const server=http.createServer((req,res)=>{
  if(unplug){req.socket.destroy();return;}
  const relative=new URL(req.url,'http://localhost').pathname.slice(base.length);
  const p=path.resolve(repo,relative);
  if(!p.startsWith(repo+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(p).pipe(res);
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
    const url='http://127.0.0.1:'+server.address().port+base;
    for(const width of [320,390,768,1440]){
      const ctx=await browser.newContext({viewport:{width,height:840}});
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      await page.goto(url+'language-department.html');
      await page.locator('a[href="lingua/index.html"]').first().click();
      await page.locator('a[href="fieldwork.html"]').click();
      await page.locator('#recommended').waitFor();
      assert.equal(await page.locator('.tile').count(),6);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const mission=data[width===320?0:width===390?1:width===768?4:5];
      await page.locator('[data-open="'+mission.id+'"]').click();
      await page.locator('#listen').waitFor();
      await page.locator('summary').click();
      assert.ok(await page.getByText(mission.brief[1],{exact:true}).isVisible());
      await page.locator('#continue').click();
      await page.locator('[data-choice="'+mission.tasks[0][2]+'"]').click();
      assert.equal(await page.locator('.choice[data-result=right]').count(),1);
      await page.locator('#continue').click();
      await page.locator('[data-choice="'+((mission.tasks[1][2]+1)%3)+'"]').click();
      assert.equal(await page.locator('.choice[data-result=wrong]').count(),1);
      await page.locator('#continue').click();
      await page.locator('#finish').click();
      assert.ok(await page.locator('#write_status').innerText());
      await page.locator('#response').fill('Original writing draft for this educational scenario.');
      await page.locator('[data-rubric="0"]').check();
      await page.locator('#language').click();
      assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
      assert.match(await page.locator('#response').inputValue(),/Original writing/);
      assert.equal(await page.locator('[data-rubric="0"]').isChecked(),true);
      await page.locator('#finish').click();
      assert.match(await page.locator('.panel').innerText(),/Correct comprehension answers: 1 \/ 2/);
      const saved=await page.evaluate(()=>localStorage.getItem('nabd-lingua-fieldwork-v1'));
      assert.doesNotMatch(saved,/Original writing/);
      assert.equal(JSON.parse(saved).log[mission.id].score,1);
      await page.locator('#all').click();
      await page.locator('#recommended').waitFor();
      if(width===390){
        await page.locator('#offline-action').click();
        await page.getByText(/^Ready\. Use the usual links/).waitFor({timeout:30000});
        const inventory=await page.evaluate(async()=>(await (await caches.open('nabd-lingua-fieldwork-offline-v1')).keys()).map(r=>r.url));
        assert.equal(inventory.length,6);
        assert.ok(inventory.every(x=>!x.includes('cloud.html')));
        await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith("/fieldwork-worker.js"));
        unplug=true;
        await page.locator('#back').click();
        await page.locator('a[href="fieldwork.html"]').click();
        await page.locator('#recommended').waitFor();
        assert.equal(await page.locator('.tile').count(),6);
        await page.locator('#back').click();
        await page.locator('a[href="sound-lab.html"]').click();
        await page.waitForURL('**/sound-lab.html');
        assert.ok((await page.title()).includes('NABD'));
        unplug=false;
      }
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log('passed at',width,'px');
    }
  }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
