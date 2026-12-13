/* NABD Executive Portal v1 — browser client. Authorization lives in Supabase RLS. */
(() => {
  'use strict';
  const ROOT = document.getElementById('app');
  const CONFIG = window.NABD_PORTAL_CONFIG || {};
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test((CONFIG.supabaseUrl || '').trim()) &&
    typeof CONFIG.supabasePublishableKey === 'string' && CONFIG.supabasePublishableKey.length > 25;
  const roles = [
    ['founder','المؤسس والمدير العام','Founder & General Director','♛',['الإدارة العليا','إدارة الصلاحيات','متابعة جميع الإدارات','توزيع المهام']],
    ['deputy','نائب المدير العام','Deputy General Director','✧',['تنسيق الإدارات','متابعة الخطط','مراجعة التقارير']],
    ['academic','مدير الشؤون الأكاديمية','Academic Affairs Director','🎓',['الدورات','المحاضرون','الخطط الدراسية','الشهادات']],
    ['research','مدير البحث العلمي','Scientific Research Director','⚗',['المشاريع البحثية','فرق البحث','المراجعات']],
    ['operations','مدير العمليات','Operations Director','⚙',['الفعاليات','التنفيذ','الإجراءات']],
    ['partnerships','مدير العلاقات والشراكات','Partnerships Director','🤝',['الشراكات','المراسلات','الاتفاقيات']],
    ['scholarships','مدير المنح ودعم الطلبة','Scholarships & Student Support Director','✦',['فرص المنح','طلبات الدعم','الترشيحات']],
    ['finance','مدير التمويل وتنمية الموارد','Finance & Development Director','◈',['الميزانيات','المصروفات','طلب الموافقة']],
    ['media','مدير الإعلام والعلاقات العامة','Media & PR Director','◉',['الأخبار','الإعلانات','المحتوى الإعلامي']],
    ['technology','مدير التقنية والتحول الرقمي','Technology & Digital Transformation Director','⌘',['التطوير التقني','بلاغات الأعطال','أمن المنصة']],
    ['hr','مدير الموارد البشرية والمتطوعين','HR & Volunteers Director','♧',['المتطوعون','التقييم','سجل الأعضاء']],
    ['secretary','أمين سر المجلس التنفيذي','Executive Council Secretary','▤',['جدول الاجتماعات','المحاضر','متابعة القرارات']]
  ];
  const text = {
    ar:{login:'تسجيل الدخول',email:'البريد الإلكتروني',password:'كلمة المرور',enter:'الدخول إلى البوابة',welcome:'بوابتك لإدارة العمل المؤسسي',intro:'لوحة موحّدة، صلاحيات دقيقة، ومهام منظمة لكل إدارة في أكاديمية نبض.',secure:'تسجيل آمن مع التحقق من الصلاحيات',roles:'11 إدارة تنفيذية ولوحة للمدير العام',work:'متابعة المهام والإجراءات المؤسسية',join:'حسابات أعضاء المجلس المعتمدين فقط',lang:'English',forget:'نسيت كلمة المرور؟',noConfig:'النظام جاهز للربط، لكن بيانات Supabase لم تُضف بعد. المعاينة أدناه لا تسجل دخولًا حقيقيًا.',preview:'معاينة التصميم ببيانات تجريبية',previewOnly:'هذه معاينة تصميمية. لا تحتوي على حسابات حقيقية ولا تحفظ التعديلات في قاعدة بيانات.',configNote:'لتفعيل الحسابات الحقيقية: راجع دليل الإعداد المرفق.',home:'الموقع الرئيسي',overview:'نظرة عامة',tasks:'المهام',team:'أعضاء المجلس',modules:'أدوات الإدارة',soon:'لاحقًا',logout:'تسجيل الخروج',dashboard:'لوحة التحكم',hello:'مرحبًا',subtitle:'هذه مساحة العمل الخاصة بمنصبك في أكاديمية نبض.',executive:'بوابة المجلس التنفيذي',positions:'المناصب التنفيذية',members:'الحسابات النشطة',allTasks:'إجمالي المهام',pending:'مهام غير مكتملة',quick:'الوصول السريع',activity:'آخر النشاطات',recent:'النشاطات المسجلة',upcoming:'الوظائف المرتقبة',active:'نشط',inactive:'موقوف',unassigned:'لم يُنشأ حساب',assign:'إنشاء مهمة',newTask:'مهمة جديدة',taskTitle:'عنوان المهمة',taskDetails:'التفاصيل',targetRole:'الإدارة المسؤولة',due:'تاريخ الاستحقاق (اختياري)',save:'حفظ المهمة',cancel:'إلغاء',status:'الحالة',todo:'جديدة',in_progress:'قيد التنفيذ',done:'مكتملة',noTasks:'لا توجد مهام مسجلة حاليًا.',noActivity:'لا توجد نشاطات مسجلة بعد.',council:'قائمة المناصب وحساباتها',name:'اسم المسؤول',position:'المنصب',account:'الحساب',tasksIntro:'المهام المسموح لك بمتابعتها وفق صلاحيات حسابك.',moduleIntro:'مساحات العمل التشغيلية لهذا المنصب، مع حفظ المسودات وإرسالها للمراجعة الداخلية.',phase:'مخطط للمرحلة القادمة',requested:'تمت العملية بنجاح.',error:'حدث خطأ، يرجى المحاولة.',badLogin:'تعذر الدخول. تحقق من البريد وكلمة المرور.',unauthorized:'لا يوجد حساب إداري نشط مرتبط بهذا البريد. تواصل مع المدير العام.',recover:'استعادة كلمة المرور',recoverHelp:'أدخل بريدك الإلكتروني لتصلك رسالة إعادة تعيين كلمة المرور.',sendRecovery:'إرسال رابط الاستعادة',back:'العودة لتسجيل الدخول',newPassword:'كلمة مرور جديدة',updatePassword:'تحديث كلمة المرور',minPassword:'استخدم كلمة مرور لا تقل عن 12 حرفًا.',saveSuccess:'تم حفظ المهمة.',demoSave:'تمت إضافة المهمة إلى المعاينة فقط.',demoChange:'تم تحديث المعاينة فقط.',accountNeeded:'أنشئ حسابات الموظفين في Supabase Auth ثم أضف ملفاتهم عبر إعداد الإدارة.',signedOut:'تم تسجيل الخروج.',loading:'جاري التحميل...',guest:'مشرف المعاينة',date:'الاستحقاق',system:'إعدادات النظام',notConnected:'وضع المعاينة',apply:'إجراءات معلقة',allPositions:'عدد المناصب المعتمدة',noTeams:'لا يوجد حساب معين لهذا المنصب.',actionDone:'تم تغيير حالة المهمة.',resetSent:'إذا كان البريد مسجلًا وكان إرسال البريد مفعلًا، فستصلك رسالة الاستعادة.',changeSaved:'تم تحديث كلمة المرور.',operation:'نشاط',at:'التاريخ',profile:'هوية حسابك',demoSwitch:'تبديل المنصب للمعاينة',source:'NABD Academy for Medical Sciences',requestedModules:'أدوات المنصب',overviewCaption:'إحصاءات من بيانات حسابك المصرح بها',real:'حساب إداري موثّق',allTaskLabel:'مهام إدارتك'},
    en:{login:'Sign in',email:'Email address',password:'Password',enter:'Enter executive portal',welcome:'Your institutional command center',intro:'One workspace, precise permissions, and organized tasks for every NABD Academy department.',secure:'Secure sign-in and role verification',roles:'11 executive roles and one founder dashboard',work:'Track work and institutional decisions',join:'Authorized executive members only',lang:'العربية',forget:'Forgot password?',noConfig:'Supabase has not been configured yet. The preview below is not a real sign-in.',preview:'Explore demo with sample data',previewOnly:'Design preview only. No real accounts or server-side changes are included.',configNote:'To activate accounts, follow the bundled setup guide.',home:'Main website',overview:'Overview',tasks:'Tasks',team:'Council members',modules:'Department tools',soon:'Soon',logout:'Sign out',dashboard:'Dashboard',hello:'Welcome',subtitle:'Your executive workspace at NABD Academy.',executive:'Executive Council Portal',positions:'Executive positions',members:'Active accounts',allTasks:'Total tasks',pending:'Open tasks',quick:'Quick access',activity:'Recent activity',recent:'Recorded activity',upcoming:'Upcoming modules',active:'Active',inactive:'Disabled',unassigned:'Not assigned',assign:'New task',newTask:'Create task',taskTitle:'Task title',taskDetails:'Details',targetRole:'Responsible department',due:'Due date (optional)',save:'Save task',cancel:'Cancel',status:'Status',todo:'To do',in_progress:'In progress',done:'Completed',noTasks:'No tasks found.',noActivity:'No recent activity.',council:'Council roles and accounts',name:'Member name',position:'Role',account:'Account',tasksIntro:'Tasks you are allowed to see according to your account role.',moduleIntro:'Dedicated operational workspaces for drafting, tracking and internal review.',phase:'Planned for future phase',requested:'Action completed.',error:'Something went wrong. Please retry.',badLogin:'Could not sign in. Check your email and password.',unauthorized:'No active executive profile is assigned to this account. Contact the founder.',recover:'Reset password',recoverHelp:'Enter your registered email to receive a password reset link.',sendRecovery:'Send reset email',back:'Back to sign in',newPassword:'New password',updatePassword:'Update password',minPassword:'Use at least 12 characters.',saveSuccess:'Task saved.',demoSave:'Task added to the demo only.',demoChange:'Demo updated only.',accountNeeded:'Create staff accounts in Supabase Auth, then assign their roles.',signedOut:'Signed out.',loading:'Loading...',guest:'Preview administrator',date:'Due',system:'System settings',notConnected:'Demo mode',apply:'Pending actions',allPositions:'Approved roles',noTeams:'No assigned account for this role.',actionDone:'Task status updated.',resetSent:'If this address has an account and email delivery is enabled, a reset email will arrive.',changeSaved:'Password updated.',operation:'Activity',at:'Date',profile:'Your profile',demoSwitch:'Preview as another role',source:'NABD Academy for Medical Sciences',requestedModules:'Department modules',overviewCaption:'Statistics based on your permitted data',real:'Authenticated staff account',allTaskLabel:'Department tasks'}
  };
  let lang = localStorage.getItem('nabd-portal-language') === 'en' ? 'en' : 'ar';
  let client = null;
  const state = { demo:false, user:null, profile:null, profiles:[], tasks:[], activity:[], view:'overview', recovering:false, authPage:'login', demoRole:'founder', busy:false, flash:null };
  const T = key => text[lang][key] || key;
  const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const role = key => roles.find(r=>r[0]===key) || roles[0];
  const roleText = key => {const r=role(key);return lang==='ar'?r[1]:r[2];};
  const fmtDate = value => value ? new Date(value.length===10 ? `${value}T12:00:00` : value).toLocaleDateString(lang==='ar'?'ar-PS':'en-GB',{year:'numeric',month:'short',day:'numeric'}) : '—';
  const isFounder = () => (state.demo?state.demoRole:state.profile?.role) === 'founder';
  const currentRole = () => state.demo ? state.demoRole : state.profile?.role;
  const shownTasks = () => isFounder() ? state.tasks : state.tasks.filter(task=>task.assigned_user?task.assigned_user===state.user?.id:task.assigned_role===currentRole());
  const brand = () => `<a class="brand executive-brand" href="../index.html" aria-label="NABD Academy"><span class="brand-mark council-seal"><svg viewBox="0 0 64 64" width="36" height="36" role="img" aria-label="NABD Council Seal" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 5c8.4 6 17.7 8.2 24 8v17.1C56 43.6 46.8 53 32 60 17.2 53 8 43.6 8 30.1V13c6.3.2 15.6-2 24-8Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M16 25c6-2 11.5-1 16 2.4 4.5-3.4 10-4.4 16-2.4v18c-6-2.1-11.5-1.2-16 2.4-4.5-3.6-10-4.5-16-2.4V25Z" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="2"/><path d="M32 27.5V45M26 19h12m-6-6v12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></span><span><span class="brand-name" style="display:block">NABD Academy</span><span class="brand-tag" style="display:block">EXECUTIVE COUNCIL · MEDICAL SCIENCES</span></span></a>`;
  const councilSeal = '<svg viewBox="0 0 64 64" width="36" height="36" role="img" aria-label="NABD Council Seal" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M32 5c8.4 6 17.7 8.2 24 8v17.1C56 43.6 46.8 53 32 60 17.2 53 8 43.6 8 30.1V13c6.3.2 15.6-2 24-8Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M16 25c6-2 11.5-1 16 2.4 4.5-3.4 10-4.4 16-2.4v18c-6-2.1-11.5-1.2-16 2.4-4.5-3.6-10-4.5-16-2.4V25Z" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="2"/><path d="M32 27.5V45M26 19h12m-6-6v12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
  const setDir = () => { document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';};
  const notify = (s,kind='success') => {state.flash={s,kind};render();};
  const activeCount = () => state.demo ? 1 : state.profiles.filter(p=>p.is_active).length;
  const U = (ar,en) => lang === 'ar' ? ar : en;
  const deptSummary = () => currentRole() !== 'founder' && currentRole() !== 'media'
    ? (window.NABD_DEPARTMENTS?.summary?.() || {total:0,drafts:0,submitted:0,approved:0,loaded:false}) : null;
  function portfolioMetrics(taskSet){
    const scope = currentRole(), ds = deptSummary();
    const items = scope === 'media' ? mediaState.items : scope === 'founder' ? [] : null;
    const portfolio = items || [];
    return {total:ds ? ds.total : portfolio.length,
      drafts:ds ? ds.drafts : portfolio.filter(x=>x.status==='draft').length,
      submitted:ds ? ds.submitted : portfolio.filter(x=>x.status==='submitted').length,
      approved:ds ? ds.approved : 0,
      taskCount:taskSet.length,
      tasksOpen:taskSet.filter(x=>x.status!=='done').length,
      available: !!ds ? ds.loaded : scope==='media' ? mediaState.loaded : false};
  }
  const demoTasks = () => [
    {id:'demo-1',title:'مراجعة خطة الدورات القادمة',details:'مراجعة الخطة الأكاديمية المقترحة ورفع الملاحظات.',assigned_role:'academic',assigned_user:null,status:'in_progress',due_date:null,created_at:'2026-10-08T09:00:00Z'},
    {id:'demo-2',title:'إعداد حملة التعريف بالمجلس',details:'تجهيز مواد التواصل الخاصة بالمجلس التنفيذي.',assigned_role:'media',assigned_user:null,status:'todo',due_date:null,created_at:'2026-10-07T09:00:00Z'},
    {id:'demo-3',title:'تجهيز محضر الاجتماع الأول',details:'إنشاء مسودة بنود الاجتماع وإرسالها للمراجعة.',assigned_role:'secretary',assigned_user:null,status:'todo',due_date:null,created_at:'2026-10-06T09:00:00Z'}
  ];
  function renderAuth(message='',kind='error') {
    state.view='overview';setDir();const recovery=state.authPage==='recover'||state.recovering;
    ROOT.innerHTML=`<main class="auth-page">
      <section class="auth-hero"><div class="pill"><span class="dot"></span>${e(T('executive'))}</div><h1>${e(T('welcome').split(' ').slice(0,2).join(' '))}<br><span class="accent">${e(T('welcome').split(' ').slice(2).join(' '))}</span></h1><p class="lead">${e(T('intro'))}</p>
        <ul class="feature-list"><li><span class="feature-ico">♧</span>${e(T('secure'))}</li><li><span class="feature-ico">♛</span>${e(T('roles'))}</li><li><span class="feature-ico">▣</span>${e(T('work'))}</li><li><span class="feature-ico">◇</span>${e(T('join'))}</li></ul>
        <a class="link" href="../index.html">↗ ${e(T('home'))}</a>
      </section>
      <section class="auth-card"><div class="auth-top"><div>${brand()}</div><button type="button" class="button small ghost" data-action="lang">🌐 ${e(T('lang'))}</button></div>
        <span class="eyebrow">NABD / EXECUTIVE ACCESS</span><h2 style="margin-top:8px">${e(recovery?T('recover'):T('login'))}</h2>
        <p class="muted" style="font-size:13px">${e(recovery?T('recoverHelp'):T('join'))}</p>
        <div id="authStatus" role="status" aria-live="polite">${message?`<div class="notice ${e(kind)}">${e(message)}</div>`:''}</div>
        ${!configured && !recovery?`<div class="notice">${e(T('noConfig'))}</div>`:''}
        ${state.recovering?`<form id="update-password"><div class="field"><label for="newPassword">${e(T('newPassword'))}</label><input id="newPassword" name="password" class="input" type="password" minlength="12" autocomplete="new-password" required></div><button class="button primary submit" type="submit">${e(T('updatePassword'))}</button></form>`:
          recovery?`<form id="recover-form"><div class="field"><label for="recoveryEmail">${e(T('email'))}</label><input id="recoveryEmail" name="email" class="input" type="email" autocomplete="email" placeholder="name@example.com" required></div><button class="button primary submit" type="submit">${e(T('sendRecovery'))}</button></form><div style="margin-top:16px"><button class="link" data-action="back" type="button">${e(T('back'))}</button></div>`:
          `<form id="login-form"><div class="field"><label for="email">${e(T('email'))}</label><input id="email" name="email" class="input" type="email" autocomplete="username" placeholder="name@example.com" required></div><div class="field"><label for="password">${e(T('password'))}</label><input id="password" name="password" class="input" type="password" autocomplete="current-password" required></div><div style="text-align:end;margin:2px 0 13px"><button type="button" data-action="forgot" class="link">${e(T('forget'))}</button></div><button type="submit" class="button primary submit" ${configured?'':'disabled'}>${e(T('enter'))} ↗</button></form>`}
        ${!configured?`<div class="divider-line">${e(T('notConnected'))}</div><button type="button" class="button demo-link" data-action="demo">◈ ${e(T('preview'))}</button><p class="secret-note">${e(T('configNote'))}</p>`:''}
        <p class="auth-footer">© NABD Academy for Medical Sciences · 2026</p></section>
    </main>`;
  }
  function stat(label,num,icon,foot='') {return `<div class="stat"><span class="stat-icon">${icon}</span><span class="stat-title">${e(label)}</span><div class="stat-number">${e(num)}</div><div class="stat-footer">${e(foot)}</div></div>`;}
  function navButton(view,ico,title){return `<button type="button" class="navitem ${state.view===view?'active':''}" data-view="${view}"><span class="navicon">${ico}</span>${e(title)}</button>`;}
  function fakeComing(title,ico){return `<button type="button" disabled class="navitem" title="${e(T('phase'))}"><span class="navicon">${ico}</span>${e(title)}<span class="soon">${e(T('soon'))}</span></button>`;}
  function render(){if(!state.demo&&!state.profile){renderAuth();return;}renderDashboard();}
  function renderDashboard(){setDir();const rl=currentRole();const r=role(rl);const fullName=roleText(rl);const positionId='NABD-'+String(rl||'').toUpperCase();const initials=String(rl||'N').slice(0,2).toUpperCase();const taskSet=shownTasks();
    ROOT.innerHTML=`<div class="mobile-overlay" id="overlay" data-action="closemenu"></div><div class="dashboard-layout"><aside class="sidebar" id="sidebar"><div class="sidebar-header">${brand()}</div>
      <div class="sidebar-menu"><p class="menu-caption">${e(T('dashboard'))}</p>${navButton('overview','◫',T('overview'))}${navButton('tasks','☷',T('tasks'))}${isFounder()?navButton('team','♧',T('team')):''}${navButton('modules','◈',T('modules'))}${hasMedia()?navButton('media','✦',lang==='ar'?'إدارة الإعلام':'Media workspace'):''}${!state.demo&&isFounder()?'<a href="../council-statements.html?mode=issue&amp;council=executive" class="nav-item">▣ '+e(U('إفادات المجلس التنفيذي','Executive statements'))+'</a>':''}</div>
      <div class="sidebar-council-note"><span aria-hidden="true">✦</span><div><strong>${e(U('هوية المجلس التنفيذي','Executive Council'))}</strong><small>${e(U('صلاحيات كل منصب محفوظة داخل النظام.','Role-based access is enforced by the system.'))}</small></div></div>
      <div class="sidebar-bottom"><div class="sidebar-user"><div class="avatar">${e(initials)}</div><div><div class="name">${e(fullName)}</div><div class="role">${e(positionId)}</div></div></div><button type="button" class="button small" data-action="logout" style="margin-top:15px;width:100%">↩ ${e(T('logout'))}</button></div>
    </aside><main class="main-area"><div class="container"><header class="topbar"><div class="topbar-actions"><button class="iconbutton mobile-menu" data-action="openmenu" aria-label="${e(U('فتح القائمة','Open menu'))}">☰</button>${brand()}</div><div class="topbar-actions"><span class="pill portal-connected"><span class="dot"></span>${e(state.demo?T('notConnected'):T('real'))}</span><button class="button small" data-action="lang">🌐 ${e(T('lang'))}</button>
    <details class="account-menu"><summary class="account-menu-trigger" aria-label="${e(U('إعدادات الحساب','Account settings'))}"><span class="account-avatar">${e(initials)}</span><span class="account-menu-title">${e(U('حسابي','My account'))}</span><span aria-hidden="true">⌄</span></summary><div class="account-menu-panel"><div class="account-menu-header"><strong>${e(fullName)}</strong><small>${e(state.demo?U('حساب تجريبي','Demo account'):(state.user?.email||''))}</small></div><button type="button" data-action="open-password" ${state.demo?'disabled':''}>🔐 ${e(U('تغيير كلمة المرور','Change password'))}</button><a href="../index.html">⌂ ${e(U('العودة للموقع','Main website'))}</a><button type="button" data-action="logout">↩ ${e(T('logout'))}</button></div></details></div></header>
    ${state.demo?`<div class="demo-banner"><span>⚠ ${e(T('previewOnly'))}</span><label>${e(T('demoSwitch'))} <select id="role-preview" class="input" aria-label="${e(T('demoSwitch'))}">${roles.map(k=>`<option value="${k[0]}" ${rl===k[0]?'selected':''}>${e(roleText(k[0]))}</option>`).join('')}</select></label></div>`:''}
    ${state.flash?`<div class="notice ${e(state.flash.kind)}" role="status" style="margin-top:16px">${e(state.flash.s)}</div>`:''}
    ${state.view==='overview'?overviewView(r,taskSet):state.view==='tasks'?tasksView(taskSet):state.view==='team'?teamView():state.view==='media'&&hasMedia()?mediaView():modulesView(r)}
    <div class="footer-mini">NABD Academy for Medical Sciences · Learn • Research • Verify • Grow</div>
    </div></main></div>
    <dialog id="task-dialog"><div class="dialog-inner"><div class="dialog-head"><h2>${e(T('newTask'))}</h2><button type="button" class="iconbutton" data-action="closeDialog" aria-label="Close">×</button></div><form id="task-form"><div class="field"><label for="task-title">${e(T('taskTitle'))}</label><input id="task-title" class="input" name="title" maxlength="160" required></div><div class="field"><label for="task-details">${e(T('taskDetails'))}</label><textarea id="task-details" class="input textarea" name="details" maxlength="2000"></textarea></div><div class="form-grid"><div class="field"><label for="assigned-role">${e(T('targetRole'))}</label><select id="assigned-role" class="input" name="assigned_role" required>${roles.filter(x=>x[0]!=='founder').map(x=>`<option value="${x[0]}">${e(roleText(x[0]))}</option>`).join('')}</select></div><div class="field"><label for="due-date">${e(T('due'))}</label><input id="due-date" class="input" type="date" name="due_date"></div></div><div class="dialog-actions"><button type="submit" class="button primary">${e(T('save'))}</button><button type="button" class="button" data-action="closeDialog">${e(T('cancel'))}</button></div></form></div></dialog>${hasMedia()?mediaDialog():''}
    <dialog id="password-dialog" class="password-dialog"><div class="dialog-inner"><div class="dialog-head"><h2>${e(U('تغيير كلمة المرور','Change password'))}</h2><button type="button" class="iconbutton" data-action="close-password" aria-label="${e(T('cancel'))}">×</button></div><p class="muted password-dialog-note">${e(U('أدخل كلمة مرور قوية لهذا الحساب، ولا تشاركها مع الآخرين.','Choose a strong password for this account and do not share it.'))}</p><form id="change-password-form"><div class="field"><label for="changePassword">${e(T('newPassword'))}</label><input id="changePassword" name="password" class="input" type="password" minlength="12" autocomplete="new-password" required></div><div class="field"><label for="confirmPassword">${e(U('تأكيد كلمة المرور','Confirm password'))}</label><input id="confirmPassword" name="confirm" class="input" type="password" minlength="12" autocomplete="new-password" required></div><p id="password-dialog-message" role="status" class="password-dialog-message"></p><div class="dialog-actions"><button type="submit" class="button primary">${e(T('updatePassword'))}</button><button type="button" data-action="close-password" class="button">${e(T('cancel'))}</button></div></form></div></dialog>`;
  }
  function overviewView(r,taskSet){
    const metrics=portfolioMetrics(taskSet);
    const draftLabel=U('المسودات','Drafts'), reviewLabel=U('بانتظار المراجعة','Awaiting review');
    const truePortfolio = r[0] !== 'founder';
    const taskLabel=U('إجمالي مهامي','My tasks');
    return `<section class="executive-welcome"><div class="executive-welcome-content"><div class="welcome-superline">✦ ${e(U('بوابة المجلس التنفيذي • NABD','NABD • Executive Council Portal'))}</div><h1>${e(U('أهلًا بك في مساحة عملك','Welcome to your workspace'))}</h1><p>${e(roleText(r[0]))} · ${e(U('لوحة مخصّصة لإدارة أعمال منصبك ومهامه','Your role-specific space for tasks and departmental records'))}</p><div class="welcome-actions"><span class="welcome-code">${e('NABD-'+String(r[0]).toUpperCase())}</span><button type="button" data-view="${r[0]==='media'?'media':'modules'}" class="button welcome-go">${e(U('فتح مساحة العمل','Open workspace'))} ←</button></div></div><div class="welcome-emblem" aria-hidden="true"><div class="welcome-emblem-inner">${councilSeal}</div><span>NABD · COUNCIL</span></div></section>
    ${taskDesk(taskSet)}
    <section class="metric-section"><div class="section-caption"><h2>${e(U('مؤشرات العمل','Work indicators'))}</h2><p>${e(U('الأرقام من بيانات حسابك المصرح بها فقط، دون تقديرات أو بيانات إدارات أخرى.','Figures reflect only records permitted for your account.'))}</p></div>
      <div class="stats stats-v5">
        ${stat(taskLabel,metrics.taskCount,'☷',U('مهام منصبك','Assigned to your role'))}
        ${stat(U('المهام المفتوحة','Open tasks'),metrics.tasksOpen,'◷',U('لم تُنجز بعد','Not completed'))}
        ${truePortfolio ? stat(draftLabel,metrics.available?metrics.drafts:'—','▤',U('قابلة للتعديل','Editable records')) : stat(U('المناصب المعتمدة','Executive roles'),11,'♧',U('هيكل المجلس','Council structure'))}
        ${truePortfolio ? stat(reviewLabel,metrics.available?metrics.submitted:'—','✧',U('مرسلة للإدارة','Submitted internally')) : stat(U('الحسابات النشطة','Active accounts'),activeCount(),'◉',U('الحسابات التي يراها المؤسس','Visible staff accounts'))}
      </div>
    </section>
    <div class="columns dashboard-columns-v5"><section class="panel quick-panel-v5"><div class="panel-head"><div><h2>${e(U('المهام السريعة','Quick actions'))}</h2><div class="panel-desc">${e(U('اختر القسم المطلوب للمتابعة','Jump straight to what you need'))}</div></div></div>
      <div class="quicklinks"><button type="button" class="ql" data-view="tasks"><span>☷</span>${e(T('tasks'))}<small>↗</small></button>
      <button type="button" class="ql" data-view="${r[0]==='media'?'media':'modules'}"><span>◈</span>${e(r[0]==='media'?M('heading'):T('modules'))}<small>↗</small></button>
      ${isFounder()?`<button type="button" class="ql" data-view="team"><span>♧</span>${e(T('team'))}<small>↗</small></button><button type="button" class="ql" data-action="openTask"><span>✎</span>${e(T('assign'))}<small>↗</small></button>`:''}
      ${!state.demo?`<button type="button" class="ql" data-action="open-password"><span>⚿</span>${e(U('حماية الحساب','Account security'))}<small>↗</small></button>`:''}</div>
    </section><section class="panel dashboard-activity-v5"><div class="panel-head"><div><h2>${e(U('متابعة سير العمل','Activity & progress'))}</h2><div class="panel-desc">${e(U('تحديثات السجلات والمهام الخاصة بحسابك','Your records and tasks'))}</div></div></div>
      <div class="activity">${isFounder()&&state.activity.length?state.activity.slice(0,4).map(a=>`<div class="activity-item"><div class="activity-icon">◷</div><div><b>${e(a.action==='created'?U('إنشاء مهمة','Task created'):U('تحديث مهمة','Task updated'))}</b><small>${e(fmtDate(a.created_at))}</small></div></div>`).join(''):
      `${truePortfolio?`<div class="activity-item"><div class="activity-icon">▤</div><div><b>${e(U('السجلات والمتابعات','Department records'))}</b><small>${e(metrics.available?U(`الإجمالي: ${metrics.total} · المسودات: ${metrics.drafts}`,`Total: ${metrics.total} · Drafts: ${metrics.drafts}`):U('لم تتوفر بيانات السجلات حاليًا','Records currently unavailable'))}</small></div></div>`:''}
      <div class="activity-item"><div class="activity-icon">☷</div><div><b>${e(U('المهام المسندة','Assigned tasks'))}</b><small>${e(U(`عدد المهام غير المكتملة: ${metrics.tasksOpen}`,`Open tasks: ${metrics.tasksOpen}`))}</small></div></div>`}</div>
    </section></div>
    <section class="panel department-feature-panel"><div class="panel-head"><div><h2>${e(U('اختصاصات منصبك','Your department responsibilities'))}</h2><div class="panel-desc">${e(U('ادخل إلى مساحة العمل لإدارة السجلات حسب القسم.','Open the workspace to manage department records.'))}</div></div><button type="button" class="button small" data-view="${r[0]==='media'?'media':'modules'}">${e(U('فتح الأدوات','Open tools'))} ←</button></div><div class="workflow v5-workflow">${r[4].map((m,i)=>`<div class="item"><span class="wi">${['▣','◈','♧','▤'][i%4]}</span><div><strong>${e(m)}</strong><small>${e(U('متابعة العمل من مساحة القسم','Managed inside your workspace'))}</small></div></div>`).join('')}</div></section>`;
  }
  function taskDesk(tasks){
    // Use the exact already-scoped task list; this desk does not fetch or grant access.
    const actionable=tasks.filter(task=>task.status==='todo'||task.status==='in_progress');
    const ranked=actionable.map((task,index)=>{
      const due=task.due_date?Date.parse(task.due_date):NaN;
      return {task,index,due:Number.isFinite(due)?due:Infinity};
    }).sort((a,b)=>(a.due-b.due)||a.index-b.index).slice(0,3);
    return `<section class="ncw-desk" aria-labelledby="ncw-task-heading">
      <div class="ncw-task-head"><div><span class="ncw-kicker">NABD / EXECUTIVE WORK</span><h2 id="ncw-task-heading">${e(U('أولويات العمل','Work priorities'))}</h2>
      <p>${e(U('المهام المفتوحة وفق مواعيدها المسجّلة، ثم المهام بلا موعد.','Open tasks by recorded due date, then undated tasks.'))}</p></div>
      <button type="button" class="button ncw-task-link" data-view="tasks">${e(U('فتح قائمة المهام','Open task list'))} ↗</button></div>
      ${ranked.length?`<ul class="ncw-priority-list">${ranked.map(({task,due})=>`<li><strong dir="auto">${e(task.title)}</strong><small>${e(T(task.status))} · ${e(Number.isFinite(due)?fmtDate(task.due_date):U('بلا موعد','No due date'))}</small></li>`).join('')}</ul>`:`<p class="ncw-empty">${e(U('لا توجد مهام مفتوحة في القائمة المحمّلة.','No open tasks in the loaded list.'))}</p>`}
    </section>`;
  }
  function tasksView(taskSet){return `<div class="page-head"><div class="eyebrow">NABD / TASK MANAGEMENT</div><h1>${e(T('tasks'))}</h1><p>${e(T('tasksIntro'))}</p></div><section class="panel"><div class="task-toolbar"><div><h2>${e(T('allTasks'))} <span class="tag">${taskSet.length}</span></h2></div>${isFounder()?`<button type="button" class="button primary" data-action="openTask">＋ ${e(T('assign'))}</button>`:''}</div><div class="task-list">${taskSet.length?taskSet.map(task=>`<article class="task-card"><div><h3>${e(task.title)}</h3>${task.details?`<p>${e(task.details)}</p>`:''}<div class="task-meta"><span>♧ ${e(roleText(task.assigned_role))}</span><span>•</span><span>${e(T('date'))}: ${e(fmtDate(task.due_date))}</span></div></div><div><label class="hint" for="status-${e(task.id)}">${e(T('status'))}</label><select id="status-${e(task.id)}" data-task-id="${e(task.id)}" class="task-select" aria-label="${e(T('status'))}">${['todo','in_progress','done'].map(x=>`<option value="${x}" ${task.status===x?'selected':''}>${e(T(x))}</option>`).join('')}</select></div></article>`).join(''):`<div class="empty"><div class="emoji">☷</div>${e(T('noTasks'))}</div>`}</div></section>`;}
  function teamView(){if(!isFounder())return modulesView(role(currentRole()));return `<div class="page-head"><div class="eyebrow">NABD / GOVERNANCE</div><h1>${e(T('team'))}</h1><p>${e(T('accountNeeded'))}</p></div><section class="panel"><div class="panel-head"><div><h2>${e(T('council'))}</h2><p class="panel-desc">12 roles · ${e(T('members'))}: ${activeCount()}</p></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>${e(T('position'))}</th><th>${e(T('name'))}</th><th>${e(T('account'))}</th></tr></thead><tbody>${roles.map(r=>{const ps=state.demo?(r[0]==='founder'?[{full_name:lang==='ar'?'المؤسس والمدير العام':'Founder (demo)',is_active:true}]:[]):state.profiles.filter(p=>p.role===r[0]);return ps.length?ps.map(p=>`<tr><td>${e(roleText(r[0]))}</td><td>${e(p.full_name)}</td><td><span class="tag ${p.is_active?'':'off'}">${e(T(p.is_active?'active':'inactive'))}</span></td></tr>`).join(''):`<tr><td>${e(roleText(r[0]))}</td><td class="sub">—</td><td><span class="tag pend">${e(T('unassigned'))}</span></td></tr>`;}).join('')}</tbody></table></div></section>`;}
  // NABD MEDIA MODULE: manage drafts and submit for internal review. Never publish publicly.
  const mediaState={items:[],loaded:false,loading:false,category:'all',search:'',editing:null};
  const mediaWords={
    ar:{heading:'الإعلام والعلاقات العامة',lead:'إعداد الأخبار والإعلانات والمحتوى الإعلامي؛ تُحفظ المسودات داخل الأكاديمية فقط.',new:'إنشاء مسودة',refresh:'تحديث القائمة',all:'الكل',news:'الأخبار',announcement:'الإعلانات',content:'المحتوى الإعلامي',draft:'مسودة',submitted:'بانتظار المراجعة',filter:'البحث في العناوين',nothing:'لا توجد عناصر إعلامية بعد. أنشئ أول مسودة.',title:'العنوان',summary:'الملخص / النص القصير',body:'المحتوى التفصيلي',channel:'قناة النشر المقترحة',reference:'رابط مرجعي أو رابط تصميم (اختياري)',website:'الموقع',whatsapp:'واتساب',social:'منصات التواصل',email:'البريد',other:'أخرى',save:'حفظ المسودة',edit:'تعديل',submit:'إرسال للمراجعة',remove:'حذف المسودة',close:'إغلاق',preview:'معاينة النص',copy:'نسخ النص',saved:'تم حفظ المسودة.',sent:'أُرسلت المسودة للمراجعة داخل النظام، ولم تُنشر على الموقع.',deleted:'تم حذف المسودة.',onlyDraft:'لا يمكن تعديل المحتوى بعد إرساله للمراجعة.',approval:'الإرسال للمراجعة ليس نشرًا عامًا. النشر يحتاج موافقة وتنفيذًا منفصلًا.',confirmSubmit:'هل تريد إرسال هذه المسودة للمراجعة؟ لن تتمكن من تعديلها بعد الإرسال.',confirmDelete:'هل تريد حذف هذه المسودة نهائيًا؟',newTitle:'مسودة جديدة',editTitle:'تعديل المسودة',readOnly:'اطلاع المدير العام على السجلات، الاعتماد والنشر سيُربطان بلوحة Admin لاحقًا.',demo:'وضع المعاينة: لن يتم حفظ أي محتوى حقيقي.',badUrl:'يجب أن يبدأ الرابط بـ https://',retry:'تعذر تحميل البيانات. تأكد من تنفيذ ملف SQL الجديد ثم حاول مرة أخرى.',created:'تاريخ الإنشاء'},
    en:{heading:'Media & Public Relations',lead:'Prepare news, announcements and media content. Drafts stay internal to the academy.',new:'New draft',refresh:'Refresh list',all:'All',news:'News',announcement:'Announcements',content:'Media content',draft:'Draft',submitted:'Awaiting review',filter:'Search titles',nothing:'No media items yet. Create the first draft.',title:'Title',summary:'Short summary / caption',body:'Full content',channel:'Suggested channel',reference:'Reference or design link (optional)',website:'Website',whatsapp:'WhatsApp',social:'Social platforms',email:'Email',other:'Other',save:'Save draft',edit:'Edit',submit:'Submit for review',remove:'Delete draft',close:'Close',preview:'Preview text',copy:'Copy text',saved:'Draft saved.',sent:'Draft submitted for internal review; nothing was published.',deleted:'Draft deleted.',onlyDraft:'Submitted content cannot be edited.',approval:'Submitting for review does not publish publicly. Publication requires a separate authorized step.',confirmSubmit:'Submit this draft for review? You cannot edit it after submission.',confirmDelete:'Permanently delete this draft?',newTitle:'New draft',editTitle:'Edit draft',readOnly:'Founder can read records; approval and publication will be integrated with Admin later.',demo:'Demo mode: no real data will be saved.',badUrl:'Links must start with https://',retry:'Could not load media items. Check that the new SQL migration ran and try again.',created:'Created'}
  };
  const M=k=>mediaWords[lang][k]||k;
  const canMedia=()=>currentRole()==='media';
  const hasMedia=()=>['media','founder'].includes(currentRole());
  const mediaDate=s=>s?new Intl.DateTimeFormat(lang==='ar'?'ar':'en',{dateStyle:'medium'}).format(new Date(s)):'—';
  const mediaDisplay=()=>mediaState.items.filter(x=>
    (mediaState.category==='all'||x.category===mediaState.category) &&
    (!mediaState.search || (x.title+' '+x.summary).toLowerCase().includes(mediaState.search))
  );
  function mediaCards(){const items=mediaDisplay();return items.length?items.map(x=>`
    <article class="media-entry"><div class="media-entry-head"><span class="media-type">${e(M(x.category))}</span><span class="tag ${x.status==='submitted'?'pend':''}">${e(M(x.status))}</span></div>
    <h3>${e(x.title)}</h3>${x.summary?`<p class="media-summary">${e(x.summary)}</p>`:''}
    <div class="media-small">${e(M(x.channel))} · ${e(M('created'))}: ${e(mediaDate(x.created_at))}</div>
    ${x.body?`<details class="media-details"><summary>${e(M('preview'))}</summary><div class="media-body">${e(x.body)}</div></details>`:''}${x.reference_url&&/^https:\/\/[a-z0-9]/i.test(x.reference_url)?`<p class="media-ref"><a href="${e(x.reference_url)}" target="_blank" rel="noopener noreferrer">↗ ${e(M('reference'))}</a></p>`:''}
    <div class="media-actions">${canMedia()&&x.status==='draft'?`
      <button class="button small" type="button" data-action="media-edit" data-mid="${e(x.id)}">${e(M('edit'))}</button>
      <button class="button small primary" type="button" data-action="media-submit" data-mid="${e(x.id)}">${e(M('submit'))}</button>
      <button class="button small danger" type="button" data-action="media-remove" data-mid="${e(x.id)}">${e(M('remove'))}</button>`:''}
      <button class="button small" type="button" data-action="media-copy" data-mid="${e(x.id)}">${e(M('copy'))}</button>
    </div>
    </article>`).join(''):`<div class="empty">${e(M('nothing'))}</div>`;}
  function mediaView(){if(!hasMedia())return modulesView(role(currentRole()));
    return `<div class="page-head"><div class="eyebrow">NABD / MEDIA WORKSPACE</div><h1>${e(M('heading'))}</h1><p>${e(M('lead'))}</p></div>
    <section class="panel media-panel"><div class="panel-head"><div><h2>${e(M('all'))} <span class="tag">${mediaState.items.length}</span></h2><p class="panel-desc">${e(canMedia()?M('approval'):M('readOnly'))}</p></div>
      ${canMedia()?`<button type="button" data-action="media-new" class="button primary">＋ ${e(M('new'))}</button>`:''}</div>
      ${state.demo?`<div class="notice">${e(M('demo'))}</div>`:''}
      <div class="media-filters"><div class="media-tabs">${['all','news','announcement','content'].map(c=>`<button type="button" data-media-category="${c}" class="button small ${mediaState.category===c?'primary':''}">${e(M(c))}</button>`).join('')}</div>
        <div class="media-searchline"><input type="search" class="input" id="mediaSearch" placeholder="${e(M('filter'))}" value="${e(mediaState.search)}"><button type="button" class="button small" data-action="media-refresh">↻ ${e(M('refresh'))}</button></div></div>
      <div id="media-items" class="media-list">${mediaState.loading?`<div class="empty">${e(T('loading'))}</div>`:mediaCards()}</div>
    </section>`;}
  function mediaDialog(){if(!canMedia())return '';
    const x=mediaState.editing ? mediaState.items.find(t=>t.id===mediaState.editing):null;
    const v=(k)=>e(x?.[k]||'');return `<dialog id="media-dialog" class="media-dialog"><div class="dialog-inner"><div class="dialog-head"><h2>${e(M(x?'editTitle':'newTitle'))}</h2><button class="iconbutton" type="button" data-action="media-close" aria-label="${e(M('close'))}">×</button></div>
      <form id="media-form"><div class="form-grid"><div class="field"><label for="mediaCategory">${e(M('all'))}</label><select id="mediaCategory" class="input" name="category" required ${x?'disabled':''}>${['news','announcement','content'].map(c=>`<option value="${c}" ${x?.category===c?'selected':''}>${e(M(c))}</option>`).join('')}</select></div>
      <div class="field"><label for="mediaChannel">${e(M('channel'))}</label><select id="mediaChannel" class="input" name="channel">${['website','whatsapp','social','email','other'].map(c=>`<option value="${c}" ${x?.channel===c?'selected':''}>${e(M(c))}</option>`).join('')}</select></div></div>
      <div class="field"><label for="mediaTitle">${e(M('title'))}</label><input id="mediaTitle" name="title" class="input" minlength="4" maxlength="180" required value="${v('title')}"></div>
      <div class="field"><label for="mediaSummary">${e(M('summary'))}</label><textarea id="mediaSummary" name="summary" class="input textarea" maxlength="600">${v('summary')}</textarea></div>
      <div class="field"><label for="mediaBody">${e(M('body'))}</label><textarea id="mediaBody" name="body" class="input textarea media-large" maxlength="12000">${v('body')}</textarea></div>
      <div class="field"><label for="mediaLink">${e(M('reference'))}</label><input id="mediaLink" name="reference_url" type="url" class="input" maxlength="1000" placeholder="https://" value="${v('reference_url')}"></div>
      <div class="dialog-actions"><button class="button primary" type="submit">${e(M('save'))}</button><button class="button" type="button" data-action="media-close">${e(M('close'))}</button></div></form></div></dialog>`;}
  async function loadMedia(){if(!hasMedia())return;mediaState.loading=true;if(state.view==='media')render();
    try{if(state.demo){mediaState.items=[];mediaState.loaded=true;return;}
      const {data,error}=await client.from('portal_media_items').select('id,category,title,summary,body,channel,reference_url,status,created_by,created_at,submitted_at').order('created_at',{ascending:false}).limit(150);
      if(error)throw error;mediaState.items=data||[];mediaState.loaded=true;
    }catch(ex){mediaState.loaded=false;notify(M('retry')+' '+(ex?.message||''),'error');}
    finally{mediaState.loading=false;if(state.view==='media')render();}}
  function mediaOpen(id){mediaState.editing=id||null;render();const dlg=document.getElementById('media-dialog');dlg?.showModal();}
  async function mediaModify(action,id){const x=mediaState.items.find(q=>q.id===id);if(!x||!canMedia()||x.status!=='draft')return;
    if(!window.confirm(M(action==='media-submit'?'confirmSubmit':'confirmDelete')))return;
    if(state.demo){mediaState.items=action==='media-remove'?mediaState.items.filter(q=>q.id!==id):mediaState.items.map(q=>q.id===id?{...q,status:'submitted'}:q);notify(M('demo'));return;}
    const result=action==='media-remove'?await client.from('portal_media_items').delete().eq('id',id).eq('status','draft').select('id'):
      await client.from('portal_media_items').update({status:'submitted'}).eq('id',id).eq('status','draft').select('id');
    if(result.error)throw result.error;if(!result.data?.length)throw Error(M('onlyDraft'));
    await loadMedia();notify(M(action==='media-remove'?'deleted':'sent'));}
  async function mediaSave(form){if(!canMedia())throw Error(T('unauthorized'));const data=new FormData(form);
    const values={title:String(data.get('title')||'').trim(),summary:String(data.get('summary')||'').trim(),body:String(data.get('body')||'').trim(),channel:String(data.get('channel')||'website'),reference_url:String(data.get('reference_url')||'').trim()};
    if(values.title.length<4||values.title.length>180||values.summary.length>600||values.body.length>12000)throw Error(T('error'));
    if(values.reference_url&&!/^https:\/\/[a-z0-9]/i.test(values.reference_url))throw Error(M('badUrl'));
    const current=mediaState.editing?mediaState.items.find(x=>x.id===mediaState.editing):null;
    if(mediaState.editing&&(!current||current.status!=='draft'))throw Error(M('onlyDraft'));
    if(state.demo){if(current){Object.assign(current,values);}else{mediaState.items.unshift({id:'demo-'+Date.now(),...values,category:String(data.get('category')||'news'),status:'draft',created_at:new Date().toISOString()});}mediaState.editing=null;notify(M('demo'));return;}
    const query=current?client.from('portal_media_items').update(values).eq('id',current.id).eq('status','draft'):
      client.from('portal_media_items').insert({...values,category:String(data.get('category')||'news'),created_by:state.user.id,status:'draft'});
    const {data:written,error}=await query.select('id');if(error)throw error;if(!written?.length)throw Error(M('onlyDraft'));
    mediaState.editing=null;mediaState.category='all';mediaState.search='';await loadMedia();notify(M('saved'));}

  function modulesView(r){if(r[0]==='media')return mediaView();if(r[0]!=='founder'&&window.NABD_DEPARTMENTS)return window.NABD_DEPARTMENTS.view({role:r[0],roleLabel:roleText(r[0]),lang,demo:state.demo});return `<div class="page-head"><div class="eyebrow">NABD / ROLE WORKSPACE</div><h1>${e(T('modules'))}</h1><p>${e(T('moduleIntro'))} — ${e(roleText(r[0]))}</p></div><div class="columns"><section class="panel"><div class="panel-head"><div><h2>${e(T('requestedModules'))}</h2></div><span class="tag pend">${e(T('phase'))}</span></div><div class="workflow">${r[4].map((name,i)=>`<div class="item"><span class="wi">${['♧','▣','◇','◈'][i%4]}</span><div><strong>${e(name)}</strong><small>${e(T('phase'))}</small></div></div>`).join('')}</div></section><section class="panel"><h2>${e(T('profile'))}</h2><div class="workflow"><div class="item"><div class="wi">${e(r[3])}</div><div><strong>${e(roleText(r[0]))}</strong><small>${e(state.demo?T('previewOnly'):T('real'))}</small></div></div><div class="item"><span class="wi">✓</span><div><strong>${e(T('tasks'))}</strong><small>${e(T('tasksIntro'))}</small></div></div></div></section></div>`;}
  function authStatus(msg,kind='error'){const spot=document.getElementById('authStatus');if(spot)spot.innerHTML=`<div class="notice ${e(kind)}">${e(msg)}</div>`;}
  async function loadProfile(user){mediaState.items=[];mediaState.loaded=false;mediaState.loading=false;state.user=user;const {data,error}=await client.from('portal_profiles').select('user_id,full_name,role,is_active').eq('user_id',user.id).maybeSingle();if(error||!data||!data.is_active){state.profile=null;await client.auth.signOut();renderAuth(T('unauthorized'),'error');return;}state.profile=data;state.demo=false;await refreshData();if(window.NABD_DEPARTMENTS&&data.role!=='founder'&&data.role!=='media')await window.NABD_DEPARTMENTS.load({client,role:data.role,user});if(data.role==='media')await loadMedia();render();}
  async function refreshData(){const user=state.user;const queries=[client.from('portal_tasks').select('id,title,details,assigned_role,assigned_user,status,due_date,created_at,updated_at').order('created_at',{ascending:false}).limit(100)];if(isFounder())queries.push(client.from('portal_profiles').select('user_id,full_name,role,is_active').order('role'),client.from('portal_activity').select('id,action,created_at').order('created_at',{ascending:false}).limit(10));const result=await Promise.all(queries);if(state.user!==user||state.demo)return;if(result[0].error)throw result[0].error;state.tasks=result[0].data||[];state.profiles=isFounder()?(result[1]?.data||[]):[state.profile];state.activity=isFounder()?(result[2]?.data||[]):[];}
  async function logout(){window.NABD_DEPARTMENTS?.reset();mediaState.items=[];mediaState.loaded=false;mediaState.loading=false;state.flash=null;state.profile=null;state.user=null;state.demo=false;state.recovering=false;state.authPage='login';if(client)await client.auth.signOut();renderAuth();}
  function closeMenu(){document.getElementById('sidebar')?.classList.remove('open');document.getElementById('overlay')?.classList.remove('open');}
  ROOT.addEventListener('click',async ev=>{const mcat=ev.target.closest('[data-media-category]');if(mcat&&hasMedia()){mediaState.category=mcat.dataset.mediaCategory;render();return;}const btn=ev.target.closest('[data-action],[data-view]');if(!btn)return;const action=btn.dataset.action;const view=btn.dataset.view;
    if(action?.startsWith('media-')){if(!hasMedia())return;try{
      if(action==='media-new'&&canMedia())mediaOpen(null);
      if(action==='media-edit'&&canMedia())mediaOpen(btn.dataset.mid);
      if(action==='media-close')document.getElementById('media-dialog')?.close();
      if(action==='media-refresh')await loadMedia();
      if(action==='media-submit'||action==='media-remove')await mediaModify(action,btn.dataset.mid);
      if(action==='media-copy'){const item=mediaState.items.find(x=>x.id===btn.dataset.mid);if(item){await navigator.clipboard.writeText([item.title,item.summary,item.body,item.reference_url].filter(Boolean).join('\n\n'));notify(lang==='ar'?'تم نسخ المحتوى.':'Content copied.');}}
    }catch(err){notify(err?.message||T('error'),'error');}return;}
    if(view){const destination=view==='modules'&&canMedia()?'media':view;if(destination==='media'&&!hasMedia())return;state.view=destination;state.flash=null;render();if(destination==='media'&&!mediaState.loaded&&!mediaState.loading)await loadMedia();return;}if(action==='lang'){lang=lang==='ar'?'en':'ar';localStorage.setItem('nabd-portal-language',lang);render();return;}if(action==='demo'){state.demo=true;state.profile=null;state.demoRole='founder';state.tasks=demoTasks();state.profiles=[];state.activity=[];state.flash=null;render();return;}if(action==='forgot'){state.authPage='recover';renderAuth();return;}if(action==='back'){state.authPage='login';renderAuth();return;}if(action==='open-password'&&!state.demo&&state.profile){document.getElementById('password-dialog')?.showModal();return;}if(action==='close-password'){document.getElementById('password-dialog')?.close();return;}if(action==='logout'){await logout();return;}if(action==='openmenu'){document.getElementById('sidebar')?.classList.add('open');document.getElementById('overlay')?.classList.add('open');return;}if(action==='closemenu'){closeMenu();return;}if(action==='openTask'&&isFounder()){document.getElementById('task-dialog')?.showModal();return;}if(action==='closeDialog'){document.getElementById('task-dialog')?.close();return;}});
  ROOT.addEventListener('input',ev=>{if(ev.target.id==='mediaSearch'&&hasMedia()){mediaState.search=ev.target.value.toLowerCase().trim();const list=document.getElementById('media-items');if(list)list.innerHTML=mediaCards();}});
  ROOT.addEventListener('change',async ev=>{
    const control=ev.target;
    if(control.id==='role-preview'&&state.demo){state.demoRole=control.value;state.view='overview';render();return;}
    const task=state.tasks.find(item=>item.id===control.dataset.taskId);
    const status=control.value;
    if(!task||control.disabled||!['todo','in_progress','done'].includes(status))return;
    if(state.demo){task.status=status;notify(T('demoChange'));return;}
    const user=state.user;
    if(!user||!state.profile)return;
    control.disabled=true;
    let saved=false;
    try{
      const {data,error}=await client.from('portal_tasks').update({status})
        .eq('id',task.id).eq('updated_at',task.updated_at).select('status,updated_at').maybeSingle();
      if(state.user!==user||state.demo)return;
      if(error)throw error;
      if(data){
        task.status=data.status;
        task.updated_at=data.updated_at;
        saved=true;
      }
      await refreshData();
      if(state.user!==user||state.demo)return;
      if(saved)notify(T('actionDone'));
      else notify(U('تغيّرت المهمة أو لم تعد متاحة. راجع القائمة المحدّثة.','The task changed or is no longer available. Review the refreshed list.'),'error');
    }catch{
      if(state.user!==user||state.demo)return;
      control.value=task.status;
      notify(saved?U('حُفظت الحالة وتعذّر تحديث القائمة.','Status saved. The list could not be refreshed.'):
        U('تعذّر تأكيد التغيير. حدّث القائمة قبل المحاولة مجددًا.','Change unconfirmed. Refresh the list before trying again.'),'error');
    }finally{control.disabled=false;}
  });
  ROOT.addEventListener('submit',async ev=>{const form=ev.target;if(!['login-form','recover-form','update-password','task-form','media-form','change-password-form'].includes(form.id))return;ev.preventDefault();const btn=form.querySelector('[type="submit"]');btn.disabled=true;try{const data=new FormData(form);
    if(form.id==='login-form'){if(!client)throw new Error(T('noConfig'));const {data:result,error}=await client.auth.signInWithPassword({email:String(data.get('email')).trim(),password:String(data.get('password'))});if(error)throw new Error(T('badLogin'));await loadProfile(result.user);return;}
    if(form.id==='recover-form'){if(!client)throw new Error(T('noConfig'));const {error}=await client.auth.resetPasswordForEmail(String(data.get('email')).trim(),{redirectTo:location.origin+location.pathname});if(error)throw error;authStatus(T('resetSent'),'success');return;}
    if(form.id==='update-password'){if(!client)throw new Error(T('noConfig'));const password=String(data.get('password'));if(password.length<12)throw new Error(T('minPassword'));const {error}=await client.auth.updateUser({password});if(error)throw error;state.recovering=false;state.authPage='login';await logout();renderAuth(T('changeSaved'),'success');return;}
    if(form.id==='change-password-form'){
      if(state.demo||!state.profile||!client)throw new Error(T('unauthorized'));
      const password=String(data.get('password')||''),confirm=String(data.get('confirm')||'');
      if(password.length<12)throw new Error(T('minPassword'));
      if(password!==confirm)throw new Error(U('كلمتا المرور غير متطابقتين.','Passwords do not match.'));
      const {error}=await client.auth.updateUser({password});if(error)throw error;
      document.getElementById('password-dialog')?.close();
      notify(U('تم تحديث كلمة مرور حسابك بنجاح.','Your account password has been updated.'));
      return;
    }
    if(form.id==='media-form'){await mediaSave(form);return;}
    if(form.id==='task-form'){if(!isFounder())throw new Error(T('unauthorized'));const title=String(data.get('title')||'').trim();const details=String(data.get('details')||'').trim();const assignedRole=String(data.get('assigned_role'));const due=String(data.get('due_date')||'')||null;if(title.length<3||!roles.some(r=>r[0]===assignedRole&&r[0]!=='founder'))throw new Error(T('error'));if(state.demo){state.tasks.unshift({id:'demo-'+Date.now(),title,details,assigned_role:assignedRole,assigned_user:null,due_date:due,status:'todo',created_at:new Date().toISOString()});notify(T('demoSave'));return;}
      const {error}=await client.from('portal_tasks').insert({title,details,assigned_role:assignedRole,due_date:due,created_by:state.user.id});if(error)throw error;await refreshData();notify(T('saveSuccess'));return;}
  }catch(err){if(form.id==='change-password-form'){const msg=document.getElementById('password-dialog-message');if(msg)msg.textContent=err?.message||T('error');}else if(form.id==='login-form'||form.id==='recover-form'||form.id==='update-password')authStatus(err?.message||T('error'));else notify(err?.message||T('error'),'error');}finally{if(btn.isConnected)btn.disabled=false;}});
  async function init(){setDir();if(!configured){renderAuth();return;}if(!window.supabase?.createClient){renderAuth(lang==='ar'?'فشل تحميل مكتبة Supabase. تحقق من اتصال الإنترنت.':'Could not load Supabase SDK. Check the network.');return;}client=window.supabase.createClient(CONFIG.supabaseUrl,CONFIG.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    client.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){state.recovering=true;renderAuth();}else if(event==='SIGNED_OUT'&&!state.demo){state.profile=null;state.user=null;}});
    try{const {data,error}=await client.auth.getUser();if(error||!data?.user){renderAuth();return;}if(!state.recovering)await loadProfile(data.user);}catch(error){renderAuth(error.message||T('error'));}}
  init();
})();
