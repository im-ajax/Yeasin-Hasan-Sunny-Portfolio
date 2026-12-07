"use strict";

/* ==========================================================
   Config
   The contact address is NOT stored here: it's read from the
   page (the data-email attribute on the "Copy email" button in
   index.html), so there is one place to change it.
   ========================================================== */
const GITHUB_USERNAME = "im-ajax";
const CODEFORCES_HANDLE = "saniahmed0480";
const CV_FILE = "cv.pdf"; // optional; the "Download CV" button appears only if this file exists
const TIMEZONE = "Asia/Dhaka";

const EMAIL = (function () {
  const node = document.querySelector("[data-email]");
  return node ? node.getAttribute("data-email") : "";
})();

const LINKS = {
  github: "https://github.com/" + GITHUB_USERNAME,
  linkedin: "https://www.linkedin.com/in/md-yeasin-hasan-sunny2006/",
  leetcode: "https://leetcode.com/u/aByssFanG/",
  codeforces: "https://codeforces.com/profile/" + CODEFORCES_HANDLE,
  facebook: "https://www.facebook.com/none.3030/",
  instagram: "https://www.instagram.com/_iam_sunnu_/"
};
if (EMAIL) LINKS.email = "mailto:" + EMAIL;

const SECTIONS = ["about", "journey", "projects", "github", "skills", "contact"];

const PROJECTS = [
  ["LabFlow", "responsive multi-page web app", "js"],
  ["Project-English-Janala", "English learning platform, REST API", "api"],
  ["GitHub-Issue-Tracker", "loads 100+ issues from an API", "api"],
  ["Job-Tracker", "track 100+ job applications", "js"],
  ["Payoo-Mobile-Banking-App", "6 simulated banking operations", "js"],
  ["Electronic-Projects", "4 documented electronics builds", "hw"],
  ["TechWave-Website", "music site, Tailwind", "tailwind"],
  ["Tea-House-Project", "responsive tea-house site", "css"],
  ["G3-Architects-Projects", "architecture studio site", "css"],
  ["Travel-Website", "travel landing site", "css"]
];

const FILTER_NAMES = { all: "all", js: "JavaScript", api: "API", tailwind: "Tailwind", css: "HTML/CSS", hw: "electronics" };

const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

// Shared hooks between script.js and fx.js
const Site = (window.Site = window.Site || {});
Site.state = { cvAvailable: false, stats: {} };

/* ==========================================================
   Helpers
   ========================================================== */
function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function extLink(href, text, cls) {
  const a = el("a", cls, text);
  a.href = href;
  if (href.indexOf("http") === 0) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  return a;
}

function scrollToId(id) {
  const target = document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  return true;
}

function isHttps(url) {
  try { return new URL(url).protocol === "https:"; } catch (e) { return false; }
}
function isGitHubUrl(url) {
  try { const u = new URL(url); return u.protocol === "https:" && u.hostname === "github.com"; } catch (e) { return false; }
}

function timeAgo(iso) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  const units = [[31536000, "y"], [2592000, "mo"], [604800, "w"], [86400, "d"], [3600, "h"], [60, "m"]];
  for (let i = 0; i < units.length; i++) {
    if (s >= units[i][0]) return Math.floor(s / units[i][0]) + units[i][1] + " ago";
  }
  return "just now";
}

/* ==========================================================
   Toasts
   ========================================================== */
function toast(message) {
  const box = document.getElementById("toasts");
  if (!box) return;
  const t = el("div", "toast", message);
  box.appendChild(t);
  setTimeout(function () {
    t.classList.add("out");
    setTimeout(function () { t.remove(); }, 400);
  }, 2400);
}
Site.toast = toast;

/* ==========================================================
   Theme
   ========================================================== */
function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function applyTheme(theme, announce) {
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem("theme", theme); } catch (e) { /* ignore */ }
  const btn = document.getElementById("theme-btn");
  if (btn) btn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0E131F" : "#F3F5F8");
  if (announce) toast(theme === "dark" ? "Dark theme on" : "Light theme on");
  document.dispatchEvent(new CustomEvent("themechange"));
}
Site.applyTheme = applyTheme;

function toggleTheme() { applyTheme(currentTheme() === "dark" ? "light" : "dark", true); }

function setupTheme() {
  applyTheme(currentTheme(), false);
  const btn = document.getElementById("theme-btn");
  if (btn) btn.addEventListener("click", toggleTheme);
}

/* ==========================================================
   Navigation
   ========================================================== */
function setupNav() {
  const btn = document.getElementById("menu-btn");
  const list = document.getElementById("nav-list");
  if (!btn || !list) return;

  function setOpen(open) {
    list.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
  }

  btn.addEventListener("click", function () { setOpen(!list.classList.contains("is-open")); });
  $all("a", list).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
  document.addEventListener("click", function (e) {
    if (list.classList.contains("is-open") && !e.target.closest("nav")) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && list.classList.contains("is-open")) { setOpen(false); btn.focus(); }
  });

  if (!("IntersectionObserver" in window)) return;
  const links = {};
  $all("a", list).forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      const link = links[entry.target.id];
      if (!link || !entry.isIntersecting) return;
      Object.keys(links).forEach(function (k) { links[k].classList.remove("is-active"); });
      link.classList.add("is-active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  SECTIONS.forEach(function (id) {
    const s = document.getElementById(id);
    if (s) observer.observe(s);
  });
}

