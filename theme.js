// Runs in <head>: applies the saved theme before first paint and decides
// whether the boot sequence plays (first visit this session, motion allowed).
(function () {
  var root = document.documentElement;
  var theme = "dark";
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") {
      theme = saved;
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      theme = "light";
    }
  } catch (e) { /* storage blocked: keep dark */ }
  root.setAttribute("data-theme", theme);
  root.classList.add("js");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var booted = false;
  try { booted = sessionStorage.getItem("booted") === "1"; } catch (e) { booted = true; }
  if (!reduce && !booted) root.classList.add("booting");
})();
