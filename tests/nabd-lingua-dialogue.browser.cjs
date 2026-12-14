"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const base=process.env.NABD_TEST_ORIGIN||"http://127.0.0.1:8123/";
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:840},isMobile:width<500,hasTouch:width<500});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.addInitScript(width=>{
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
    Object.defineProperty(window,"speechSynthesis",{value:{cancel(){},speak(v){window.lastSpeech={locale:v.lang,text:v.text}},getVoices(){return[];}}});
    class FakeSpeech {
     start(){window.rec=this;}
     abort(){window.abortCount=(window.abortCount||0)+1;}
    }
    Object.defineProperty(window,"SpeechRecognition",{value:width===320?undefined:FakeSpeech});
    Object.defineProperty(window,"webkitSpeechRecognition",{value:undefined});
   },width);
   await page.goto(base+"language-department.html");
   const studio=page.locator("#lingua-campus"), lab=page.locator("#lingua-dialogue");
   await studio.locator(".lingua-course").filter({hasText:"Français"}).click();
   await studio.getByRole("link",{name:/محادثة صوتية/}).click();
   assert.equal(new URL(page.url()).hash,"#lingua-dialogue");
   assert.equal(await lab.getByRole("combobox",{name:"اللغة"}).inputValue(),"fr");
   await lab.locator(".dialogue-partner").first().getByRole("button",{name:"استمع",exact:true}).click();
   assert.equal(await page.evaluate(()=>window.lastSpeech.locale),"fr-FR");
   const mic=lab.getByRole("button",{name:"تكلّم بالمايك"}), send=lab.getByRole("button",{name:"إرسال",exact:true});
   const input=lab.getByRole("textbox",{name:"ردّك"});
   if(width===320){
    assert.equal(await mic.isEnabled(),false);
    assert.match(await lab.locator(".dialogue-mic-note").textContent(),/غير متاح/);
    await input.fill("Je voudrais un thé.");
   }else{
    await mic.click();
    assert.equal(await page.evaluate(()=>window.rec.lang),"fr-FR");
    assert.equal(await send.isEnabled(),false);
    await page.evaluate(()=>window.rec.onerror({error:"not-allowed"}));
    assert.match(await lab.getByRole("status").textContent(),/لم يُسمح/);
    await mic.click();
    await page.evaluate(()=>window.rec.onresult({results:[[{transcript:"Je voudrais un thé"}]]}));
    assert.equal(await input.inputValue(),"Je voudrais un thé");
    assert.equal(await lab.locator(".dialogue-learner").count(),0);
    await input.fill("Je voudrais un thé, s'il vous plaît.");
   }
   await send.click();
   assert.equal(await lab.locator(".dialogue-learner").count(),1);
   assert.match(await lab.locator(".dialogue-partner").last().innerText(),/emporter/);
   await page.locator("#langSwitch").click();
   await lab.getByText("Turn 2 / 2").waitFor();
   assert.equal(await lab.locator(".dialogue-learner").count(),1);
   await lab.getByRole("textbox",{name:"Your reply"}).fill("À emporter.");
   await lab.getByRole("button",{name:"Send",exact:true}).click();
   await lab.getByText("Scenario complete.",{exact:false}).waitFor();
   await lab.getByRole("button",{name:"Next scenario"}).click();
   assert.match(await lab.locator(".dialogue-current").innerText(),/^402/);
   assert.equal(await lab.locator(".dialogue-learner").count(),0);
   if(width!==320){
    await lab.getByRole("button",{name:"Use microphone"}).click();
    const before=await page.evaluate(()=>window.abortCount);
    await lab.getByRole("combobox",{name:"Language"}).selectOption("tr");
    assert.ok(await page.evaluate(()=>window.abortCount)>before);
    await page.evaluate(()=>window.rec.onresult({results:[[{transcript:"old result"}]]}));
    assert.equal(await lab.getByRole("textbox",{name:"Your reply"}).inputValue(),"");
   }
   for(const language of ["en","fr","es","de","tr","it","pt","ru"]){
    await lab.getByRole("combobox",{name:"Language"}).selectOption(language);
    assert.equal(await lab.locator(".dialogue-partner p").getAttribute("lang"),language);
   }
   await page.locator("#langSwitch").click();
   await lab.locator(".dialogue-directory summary").click();
   const directory=lab.locator(".dialogue-directory");
   assert.equal(await directory.locator(".dialogue-results button").count(),8);
   await directory.getByRole("button",{name:"الصفحة التالية"}).click();
   assert.equal(await directory.locator(".dialogue-results button span").first().innerText(),"٩");
   const search=directory.getByRole("searchbox",{name:"ابحث بالاسم أو الرقم"});
   await search.fill("١٠٠٠");
   assert.equal(await directory.locator(".dialogue-results button").count(),1);
   await directory.getByRole("combobox",{name:"الموضوع"}).selectOption("home");
   assert.equal(await directory.locator(".dialogue-results button").count(),0);
   await directory.getByRole("combobox",{name:"الموضوع"}).selectOption("services");
   await directory.locator(".dialogue-results button").first().click();
   assert.match(await lab.locator(".dialogue-current").innerText(),/^١٠٠٠/);
   const lastURL=new URL(page.url());
   assert.equal(lastURL.searchParams.get("scenario"),"services-10-change");
   assert.equal(lastURL.searchParams.get("chatLang"),"ru");
   await page.reload();
   assert.equal(await lab.getByRole("combobox",{name:"اللغة"}).inputValue(),"ru");
   assert.equal(await lab.getByRole("button",{name:"الموقف التالي",exact:true}).isEnabled(),false);
   assert.match(await lab.locator(".dialogue-partner p").first().innerText(),/стойки/);
   await lab.getByRole("textbox",{name:"ردّك"}).fill("Я спрошу о потерянных вещах.");
   await lab.getByRole("button",{name:"إرسال",exact:true}).click();
   assert.match(await lab.locator(".dialogue-model p").first().innerText(),/потерянных вещах/);
   assert.ok(await lab.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
   assert.ok(await page.evaluate(()=>!Object.values(localStorage).some(x=>x.includes("emporter"))));
   assert.deepEqual(errors,[]);
   await page.close();console.log(width+"px: typed chat, all eight languages, speech adapter and fallback");
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
