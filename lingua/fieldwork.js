(() => {
  'use strict';
  const activities = window.NABD_FIELDWORK;
  const $ = id => document.getElementById(id);
  const app = $('app'), key = 'nabd-lingua-fieldwork-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const prior = load();
  let en = prior.lang === 'en';
  if (!prior.lang) { try { en = JSON.parse(localStorage.getItem('nabd-lingua-v1'))?.prefs?.language === 'en'; } catch {} }
  const log = Object.fromEntries(activities.map(a => {
    const x = prior.log?.[a.id];
    return [a.id, x && Number.isInteger(x.score) && x.score >= 0 && x.score <= a.tasks.length && Number.isFinite(x.reviewAt) ? x : null];
  }));
  const save = () => { try { localStorage.setItem(key, JSON.stringify({lang: en ? 'en' : 'ar', log})); } catch {} };
  const t = (ar, english) => en ? english : ar;
  const pair = x => t(...x);
  const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn = (id, text, cls = '') => '<button type="button" class="btn '+cls+'" id="'+id+'">'+esc(text)+'</button>';
  const format = n => new Intl.NumberFormat(en ? 'en' : 'ar').format(n);
  const day = 86400000;
  let active, step = 0, picked = [], draft = '', rubric = [], finish = false;
  let offline = 'idle';
  function selectRoute() {
    const selected = activities.find(a => '#'+a.id === location.hash);
    if (active !== selected) { active = selected; step = 0; picked = []; draft = ''; rubric = []; finish = false; }
    render(true);
  }
  function open(id) { if (location.hash === '#'+id) selectRoute(); else location.hash = id; }
  function offlineUI() {
    $('offline-note').textContent = t('الدراسة دون إنترنت: احفظ الاستوديو والمنهج ومختبر الأصوات على هذا الجهاز. الحساب السحابي يحتاج اتصالًا.', 'Offline study: save this studio, the curriculum and the sound lab on this device. Cloud services still require a connection.');
    const button = $('offline-action');
    button.hidden = !('serviceWorker' in navigator);
    button.disabled = offline === 'busy';
    button.textContent = offline === 'ready' ? t('تحديث النسخة المحفوظة','Refresh offline copy') : t('حفظ للدراسة دون إنترنت','Save for offline study');
    $('offline-status').textContent = {
      idle: '',
      busy: t('جارٍ تجهيز النسخة…','Preparing offline copy…'),
      ready: t('النسخة جاهزة. افتح الصفحات من الروابط المعتادة أثناء انقطاع الاتصال. أصوات الجهاز تعتمد على المتصفح.','Ready. Use the usual links while offline. Device speech depends on your browser.'),
      error: t('لم يكتمل الحفظ. تأكد من الاتصال ثم أعد المحاولة.','Could not save the offline copy. Connect and try again.')
    }[offline];
  }
  function home() {
    const complete = activities.filter(a => log[a.id]).length;
    const due = activities.find(a => log[a.id] && log[a.id].reviewAt <= Date.now());
    const next = due || activities.find(a => !log[a.id]) || activities[0];
    return '<section class="hero"><div class="eyebrow" dir="ltr">NABD LINGUA / FIELDWORK</div><h1>'+t('الإنجليزية في مواقف حقيقية','English for real situations')+'</h1><p>'+t('اقرأ الموقف، استمع، اتخذ قرارًا، ثم اكتب ردّك. ست مهام متدرجة من زيارة صف للمرة الأولى إلى صياغة مقترح للجنة.','Read the situation, listen, make a decision, then write your reply. Six missions progress from finding a classroom to reframing a committee proposal.')+'</p><div class="actions">'+btn('recommended',due?t('مراجعة مستحقة','Review due'):complete===activities.length?t('أعد التدريب','Practise again'):t('ابدأ المهمة التالية','Start next mission'),'primary')+'<span>'+format(complete)+' / '+format(activities.length)+' '+t('مهام جُرّبت','missions attempted')+'</span></div></section><section class="section" aria-labelledby="levels"><h2 id="levels">'+t('اختر مستوى أو موقفًا','Choose a level or situation')+'</h2><p class="note">'+t('المستويات توضح صعوبة التدريب؛ النتائج ليست قياسًا معياريًا أو شهادة.','Levels indicate practice difficulty. Results are not standardized proficiency scores or credentials.')+'</p><div class="tiles">'+activities.map(a=>'<article class="tile"><span class="label" dir="ltr">'+a.level+' · '+a.time+' min</span><h3>'+esc(en?a.en:a.ar)+'</h3><p>'+esc(a.area.split(' · ')[en?0:1])+'</p>'+(log[a.id]?'<p class="note">'+t('آخر فهم','Last comprehension')+': '+format(log[a.id].score)+' / '+format(a.tasks.length)+'</p>':'')+'<button class="btn" type="button" data-open="'+a.id+'">'+t('فتح المهمة','Open mission')+'</button></article>').join('')+'</div></section><span id="next-id" hidden>'+next.id+'</span>';
  }
  function exercise() {
    const a = active, total = a.tasks.length + 2, pos = step;
    let body;
    if (finish) {
      const n = log[a.id].score;
      body = '<h2>'+t('ملخص المحاولة','Practice summary')+'</h2><p>'+t('أسئلة الفهم الصحيحة: ','Correct comprehension answers: ')+format(n)+' / '+format(a.tasks.length)+'</p><p>'+t('بنود الكتابة التي راجعتها بنفسك: ','Self-checked writing criteria: ')+format(rubric.filter(Boolean).length)+' / '+format(a.rubric.length)+'</p><p class="note">'+(n===a.tasks.length?t('ستظهر المهمة للمراجعة بعد ثلاثة أيام.','The mission becomes due for review in three days.'):t('ستظهر المهمة للمراجعة غدًا.','The mission becomes due for review tomorrow.'))+'</p><div class="actions">'+btn('retry',t('أعد المهمة','Retry mission'))+btn('all',t('جميع المهام','All missions'),'primary')+'</div>';
    } else if (!pos) {
      body = '<h2>'+t('اقرأ ثم استمع','Read, then listen')+'</h2><div class="prompt english" lang="en">'+esc(a.brief[0])+'</div><div class="actions">'+btn('listen',t('استمع للمقطع','Play listening prompt'))+btn('continue',t('انتقل إلى أسئلة الفهم','Continue to comprehension'),'primary')+'</div><p id="audio_status" class="note" role="status"></p><details><summary>'+t('نص الاستماع','Listening transcript')+'</summary><p class="english" lang="en">'+esc(a.brief[1])+'</p></details>';
    } else if (pos <= a.tasks.length) {
      const [question, answers, right, why, whyAr] = a.tasks[pos - 1], selection = picked[pos - 1], locked = selection !== undefined;
      body = '<h2>'+t('افهم الموقف واتخذ قرارًا','Understand and decide')+'</h2><details><summary>'+t('راجع الإعلان ونص الاستماع','Review the notice and transcript')+'</summary><p class="english" lang="en">'+esc(a.brief[0])+'</p><p class="english" lang="en">'+esc(a.brief[1])+'</p></details><h3 class="english" lang="en">'+esc(question)+'</h3><div class="choices">'+answers.map((answer,i)=>'<button type="button" class="choice" data-choice="'+i+'" '+(locked?'disabled ':'')+(locked&&i===right?'data-result="right"':locked&&i===selection?'data-result="wrong"':'')+' lang="en">'+esc(answer)+'</button>').join('')+'</div>'+(locked?'<p class="explain" id="feedback" role="status" tabindex="-1"><strong>'+(selection===right?t('صحيح. ','Correct. '):t('راجع الإجابة. ','Review the answer. '))+'</strong>'+esc(t(whyAr,why))+'</p>'+btn('continue',t('تابع','Continue'),'primary'):'');
    } else {
      body = '<h2>'+t('اكتب ردّك وراجعه','Write and self-review')+'</h2><label for="response">'+esc(pair(a.prompt))+'</label><textarea id="response" class="writing english" lang="en" dir="ltr" maxlength="2000" spellcheck="false">'+esc(draft)+'</textarea><div class="rubric">'+a.rubric.map((criterion,i)=>'<label><input type="checkbox" data-rubric="'+i+'" '+(rubric[i]?'checked':'')+'>'+esc(pair(criterion))+'</label>').join('')+'</div><details><summary>'+t('اعرض نموذج الرد','Show model response')+'</summary><p class="english" lang="en">'+esc(a.model)+'</p>'+btn('listen',t('استمع للنموذج','Listen to the model'))+'<p id="audio_status" role="status"></p></details><p class="note">'+t('الكتابة تقييم ذاتي. الرد لا يُحفظ ولا يُرسل؛ يُحفظ عدد إجابات الفهم الصحيحة على هذا الجهاز فقط.','Writing is self-assessed. Your response is not saved or sent; only your comprehension result stays on this device.')+'</p>'+btn('finish',t('إنهاء المهمة','Finish mission'),'primary')+'<p id="write_status" role="status"></p>';
    }
    return '<article class="panel" aria-labelledby="mission-title"><p><a href="#" id="overview">'+t('← جميع المهام','← All missions')+'</a></p><span class="label">'+a.level+'</span><h1 id="mission-title">'+esc(en?a.en:a.ar)+'</h1><p class="note">'+t('المرحلة ','Step ')+format(Math.min(pos+1,total))+' / '+format(total)+'</p><div class="meter" aria-hidden="true">'+Array.from({length:total},(_,i)=>'<i class="'+(finish||pos>=i?'on':'')+'"></i>').join('')+'</div>'+body+'</article>';
  }
  function speak(text) {
    const status = $('audio_status');
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance !== 'function') {
      status.textContent = t('الصوت غير متاح هنا؛ استخدم النص.','Audio is unavailable here. Use the transcript.'); return;
    }
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices().filter(v => /^en(?:-|$)/i.test(v.lang) && v.localService);
    if (!voices.length) { status.textContent = t('لا يوجد صوت إنجليزي محلي متاح. النص موجود أدناه.','No local English voice is available. Use the transcript.'); return; }
    speech.voice = voices.find(v => v.lang === 'en-US') || voices[0];
    speech.lang = speech.voice.lang;
    speech.rate = active.level.startsWith('A') ? .82 : .94;
    speech.onerror = () => { if (status.isConnected) status.textContent = t('لم يعمل التشغيل؛ استخدم النص.','Playback failed. Use the transcript.'); };
    speech.onstart = () => { if (status.isConnected) status.textContent = t('جارٍ التشغيل…','Playing…'); };
    speech.onend = () => { if (status.isConnected) status.textContent = ''; };
    speechSynthesis.speak(speech);
  }
  function render(focus = false) {
    document.documentElement.lang = en ? 'en' : 'ar';
    document.documentElement.dir = en ? 'ltr' : 'rtl';
    $('back').textContent = t('العودة للمعهد','Back to institute');
    $('language').textContent = t('English','العربية');
    app.innerHTML = active ? exercise() : home();
    app.removeAttribute('aria-busy');
    offlineUI();
    if (focus) { const h = app.querySelector('h1'); h.tabIndex = -1; h.focus(); }
    if (!active) {
      $('recommended').onclick = () => open($('next-id').textContent);
      app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => open(b.dataset.open));
      return;
    }
    const bind = (id, f) => { if ($(id)) $(id).onclick = f; };
    bind('listen', () => speak(step === 0 ? active.brief[1] : active.model));
    bind('continue', () => { window.speechSynthesis?.cancel(); step++; render(true); });
    bind('all', () => open(''));
    bind('retry', () => { step=0; picked=[]; draft=''; rubric=[]; finish=false; render(true); });
    app.querySelectorAll('[data-choice]').forEach(b => b.onclick = () => {
      if (picked[step-1] !== undefined) return;
      picked[step-1] = Number(b.dataset.choice);
      render(); $('feedback').focus();
    });
    if ($('response')) $('response').oninput = e => { draft=e.target.value; };
    app.querySelectorAll('[data-rubric]').forEach(b => b.onchange = () => { rubric[Number(b.dataset.rubric)] = b.checked; });
    bind('finish', () => {
      if (!draft.trim()) { $('write_status').textContent = t('اكتب مسودة قصيرة قبل الإنهاء.','Write a short draft before finishing.'); $('response').focus(); return; }
      const score = active.tasks.filter((q,i) => q[2] === picked[i]).length;
      log[active.id] = {score, reviewAt:Date.now() + day * (score === active.tasks.length ? 3 : 1)};
      save(); window.speechSynthesis?.cancel(); draft=''; finish=true; render(true);
    });
  }
  $('language').onclick = () => { en = !en; save(); render(); };
  window.addEventListener('hashchange', () => { window.speechSynthesis?.cancel(); selectRoute(); });
  window.addEventListener('pagehide', () => window.speechSynthesis?.cancel());
  function cacheReady(worker) {
    return new Promise((resolve,reject) => {
      if (!worker) { reject(new Error('Worker unavailable')); return; }
      const port = new MessageChannel();
      const timer = setTimeout(() => { port.port1.close(); reject(new Error('Offline preparation timed out')); }, 12000);
      port.port1.onmessage = e => { clearTimeout(timer); port.port1.close(); e.data === 'ready' ? resolve() : reject(new Error('Cache failed')); };
      worker.postMessage('refresh-fieldwork', [port.port2]);
    });
  }
  $('offline-action').onclick = async () => {
    offline = 'busy'; offlineUI();
    try {
      await navigator.serviceWorker.register('./fieldwork-worker.js',{scope:'./'});
      const registration = await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(new Error('Registration timed out')), 15000))]);
      await cacheReady(registration.active);
      offline = 'ready';
    } catch { offline = 'error'; }
    offlineUI();
  };
  selectRoute();
})();
