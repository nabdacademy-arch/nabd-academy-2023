/* NABD Research Centre v1 — Supabase Auth + PostgreSQL RLS + private PDF Storage. */
(function () {
  "use strict";
  const home = document.querySelector("[data-research-home]");
  const listing = document.querySelector("[data-research-list]");
  const manager = document.querySelector("[data-research-manager]");
  if (!home && !listing && !manager) return;
  const cfg = window.NABD_CONFIG || {};
  const client = manager && window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: {
          storageKey: "nabd-research-publisher-auth-v1",
          persistSession: true, autoRefreshToken: true, detectSessionInUrl: true
        }
      })
    : window.nabdSupabase;
  const bucket = "nabd-research-pdfs";
  const $ = id => document.getElementById(id);
  const status = (el, message, kind) => {
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || "";
    el.classList.remove("error", "success");
    if (kind) el.classList.add(kind);
  };
  const dateText = value => {
    try { return new Intl.DateTimeFormat("ar-PS", {year:"numeric",month:"long",day:"numeric"}).format(new Date(value)); }
    catch (_) { return ""; }
  };
  function makeCard(item, compact) {
    const card = document.createElement("article");
    card.className = "sch-card";
    const overline = document.createElement("span");
    overline.className = "sch-card-label";
    overline.textContent = "NABD · SCIENTIFIC RESEARCH";
    const title = document.createElement("h3");
    title.textContent = item.title;
    const author = document.createElement("p");
    author.className = "res-author";
    author.textContent = item.author_name ? "الباحث: " + item.author_name : "الناشر: أكاديمية نبض للعلوم الطبية";
    const abstract = document.createElement("p");
    abstract.className = "sch-card-desc";
    const full = item.abstract || "";
    abstract.textContent = compact && full.length > 270 ? full.slice(0,270) + "…" : full;
    const time = document.createElement("time");
    time.dateTime = item.published_at;
    time.textContent = "نُشر في " + dateText(item.published_at);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sch-btn sch-btn--gold res-read-btn";
    button.textContent = "قراءة البحث PDF ↗";
    button.setAttribute("aria-label", "فتح ملف PDF للبحث: " + item.title);
    button.addEventListener("click", async () => {
      if (button.disabled) return;
      button.disabled = true;
      const feedback = $("res-public-status") || $("res-home-status");
      let popup, timer;
      try {
        popup = window.open("about:blank", "_blank");
        if (popup) popup.opener = null;
        status(feedback, "");
        const deadline = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("PDF link timed out")), 20000);
        });
        const {data, error} = await Promise.race([
          client.storage.from(bucket).createSignedUrl(item.pdf_path, 600),
          deadline
        ]);
        if (error || !data?.signedUrl) throw new Error("PDF link unavailable");
        if (!popup) window.location.assign(data.signedUrl);
        else if (!popup.closed) popup.location.replace(data.signedUrl);
      } catch {
        if (popup && !popup.closed) popup.close();
        status(feedback, "تعذر فتح ملف PDF حاليًا. يرجى إعادة المحاولة.", "error");
      } finally {
        clearTimeout(timer);
        button.disabled = false;
      }
    });
    card.append(overline, title, author, abstract, time, button);
    return card;
  }

  let papers = [];
  let publicLoaded = false;
  // A failed refresh must not hide already-loaded publications. On first-load
  // failures, replace the indefinite spinner with a real retry control.
  function showPublicLoadError(message) {
    const renderError = target => {
      if (!target) return;
      target.replaceChildren();
      const panel = document.createElement("div");
      panel.className = "res-retry-panel";
      const text = document.createElement("p");
      text.textContent = message;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sch-btn sch-btn--gold";
      button.textContent = "إعادة تحميل الأبحاث ↻";
      button.addEventListener("click", () => fetchPublic());
      panel.append(text, button);
      target.append(panel);
    };
    renderError(home);
    renderError(listing);
  }
  function showPublic() {
    if (home) {
      home.replaceChildren();
      if (!papers.length) {
        const p = document.createElement("p");
        p.className = "sch-home-empty";
        p.textContent = "لا توجد بحوث منشورة حاليًا. ستظهر هنا عند نشر أول بحث.";
        home.append(p);
      } else papers.slice(0,3).forEach(p => home.append(makeCard(p,true)));
    }
    if (listing) {
      const normalizeSearch = value => String(value ?? "").normalize("NFKC").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/\s+/g," ").trim();
    const search=normalizeSearch(($("res-search")?.value || ""));
      const filtered = papers.filter(p => search.split(" ").every(word=>normalizeSearch((p.title||"")+" "+(p.abstract||"")+" "+(p.author_name||"")).includes(word)));
      if ($("res-order")?.value === "old") filtered.reverse();
      listing.replaceChildren();
      if (!filtered.length) {
        const p = document.createElement("p");
        p.className = "sch-alert";
        p.textContent = search ? "لا توجد أبحاث مطابقة للبحث." : "لم تُنشر أبحاث بعد.";
        listing.append(p);
      } else filtered.forEach(p => listing.append(makeCard(p,false)));
      if ($("res-results-count")) $("res-results-count").textContent = filtered.length + " بحث";
    }
  }
  async function fetchPublic() {
    if (!client) {
      const message = "خدمة الأبحاث غير متاحة مؤقتًا.";
      status($("res-public-status") || $("res-home-status"), message, "error");
      if (!publicLoaded) showPublicLoadError(message);
      return;
    }
    try {
      const {data, error} = await client.from("nabd_research_papers")
        .select("id,title,abstract,author_name,pdf_path,published_at")
        .eq("status","published").order("published_at",{ascending:false}).limit(100);
      if (error) {
        // No account information, internal query or secret is exposed in the UI.
        console.warn("NABD research listing refresh failed", error.code || "unknown");
        throw error;
      }
      papers = data || [];
      publicLoaded = true;
      showPublic();
      status($("res-public-status") || $("res-home-status"), "");
    } catch (_) {
      const message = publicLoaded
        ? "تعذر تحديث الأبحاث الآن. الأبحاث المعروضة هي آخر نسخة تم تحميلها بنجاح."
        : "تعذر تحميل الأبحاث المنشورة. تحقق من الاتصال ثم اضغط إعادة المحاولة.";
      status($("res-public-status") || $("res-home-status"), message, "error");
      if (!publicLoaded) showPublicLoadError(message);
    }
  }
  if (home || listing) {
    $("res-search")?.addEventListener("input", showPublic);
    $("res-order")?.addEventListener("change", showPublic);
    fetchPublic();
    if (client && typeof client.channel === "function") {
      client.channel("nabd-research-news-v1").on("postgres_changes", {
        event:"*", schema:"public", table:"nabd_research_papers"
      }, () => { if (!document.hidden) fetchPublic(); }).subscribe();
    }
    setInterval(() => { if (!document.hidden) fetchPublic(); }, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) fetchPublic(); });
    window.addEventListener("storage", e => {
      if (e.key === "nabd-research-news-updated" && !document.hidden) fetchPublic();
    });
  }
  if (!manager) return;
  const loginPanel = $("res-login-panel");
  const dashboard = $("res-dashboard");
  const authStatus = $("res-auth-status");
  const publishStatus = $("res-publish-status");
  const editor = $("res-publish-form");
  const ownList = $("res-managed-posts");
  let user = null;
  let own = [];
  function showLogin() {
    user = null;
    loginPanel.hidden = false;
    dashboard.hidden = true;
  }
  async function verifyResearcher() {
    if (!client) {
      showLogin();
      status(authStatus,"خدمة تسجيل الدخول غير متاحة حاليًا.","error");
      return;
    }
    const {data:{user:current}, error} = await client.auth.getUser();
    if (error || !current) { showLogin(); return; }
    const {data:role,error:permissionError} = await client.from("nabd_research_publishers")
      .select("active").eq("user_id",current.id).maybeSingle();
    if (permissionError || !role?.active) {
      showLogin();
      await client.auth.signOut();
      status(authStatus,"هذا الحساب غير مخوّل لنشر الأبحاث. راجع إدارة الأكاديمية لتفعيل صلاحية الباحث.","error");
      return;
    }
    user = current;
    loginPanel.hidden = true;
    dashboard.hidden = false;
    $("res-current-email").textContent = current.email || "";
    status(authStatus,"");
    await refreshOwn();
  }
  $("res-login-form")?.addEventListener("submit",async e => {
    e.preventDefault();
    if (!client) return status(authStatus,"خدمة الدخول غير متاحة.","error");
    const email = $("res-email").value.trim(), password = $("res-password").value;
    if (!email || !password) return;
    const btn = $("res-login-button");
    btn.disabled = true;
    status(authStatus,"جارٍ التحقق من الصلاحية…");
    const {error} = await client.auth.signInWithPassword({email,password});
    btn.disabled = false;
    $("res-password").value = "";
    if (error) return status(authStatus,"فشل الدخول. تحقق من البريد وكلمة المرور.","error");
    await verifyResearcher();
  });
  $("res-reset-password")?.addEventListener("click",async () => {
    const email = $("res-email").value.trim();
    if (!email) return status(authStatus,"أدخل البريد الإلكتروني أولًا.","error");
    const redirectTo = new URL("research-manager.html",location.href).href;
    const {error} = await client.auth.resetPasswordForEmail(email,{redirectTo});
    status(authStatus,error ? "تعذر إرسال طلب الاستعادة." : "إذا كان البريد مسجلًا، ستصله رسالة لاستعادة كلمة المرور.",error?"error":"success");
  });
  $("res-logout")?.addEventListener("click",async () => {
    await client.auth.signOut();
    showLogin();
    resetEditor();
    status(authStatus,"تم تسجيل الخروج.","success");
  });
  function resetEditor() {
    editor.reset();
    pdfAdapter?.clear();
    $("res-edit-id").value = "";
    $("res-pdf").required = false;
    $("res-submit").textContent = "نشر البحث الآن";
    $("res-cancel-edit").hidden = true;
  }
  function editPaper(item) {
    $("res-edit-id").value = item.id;
    $("res-title").value = item.title;
    $("res-abstract").value = item.abstract;
    $("res-author").value = item.author_name || "";
    pdfAdapter?.clear();
    $("res-pdf").required = false;
    $("res-submit").textContent = "حفظ تعديلات البحث";
    $("res-cancel-edit").hidden = false;
    status(publishStatus,"يمكنك تعديل بيانات البحث دون إعادة رفع ملف PDF، أو اختيار ملف بديل.");
    editor.scrollIntoView({behavior:"smooth",block:"start"});
    $("res-title").focus();
  }
  $("res-cancel-edit")?.addEventListener("click",() => {
    resetEditor(); status(publishStatus,"");
  });
  async function refreshOwn() {
    if (!user) return;
    const {data,error} = await client.from("nabd_research_papers")
      .select("id,title,abstract,author_name,pdf_path,status,published_at")
      .eq("published_by",user.id).order("published_at",{ascending:false}).limit(100);
    if (error) return status(publishStatus,"تعذر تحميل أبحاثك.","error");
    own = data || [];
    ownList.replaceChildren();
    if (!own.length) {
      const p=document.createElement("p");p.textContent="لم تنشر أبحاثًا بعد.";ownList.append(p);
      return;
    }
    own.forEach(item => {
      const row=document.createElement("div");row.className="sch-manage-item";
      const info=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
      name.textContent=item.title;
      meta.textContent=(item.status==="published"?"منشور":"مؤرشف")+" · "+dateText(item.published_at);
      info.append(name,meta);
      const actions=document.createElement("div");actions.className="sch-manage-actions";
      const edit=document.createElement("button");edit.type="button";edit.textContent="تعديل";
      edit.addEventListener("click",()=>editPaper(item));
      const archive=document.createElement("button");archive.type="button";
      archive.textContent=item.status==="published"?"أرشفة":"إعادة نشر";
      archive.addEventListener("click",async () => {
        archive.disabled=true;
        const next=item.status==="published"?"archived":"published";
        const {data, error}=await client.from("nabd_research_papers")
          .update({status:next,updated_at:new Date().toISOString()})
          .eq("id",item.id).eq("published_by",user.id).select("id").maybeSingle();
        archive.disabled=false;
        if (error || !data) return status(publishStatus,"تعذر تغيير حالة البحث.","error");
        status(publishStatus,next==="published"?"أعيد نشر البحث بنجاح.":"تمت أرشفة البحث وإخفاؤه من القوائم العامة.","success");
        try { localStorage.setItem("nabd-research-news-updated",String(Date.now())); } catch (_) {}
        await refreshOwn();
      });
      actions.append(edit,archive);row.append(info,actions);ownList.append(row);
    });
  }
  // The upload adapter accepts a PDF from any browser-readable provider,
  // including cloud/WhatsApp document pickers, without relying on extension.
  const pdfAdapter = window.NABDResearchPDFUploader?.create({
    client,bucket,userId:()=>user?.id,
    showStatus:(msg,kind)=>status(publishStatus,msg,kind)
  });
  async function uploadPdf(file) {
    if (!pdfAdapter) throw Error("تعذر تحميل نظام رفع الأبحاث. حدّث الصفحة وحاول مجددًا.");
    return pdfAdapter.uploadPdf(file);
  }
  editor?.addEventListener("submit",async e => {
    e.preventDefault();
    if (!user || !client) return;
    const title=$("res-title").value.trim();
    const abstract=$("res-abstract").value.trim();
    const author=$("res-author").value.trim();
    const id=$("res-edit-id").value;
    const old=id ? own.find(x=>x.id===id) : null;
    const file=pdfAdapter?.getFile() || $("res-pdf").files?.[0];
    if (title.length<3 || title.length>240 || abstract.length<10 || abstract.length>12000 ||
        (author && (author.length<2 || author.length>160))) {
      return status(publishStatus,"راجع العنوان والملخص واسم الباحث.","error");
    }
    if (!id && !file) return status(publishStatus,"يجب رفع ملف PDF عند نشر بحث جديد.","error");
    if (id && !old) return status(publishStatus,"لم يتم العثور على البحث للتعديل. حدّث الصفحة وحاول مجددًا.","error");
    const button=$("res-submit");button.disabled=true;
    status(publishStatus,file?"جارٍ رفع البحث وحفظه…":"جارٍ حفظ التعديلات…");
    let savingRecord = false;
    let saved = false;
    try {
      const uploaded = file ? await uploadPdf(file) : null;
      const values = {
        title, abstract, author_name: author || null,
        updated_at:new Date().toISOString()
      };
      if (uploaded) values.pdf_path = uploaded;
      savingRecord = true;
      let response;
      if (id) response = await client.from("nabd_research_papers")
        .update(values).eq("id",id).eq("published_by",user.id).select("id").maybeSingle();
      else response = await client.from("nabd_research_papers")
        .insert({...values,published_by:user.id,status:"published"}).select("id").maybeSingle();
      if (response.error || !response.data) {
        // Only discard an upload after a definite data, constraint or permission rejection.
        if (/^(?:(?:22|23)[0-9A-Z]{3}|42501)$/.test(response.error?.code || "")) {
          savingRecord = false;
          if (uploaded) await client.storage.from(bucket).remove([uploaded]);
          throw Error("رفضت قاعدة البيانات حفظ البحث. راجع الصلاحيات والبيانات ثم حاول مجددًا.");
        }
        throw Error("تعذر تأكيد الحفظ.");
      }
      saved = true;
      resetEditor();
      status(publishStatus,id ? "تم حفظ تعديلات البحث بنجاح." : "نُشر البحث بنجاح وسيظهر في أخبار البحوث على الموقع.","success");
      try { localStorage.setItem("nabd-research-news-updated",String(Date.now())); } catch (_) {}
      if (old && uploaded && old.pdf_path !== uploaded) {
        const cleanup = await client.storage.from(bucket).remove([old.pdf_path]);
        if (cleanup.error) throw cleanup.error;
      }
      await refreshOwn();
    } catch (err) {
      if (saved) {
        status(publishStatus,"تم حفظ البحث. تعذّر إكمال التنظيف أو تحديث القائمة. حدّث الصفحة للاطلاع عليه.");
      } else if (savingRecord) {
        status(publishStatus,"تعذّر تأكيد حفظ البحث. تحقّق من قائمة أبحاثك قبل إعادة الإرسال.","error");
      } else {
        status(publishStatus,err?.message || "تعذر النشر. يرجى المحاولة لاحقًا.","error");
      }
    } finally { button.disabled=false; }
  });
  if (!client) {
    showLogin();status(authStatus,"إعدادات Supabase غير متاحة.","error");return;
  }
  client.auth.onAuthStateChange((event) => {
    if (event==="SIGNED_OUT") showLogin();
    if (event==="PASSWORD_RECOVERY") {
      $("res-new-password-panel").hidden=false;
      loginPanel.hidden=true;dashboard.hidden=true;
    }
  });
  $("res-new-password-form")?.addEventListener("submit",async e => {
    e.preventDefault();
    const password=$("res-new-password-value").value;
    if (password.length<12) return status($("res-new-password-status"),"استخدم كلمة مرور من 12 حرفًا على الأقل.","error");
    const {error}=await client.auth.updateUser({password});
    status($("res-new-password-status"),error?"تعذر تحديث كلمة المرور.":"تم تحديث كلمة المرور بنجاح.",error?"error":"success");
    if (!error) {
      $("res-new-password-panel").hidden=true;
      await verifyResearcher();
    }
  });
  verifyResearcher();
})();
