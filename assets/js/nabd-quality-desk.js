/* Reorder the existing optional tools without reading or changing exam state. */
(() => {
  "use strict";
  const workspace = document.getElementById("ql-workspace");
  const tools = document.getElementById("quality-desk-tools");
  const nexus = workspace?.querySelector(":scope > .nx-workspace");
  if (!workspace || !tools || !nexus) return;
  tools.append(nexus);
  new MutationObserver(() => {
    if (workspace.hidden) tools.closest("details")?.removeAttribute("open");
  }).observe(workspace,{attributes:true,attributeFilter:["hidden"]});
})();