/* ==========================================================
   Code block line numbers
   ========================================================== */
function numberCodeBlocks() {
  $all(".code pre").forEach(function (pre) {
    const code = $("code", pre);
    if (!code) return;
    // Static, author-written markup only: safe to re-wrap.
    code.innerHTML = code.innerHTML
      .split("\n")
      .map(function (line) { return '<span class="row">' + (line || " ") + "</span>"; })
      .join("");
    $all(".row", code).forEach(function (row, i) { row.style.setProperty("--i", i); });
    pre.classList.add("numbered");
  });
}

/* ==========================================================
   Clocks
   ========================================================== */
function setupClocks() {
  const nodes = $all("[data-clock]");
  if (!nodes.length) return;
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TIMEZONE });
  } catch (e) {
    fmt = { format: function (d) { return d.toTimeString().slice(0, 5); } };
  }
  function tick() {
    const t = fmt.format(new Date());
    nodes.forEach(function (n) { n.textContent = t; });
  }
  tick();
  setInterval(tick, 15000);
}

/* ==========================================================
   Live stats (numbers animate through fx.js when available)
   ========================================================== */
function setStat(name, value) {
  Site.state.stats[name] = value;
  $all('[data-stat="' + name + '"]').forEach(function (node) {
    if (typeof value === "number") {
      node.setAttribute("data-count", value);
      if (Site.countTo) Site.countTo(node, value);
      else node.textContent = value;
    } else {
      node.textContent = value;
    }
  });
}

/* ==========================================================
   Terminal
   ========================================================== */
const term = { out: null, body: null, input: null, history: [], index: 0, busy: false };

// part: "text" | ["text", "class"] | { text, href }
function print(parts, lineClass) {
  const line = el("div", "ln" + (lineClass ? " " + lineClass : ""));
  (Array.isArray(parts) ? parts : [parts]).forEach(function (part) {
    if (typeof part === "string") line.appendChild(document.createTextNode(part));
    else if (Array.isArray(part)) line.appendChild(el("span", part[1], part[0]));
    else if (part && part.href) line.appendChild(extLink(part.href, part.text));
  });
  term.out.appendChild(line);
  term.body.scrollTop = term.body.scrollHeight;
}

function echoCommand(cmd) {
  print([["sunny@uiu", "t-str"], [":", "t-cm"], ["~", "t-fn"], ["$ ", "t-cm"], [cmd, "cmd-echo"]]);
}

function pad(text, width) {
  return text.length >= width ? text + " " : text + " ".repeat(width - text.length);
}

function openLink(key) {
  if (!LINKS[key]) return;
  if (key === "email") window.location.href = LINKS.email;
  else window.open(LINKS[key], "_blank", "noopener");
}

