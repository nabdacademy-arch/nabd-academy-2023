/* Presentation-only filtering over rows already delivered to the verified manager. */
(() => {
  "use strict";
  const dashboard = document.getElementById("sch-dashboard");
  const posts = document.getElementById("sch-managed-posts");
  const search = document.getElementById("grants-record-search");
  const state = document.getElementById("grants-record-state");
  const summary = document.getElementById("grants-record-summary");
  const empty = document.getElementById("grants-record-empty");
  if (!dashboard || !posts || !search || !state || !summary || !empty) return;
  const filters = search.closest(".grants-desk-filters");
  const tools = document.getElementById("grants-desk-tools");
  const workspace = dashboard.querySelector(".nx-workspace");
  if (tools && workspace) tools.append(workspace);
  else if (tools) tools.closest("details").hidden = true;
  const normalize = text => text.normalize("NFKC").toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").trim();
  function update() {
    if (dashboard.hidden) {
      search.value = state.value = summary.textContent = "";
      filters.hidden = empty.hidden = true;
      return;
    }
    const rows = [...posts.querySelectorAll(".sch-manage-item")];
    filters.hidden = !rows.length;
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    let shown = 0, published = 0, archived = 0;
    for (const row of rows) {
      const title = normalize(row.querySelector("strong")?.textContent || "");
      const label = row.querySelector("small")?.textContent.trim() || "";
      const status = label.startsWith("منشورة") ? "published" : label.startsWith("مؤرشفة") ? "archived" : "";
      if (status === "published") published++;
      if (status === "archived") archived++;
      row.hidden = !(terms.every(term => title.includes(term)) && (!state.value || state.value === status));
      if (!row.hidden) shown++;
    }
    empty.hidden = !rows.length || shown > 0;
    summary.textContent = rows.length
      ? `عرض ${shown} من ${rows.length} · منشورة: ${published} · مؤرشفة: ${archived}`
      : "";
  }
  search.addEventListener("input", update);
  state.addEventListener("change", update);
  const observer = new MutationObserver(update);
  observer.observe(posts, {childList:true});
  observer.observe(dashboard, {attributes:true, attributeFilter:["hidden"]});
  update();
})();
