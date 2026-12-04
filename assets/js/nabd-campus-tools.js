/* Group the campus's existing tools without rewriting their dialogs or permissions. */
(() => {
  const directory = document.getElementById("student-services");
  const tools = document.getElementById("campus-tool-buttons");
  const menu = document.getElementById("campus-menu");
  if (!directory || !tools || !menu) return;
  const selectors = ["#nabdInstitutionalLauncher", ".nfs-floating-search", "#nabd-chat-root"];
  const observer = new MutationObserver(mount);
  function mount() {
    const buttons = selectors.map(selector => document.querySelector(selector));
    for (let i = 0; i < buttons.length; i++) {
      const tool = buttons[i];
      if (!tool || tools.contains(tool)) continue;
      tools.insertBefore(tool, buttons.slice(i + 1).find(next => next?.parentNode === tools) || null);
    }
    if (buttons.every(Boolean)) observer.disconnect();
  }
  observer.observe(document.body, { childList: true });
  mount();
  menu.addEventListener("click", event => {
    if (event.target.closest("nav a")) menu.open = false;
  });
  function revealServices() {
    if (["#student-services", "#student-study", "#student-resources", "#student-research", "#student-support"].includes(location.hash)) directory.open = true;
  }
  revealServices();
  window.addEventListener("hashchange", revealServices);
})();
