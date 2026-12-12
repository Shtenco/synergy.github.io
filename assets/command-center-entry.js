(() => {
  "use strict";
  const mount = () => {
    const quickLinks = Array.from(document.querySelectorAll(".app-sidebar .side-nav"))
      .find((nav) => nav.querySelector('a[href="../nexus/"]'));
    if (!quickLinks || quickLinks.querySelector("[data-command-center-entry]")) return;
    const link = document.createElement("a");
    link.href = "../command-center/";
    link.dataset.commandCenterEntry = "true";
    link.setAttribute("aria-label", "Открыть командный центр SYNERGY");
    const label = document.createElement("span");
    label.textContent = "КОМАНДНЫЙ ЦЕНТР";
    const arrow = document.createElement("span");
    arrow.textContent = "↗";
    link.append(label, document.createTextNode(" "), arrow);
    quickLinks.append(link);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