const COMMANDS = {
  help: {
    desc: "list commands",
    run: function () {
      print(["Commands you can try:"], "t-dim");
      Object.keys(COMMANDS).forEach(function (name) {
        if (COMMANDS[name].hidden) return;
        print(["  ", [pad(name, 11), "t-kw"], [COMMANDS[name].desc, "t-cm"]]);
      });
      print(["Tip: Tab completes, ↑ and ↓ walk history, " + (isMac ? "⌘K" : "Ctrl+K") + " opens search."], "t-cm");
    }
  },
  whoami: {
    desc: "who is this",
    run: function () {
      print([["Md. Yeasin Hasan Sunny", "t-fn"]]);
      print(["CSE undergrad @ United International University, Dhaka."]);
      print(["Front-end developer, competitive programmer, C and Java instructor."], "t-dim");
    }
  },
  ls: {
    desc: "list directories (try ls projects)",
    run: function (args) {
      const a = (args[0] || "").replace(/\/$/, "");
      if (a === "projects") return COMMANDS.projects.run();
      if (a) return print(["ls: " + args[0] + ": no such directory"], "err");
      const parts = [];
      SECTIONS.forEach(function (s) { parts.push([s + "/", "t-fn"]); parts.push("  "); });
      if (Site.state.cvAvailable) parts.push([CV_FILE, "t-str"]);
      print(parts);
    }
  },
  cd: {
    desc: "jump to a section, e.g. cd projects",
    run: function (args) {
      const target = (args[0] || "~").replace(/\/$/, "").replace(/^~\//, "").replace(/^\.\//, "");
      if (target === "~" || target === "" || target === "..") return scrollToId("top");
      if (SECTIONS.indexOf(target) === -1) return print(["cd: " + target + ": no such directory. Try ls."], "err");
      scrollToId(target);
      print([["jumping to " + target + "/", "t-cm"]]);
    }
  },
  projects: {
    desc: "list selected projects",
    run: function () {
      PROJECTS.forEach(function (p) {
        print([{ text: pad(p[0], 26), href: LINKS.github + "/" + p[0] }, [p[1], "t-cm"]]);
      });
    }
  },
  skills: {
    desc: "what I work with",
    run: function () {
      print([["languages ", "t-kw"], ["C, C++, Java, JavaScript", "t-str"]]);
      print([["web       ", "t-kw"], ["HTML, CSS, Tailwind, DaisyUI, REST, DOM", "t-str"]]);
      print([["hardware  ", "t-kw"], ["Arduino, ESP32", "t-str"]]);
      print([["security  ", "t-kw"], ["network security, risk, incident response", "t-str"]]);
      print([["learning  ", "t-kw"], ["Python, React, FastAPI", "t-str"]]);
    }
  },
  github: {
    desc: "live GitHub stats",
    run: function () {
      const s = Site.state.stats;
      const show = function (v) { return v != null ? String(v) : "loading"; };
      print([["repos     ", "t-kw"], [show(s.repos), "t-num"]]);
      print([["stars     ", "t-kw"], [show(s.stars), "t-num"]]);
      print([["followers ", "t-kw"], [show(s.followers), "t-num"]]);
      print([["top lang  ", "t-kw"], [show(s.toplang), "t-str"]]);
      print([{ text: "github.com/" + GITHUB_USERNAME, href: LINKS.github }]);
    }
  },
  contact: {
    desc: "how to reach me",
    run: function () {
      if (EMAIL) print([["email     ", "t-kw"], { text: EMAIL, href: LINKS.email }]);
      print([["github    ", "t-kw"], { text: "github.com/" + GITHUB_USERNAME, href: LINKS.github }]);
      print([["linkedin  ", "t-kw"], { text: "md-yeasin-hasan-sunny2006", href: LINKS.linkedin }]);
    }
  },
  open: {
    desc: "open github | linkedin | leetcode | codeforces | cv",
    run: function (args) {
      const key = (args[0] || "").toLowerCase();
      if (key === "cv" || key === CV_FILE) {
        if (!Site.state.cvAvailable) return print(["open: " + CV_FILE + " is not uploaded yet. Try open linkedin."], "err");
        window.open("./" + CV_FILE, "_blank", "noopener");
        return print([["opening " + CV_FILE, "t-cm"]]);
      }
      if (!LINKS[key]) return print(["open: choose one of " + Object.keys(LINKS).join(", ") + ", cv"], "err");
      openLink(key);
      print([["opening " + key, "t-cm"]]);
    }
  },
  search: {
    desc: "open the command palette",
    run: function () { setTimeout(openPalette, 50); }
  },
  neofetch: {
    desc: "system info",
    run: function () {
      const rows = [
        ["user", "sunny@uiu"],
        ["os", "CSE @ UIU, Dhaka"],
        ["uptime", "since Feb 2025"],
        ["shell", "C, Java, JavaScript"],
        ["solved", "120+ problems"],
        ["repos", (Site.state.stats.repos != null ? Site.state.stats.repos : 26) + " public"],
        ["award", "IEEE Member of the Year"]
      ];
      const art = [" ███████ ", " ██      ", " ███████ ", "      ██ ", " ███████ ", "         ", "         "];
      rows.forEach(function (r, i) { print([[art[i], "t-kw"], "  ", [pad(r[0], 8), "t-fn"], r[1]]); });
    }
  },
  matrix: {
    desc: "toggle matrix mode",
    run: function () {
      if (!Site.toggleMatrix) return print(["matrix: animations are off on this device."], "err");
      const on = Site.toggleMatrix();
      print([[on ? "Wake up, visitor. Matrix mode on." : "Back to reality.", "t-str"]]);
    }
  },
  theme: {
    desc: "theme light | dark",
    run: function (args) {
      const want = args[0] === "light" || args[0] === "dark" ? args[0] : (currentTheme() === "dark" ? "light" : "dark");
      applyTheme(want, false);
      print([["theme set to " + want, "t-cm"]]);
    }
  },
  time: {
    desc: "local time in Dhaka",
    run: function () {
      const t = new Date().toLocaleString("en-GB", { timeZone: TIMEZONE, dateStyle: "full", timeStyle: "short" });
      print([[t + " (Dhaka, GMT+6)", "t-num"]]);
    }
  },
  echo: { desc: "print text", run: function (args) { print([args.join(" ")]); } },
  history: {
    desc: "commands you've run",
    run: function () { term.history.forEach(function (c, i) { print([[pad(String(i + 1), 4), "t-num"], c]); }); }
  },
  clear: { desc: "clear the screen", run: function () { term.out.textContent = ""; } },
  sudo: {
    hidden: true,
    run: function (args) {
      if (args.join(" ").toLowerCase() === "hire sunny") {
        print([["[sudo] access granted. Opening contact/ …", "t-str"]]);
        setTimeout(function () { scrollToId("contact"); }, 500);
        return;
      }
      print(["Permission denied. Nice try, though. (Psst: sudo hire sunny)"], "err");
    }
  },
  hire: { hidden: true, run: function () { COMMANDS.sudo.run(["hire", "sunny"]); } },
  rm: { hidden: true, run: function () { print(["rm: this portfolio is read-only."], "err"); } },
  exit: { hidden: true, run: function () { print(["There is no exit. Scroll down instead."], "t-cm"); } },
  pwd: { hidden: true, run: function () { print(["/home/sunny"]); } },
  date: { hidden: true, run: function () { COMMANDS.time.run(); } },
  cat: {
    hidden: true,
    run: function (args) {
      const f = (args[0] || "").replace(/\/$/, "").replace(/\.(txt|md|js)$/, "");
      if (["skills", "contact", "projects", "github"].indexOf(f) !== -1) return COMMANDS[f].run();
      if (f === "about" || f === "sunny") return COMMANDS.whoami.run();
      print(["cat: " + (args[0] || "") + ": no such file"], "err");
    }
  }
};

function runCommand(raw) {
  const cmd = raw.trim();
  echoCommand(cmd);
  if (!cmd) return;
  term.history.push(cmd);
  term.index = term.history.length;
  const parts = cmd.split(/\s+/);
  const name = parts[0].toLowerCase();
  if (COMMANDS[name]) COMMANDS[name].run(parts.slice(1));
  else print([name + ": command not found. Type help for the list."], "err");
}

function complete(value) {
  const parts = value.split(/\s+/);
  let pool, prefix;
  if (parts.length === 1) {
    pool = Object.keys(COMMANDS).filter(function (c) { return !COMMANDS[c].hidden; });
    prefix = parts[0];
  } else if (parts[0] === "cd" || parts[0] === "ls") {
    pool = SECTIONS; prefix = parts[1];
  } else if (parts[0] === "open") {
    pool = Object.keys(LINKS).concat(Site.state.cvAvailable ? ["cv"] : []); prefix = parts[1];
  } else if (parts[0] === "theme") {
    pool = ["light", "dark"]; prefix = parts[1];
  } else {
    return value;
  }
  const matches = pool.filter(function (p) { return p.indexOf(prefix) === 0; });
  if (matches.length === 1) {
    parts[parts.length - 1] = matches[0];
    return parts.join(" ") + (parts.length === 1 ? " " : "");
  }
  if (matches.length > 1) {
    echoCommand(value);
    print([[matches.join("  "), "t-cm"]]);
  }
  return value;
}

function typeInto(text, done) {
  if (reduceMotion) return done();
  let i = 0;
  term.input.value = "";
  const tick = function () {
    term.input.value = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, 55 + Math.random() * 60);
    else setTimeout(done, 260);
  };
  setTimeout(tick, 400);
}

