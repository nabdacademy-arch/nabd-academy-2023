/* Teaching Studio: authorization is enforced by database RLS, never by the UI. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id), db=window.nabdSupabase;
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
  let user=null, assignments=[], courses=[], records=[], admin=false, offset=0, generation=0;
  const pageSize=30;
  const files=window.NABDClassroomFiles;
  function clearAttachment(){if(el('classroom-existing-file'))el('classroom-existing-file').hidden=true;if(el('classroom-existing-name'))el('classroom-existing-name').textContent='';}

  const status=message=>{el('studio-status').textContent=message};
  const title=id=>{const c=courses.find(x=>String(x.id)===String(id));return c?.title_ar||c?.title||c?.title_en||id};
  const assigned=id=>assignments.some(x=>x.lecturer_id===user?.id&&x.active&&x.course_id===id);
  const canEdit=row=>admin||(row.lecturer_id===user?.id&&assigned(row.course_id));
  const checked=async query=>{const result=await query;if(result.error)throw result.error;return result.data||[]};
  function report(error){console.error(error);status(['42P01','PGRST205','42883','PGRST202'].includes(error.code)?'مساحة التدريس تحتاج إلى تفعيل مخطط قاعدة البيانات من إدارة الأكاديمية. لم يتم حفظ أي تغيير.':'تعذر إتمام الطلب. تحقق من الاتصال وصلاحية حسابك ثم حاول مجددًا.');}
  function options(items){return items.map(c=>`<option value="${escape(c.id)}">${escape(title(c.id))}</option>`).join('')}
  function normalizeSearch(text) {
    return text.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
  }
  function sessionDate(value){
    if(!value)return null;
    const date=new Date(value);
    return Number.isFinite(date.getTime())?date:null;
  }
  function render(){
    const terms = normalizeSearch(el('studio-search').value).trim().split(/\s+/);
    const filter = el('studio-filter').value;
    const kind = el('studio-kind-filter')?.value || 'all';
    const visible = records.filter(row => {
      if (filter !== 'all' && row.status !== filter) return false;
      if (kind !== 'all' && row.kind !== kind) return false;
      const searchable = normalizeSearch([row.title, row.objective, title(row.course_id)].join(' '));
      return terms.every(term => searchable.includes(term));
    });
    if(el('studio-filter-count'))el('studio-filter-count').textContent=visible.length+' من '+records.length+' سجل محمّل';
    el('studio-records').innerHTML=visible.length?visible.map(x=>{
      const link=safeURL(x.resource_url), start=sessionDate(x.starts_at);
      const date=start?new Intl.DateTimeFormat('ar',{dateStyle:'medium',timeStyle:'short'}).format(start):x.starts_at?'موعد غير متاح':'';
      return `<article class="nw-record"><span class="nw-badge">${x.status==='published'?'منشور':'مسودة'} · ${x.kind==='session'?'جلسة':'مورد'}</span><h3>${escape(x.title)}</h3><small>${escape(title(x.course_id))}${date?' · '+escape(date):''}</small><p><strong>هدف التعلّم</strong><br>${escape(x.objective)}</p>${x.description?`<p>${escape(x.description)}</p>`:''}${x.reference?`<p>المرجع: ${escape(x.reference)}</p>`:''}${x.attachment_name?`<p>مرفق خاص: ${escape(x.attachment_name)}</p>`:''}<div class="nw-toolbar">${link?`<a href="${escape(link)}" target="_blank" rel="noopener noreferrer">فتح المورد ↗</a>`:''}${canEdit(x)?`<button class="nw-btn secondary" data-edit="${escape(x.id)}">تعديل السجل</button>`:''}</div></article>`;
    }).join(''):'<p>لا توجد سجلات مطابقة ضمن النتائج المحمّلة.</p>';
    el('studio-stats').innerHTML=[[new Set(records.map(x=>x.course_id)).size,'دورات في النتائج المحمّلة'],[records.filter(x=>x.status==='published').length,'مواد منشورة محمّلة'],[records.filter(x=>x.kind==='session').length,'جلسات محمّلة']].map(([n,t])=>`<div class="nw-stat"><b>${n}</b><span>${t}</span></div>`).join('');
  }
  async function loadPage(reset=false){
    const token=generation;
    const more=el('studio-more');
    if(!reset && (more.hidden || more.disabled))return;
    more.disabled=true;
    try{
      if(reset){offset=0;records=[];render()}
      const rows=await checked(db.from('nabd_teaching_records').select('*').order('created_at',{ascending:false}).order('id').range(offset,offset+pageSize-1));
      if(token!==generation||!user)return;
      const known=new Set(records.map(x=>x.id));
      records.push(...rows.filter(x=>!known.has(x.id)));
      offset+=rows.length;
      more.hidden=rows.length<pageSize;
      render();
      status('تم تحميل السجلات المتاحة وفق صلاحيات حسابك.');
    }catch(error){
      if(token===generation)throw error;
    }finally{
      if(token===generation)more.disabled=false;
    }
  }
    async function refresh(){
    const token=++generation;el('studio-more').hidden=true;records=[];assignments=[];courses=[];admin=false;
    el('studio-workspace').hidden=true;el('studio-admin').hidden=true;el('studio-editor').hidden=true;
    if(el('studio-compose-shortcut'))el('studio-compose-shortcut').hidden=true;
    el('studio-record').reset();clearAttachment();el('studio-record').elements.id.value='';el('editor-title').textContent='صمّم جلسة أو موردًا';
    let result;
    try{result=await db.auth.getUser()}catch(error){
      if(token!==generation)return;
      user=null;el('studio-login').hidden=false;report(error);return;
    }
    if(token!==generation)return;
    user=result.data?.user;
    if(result.error&&!user){el('studio-login').hidden=false;status('تعذر التحقق من الجلسة. سجّل الدخول مجددًا.');return;}
    el('studio-login').hidden=!!user;
    if(!user){status('سجّل الدخول لفتح مساحتك التعليمية.');return}
    status('جارٍ تحميل مساحة التدريس…');
    try{
      const [isAdmin, nextAssignments, nextCourses]=await Promise.all([checked(db.rpc('nabd_teaching_is_admin')),checked(db.from('nabd_teaching_assignments').select('*').order('created_at',{ascending:false})),checked(db.from('courses').select('*').order('created_at',{ascending:false}))]);
      if(token!==generation)return;admin=isAdmin===true;assignments=nextAssignments;courses=nextCourses;
      el('studio-name').textContent=admin?'إدارة استوديو المحاضر':assignments.some(x=>x.lecturer_id===user.id&&x.active)?'مساحة التدريس الخاصة بك':'موارد دوراتك التعليمية';
      el('studio-admin').hidden=!admin;
      const writable=courses.filter(c=>admin||assigned(String(c.id)));
      el('studio-editor').hidden=!writable.length;
      if(el('studio-compose-shortcut'))el('studio-compose-shortcut').hidden=!writable.length;
      el('record-course').innerHTML=options(writable);el('assignment-course').innerHTML=options(courses);
      el('studio-assignments').innerHTML=admin?assignments.map(a=>`<p>${escape(a.display_name)} · ${escape(title(a.course_id))} · ${a.active?'مفعّل':'موقوف'}</p>`).join(''):'';
      el('studio-workspace').hidden=false;await loadPage(true);if(token!==generation)return;status('تم تحميل السجلات المتاحة وفق صلاحيات حسابك.');
    }catch(error){if(token!==generation)return;report(error);el('studio-login').hidden=false;el('studio-workspace').hidden=true;}
  }
  async function busy(button,action){if(button.disabled)return;button.disabled=true;try{await action()}catch(error){report(error)}finally{button.disabled=false}}
  el('studio-auth').addEventListener('submit',event=>{event.preventDefault();busy(event.submitter,async()=>{if(!db)throw Error('No client');const f=new FormData(event.target);const result=await db.auth.signInWithPassword({email:f.get('email').trim(),password:f.get('password')});if(result.error){status('تعذر الدخول. تحقق من البريد وكلمة المرور.');return}event.target.reset();await refresh()})});
  el('studio-record').addEventListener('submit',event=>{event.preventDefault();busy(event.submitter,async()=>{
    const f=new FormData(event.target), id=f.get('id'), course=f.get('course_id');
    const original=records.find(x=>x.id===id);if(!user||(!admin&&!assigned(course))||(id&&(!original||!canEdit(original))))throw Error('Unauthorized');
    const url=f.get('resource_url').trim();if(url&&!safeURL(url)){status('استخدم رابطًا يبدأ بـ https:// أو http://.');return}
    const payload={course_id:course,kind:f.get('kind'),title:f.get('title').trim(),objective:f.get('objective').trim(),description:f.get('description').trim(),reference:f.get('reference').trim(),resource_url:url,starts_at:f.get('starts_at')?new Date(f.get('starts_at')).toISOString():null,status:f.get('status')};
    // A legacy timestamp outside the date input's range survives unrelated edits.
    if(original?.starts_at && !sessionDate(original.starts_at) && !f.get('starts_at'))delete payload.starts_at;
    if(!payload.title||!payload.objective){status('أدخل العنوان وهدف التعلّم.');return}
    const token=generation,owner=user,attachment=f.get('attachment'),remove=f.get('remove_attachment')==='on';
    if(id&&!original.updated_at){status('تعذّر التحقق من نسخة السجل. حدّث القائمة أولًا.');return}
    if(attachment?.size){
      if(!files){status('تعذر تحميل نظام المرفقات. أعد تحميل الصفحة.');return}
      try{files.typeFor(attachment)}catch{status('اختر PDF أو PPTX أو MP4 أو WebM بحجم لا يتجاوز 6 ميغابايت.');return}
      status('جارٍ رفع الملف الخاص… لا تغلق الصفحة.');
      Object.assign(payload,await files.upload(db,attachment,course,original?.lecturer_id||owner.id,crypto.randomUUID()));
      if(token!==generation||user?.id!==owner.id)return;
    }else if(remove){payload.attachment_path=null;payload.attachment_name=null}
    else if(original?.attachment_path&&String(original.course_id)!==String(course)){status('عند نقل الدورة، أرفق ملفًا جديدًا أو ألغِ ربط الملف القديم.');return}
    if(token!==generation||user?.id!==owner.id)return;
    if(id){
      if (!original.updated_at) {
        status('تعذّر التحقق من نسخة السجل. احتفظ بنسخة من تعديلاتك ثم حدّث القائمة.');
        return;
      }
      const {data, error} = await db.from('nabd_teaching_records').update(payload)
        .eq('id', id).eq('updated_at', original.updated_at).select('id').maybeSingle();
      if (error) throw error;
      if (!data) {
        status('تعذّر حفظ هذه النسخة. ربما تغيّر السجل أو صلاحية الوصول إليه. احتفظ بنصك ثم حدّث القائمة وافتح السجل من جديد.');
        return;
      }
    } else await checked(db.from('nabd_teaching_records').insert({...payload,lecturer_id:user.id}).select().single());
    if(token!==generation||user?.id!==owner.id)return;
    await refresh();if(user?.id===owner.id)status('تم حفظ السجل بنجاح.');
  })});
  el('studio-assignment').addEventListener('submit',event=>{event.preventDefault();busy(event.submitter,async()=>{if(!admin)throw Error('Unauthorized');const f=new FormData(event.target);await checked(db.from('nabd_teaching_assignments').upsert({lecturer_id:f.get('lecturer_id').trim(),course_id:f.get('course_id'),display_name:f.get('display_name').trim(),active:f.get('active')==='true'},{onConflict:'lecturer_id,course_id'}).select());await refresh();status('تم حفظ التكليف.');})});
  el('studio-records').addEventListener('click',event=>{const button=event.target.closest('[data-edit]');if(!button)return;const row=records.find(x=>x.id===button.dataset.edit);if(!row||!canEdit(row))return;const form=el('studio-record');for(const name of ['id','course_id','kind','title','objective','description','reference','resource_url','status'])form.elements[name].value=row[name]||'';
    clearAttachment();if(form.elements.attachment)form.elements.attachment.value='';if(form.elements.remove_attachment)form.elements.remove_attachment.checked=false;
    if(row.attachment_name&&el('classroom-existing-file')){el('classroom-existing-file').hidden=false;el('classroom-existing-name').textContent='المرفق الحالي: '+row.attachment_name;}
    const d=sessionDate(row.starts_at);form.elements.starts_at.value=d?new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16):'';el('editor-title').textContent='تعديل السجل';el('studio-editor').scrollIntoView({block:'start'});form.elements.title.focus();});
  el('studio-cancel').onclick=()=>{el('studio-record').reset();clearAttachment();el('studio-record').elements.id.value='';el('editor-title').textContent='صمّم جلسة أو موردًا'};
  el('studio-refresh').onclick=()=>busy(el('studio-refresh'),refresh);
  // loadPage owns its own lock. Wrapping it in busy() would disable the
  // button before loadPage checks it, preventing pagination entirely.
  el('studio-more').onclick=()=>loadPage().catch(report);
  el('studio-logout').onclick=()=>busy(el('studio-logout'),async()=>{const result=await db.auth.signOut();if(result.error)throw result.error;await refresh()});
  el('studio-search').oninput=render;el('studio-filter').onchange=render;
  if(el('studio-kind-filter'))el('studio-kind-filter').onchange=render;
  function clearAccount(){
    generation++;
    user=null;records=[];assignments=[];courses=[];admin=false;offset=0;
    el('studio-workspace').hidden=true;
    if(el('studio-compose-shortcut'))el('studio-compose-shortcut').hidden=true;
    if(el('studio-kind-filter'))el('studio-kind-filter').value='all';
    if(el('studio-filter-count'))el('studio-filter-count').textContent='';
    el('studio-search').value='';el('studio-filter').value='all';
    el('studio-editor').hidden=true;
    el('studio-admin').hidden=true;
    el('studio-record').reset();clearAttachment();
    el('studio-record').elements.id.value='';
    el('studio-assignment').reset();
    el('studio-assignments').textContent='';
    el('studio-records').textContent='';
    el('studio-stats').textContent='';
    el('studio-auth').reset();
  }
  if(db){
    db.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT'){
        clearAccount();
        el('studio-login').hidden=false;
        status('تم تسجيل الخروج.');
      }else if(event==='SIGNED_IN'&&session?.user?.id!==user?.id){
        clearAccount();
        el('studio-login').hidden=true;
        status('جارٍ التحقق من صلاحيات الحساب…');
        const token=generation;
        setTimeout(()=>{
          if(token===generation)refresh().catch(report);
        },0);
      }
    });
    refresh().catch(report);
  }else status('تعذر الاتصال بخدمة الحسابات. أعد تحميل الصفحة أو تواصل مع الإدارة.');
})();
