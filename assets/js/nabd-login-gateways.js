/* Presentation gateway: uses the same Supabase student session, never changes privileges. */
(() => {"use strict";
 const $=id=>document.getElementById(id), form=$("gateway-login"), email=$("gateway-email"), password=$("gateway-password"), submit=$("gateway-submit"), status=$("login-status"), remember=$("remember-email"), toggle=$("toggle-password");
 const key="nabd-gateway-remembered-email";
 let lang="ar", busy=false, ready=false;
 const messages={ready:["",""],loading:["جارٍ تسجيل الدخول…","Signing in…"],unavailable:["تعذر تهيئة تسجيل الدخول. استخدم بوابة الطالب مباشرة.","Sign-in unavailable. Open the student portal directly."],invalid:["تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور أو حاول لاحقًا.","Could not sign in. Check your email and password or retry later."],success:["تم تسجيل الدخول. جارٍ فتح بوابة الطالب…","Signed in. Opening the student portal…"]};
 let current="ready", failed=false;
 function report(code,error=false){current=code;failed=error;status.dataset.error=String(error);status.textContent=messages[code][lang==="ar"?0:1];}
 function setLanguage(value){lang=value==="en"?"en":"ar";document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.body.dataset.lang=lang;document.querySelectorAll("[data-language]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.language===lang)));report(current,failed);}
 try{const saved=localStorage.getItem(key);if(saved){email.value=saved;remember.checked=true;}}catch(_){}
 remember.addEventListener("change",()=>{if(!remember.checked){try{localStorage.removeItem(key)}catch(_){}}});
 document.querySelectorAll("[data-language]").forEach(btn=>btn.addEventListener("click",()=>setLanguage(btn.dataset.language)));
 toggle.addEventListener("click",()=>{const visible=password.type==="password";password.type=visible?"text":"password";toggle.setAttribute("aria-pressed",String(visible));toggle.setAttribute("aria-label",visible?"Hide password / إخفاء كلمة المرور":"Show password / إظهار كلمة المرور");});
 form.addEventListener("submit",async event=>{event.preventDefault();if(busy||!ready||!form.reportValidity())return;busy=true;submit.disabled=true;report("loading");try{const {data,error}=await window.nabdSupabase.auth.signInWithPassword({email:email.value.trim(),password:password.value});if(error||!data?.session?.user||!data?.user||data.session.user.id!==data.user.id)throw new Error("Sign-in failed");try{if(remember.checked)localStorage.setItem(key,email.value.trim());else localStorage.removeItem(key)}catch(_){}password.value="";report("success");location.assign("portal.html");}catch(_){report("invalid",true);password.value="";busy=false;submit.disabled=false;password.focus();}});
 ready=!!(window.nabdSupabase&&window.NABD_BACKEND_READY);submit.disabled=!ready;report(ready?"ready":"unavailable",!ready);setLanguage("ar");
})();