function focusTerminal() {
  if (!term.input) return;
  term.input.focus({ preventScroll: true });
  term.input.closest(".term").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
}

function setupTerminal() {
  term.out = document.getElementById("term-out");
  term.body = document.getElementById("term-body");
  term.input = document.getElementById("term-input");
  const form = document.getElementById("term-form");
  if (!term.out || !term.input || !form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (term.busy) return;
    const value = term.input.value;
    term.input.value = "";
    runCommand(value);
  });

  term.input.addEventListener("keydown", function (e) {
    if (e.key === "Tab") {
      e.preventDefault();
      term.input.value = complete(term.input.value);
    } else if (e.key === "ArrowUp") {
      if (!term.history.length) return;
      e.preventDefault();
      term.index = Math.max(0, term.index - 1);
      term.input.value = term.history[term.index];
    } else if (e.key === "ArrowDown") {
      if (!term.history.length) return;
      e.preventDefault();
      term.index = Math.min(term.history.length, term.index + 1);
      term.input.value = term.history[term.index] || "";
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      term.out.textContent = "";
    }
  });

  term.body.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    if (window.getSelection && String(window.getSelection())) return;
    term.input.focus({ preventScroll: true });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    focusTerminal();
  });

  print([["Last login: " + new Date().toDateString() + " on ttys001", "t-cm"]]);
}

// Called by fx.js once the boot screen is gone (script.js calls it itself if fx.js is missing).
let introStarted = false;
Site.startTerminalIntro = function () {
  if (!term.input || introStarted) return;
  introStarted = true;
  term.busy = true;
  typeInto("whoami", function () {
    term.input.value = "";
    runCommand("whoami");
    term.history = [];
    term.index = 0;
    print("");
    print(["Type ", ["help", "t-kw"], " to look around, or ", ["cd projects", "t-kw"], " to jump."], "t-dim");
    term.busy = false;
  });
};

/* ==========================================================
   GitHub + Codeforces (cached 10 min per session to respect rate limits)
   ========================================================== */
function cachedJSON(url, ttlMs) {
  const key = "cache:" + url;
  try {
    const hit = JSON.parse(sessionStorage.getItem(key) || "null");
    if (hit && Date.now() - hit.t < ttlMs) return Promise.resolve(hit.d);
  } catch (e) { /* ignore */ }
  return fetch(url, { headers: { Accept: "application/json" } })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (data) {
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) { /* full */ }
      return data;
    });
}

function starIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25z");
  svg.appendChild(path);
  return svg;
}

function liveUrlFor(repo) {
  if (repo.homepage && isHttps(repo.homepage)) return repo.homepage;
  if (repo.has_pages) return "https://" + GITHUB_USERNAME.toLowerCase() + ".github.io/" + repo.name + "/";
  return null;
}

