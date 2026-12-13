/* Queue shortcuts only: original review controls and access checks remain in admin.html. */
(() => {
  "use strict";
  const app = document.getElementById("app");
  const desk = document.getElementById("nabdAdminDesk");
  if (!app || !desk) return;
  const notice = document.getElementById("nabdAdminDeskNotice");
  const buttons = [...desk.querySelectorAll("button[data-admin-desk]")];
  const counters = [...desk.querySelectorAll("[data-admin-count]")];
  const labels = { claims:"طلبات معلّقة", applications:"طلبات جديدة", feedback:"رسائل جديدة" };
  const readAllowed = () => !app.classList.contains("hidden");
  const number = new Intl.NumberFormat("ar-u-nu-arab");

  window.NABDAdminDesk = Object.freeze({
    update(totals) {
      if (!readAllowed() || !totals) return;
      for (const counter of counters) {
        const key = counter.dataset.adminCount;
        const value = totals[key];
        counter.textContent = Number.isSafeInteger(value) && value >= 0
          ? `${number.format(value)} · ${labels[key]}`
          : "تعذّر التحميل";
      }
    }
  });

  function showUnavailable() {
    notice.textContent = "القسم غير متاح لهذا الحساب حاليًا.";
    notice.hidden = false;
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (!readAllowed()) return;
      notice.hidden = true;
      const key = button.dataset.adminDesk;
      const tab = [...app.querySelectorAll(".tabs button[data-tab]")].find(element => element.dataset.tab === key);
      const section = document.getElementById(key);
      if (!tab || tab.disabled || !section || !app.contains(section)) return showUnavailable();
      if (tab.hidden) {
        const search = document.getElementById("nabdAdminSearch");
        const category = document.getElementById("nabdAdminCategory");
        if (search && search.value) {
          search.value = "";
          search.dispatchEvent(new Event("input", { bubbles:true }));
        }
        if (tab.hidden && category) {
          category.value = "all";
          category.dispatchEvent(new Event("change", { bubbles:true }));
        }
      }
      if (tab.hidden || tab.disabled || tab.getClientRects().length === 0) return showUnavailable();
      tab.click();
      if (section.classList.contains("hidden") || section.hidden) return showUnavailable();
      if (key === "applications") {
        const filter = document.getElementById("appFilter");
        const search = document.getElementById("appSearch");
        if (search) search.value = "";
        if (filter) {
          filter.value = "new";
          filter.dispatchEvent(new Event("change", { bubbles:true }));
        }
      }
      const anchor = section.querySelector("h2") || section;
      if (!anchor.hasAttribute("tabindex")) anchor.tabIndex = -1;
      anchor.focus({ preventScroll:true });
      anchor.scrollIntoView({ block:"start", behavior:"instant" });
    });
  }
})();
