/* Presentation-only search for the already-authorized publication list. */
(() => {
  "use strict";
  const dashboard = document.getElementById("res-dashboard");
  const list = document.getElementById("res-managed-posts");
  const filter = document.getElementById("research-desk-filter");
  const search = document.getElementById("research-desk-query");
  const result = document.getElementById("research-desk-results");
  const tools = document.getElementById("research-desk-tools");
  if (!dashboard || !list || !filter || !search || !result) return;

  const extras = dashboard.querySelector(":scope > .nx-workspace");
  if (tools && extras) tools.append(extras);

  const normalize = value => value.normalize("NFKC").toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي");
  const number = new Intl.NumberFormat("ar");
  function apply() {
    const rows = Array.from(list.querySelectorAll(":scope > .sch-manage-item"));
    if (dashboard.hidden) {
      search.value = "";
      tools?.closest("details")?.removeAttribute("open");
    }
    filter.hidden = dashboard.hidden || !rows.length;
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let found = 0;
    for (const row of rows) {
      const title = normalize(row.querySelector("strong")?.textContent || "");
      row.hidden = words.some(word => !title.includes(word));
      if (!row.hidden) found++;
    }
    result.textContent = filter.hidden ? "" : found
      ? number.format(found) + " من " + number.format(rows.length) + " في السجل المعروض"
      : "لا توجد أبحاث تطابق البحث. جرّب عنوانًا آخر.";
  }
  search.addEventListener("input",apply);
  new MutationObserver(apply).observe(list,{childList:true});
  new MutationObserver(apply).observe(dashboard,{attributes:true,attributeFilter:["hidden"]});
  apply();
})();