function enrichProjects(repos) {
  const byName = {};
  repos.forEach(function (r) { byName[r.name.toLowerCase()] = r; });
  $all(".proj[data-repo]").forEach(function (card) {
    const repo = byName[card.getAttribute("data-repo").toLowerCase()];
    const links = $(".proj-links", card);
    if (!repo || !links || links.getAttribute("data-enriched")) return;
    links.setAttribute("data-enriched", "1");
    const live = liveUrlFor(repo);
    if (live) links.appendChild(extLink(live, "Live demo", "live"));
    if (repo.stargazers_count > 0) {
      const s = el("span", "meta");
      s.title = repo.stargazers_count + " stars on GitHub";
      s.appendChild(starIcon());
      s.appendChild(document.createTextNode(String(repo.stargazers_count)));
      links.appendChild(s);
    }
  });
}

function renderLanguages(repos) {
  const counts = {};
  let total = 0;
  repos.forEach(function (r) {
    if (r.fork || !r.language) return;
    counts[r.language] = (counts[r.language] || 0) + 1;
    total++;
  });
  const entries = Object.keys(counts).map(function (k) { return [k, counts[k]]; })
    .sort(function (a, b) { return b[1] - a[1]; });
  if (!entries.length) return;

  setStat("toplang", entries[0][0]);
  const top = entries.slice(0, 5);
  const rest = entries.slice(5).reduce(function (n, e) { return n + e[1]; }, 0);
  if (rest) top.push(["Other", rest]);

  const bar = document.getElementById("lang-bar");
  const legend = document.getElementById("lang-legend");
  if (!bar || !legend) return;
  bar.textContent = "";
  legend.textContent = "";
  const label = [];
  top.forEach(function (e, i) {
    const pct = Math.round((e[1] / total) * 1000) / 10;
    const seg = el("span", "l" + i);
    seg.title = e[0] + " " + pct + "%";
    seg.setAttribute("data-w", pct);
    bar.appendChild(seg);
    const li = el("li");
    li.appendChild(el("i", "l" + i));
    li.appendChild(document.createTextNode(e[0]));
    li.appendChild(el("b", null, pct + "%"));
    legend.appendChild(li);
    label.push(e[0] + " " + pct + "%");
  });
  bar.setAttribute("aria-label", "Languages by repository: " + label.join(", "));
  function growBar() {
    $all("span", bar).forEach(function (s, i) {
      setTimeout(function () { s.style.width = s.getAttribute("data-w") + "%"; }, reduceMotion ? 0 : i * 120);
    });
  }
  if (Site.whenVisible) Site.whenVisible(bar, growBar); else growBar();
}

function renderMoreRepos(repos) {
  const featured = {};
  $all(".proj[data-repo]").forEach(function (n) { featured[n.getAttribute("data-repo").toLowerCase()] = true; });
  const others = repos
    .filter(function (r) {
      return !r.fork && !featured[r.name.toLowerCase()] &&
        r.name.toLowerCase() !== GITHUB_USERNAME.toLowerCase() && isGitHubUrl(r.html_url);
    })
    .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); })
    .slice(0, 6);
  const wrap = document.getElementById("more-repos");
  const list = document.getElementById("more-list");
  if (!wrap || !list || !others.length) return;
  list.textContent = "";
  others.forEach(function (r) {
    const li = el("li");
    const a = extLink(r.html_url, "");
    a.appendChild(el("span", "rname", r.name));
    a.appendChild(el("span", "lang", r.language || ""));
    li.appendChild(a);
    list.appendChild(li);
  });
  wrap.hidden = false;
}

function describeEvent(ev) {
  const full = ev.repo && ev.repo.name ? ev.repo.name : GITHUB_USERNAME;
  const short = full.split("/")[1] || full;
  const url = "https://github.com/" + full;
  const p = ev.payload || {};
  switch (ev.type) {
    case "PushEvent": {
      const n = p.size || (p.commits ? p.commits.length : 0);
      const msg = p.commits && p.commits.length ? String(p.commits[p.commits.length - 1].message || "").split("\n")[0] : "";
      return { type: "push", cls: "t-str", text: n ? "pushed " + n + " commit" + (n > 1 ? "s" : "") + " to" : "pushed to", repo: short, url: url, detail: msg };
    }
    case "CreateEvent":
      return { type: "create", cls: "t-kw", text: p.ref_type === "repository" ? "created repository" : "created " + p.ref_type + (p.ref ? " " + p.ref : "") + " in", repo: short, url: url };
    case "WatchEvent":
      return { type: "star", cls: "t-num", text: "starred", repo: full, url: url };
    case "ForkEvent":
      return { type: "fork", cls: "t-fn", text: "forked", repo: full, url: url };
    case "PullRequestEvent":
      return { type: "pr", cls: "t-fn", text: (p.action || "updated") + " a pull request in", repo: short, url: url, detail: p.pull_request ? p.pull_request.title : "" };
    case "IssuesEvent":
      return { type: "issue", cls: "t-num", text: (p.action || "updated") + " an issue in", repo: short, url: url, detail: p.issue ? p.issue.title : "" };
    case "PublicEvent":
      return { type: "public", cls: "t-kw", text: "made public", repo: short, url: url };
    case "ReleaseEvent":
      return { type: "release", cls: "t-kw", text: "released", repo: short, url: url, detail: p.release ? p.release.name || p.release.tag_name : "" };
    default:
      return null;
  }
}

