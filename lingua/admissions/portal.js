(() => {
  'use strict';
  const config = window.NABD_LINGUA_ADMISSIONS;
  const directorMode = new URLSearchParams(location.search).get('view') === 'director';
  const $ = id => document.getElementById(id);
  const set = (id, body) => { $(id).textContent = body; };
  const show = (id, enabled) => { $(id).hidden = !enabled; };
  const note = x => set('notice', x);
  const closed = 'التسجيل غير مفتوح حاليًا. يمكنك متابعة الدروس العامة دون حساب.';
  const sections = ['password-form','signup-form','email-form','otp-form','setup-password','profile','review'];
  const showOnly = id => { sections.forEach(x => show(x,x===id)); window.NABD_ACADEMIC?.close(); window.NABD_PLACEMENT?.close(); };
  const situation = { pending:'تم إرسال الطلب. إشعار الدفع والطلب قيد المراجعة.',approved:'تمت الموافقة على طلبك.',declined:'لم يُقبل الطلب. يحق لك استرداد كامل رسوم التسجيل بعد التحقق من التحويل.' };
  const goals = { study:'الدراسة', daily:'التواصل اليومي', work:'العمل', other:'هدف آخر' };
  const levels={pre_a1:'مبتدئ تمامًا',a1:'A1 · مبتدئ',a2:'A2 · أساسي',b1:'B1 · متوسط',b2:'B2 · فوق المتوسط',c1:'C1 · متقدم',c2:'C2 · إتقان',unsure:'غير متأكد'};
  let session = null, email = '', admissions = null, busy = false;
  const own = mem => mem && typeof mem.id === 'string' && /^[0-9a-f-]{36}$/i.test(mem.id) && mem.email_confirmed_at;
  const storageKey='nabd-lingua-auth-v2-'+(directorMode?'director':'student');
  const maxRemember=(directorMode?12:168)*60*60*1000;
  let remember=false, deadline=0, refreshPromise=null;
  function forget(){
    for(const name of ['localStorage','sessionStorage'])try{window[name].removeItem(storageKey);}catch{}
  }
  function saved(){
    for(const name of ['sessionStorage','localStorage'])try{
      const raw=window[name].getItem(storageKey);if(!raw)continue;
      const x=JSON.parse(raw);
      if(typeof x.refresh_token==='string' && x.refresh_token && Number.isFinite(x.deadline) && x.deadline>Date.now())return {...x,remember:name==='localStorage'};
      window[name].removeItem(storageKey);
    }catch{}
    return null;
  }
  function persist(){
    if(!session?.refresh_token || deadline<=Date.now())return;
    try{
      window[remember?'localStorage':'sessionStorage'].setItem(storageKey,JSON.stringify({refresh_token:session.refresh_token,deadline}));
    }catch{}
  }
  function acceptSession(value){
    if(!value?.access_token || !own(value.user))throw new Error('Unverified session');
    session={...value,expires_at:value.expires_at||Math.floor(Date.now()/1000)+(value.expires_in||3600)};
  }
  function beginSession(value,keep){
    acceptSession(value);remember=keep;deadline=Date.now()+(keep?maxRemember:12*60*60*1000);forget();persist();
  }
  async function refreshSession(restore=false){
    if(refreshPromise)return refreshPromise;
    const run=async()=>{
      const stored=saved();
      const token=stored?.refresh_token||session?.refresh_token;
      if(!token || (restore&&!stored) || (stored?.deadline||deadline)<=Date.now())throw new Error('Session expired');
      if(stored){remember=stored.remember;deadline=stored.deadline;}
      const value=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:token}});
      acceptSession(value);persist();return session.access_token;
    };
    refreshPromise=(async()=>{
      try{return navigator.locks?await navigator.locks.request(storageKey,run):await run();}
      catch(e){if(e.status===400||e.status===401||e.status===403){forget();session=null;}throw e;}
      finally{refreshPromise=null;}
    })();
    return refreshPromise;
  }
  async function validToken(){
    if(!session || (deadline&&deadline<=Date.now())){forget();session=null;throw new Error('Session expired');}
    if(session.expires_at*1000<Date.now()+60000)return refreshSession();
    return session.access_token;
  }
  function loginScreen(message){
    showOnly('password-form');show('process-panel',!directorMode);show('new-row',!directorMode && !!termsURL());show('direct-register',!directorMode && !!termsURL());
    note(message|| (directorMode?'الدخول مخصص لحساب المراجع المخوّل فقط.':termsURL()?'سجّل الدخول أو أنشئ حسابًا جديدًا بالبريد وكلمة المرور دون رمز تحقق.':'التسجيل الجديد مغلق؛ يمكن لأصحاب حسابات المعهد الدخول بكلمة المرور دون رمز.'));
  }
  function rpcFailure(e, fallback) {
    if (e.status === 429) return 'طلبات كثيرة. حاول بعد قليل.';
    if (e.status === 401 || (e.status === 403 && session)) return 'تعذّر التحقق من الجلسة أو الصلاحية. حاول تسجيل الدخول من جديد.';
    return fallback;
  }
  async function api(path, options = {}, token = '') {
    if(token && !path.startsWith('/auth/v1/'))token=await validToken();
    const headers = {apikey:config.key,Accept:'application/json'};
    if (options.body) headers['Content-Type']='application/json';
    if (options.file) { headers['Content-Type']=options.file.type;headers['x-upsert']='false'; }
    if (options.returnRows) headers.Prefer='return=representation';
    if (token) headers.Authorization='Bearer '+token;
    const result = await fetch(config.url+path,{method:options.method||'GET',headers,body:options.file||(options.body?JSON.stringify(options.body):undefined),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(options.timeout||15000)});
    if(options.blob && result.ok) return result.blob();
    let data=null;try { data=await result.json(); } catch {}
    if (!result.ok) throw Object.assign(new Error('Portal request failed'),{status:result.status,code:data?.code});
    return data;
  }
  const get = (table, query = '') => api('/rest/v1/'+table+query,{},session?.access_token);
  const readSettings = async () => {
    const rows=await get('lingua_admissions_config','?select=registration_open,terms_version,fee_ils,fee_usd,refund_policy');
    admissions = Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
    return admissions;
  };
  function termsURL() {
    const version=admissions?.terms_version;
    if (!admissions?.registration_open || !version || !Object.hasOwn(config.terms,version)) return null;
    const u=new URL(config.terms[version],location.href);
    return u.origin===location.origin && u.protocol===location.protocol ? u.href : null;
  }
  function locked(form, task) { return async e => {
    e?.preventDefault();
    if (busy) return;
    busy=true;
    const buttons=[...form.querySelectorAll('button')];
    buttons.forEach(x=>x.disabled=true);
    try { await task(e); }
    finally { busy=false;buttons.forEach(x=>x.disabled=false); }
  }; }
  async function readProfile() {
    const id=session.user.id;
    const [apps,role]=await Promise.all([
      get('lingua_admissions_applications','?select=status,fee_ils,fee_usd,fee_amount,currency,refund_policy,waiver_id,waiver_percent&user_id=eq.'+encodeURIComponent(id)),
      get('lingua_admissions_reviewers','?select=user_id&limit=1')
    ]);
    const application=apps?.[0];
    const state=application?.status;
    const percent=Number(application?.waiver_percent ?? (application?.waiver_id?100:0));
    showOnly('profile');
    set('identity',session.user.email);
    note('تم تأكيد بريدك.');
    if(directorMode){
      show('application-result',false);show('apply-form',false);show('payment',false);show('review',!!role?.length);
      note(role?.length?'تم تسجيل الدخول إلى لوحة مدير المعهد.':'هذا الحساب ليس مخوّلًا لمراجعة الطلبات.');
      if(role?.length){await queue();window.NABD_ACADEMIC?.admin({get});window.NABD_PLACEMENT?.admin({get});}
      return;
    }
    show('application-result',!!state&&state!=='draft');
    set('result',percent===100?'تم قبولك بإعفاء كامل من رسوم التسجيل (100%). لا يلزم أي دفع.':situation[state]||'');
    show('refund-contact',state==='declined');
    show('accepted-link',state==='approved');
    show('process-panel',state!=='approved');
    if(state==='approved'){
      const write=(path,options)=>api(path,options,session?.access_token);
      const link=$('accepted-link');
      link.href='#lingua-placement';link.textContent='اختبار تحديد المستوى';
      const placed=await window.NABD_PLACEMENT?.open({userId:id,get,write,onComplete:readProfile});
      if(!session || session.user.id!==id)return;
      if(placed){link.href='#academic-campus';link.textContent='ادخل الحرم الأكاديمي';window.NABD_ACADEMIC?.open({userId:id,get,write});}
    }
    const terms=termsURL();
    show('apply-form',!state && !!terms);
    if (!state && terms) $('terms').href=terms;
    if (!state && !terms) note('تم تأكيد بريدك، لكن تقديم الطلبات غير مفتوح الآن.');
    show('review',false);
    show('payment',!!state&&percent!==100&&state!=='approved');
    show('waiver-panel',state==='draft'&&percent===0&&!!termsURL());
    show('payment-form',false);
    $('methods').replaceChildren();
    if(state&&percent!==100){
      set('pay-title',state==='draft'?'الدفع وإرسال الطلب':'بيانات الرسوم');
      set('fee',(percent>0?'إعفاء '+percent+'% · المبلغ المتبقي: ':'الرسوم: ')+(application.currency ? application.fee_amount+' '+(application.currency==='USD'?'USDT':application.currency) : application.fee_ils+' شيكل أو '+application.fee_usd+' USDT عند توفر الوسيلة. لا تدفع المبلغين.'));
      set('refund','سياسة الاسترداد: '+application.refund_policy);
      if(state==='draft')await renderPayment(application);
    }
    if (role?.length) note('تم تأكيد بريدك. يمكنك فتح لوحة المدير من قائمة الروابط.');
  }
  const goal = g => goals[g] || 'غير محدد';
  // The reviewer registry is read-only except for decisions on pending requests.
  const registryViews={pending:'طلبات قيد المراجعة',approved:'الطلاب المقبولون',declined:'الطلبات غير المقبولة',archive:'أرشيف الطلبات والقرارات',finance:'السجل المالي'};
  const registryPageSize=50;
  let registryView='pending',registryPage=0,registryRequest=0;
  function registryControls(){
    if($('registry-controls'))return;
    $('review-title').textContent='لوحة مدير المعهد — سجل الطلاب والطلبات';
    const root=document.createElement('section');root.id='registry-controls';
    const enrollment=document.createElement('details');
    enrollment.className='panel';enrollment.id='director-enrollment';
    enrollment.innerHTML='<summary class="btn primary">+ تسجيل طالب يدويًا</summary><h3>إنشاء حساب طالب</h3><p class="note">أنشئ حسابًا جديدًا فقط بعد موافقة الطالب والتحقق من بريده. سلّم كلمة المرور المؤقتة إليه بصورة خاصة، واطلب منه تغييرها.</p><form id="director-enrollment-form"><label for="director-student-name">اسم الطالب الكامل</label><input id="director-student-name" required minlength="2" maxlength="100" autocomplete="off"><label for="director-student-email">البريد الإلكتروني</label><input id="director-student-email" type="email" required maxlength="254" autocomplete="off"><label for="director-student-password">كلمة مرور مؤقتة (12 حرفًا على الأقل)</label><input id="director-student-password" type="password" required minlength="12" maxlength="128" autocomplete="new-password"><label for="director-enrollment-mode">نوع التسجيل</label><select id="director-enrollment-mode" required><option value="payment">إنشاء الحساب — يستكمل الطالب الدفع</option><option value="approved">قبول مباشر — إعفاء كامل 100%</option></select><label><input id="director-student-consent" type="checkbox" required> تحققت من ملكية البريد وموافقة الطالب البالغ على التسجيل وشروطه الحالية.</label><button class="btn primary" type="submit">إنشاء حساب الطالب</button></form><p id="director-enrollment-status" role="status"></p>';
    root.append(enrollment);
    const enrollmentForm=enrollment.querySelector('form');
    enrollmentForm.addEventListener('submit',locked(enrollmentForm,async()=>{
      if(!directorMode||$('review').hidden||!session?.access_token)return;
      const status=$('director-enrollment-status'), mode=$('director-enrollment-mode').value;
      const password=$('director-student-password');
      if(!termsURL()){status.textContent='التسجيل مغلق أو الشروط غير متاحة.';password.value='';return;}
      status.textContent='جارٍ إنشاء الحساب…';
      try{
        const result=await api('/functions/v1/lingua-director-register',{method:'POST',timeout:45000,body:{name:$('director-student-name').value.trim(),email:$('director-student-email').value.trim(),password:password.value,mode,consent:$('director-student-consent').checked,terms_version:admissions.terms_version}},session.access_token);
        if(!result?.ok||result.status!==(mode==='approved'?'approved':'draft'))throw new Error('Unexpected result');
        enrollmentForm.reset();
        status.textContent=mode==='approved'?'تم إنشاء الحساب والقبول بإعفاء كامل. يمكن للطالب تسجيل الدخول وتقديم اختبار تحديد المستوى.':'تم إنشاء الحساب. يستطيع الطالب تسجيل الدخول واستكمال الدفع ورفع الإشعار، ثم انتظار المراجعة.';
        if(mode==='approved'){registryView='approved';registryPage=0;await queue();window.NABD_ACADEMIC?.admin({get});window.NABD_PLACEMENT?.admin({get});}
      }catch(e){
        status.textContent=e.status===409?'لم يُنشأ حساب جديد. تحقق من البريد أو سياسة كلمة المرور أو حالة التسجيل.':rpcFailure(e,'تعذر تأكيد اكتمال التسجيل. تحقق من الحساب قبل إعادة المحاولة.');
      }finally{password.value='';}
    }));
    const heading=document.createElement('h3');heading.textContent='إدارة الطلبات والطلاب';
    const nav=document.createElement('div');nav.className='actions';nav.setAttribute('aria-label','أقسام سجل الطلبات');
    for(const [key,label] of Object.entries(registryViews)){
      const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.dataset.registryView=key;
      b.onclick=()=>{if(busy)return;registryView=key;registryPage=0;queue();};nav.append(b);
    }
    const help=document.createElement('p');help.className='note';help.textContent='تظل الطلبات وإشعارات الدفع مرتبطة بالطالب بعد القرار. المبالغ المعروضة هي رسوم الطلب المسجلة وليست كشفًا مصرفيًا.';
    const pages=document.createElement('div');pages.className='actions';
    const prev=document.createElement('button'),next=document.createElement('button'),count=document.createElement('span');
    prev.type=next.type='button';prev.className=next.className='btn';prev.textContent='السابق';next.textContent='التالي';
    prev.id='registry-prev';next.id='registry-next';count.id='registry-page';count.setAttribute('aria-live','polite');
    prev.onclick=()=>{if(!busy&&registryPage>0){registryPage--;queue();}};
    next.onclick=()=>{if(!busy&&!next.disabled){registryPage++;queue();}};
    prev.disabled=next.disabled=true;pages.append(prev,count,next);root.append(heading,nav,help,pages);
    $('review-status').before(root);
  }
  function registryDate(value){
    if(!value)return 'غير مسجل';
    const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('ar'):'غير مسجل';
  }
  async function queue() {
    if(!session?.access_token||$('review').hidden)return;
    registryControls();
    const request=++registryRequest, view=registryView,page=registryPage,user=session.user.id;
    const current=()=>request===registryRequest&&session?.user?.id===user&&!$('review').hidden;
    const q=$('queue');q.replaceChildren();set('review-status','جارٍ تحميل الطلبات…');
    for(const b of $('registry-controls').querySelectorAll('[data-registry-view]')){
      const active=b.dataset.registryView===view;b.setAttribute('aria-pressed',String(active));b.classList.toggle('primary',active);
    }
    $('registry-prev').disabled=$('registry-next').disabled=true;
    set('registry-page','الصفحة '+(page+1));
    try {
      const filter=['pending','approved','declined'].includes(view)?'eq.'+view:'in.(pending,approved,declined)';
      const order=view==='pending'?'submitted_at.asc.nullslast,user_id.asc':'submitted_at.desc.nullslast,user_id.asc';
      const rows=await get('lingua_admissions_applications','?select=user_id,display_name,english_level,goal,status,fee_amount,currency,payment_method,submitted_at,decided_at,waiver_percent&status='+filter+'&order='+order+'&limit='+(registryPageSize+1)+'&offset='+(page*registryPageSize));
      if(!current())return;
      if(!Array.isArray(rows))throw new Error('Invalid registry response');
      $('registry-prev').disabled=page===0;$('registry-next').disabled=rows.length<=registryPageSize;
      const shown=rows.slice(0,registryPageSize);
      set('review-status',shown.length?registryViews[view]+' — '+shown.length+' سجلًا في هذه الصفحة.':view==='pending'?'لا توجد طلبات معلّقة.':'لا توجد سجلات في هذا القسم.');
      for (const row of shown) {
        const li=document.createElement('li'), title=document.createElement('strong'), tools=document.createElement('div');
        title.textContent=row.display_name||'اسم غير مسجل';tools.className='actions';
        const status=row.status||view, statusLabel={pending:'قيد المراجعة',approved:'مقبول',declined:'غير مقبول'}[status]||'غير محدد';
        const waived=Number(row.waiver_percent)===100;
        const fee=row.fee_amount==null?'غير مسجلة':row.fee_amount+' '+(row.currency||'');
        const details=document.createElement('p');details.textContent='الحالة: '+statusLabel+' · '+goal(row.goal)+' · المستوى: '+(levels[row.english_level]||'غير محدد')+' · الرسوم: '+fee+' · طريقة الدفع: '+(row.payment_method||'غير مسجلة')+(row.waiver_percent?' · إعفاء '+row.waiver_percent+'%':'');
        const dates=document.createElement('p');dates.className='note';dates.textContent='تقديم الطلب: '+registryDate(row.submitted_at)+' · القرار: '+registryDate(row.decided_at);
        li.append(title,details,dates,tools);
        if(waived){
          const noReceipt=document.createElement('span');noReceipt.className='note';noReceipt.textContent='إعفاء كامل — لا يلزم إشعار دفع';tools.append(noReceipt);
        }else{
          const receipt=document.createElement('button');receipt.className='btn';receipt.type='button';receipt.textContent='تنزيل إشعار الدفع';
          const receiptStatus=document.createElement('span');receiptStatus.className='note';receiptStatus.setAttribute('role','status');
          receipt.onclick=async()=>{
            receipt.disabled=true;
            try{
              const blob=await api(receiptPath(row.user_id),{blob:true},session.access_token);
              if(!current())return;
              const u=URL.createObjectURL(blob), a=document.createElement('a');
              const ext={'image/png':'png','image/jpeg':'jpg','application/pdf':'pdf'}[blob.type]||'bin';
              a.href=u;a.download='lingua-receipt-'+row.user_id+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);
              receiptStatus.textContent='تم طلب تنزيل الإشعار.';
            }catch(e){if(current())receiptStatus.textContent=rpcFailure(e,'تعذّر فتح الإشعار؛ قد لا يكون مرفقًا.');}
            finally{receipt.disabled=false;}
          };
          tools.append(receipt,receiptStatus);
        }
        if(status==='pending'&&view==='pending')for (const [label,value] of [['قبول','approved'],['عدم قبول','declined']]) {
          const b=document.createElement('button'); b.type='button';b.className='btn';b.textContent=label;
          b.addEventListener('click',async()=>{
            if (busy || !window.confirm('تأكيد القرار: '+label+'؟')) return;
            busy=true;
            try {
              const result=await api('/rest/v1/lingua_admissions_applications?user_id=eq.'+encodeURIComponent(row.user_id)+'&status=eq.pending',{method:'PATCH',body:{status:value},returnRows:true},session.access_token);
              await queue();
              if(result?.length!==1)set('review-status','لم يتغير الطلب. قد يكون عولج مسبقًا.');
              else{
                const message=value==='approved'?'تم حفظ القبول. تجد بيانات الطالب وإشعار الدفع في الطلاب المقبولون والأرشيف.':'تم حفظ القرار. تجد الطلب في الطلبات غير المقبولة والأرشيف.';
                set('review-status',$('review-status').textContent+' '+message);
                window.NABD_ACADEMIC?.admin({get});window.NABD_PLACEMENT?.admin({get});
              }
            } catch(e) {set('review-status',rpcFailure(e,'تعذّر حفظ القرار. حاول مرة أخرى.'));}
            finally {busy=false;}
          });
          tools.append(b);
        }
        q.append(li);
      }
    } catch(e) {if(current())set('review-status',rpcFailure(e,'تعذّر تحميل الطلبات.'));}
  }
  $('direct-register').onclick=()=>{
    if(directorMode||!termsURL())return;
    $('signup-email').value=$('login-email').value.trim();
    $('signup-remember').checked=$('remember').checked;
    $('signup-terms').href=termsURL();$('signup-password').value='';$('signup-repeat').value='';
    showOnly('signup-form');note('أنشئ حسابًا مستقلًا دون انتظار رمز البريد.');$('signup-email').focus();
  };
  $('signup-back').onclick=()=>{
    $('login-email').value=$('signup-email').value.trim();$('signup-form').reset();loginScreen();
  };
  $('signup-form').addEventListener('submit',locked($('signup-form'),async()=>{
    if(directorMode||!termsURL()||!$('signup-consent').checked)return;
    const address=$('signup-email').value.trim().toLowerCase(), pass=$('signup-password').value, keep=$('signup-remember').checked;
    if(pass!==$('signup-repeat').value||pass.length<12||new TextEncoder().encode(pass).length>72){note('تأكد من تطابق كلمتي المرور ومن طول كلمة المرور.');return;}
    try{
      const created=await api('/functions/v1/lingua-self-register',{method:'POST',timeout:30000,body:{email:address,password:pass,consent:true,policy:'2026-12-29',terms_version:admissions.terms_version}});
      if(created?.ok!==true)throw new Error('Signup not confirmed');
      const value=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:address,password:pass}});
      beginSession(value,keep);$('signup-form').reset();await readProfile();
    }catch(e){session=null;forget();$('login-email').value=address;loginScreen(e.status===429?'طلبات كثيرة. حاول لاحقًا.':'تعذّر إنشاء الحساب أو إكمال الدخول. إذا كان لديك حساب أو تم إنشاؤه بالفعل، جرّب الدخول بكلمة المرور. لا يمكن استبدال حساب موجود.');}
    finally{$('signup-password').value='';$('signup-repeat').value='';}
  }));
  $('first-login').onclick=()=>{
    $('email').value=$('login-email').value.trim();$('otp-remember').checked=$('remember').checked;
    $('login-password').value='';showOnly('email-form');show('new-row',!directorMode&&!!termsURL());
    note('أدخل بريدك لتأكيده ثم إنشاء كلمة مرور أو استعادتها.');$('email').focus();
  };
  function directPasswordScreen(){
    $('login-email').value=$('email').value.trim();
    $('remember').checked=$('otp-remember').checked;
    $('otp').value='';$('login-password').value='';
    loginScreen();$('login-password').focus();
  }
  $('back-password').onclick=directPasswordScreen;
  $('otp-back-password').onclick=directPasswordScreen;
  $('password-form').addEventListener('submit',locked($('password-form'),async()=>{
    const password=$('login-password').value;
    try{
      const value=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:$('login-email').value.trim(),password}});
      beginSession(value,$('remember').checked);
      await readProfile();
    }catch(e){session=null;forget();loginScreen(rpcFailure(e,'تعذّر تسجيل الدخول بكلمة المرور. تأكد من بيانات حساب المعهد. إذا لم تكن لديك كلمة مرور مفعّلة، تواصل مع الإدارة أو استخدم استعادة كلمة المرور.'));}
    finally{$('login-password').value='';}
  }));
  $('email-form').addEventListener('submit',locked($('email-form'),async()=>{
    email=$('email').value.trim();
    const create=!directorMode && $('new-account').checked && !!termsURL();
    try{
      await api('/auth/v1/otp',{method:'POST',body:{email,create_user:create}});
      showOnly('otp-form');note('تحقق من بريدك وأدخل رمز الدخول.');$('otp').focus();
    }catch(e){ note(rpcFailure(e,'لم نتمكن من إرسال الرمز. تحقق من البريد أو حاول لاحقًا.')); }
  }));
  $('otp-form').addEventListener('submit',locked($('otp-form'),async()=>{
    try{
      const verified=await api('/auth/v1/verify',{method:'POST',body:{type:'email',email,token:$('otp').value.trim()}});
      if (!verified?.access_token || !own(verified.user)) throw new Error('Email not verified');
      acceptSession(verified);deadline=0;$('otp').value='';
      showOnly('setup-password');note('تم تأكيد البريد. اختر كلمة مرور جديدة للمعهد.');$('new-password').focus();
    }catch(e){session=null;note(rpcFailure(e,'لم ينجح الدخول. تحقق من الرمز أو اطلب رمزًا جديدًا.')); }
  }));
  $('setup-password').addEventListener('submit',locked($('setup-password'),async()=>{
    const password=$('new-password').value;
    if(password!==$('repeat-password').value || password.length<12 || new TextEncoder().encode(password).length>72){note('كلمتا المرور يجب أن تتطابقا، وأن تكون الكلمة 12 حرفًا على الأقل وبحد أقصى 72 بايت.');return;}
    if(!session?.access_token){loginScreen('انتهى التحقق؛ اطلب رمزًا جديدًا.');return;}
    try{
      await api('/auth/v1/user',{method:'PUT',body:{password},},session.access_token);
      const value=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
      beginSession(value,$('otp-remember').checked);
      await readProfile();
    }catch(e){note(rpcFailure(e,'تعذّر حفظ كلمة المرور أو الدخول بها. حاول مرة أخرى أو اطلب رمزًا جديدًا.'));}
    finally{$('setup-password').reset();}
  }));
  $('cancel-setup').onclick=locked($('setup-password'),async()=>{
    const token=session?.access_token;session=null;forget();$('setup-password').reset();loginScreen();
    if(token)await api('/auth/v1/logout?scope=local',{method:'POST'},token).catch(()=>{});
  });
  $('issue-waiver').addEventListener('submit',locked($('issue-waiver'),async()=>{
    show('generated-waiver',false);$('issued-code').value='';
    if(!session||!directorMode)return;
    try{
      const percent=Number($('waiver-percent').value);
      if(percent<10||percent>100||percent%10!==0){set('waiver-status','اختر نسبة الإعفاء أولًا.');return;}
      const code=await api('/rest/v1/rpc/lingua_issue_waiver',{method:'POST',body:{p_email:$('waiver-email').value.trim()||null,p_percent:percent}},session.access_token);
      if(typeof code!=='string'||!/^NABD-[0-9A-F]{32}$/.test(code))throw new Error('Invalid response');
      $('issued-code').value=code;show('generated-waiver',true);
      set('waiver-status','تم توليد كود إعفاء '+percent+'% صالح لطالب واحد لمدة 7 أيام. شاركه مع الطالب فقط.');
    }catch(e){set('waiver-status',rpcFailure(e,'تعذر توليد الكود. تأكد من صلاحيتك وحاول مجددًا.'));}
  }));
  $('copy-waiver').onclick=async()=>{
    if(!$('issued-code').value)return;
    try{await navigator.clipboard.writeText($('issued-code').value);set('waiver-status','تم نسخ الكود.');}
    catch{$('issued-code').select();set('waiver-status','انسخ الكود المحدد يدويًا.');}
  };
  $('waiver-form').addEventListener('submit',locked($('waiver-form'),async()=>{
    if(!session||directorMode)return;
    const code=$('waiver-code').value.trim().toUpperCase();
    if(!/^NABD-[0-9A-F]{32}$/.test(code)){note('تحقق من صيغة كود الإعفاء.');return;}
    try{
      const ok=await api('/rest/v1/rpc/lingua_redeem_waiver',{method:'POST',body:{p_code:code}},session.access_token);
      if(ok!==true){note('الكود غير صالح لهذا الطلب، أو استُخدم أو انتهت صلاحيته. إذا سبق لك رفع إشعار دفع تواصل مع الإدارة.');return;}
      $('waiver-form').reset();await readProfile();note($('accepted-link').hidden?'تم تطبيق الإعفاء. ادفع المبلغ المتبقي الموضح أدناه.':'تم تفعيل الإعفاء الكامل وقبولك في المعهد.');
    }catch(e){note(rpcFailure(e,'تعذّر تفعيل الإعفاء. حاول مرة أخرى.'));}
  }));
  $('apply-form').addEventListener('submit',locked($('apply-form'),async()=>{
    const givenVersion=admissions?.terms_version;
    try {
      await readSettings();
      if (!$('agree').checked || givenVersion!==admissions?.terms_version || !termsURL()){
        $('agree').checked=false;await readProfile();note('تغيّرت حالة التسجيل أو الشروط. اقرأ الشروط الحالية قبل محاولة الإرسال.');return;
      }
      await api('/rest/v1/lingua_admissions_applications',{method:'POST',body:{
        user_id:session.user.id,display_name:$('display-name').value.trim(),goal:$('goal').value,english_level:$('english-level').value,terms_version:givenVersion
      }},session.access_token);
      $('apply-form').reset();
      await readProfile();
      note('تم حفظ بياناتك. لا يعتبر الطلب مرسلًا قبل رفع إشعار الدفع.');
    } catch(e) {
      if(e.status===409){await readProfile().catch(()=>{});note('لديك طلب قائم بالفعل.');}
      else note(rpcFailure(e,'تعذّر إرسال الطلب. راجع البيانات وحاول من جديد.'));
    }
  }));
  const receiptPath=(id,authenticated=true)=>'/storage/v1/object/'+(authenticated?'authenticated/':'')+'lingua-receipts/'+encodeURIComponent(id)+'/receipt';
  const formats={'image/jpeg':[255,216,255],'image/png':[137,80,78,71,13,10,26,10],'application/pdf':[37,80,68,70,45]};
  async function validReceipt(file){
    if(!file || file.size===0 || file.size>5*1024*1024 || !Object.hasOwn(formats,file.type)) return false;
    const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
    return formats[file.type].every((x,i)=>bytes[i]===x);
  }
  async function renderPayment(application){
    const rows=await get('lingua_admissions_payment_methods','?select=code,label,destination,recipient,currency,qr_asset&enabled=eq.true&order=code.asc');
    const list=$('methods'), select=$('method');select.replaceChildren();
    const placeholder=new Option('اختر طريقة التحويل','');select.append(placeholder);
    for (const row of rows||[]){
      const li=document.createElement('li'), name=document.createElement('strong'), destination=document.createElement('bdi');
      name.textContent=row.label+' ('+(row.currency==='ILS'?application.fee_ils+' شيكل':application.fee_usd+' USDT')+') · المستلم: '+row.recipient+' · ';
      if(row.code==='binance' && (row.currency!=='USD' || !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(row.destination)))continue;
      if(!['jawwal','palpay','binance'].includes(row.code))continue;
      if(['jawwal','palpay'].includes(row.code) && (row.currency!=='ILS' || !/^05[0-9]{8}$/.test(row.destination)))continue;
      destination.textContent=row.destination;li.append(name,destination);
      if(row.code==='binance'){
        const info=document.createElement('p');info.className='note';info.textContent='USDT · TRC20 (TRON) فقط. لا تستخدم أي شبكة أخرى. تحقق من العنوان قبل التحويل.';li.append(info);
      }
      const copy=document.createElement('button');copy.type='button';copy.className='btn';copy.textContent='نسخ بيانات التحويل';
      copy.onclick=async()=>{try{await navigator.clipboard.writeText(row.destination);copy.textContent='تم النسخ';}catch{note('تعذّر النسخ؛ انسخ بيانات التحويل يدويًا.');}};li.append(copy);
      if(row.qr_asset && /^payment-qr\/[a-zA-Z0-9_-]+\.png$/.test(row.qr_asset)){
        const qr=document.createElement('img');qr.src=new URL(row.qr_asset,location.href).href;qr.alt='رمز QR لوسيلة الدفع '+row.label;qr.width=180;qr.height=180;qr.loading='lazy';qr.style.display='block';qr.style.maxWidth='100%';qr.style.objectFit='contain';qr.onerror=()=>qr.remove();li.append(qr);
      }
      list.append(li);select.append(new Option(row.label+' ('+(row.currency==='ILS'?application.fee_ils+' شيكل':application.fee_usd+' USDT')+')',row.code));
    }
    show('payment-form',select.options.length>1);
    if(select.options.length<=1){const li=document.createElement('li');li.textContent='لا توجد وسيلة دفع مفعّلة حاليًا. لا تحوّل أي مبلغ.';list.append(li);}
  }
  $('payment-form').addEventListener('submit',locked($('payment-form'),async()=>{
    if(!session)return;
    const token=session.access_token, id=session.user.id, file=$('receipt').files[0], method=$('method').value;
    try{
      if(file){
        if(!await validReceipt(file)){note('اختر إشعارًا صالحًا بصيغة PNG أو JPG أو PDF، بحد أقصى 5 ميغابايت.');return;}
        try{await api(receiptPath(id,false),{method:'POST',file},token);}
        catch(e){if(e.status!==409 && e.code!=='Duplicate' && e.code!=='ResourceAlreadyExists')throw e;}
      }
      // The database will accept transition only if the private upload already exists.
      const result=await api('/rest/v1/lingua_admissions_applications?user_id=eq.'+encodeURIComponent(id)+'&status=eq.draft',{method:'PATCH',body:{status:'pending',payment_method:method},returnRows:true},token);
      if(result?.length!==1){await readProfile();note('لم يتغير الطلب؛ راجع حالته أدناه.');return;}
      $('payment-form').reset();await readProfile();note('تم إرسال الطلب وإشعار الدفع للمراجعة.');
    }catch(e){note(rpcFailure(e,'تعذّر إرسال الطلب. تأكد من رفع إشعار الدفع واختيار طريقة مفعّلة، ثم حاول من جديد.'));}
  }));
  $('change-email').onclick=()=>{ $('otp').value='';showOnly('email-form');note('أدخل البريد الذي تريد استخدامه.');$('email').focus(); };
  $('refresh').onclick=()=>{if(!busy)queue();};
  $('signout').onclick=locked($('profile'),async()=>{
    const token=session?.access_token;
    session=null;forget();deadline=0;$('password-form').reset();$('setup-password').reset();$('apply-form').reset();$('email-form').reset();$('otp').value='';
    $('director-enrollment-form')?.reset();if($('director-enrollment-status'))set('director-enrollment-status','');if($('director-enrollment'))$('director-enrollment').open=false;registryRequest++;registryView='pending';registryPage=0;$('queue').replaceChildren();set('identity','');$('issue-waiver').reset();$('waiver-form').reset();$('issued-code').value='';show('generated-waiver',false);set('waiver-status','');
    loginScreen('تم تسجيل الخروج من هذه الصفحة.');
    if(token)await api('/auth/v1/logout?scope=local',{method:'POST'},token).catch(()=>{});
  });
  async function init() {
    if(directorMode){document.title='لوحة مدير معهد نبض | NABD LINGUA';set('account-title','دخول مدير المعهد');set('page-title','بوابة الإدارة المستقلة');set('portal-eyebrow','NABD LINGUA / DIRECTOR PORTAL');set('portal-description','بوابة إدارية خاصة بالمستخدمين المخوّلين. إدارة طلبات القبول والإعفاءات ومتابعة نتائج الطلاب.');show('director-entry',false);show('process-panel',false);set('password-help','الدخول بالبريد وكلمة المرور لحساب الإدارة المخوّل فقط. استعادة الحساب تتطلب إثبات ملكيته.');set('first-login','استعادة كلمة مرور الإدارة برمز البريد');}
    if(!config?.enabled){note(closed);return;}
    try {
      await readSettings();
      set('remember-note',directorMode?'على جهازك الخاص فقط؛ التذكر لمدة تصل إلى 12 ساعة.':'على جهازك الخاص فقط؛ التذكر لمدة تصل إلى 7 أيام.');
      if(saved()){
        try{await refreshSession(true);await readProfile();return;}
        catch{session=null;loginScreen('تعذّر استعادة الجلسة. سجّل الدخول مجددًا.');return;}
      }
      loginScreen();
    } catch { note('تعذّر الاتصال ببوابة القبول. حاول لاحقًا.'); }
  }
  init();
})();