function renderActivity(events) {
  const list = document.getElementById("activity");
  if (!list) return;
  list.textContent = "";
  const items = [];
  for (let i = 0; i < events.length && items.length < 6; i++) {
    const d = describeEvent(events[i]);
    if (d) { d.at = events[i].created_at; items.push(d); }
  }
  if (!items.length) {
    list.appendChild(el("li", "activity-empty", "No public activity in the last 90 days."));
    return;
  }
  items.forEach(function (d, i) {
    const li = el("li");
    li.style.setProperty("--ad", (i * 0.08) + "s");
    li.appendChild(el("span", "act-type " + d.cls, d.type));
    const text = el("span", "act-text");
    text.appendChild(document.createTextNode(d.text + " "));
    if (isGitHubUrl(d.url)) text.appendChild(extLink(d.url, d.repo));
    else text.appendChild(document.createTextNode(d.repo));
    if (d.detail) text.appendChild(el("code", null, d.detail));
    li.appendChild(text);
    const t = el("time", "act-time", timeAgo(d.at));
    t.dateTime = d.at;
    li.appendChild(t);
    list.appendChild(li);
  });
}

function activityFailed() {
  const list = document.getElementById("activity");
  if (!list) return;
  list.textContent = "";
  const li = el("li", "activity-empty", "Couldn't reach GitHub right now. ");
  li.appendChild(extLink(LINKS.github, "See activity on GitHub"));
  list.appendChild(li);
}

function loadGitHub() {
  const base = "https://api.github.com/users/" + encodeURIComponent(GITHUB_USERNAME);
  const TTL = 10 * 60 * 1000;

  cachedJSON(base, TTL)
    .then(function (u) {
      if (typeof u.public_repos === "number") setStat("repos", u.public_repos);
      if (typeof u.followers === "number") setStat("followers", u.followers);
    })
    .catch(function () { /* keep static numbers */ });

  cachedJSON(base + "/repos?per_page=100&sort=pushed", TTL)
    .then(function (repos) {
      if (!Array.isArray(repos)) return;
      enrichProjects(repos);
      renderMoreRepos(repos);
      renderLanguages(repos);
      setStat("stars", repos.reduce(function (n, r) { return n + (r.fork ? 0 : r.stargazers_count || 0); }, 0));
    })
    .catch(function () { /* curated list still works */ });

  cachedJSON(base + "/events/public?per_page=40", TTL)
    .then(function (events) {
      if (Array.isArray(events)) renderActivity(events); else activityFailed();
    })
    .catch(activityFailed);
}

function loadCodeforces() {
  const node = document.getElementById("cf-stat");
  if (!node) return;
  cachedJSON("https://codeforces.com/api/user.info?handles=" + encodeURIComponent(CODEFORCES_HANDLE), 30 * 60 * 1000)
    .then(function (data) {
      const u = data && data.status === "OK" && data.result && data.result[0];
      if (u && typeof u.rating === "number") node.textContent = "rating " + u.rating + (u.rank ? ", " + u.rank : "");
    })
    .catch(function () { /* leave empty */ });
}

function checkCv() {
  if (location.protocol === "file:") return;
  fetch("./" + CV_FILE, { method: "HEAD" })
    .then(function (r) {
      if (!r.ok) return;
      Site.state.cvAvailable = true;
      const btn = document.getElementById("cv-btn");
      if (btn) btn.classList.remove("hidden");
    })
    .catch(function () { /* no CV */ });
}

/* ==========================================================
   Project filters (+ sliding pill, counts, pop-in)
   ========================================================== */
function movePill() {
  const pill = document.getElementById("filter-pill");
  const on = $(".chip.is-on");
  if (!pill || !on) return;
  pill.style.width = on.offsetWidth + "px";
  pill.style.height = on.offsetHeight + "px";
  pill.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  pill.parentElement.classList.add("has-pill");
}

function setFilter(f, opts) {
  opts = opts || {};
  const items = $all(".proj[data-tags]");
  const empty = document.getElementById("proj-empty");
  $all(".chip[data-filter]").forEach(function (c) {
    const on = c.getAttribute("data-filter") === f;
    c.classList.toggle("is-on", on);
    c.setAttribute("aria-pressed", String(on));
  });
  movePill();
  let shown = 0;
  items.forEach(function (item) {
    const match = f === "all" || item.getAttribute("data-tags").split(" ").indexOf(f) !== -1;
    item.classList.toggle("hidden", !match);
    item.classList.remove("pop");
    if (match) {
      item.classList.add("in");
      if (!reduceMotion) {
        void item.offsetWidth;
        item.style.setProperty("--pd", (shown * 0.05) + "s");
        item.classList.add("pop");
      }
      shown++;
    }
  });
  if (empty) empty.classList.toggle("hidden", shown > 0);
  if (opts.announce) toast("Showing " + FILTER_NAMES[f] + " projects (" + shown + ")");
}
Site.setFilter = setFilter;

function showProjectsFor(f) {
  scrollToId("projects");
  setTimeout(function () { setFilter(f, { announce: true }); }, reduceMotion ? 0 : 450);
}

function setupFilters() {
  const items = $all(".proj[data-tags]");
  $all("[data-filter-count]").forEach(function (sup) {
    const f = sup.getAttribute("data-filter-count");
    sup.textContent = items.filter(function (i) {
      return f === "all" || i.getAttribute("data-tags").split(" ").indexOf(f) !== -1;
    }).length;
  });
  $all(".chip[data-filter]").forEach(function (chip) {
    chip.addEventListener("click", function () { setFilter(chip.getAttribute("data-filter")); });
  });
  movePill();
  window.addEventListener("resize", movePill);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);

  $all("[data-skill-filter]").forEach(function (b) {
    b.title = "Show projects that use " + b.textContent;
    b.addEventListener("click", function () { showProjectsFor(b.getAttribute("data-skill-filter")); });
  });
}

/* ==========================================================
   Copy email + compose form
   ========================================================== */
function copyEmail() {
  if (!EMAIL) return;
  const done = function () { toast("Email copied to clipboard"); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(EMAIL).then(done).catch(function () { toast("Copy failed. Select the address instead."); });
  } else {
    toast("Copy isn't supported here. Select the address instead.");
  }
}

function setupCopy() {
  const btn = document.getElementById("copy-btn");
  if (btn) btn.addEventListener("click", copyEmail);
}

function setupCompose() {
  const form = document.getElementById("compose");
  if (!form) return;
  const name = document.getElementById("c-name");
  const email = document.getElementById("c-email");
  const msg = document.getElementById("c-msg");
  const count = document.getElementById("c-count");

  msg.addEventListener("input", function () { count.textContent = msg.value.length + " / 1000"; });

  function setErr(input, text) {
    const field = input.closest(".field");
    field.classList.toggle("invalid", !!text);
    $(".field-err", field).textContent = text || "";
    input.setAttribute("aria-invalid", text ? "true" : "false");
  }
  [name, email, msg].forEach(function (i) { i.addEventListener("input", function () { setErr(i, ""); }); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    let ok = true;
    if (!name.value.trim()) { setErr(name, "Add your name so I know who's writing."); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { setErr(email, "Enter an email address like you@example.com."); ok = false; }
    if (msg.value.trim().length < 5) { setErr(msg, "Write a message of at least a few words."); ok = false; }
    if (!ok) {
      const first = $(".field.invalid input, .field.invalid textarea", form);
      if (first) first.focus();
      return;
    }
    if (!LINKS.email) return;
    const subject = encodeURIComponent("Portfolio message from " + name.value.trim());
    const body = encodeURIComponent(msg.value.trim() + "\n\n- " + name.value.trim() + " (" + email.value.trim() + ")");
    window.location.href = LINKS.email + "?subject=" + subject + "&body=" + body;
    toast("Opening your email app");
  });
}

/* ==========================================================
   Command palette
   ========================================================== */
let paletteItems = [];
let paletteActive = 0;
let paletteReturnFocus = null;

function buildPaletteItems() {
  const items = [];
  const sectionLabels = { top: "Home", about: "About", journey: "Journey", projects: "Projects", github: "GitHub activity", skills: "Skills", contact: "Contact" };
  Object.keys(sectionLabels).forEach(function (id) {
    items.push({ group: "Go to", icon: "#", label: sectionLabels[id], hint: id === "top" ? "~" : id + "/", run: function () { scrollToId(id); } });
  });
  PROJECTS.forEach(function (p) {
    items.push({ group: "Projects", icon: "</>", label: p[0].replace(/-/g, " "), hint: p[1], keys: p[2], run: function () { window.open(LINKS.github + "/" + p[0], "_blank", "noopener"); } });
  });
  Object.keys(FILTER_NAMES).forEach(function (f) {
    if (f === "all") return;
    items.push({ group: "Filter", icon: "≡", label: "Show " + FILTER_NAMES[f] + " projects", hint: "filter", run: function () { showProjectsFor(f); } });
  });
  [["github", "GitHub"], ["linkedin", "LinkedIn"], ["codeforces", "Codeforces"], ["leetcode", "LeetCode"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["email", "Email me"]].forEach(function (l) {
    if (!LINKS[l[0]]) return;
    items.push({ group: "Links", icon: "↗", label: l[1], hint: l[0] === "email" ? "opens your mail app" : "opens in new tab", run: function () { openLink(l[0]); } });
  });
  items.push({ group: "Actions", icon: "◐", label: "Toggle dark / light theme", hint: "theme", run: toggleTheme });
  if (EMAIL) items.push({ group: "Actions", icon: "@", label: "Copy email address", hint: "clipboard", run: copyEmail });
  items.push({ group: "Actions", icon: ">_", label: "Open the terminal", hint: "/", run: function () { scrollToId("top"); setTimeout(function () { if (term.input) term.input.focus({ preventScroll: true }); }, 500); } });
  if (Site.toggleMatrix) {
    items.push({ group: "Actions", icon: "01", label: "Toggle matrix mode", hint: "easter egg", run: function () { const on = Site.toggleMatrix(); toast(on ? "Matrix mode on" : "Matrix mode off"); scrollToId("top"); } });
  }
  if (Site.state.cvAvailable) {
    items.push({ group: "Actions", icon: "pdf", label: "Download CV", hint: CV_FILE, run: function () { window.open("./" + CV_FILE, "_blank", "noopener"); } });
  }
  return items;
}

function highlight(label, q) {
  const frag = document.createDocumentFragment();
  const i = q ? label.toLowerCase().indexOf(q) : -1;
  if (i === -1) { frag.appendChild(document.createTextNode(label)); return frag; }
  frag.appendChild(document.createTextNode(label.slice(0, i)));
  frag.appendChild(el("mark", null, label.slice(i, i + q.length)));
  frag.appendChild(document.createTextNode(label.slice(i + q.length)));
  return frag;
}

function renderPalette(query) {
  const list = document.getElementById("kbar-list");
  const q = (query || "").trim().toLowerCase();
  const all = buildPaletteItems();
  paletteItems = !q ? all : all
    .map(function (it) {
      const hay = (it.label + " " + it.group + " " + (it.hint || "") + " " + (it.keys || "")).toLowerCase();
      const idx = it.label.toLowerCase().indexOf(q);
      let score = idx === 0 ? 0 : idx > 0 ? 1 : hay.indexOf(q) !== -1 ? 2 : -1;
      if (score === -1) {
        let j = 0;
        for (let k = 0; k < hay.length && j < q.length; k++) if (hay[k] === q[j]) j++;
        score = j === q.length ? 3 : -1;
      }
      return { it: it, score: score };
    })
    .filter(function (x) { return x.score >= 0; })
    .sort(function (a, b) { return a.score - b.score; })
    .map(function (x) { return x.it; });

  list.textContent = "";
  paletteActive = 0;
  if (!paletteItems.length) {
    list.appendChild(el("li", "kbar-empty", "No results for “" + query + "”. Try “projects” or “theme”."));
    return;
  }
  let lastGroup = "";
  paletteItems.forEach(function (it, i) {
    if (it.group !== lastGroup && !q) {
      list.appendChild(el("li", "kbar-group", it.group));
      lastGroup = it.group;
    }
    const li = el("li", "kbar-item" + (i === 0 ? " active" : ""));
    li.id = "kbar-opt-" + i;
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", i === 0 ? "true" : "false");
    li.appendChild(el("span", "ki", it.icon));
    const label = el("span", "kl");
    label.appendChild(highlight(it.label, q));
    li.appendChild(label);
    if (it.hint) li.appendChild(el("span", "kd", it.hint));
    li.addEventListener("mousemove", function () { if (paletteActive !== i) setActive(i); });
    li.addEventListener("click", function () { runPaletteItem(i); });
    list.appendChild(li);
  });
  document.getElementById("kbar-input").setAttribute("aria-activedescendant", "kbar-opt-0");
}

function setActive(i) {
  const opts = $all(".kbar-item");
  if (!opts.length) return;
  paletteActive = (i + opts.length) % opts.length;
  opts.forEach(function (o, k) {
    o.classList.toggle("active", k === paletteActive);
    o.setAttribute("aria-selected", k === paletteActive ? "true" : "false");
  });
  opts[paletteActive].scrollIntoView({ block: "nearest" });
  document.getElementById("kbar-input").setAttribute("aria-activedescendant", "kbar-opt-" + paletteActive);
}

function runPaletteItem(i) {
  const it = paletteItems[i];
  if (!it) return;
  closePalette(true);
  setTimeout(it.run, 60);
}

function openPalette() {
  const kbar = document.getElementById("kbar");
  if (!kbar || !kbar.hidden) return;
  paletteReturnFocus = document.activeElement;
  kbar.hidden = false;
  document.body.style.overflow = "hidden";
  const input = document.getElementById("kbar-input");
  input.value = "";
  renderPalette("");
  input.focus();
}
Site.openPalette = openPalette;

function closePalette(skipFocus) {
  const kbar = document.getElementById("kbar");
  if (!kbar || kbar.hidden) return;
  kbar.hidden = true;
  document.body.style.overflow = "";
  if (!skipFocus && paletteReturnFocus && paletteReturnFocus.focus) paletteReturnFocus.focus();
}

function setupPalette() {
  const btn = document.getElementById("kbar-btn");
  const input = document.getElementById("kbar-input");
  const kbar = document.getElementById("kbar");
  if (!kbar || !input) return;

  const label = isMac ? "⌘ K" : "Ctrl K";
  $all("#kbar-key, [data-kbar-hint]").forEach(function (k) { k.textContent = label; });

  if (btn) btn.addEventListener("click", openPalette);
  $all("[data-kbar-close]", kbar).forEach(function (n) { n.addEventListener("click", function () { closePalette(); }); });

  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (kbar.hidden) openPalette(); else closePalette();
    }
  });

  input.addEventListener("input", function () { renderPalette(input.value); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(paletteActive + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(paletteActive - 1); }
    else if (e.key === "Enter") { e.preventDefault(); runPaletteItem(paletteActive); }
    else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
    else if (e.key === "Tab") { e.preventDefault(); }
  });
}

/* ==========================================================
   Start
   ========================================================== */
setupTheme();
setupNav();
numberCodeBlocks();
setupClocks();
setupTerminal();
setupFilters();
setupCopy();
setupCompose();
setupPalette();
checkCv();
loadGitHub();
loadCodeforces();

// If fx.js doesn't load (or motion is reduced), still run the terminal intro.
window.addEventListener("load", function () {
  setTimeout(function () { if (!Site.fxReady) Site.startTerminalIntro(); }, 300);
});
