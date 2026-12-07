"use strict";

/* ==========================================================
   fx.js: motion and interaction layer.
   Everything here is progressive: without it the page still
   works, and with prefers-reduced-motion it settles instantly.
   ========================================================== */
(function () {
  const Site = (window.Site = window.Site || {});
  const root = document.documentElement;
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEF";

  Site.fxReady = true;

  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ---------------- visibility helper ---------------- */
  const io = "IntersectionObserver" in window;
  Site.whenVisible = function (node, cb, margin) {
    if (!io || reduce) { cb(); return; }
    const ob = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { ob.disconnect(); cb(); }
      });
    }, { rootMargin: margin || "0px 0px -12% 0px" });
    ob.observe(node);
  };

  /* ---------------- number counters ---------------- */
  Site.countTo = function (node, target, duration) {
    target = Number(target);
    if (isNaN(target)) return;
    const from = parseInt(node.textContent, 10) || 0;
    if (node._counter && !node.getAttribute("data-counted")) return; // reveal will count up to data-count
    if (reduce || from === target) { node.textContent = target; return; }
    animateNumber(node, from, target, duration || 900);
  };

  function animateNumber(node, from, to, duration) {
    const start = performance.now();
    function frame(now) {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      node.textContent = Math.round(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function setupCounters() {
    $all("[data-count]").forEach(function (node) {
      if (reduce) return;
      node._counter = true;
      node.textContent = "0";
      Site.whenVisible(node, function () {
        node.setAttribute("data-counted", "1");
        animateNumber(node, 0, Number(node.getAttribute("data-count")) || 0, 1400);
      });
    });
  }

  /* ---------------- text scramble ("decode") ---------------- */
  function scramble(node, opts) {
    opts = opts || {};
    const text = node.getAttribute("data-final") || node.textContent;
    node.setAttribute("data-final", text);
    if (reduce) { node.textContent = text; return; }
    const duration = opts.duration || 900;
    const start = performance.now() + (opts.delay || 0);
    const reveals = text.split("").map(function (ch, i) {
      return ch === " " ? 0 : (i / text.length) * duration * 0.7 + Math.random() * duration * 0.3;
    });
    if (node._raf) cancelAnimationFrame(node._raf);
    function frame(now) {
      const elapsed = now - start;
      node.textContent = "";
      let done = true;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " " || elapsed >= reveals[i]) {
          node.appendChild(document.createTextNode(ch));
        } else {
          done = false;
          const s = document.createElement("span");
          s.className = "sc";
          s.textContent = elapsed < 0 ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          node.appendChild(s);
        }
      }
      if (!done) node._raf = requestAnimationFrame(frame);
      else { node.textContent = text; node._raf = null; }
    }
    node._raf = requestAnimationFrame(frame);
  }
  Site.scramble = scramble;

  function prepareHeadings() {
    $all("[data-scramble-on-view]").forEach(function (h) {
      const first = h.firstChild;
      if (first && first.nodeType === 3) {
        const span = document.createElement("span");
        span.className = "dir-text";
        span.textContent = first.textContent;
        h.replaceChild(span, first);
      }
      const t = h.querySelector(".dir-text");
      Site.whenVisible(h, function () {
        h.classList.add("in");
        if (t) scramble(t, { duration: 700 });
      });
    });
  }

  /* ---------------- scroll reveal ---------------- */
  function setupReveal() {
    // hero elements are revealed by heroIntro() after the boot screen
    const nodes = $all("[data-reveal]").filter(function (n) { return !n.closest(".hero"); });
    // stagger siblings that share a parent
    const groups = new Map();
    nodes.forEach(function (n) {
      const list = groups.get(n.parentElement) || [];
      list.push(n);
      groups.set(n.parentElement, list);
    });
    groups.forEach(function (list) {
      list.forEach(function (n, i) { n.style.setProperty("--d", Math.min(i * 0.08, 0.5) + "s"); });
    });

    if (reduce || !io) {
      nodes.forEach(function (n) { n.classList.add("in"); });
      return;
    }
    const ob = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); ob.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    nodes.forEach(function (n) { ob.observe(n); });
  }

  /* ---------------- code block "compile" badge ---------------- */
  function setupCodeBadge() {
    const badge = document.getElementById("code-run");
    const code = badge && badge.closest(".code");
    if (!badge || !code) return;
    if (reduce) { badge.classList.add("ok"); return; }
    badge.textContent = "compiling…";
    Site.whenVisible(code, function () {
      const rows = code.querySelectorAll(".row").length;
      setTimeout(function () {
        badge.textContent = "compiled";
        badge.classList.add("ok");
      }, 400 + rows * 55 + 500);
    });
  }

  /* ---------------- typed rotating words ---------------- */
  function setupTyped() {
    const node = document.getElementById("typed");
    if (!node) return;
    const words = (node.getAttribute("data-words") || "").split("|").filter(Boolean);
    if (reduce || words.length < 2) return;
    let w = 0, i = words[0].length, deleting = true;
    function step() {
      const word = words[w];
      if (deleting) {
        i--;
        node.textContent = word.slice(0, i);
        if (i <= 0) { deleting = false; w = (w + 1) % words.length; }
        setTimeout(step, 28);
      } else {
        const next = words[w];
        i++;
        node.textContent = next.slice(0, i);
        if (i >= next.length) { deleting = true; setTimeout(step, 2200); }
        else setTimeout(step, 55 + Math.random() * 40);
      }
    }
    setTimeout(step, 2600);
  }

  /* ---------------- hero intro (after boot) ---------------- */
  function heroIntro() {
    const hero = document.querySelector(".hero");
    if (!hero) return;
    const nodes = $all("[data-reveal]", hero);
    nodes.forEach(function (n, i) {
      n.style.setProperty("--d", (reduce ? 0 : 0.15 + i * 0.09) + "s");
      // force a frame so the transition runs
      requestAnimationFrame(function () { requestAnimationFrame(function () { n.classList.add("in"); }); });
    });
    $all("[data-scramble]", hero).forEach(function (line, i) {
      line.setAttribute("data-text", line.textContent);
      scramble(line, { duration: 1100, delay: i * 180 });
      if (finePointer) {
        let last = 0;
        line.addEventListener("mouseenter", function () {
          const now = performance.now();
          if (now - last < 1200) return;
          last = now;
          scramble(line, { duration: 500 });
        });
      }
    });
    setupTyped();
    setTimeout(function () { if (Site.startTerminalIntro) Site.startTerminalIntro(); }, reduce ? 0 : 900);
  }

  /* ---------------- boot sequence ---------------- */
  function runBoot(done) {
    if (!root.classList.contains("booting")) { done(); return; }
    const log = document.getElementById("boot-log");
    const bar = document.getElementById("boot-bar");
    const lines = [
      "Mounting /home/sunny",
      "Loading modules: c, cpp, java, js",
      "Linking github.com/im-ajax",
      "Compiling portfolio.service",
      "Starting interactive shell"
    ];
    let i = 0;
    function next() {
      if (i < lines.length) {
        const li = document.createElement("li");
        const ok = document.createElement("span");
        ok.className = "ok";
        ok.textContent = "[ OK ] ";
        li.appendChild(ok);
        li.appendChild(document.createTextNode(lines[i]));
        log.appendChild(li);
        i++;
        bar.style.transform = "scaleX(" + i / lines.length + ")";
        setTimeout(next, 150 + Math.random() * 90);
      } else {
        setTimeout(finish, 220);
      }
    }
    function finish() {
      try { sessionStorage.setItem("booted", "1"); } catch (e) { /* ignore */ }
      root.classList.add("boot-leave");
      root.classList.remove("booting");
      setTimeout(done, 200);
      setTimeout(function () {
        root.classList.remove("boot-leave");
        const boot = document.getElementById("boot");
        if (boot) boot.remove();
      }, 800);
    }
    // let the user skip
    function skip() { i = lines.length; }
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    setTimeout(next, 120);
  }

  /* ---------------- marquee: duplicate tracks for a seamless loop ---------------- */
  function setupMarquee() {
    $all(".marquee-track").forEach(function (track) {
      const items = $all("li", track);
      items.forEach(function (li) {
        const c = li.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        track.appendChild(c);
      });
    });
  }

  /* ---------------- scroll-linked: progress, top bar, back-to-top, journey ---------------- */
  function setupScroll() {
    const bar = document.getElementById("progress-bar");
    const top = document.getElementById("to-top");
    const topbar = document.getElementById("topbar");
    const log = document.getElementById("log");
    const fill = document.getElementById("log-fill");
    const commits = $all(".commit");
    const cue = document.querySelector(".scroll-cue");
    let ticking = false;

    function update() {
      ticking = false;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const p = clamp(y / max, 0, 1);
      if (bar) bar.style.setProperty("--p", p);
      if (top) {
        top.style.setProperty("--p", p);
        top.classList.toggle("show", y > vh * 0.8);
      }
      if (topbar) topbar.classList.toggle("is-scrolled", y > 8);
      if (cue) cue.style.opacity = y > 40 ? "0" : "";
      if (log && fill) {
        const r = log.getBoundingClientRect();
        const line = vh * 0.62;
        fill.style.setProperty("--p", clamp((line - r.top) / r.height, 0, 1));
        commits.forEach(function (c) { c.classList.toggle("lit", c.getBoundingClientRect().top < line); });
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------------- pointer effects (desktop only) ---------------- */
  function setupPointer() {
    if (!finePointer || reduce) return;

    // cursor glow
    const glow = document.getElementById("cursor-glow");
    if (glow) {
      window.addEventListener("pointermove", function (e) {
        glow.style.setProperty("--cx", e.clientX + "px");
        glow.style.setProperty("--cy", e.clientY + "px");
        glow.classList.add("on");
      }, { passive: true });
      document.addEventListener("pointerleave", function () { glow.classList.remove("on"); });
    }

    // magnetic buttons
    $all("[data-magnetic]").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px");
        b.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", function () {
        b.style.setProperty("--mx", "0px");
        b.style.setProperty("--my", "0px");
      });
    });

    // tilt cards + spotlight
    $all("[data-tilt]").forEach(function (card) {
      const max = card.classList.contains("code") ? 3 : 7;
      card.addEventListener("pointermove", function (e) {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.classList.add("is-tilting");
        card.style.setProperty("--rx", ((0.5 - py) * max).toFixed(2) + "deg");
        card.style.setProperty("--ry", ((px - 0.5) * max).toFixed(2) + "deg");
        card.style.setProperty("--x", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--y", (py * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });

    // spotlight only (skill groups)
    $all(".skill-group").forEach(function (g) {
      g.addEventListener("pointermove", function (e) {
        const r = g.getBoundingClientRect();
        g.style.setProperty("--x", (e.clientX - r.left) + "px");
        g.style.setProperty("--y", (e.clientY - r.top) + "px");
      });
    });

    // hero stage: tilt + parallax layers driven by the pointer anywhere in the hero
    const hero = document.querySelector(".hero");
    const stage = document.getElementById("stage");
    const tilt = document.getElementById("stage-tilt");
    if (hero && stage && tilt) {
      const layers = $all("[data-depth]", stage);
      let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, active = false;
      function loop() {
        cx += (tx - cx) * 0.12;
        cy += (ty - cy) * 0.12;
        tilt.style.setProperty("--rx", (-cy * 7).toFixed(2) + "deg");
        tilt.style.setProperty("--ry", (cx * 9).toFixed(2) + "deg");
        tilt.style.setProperty("--gx", (50 + cx * 50).toFixed(1) + "%");
        tilt.style.setProperty("--gy", (50 + cy * 50).toFixed(1) + "%");
        layers.forEach(function (l) {
          const d = Number(l.getAttribute("data-depth")) || 0;
          const v = (cx * d).toFixed(1) + "px " + (cy * d).toFixed(1) + "px";
          if (l.classList.contains("chip-float")) {
            l.style.setProperty("--tx", (cx * d).toFixed(1) + "px");
            l.style.setProperty("--ty", (cy * d).toFixed(1) + "px");
          } else {
            l.style.translate = v;
          }
        });
        if (active || Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(loop);
        else raf = 0;
      }
      hero.addEventListener("pointermove", function (e) {
        const r = stage.getBoundingClientRect();
        tx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1);
        ty = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1);
        active = true;
        stage.classList.add("is-tilting");
        if (!raf) raf = requestAnimationFrame(loop);
      });
      hero.addEventListener("pointerleave", function () {
        tx = 0; ty = 0; active = false;
        stage.classList.remove("is-tilting");
        if (!raf) raf = requestAnimationFrame(loop);
      });
    }
  }

  /* ---------------- hero canvas: reactive grid, data pulses, matrix mode ---------------- */
  function setupCanvas() {
    const canvas = document.getElementById("hero-canvas");
    const hero = document.querySelector(".hero");
    if (!canvas || !hero || reduce || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    hero.classList.add("has-canvas");

    let W = 0, H = 0, dpr = 1, gap = 24, running = false, visible = true, raf = 0;
    let colors = {};
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, on: false };
    let pulses = [];
    let lastSpawn = 0;
    let matrix = false;
    let drops = [];
    const MATRIX_CHARS = "アイウエオカキクケコサシスセソタチツテト0123456789<>{}/=+";

    function readColors() {
      const cs = getComputedStyle(root);
      colors = {
        dot: cs.getPropertyValue("--line-strong").trim() || "#33405A",
        kw: cs.getPropertyValue("--kw").trim() || "#F4B860",
        fn: cs.getPropertyValue("--fn").trim() || "#82AAFF",
        str: cs.getPropertyValue("--str").trim() || "#A3D9A5",
        bg: cs.getPropertyValue("--bg").trim() || "#0E131F"
      };
    }

    function resize() {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W < 700 ? 26 : 24;
      drops = new Array(Math.ceil(W / 16)).fill(0).map(function () { return Math.random() * -H / 16; });
    }

    function spawnPulse(now) {
      if (now - lastSpawn < 520 || pulses.length > 7) return;
      lastSpawn = now;
      const horizontal = Math.random() > 0.4;
      const cols = Math.floor(W / gap), rows = Math.floor(H / gap);
      const pick = [colors.fn, colors.str, colors.kw][(Math.random() * 3) | 0];
      if (horizontal) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        pulses.push({ x: dir > 0 ? 0 : W, y: ((Math.random() * rows) | 0) * gap + gap / 2, vx: dir * (1.6 + Math.random() * 1.6), vy: 0, len: 60 + Math.random() * 80, c: pick });
      } else {
        pulses.push({ x: ((Math.random() * cols) | 0) * gap + gap / 2, y: 0, vx: 0, vy: 1.2 + Math.random() * 1.4, len: 50 + Math.random() * 60, c: pick });
      }
    }

    function drawGrid(now) {
      ctx.clearRect(0, 0, W, H);
      pointer.x += (pointer.tx - pointer.x) * 0.15;
      pointer.y += (pointer.ty - pointer.y) * 0.15;
      const R = 150;
      const t = now / 1000;
      ctx.fillStyle = colors.dot;
      const glowDots = [];
      for (let y = gap / 2; y < H; y += gap) {
        for (let x = gap / 2; x < W; x += gap) {
          let k = 0;
          if (pointer.on) {
            const dx = x - pointer.x, dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < R * R) k = 1 - Math.sqrt(d2) / R;
          }
          // slow ambient wave
          const wave = Math.max(0, Math.sin(x * 0.012 + y * 0.006 - t * 0.9)) * 0.35;
          if (k > 0.02) {
            glowDots.push([x, y, k]);
          } else {
            ctx.globalAlpha = 0.55 + wave;
            ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          }
        }
      }
      ctx.globalAlpha = 1;
      // dots near the pointer: larger, pushed outward, amber
      ctx.fillStyle = colors.kw;
      glowDots.forEach(function (g) {
        const dx = g[0] - pointer.x, dy = g[1] - pointer.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const push = g[2] * 7;
        ctx.globalAlpha = 0.25 + g[2] * 0.75;
        ctx.beginPath();
        ctx.arc(g[0] + (dx / d) * push, g[1] + (dy / d) * push, 0.9 + g[2] * 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
      // connecting lines to the closest glowing dots
      if (pointer.on && glowDots.length) {
        ctx.strokeStyle = colors.kw;
        ctx.lineWidth = 0.6;
        glowDots.forEach(function (g) {
          if (g[2] < 0.55) return;
          ctx.globalAlpha = (g[2] - 0.55) * 0.9;
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(g[0], g[1]);
          ctx.stroke();
        });
      }
      ctx.globalAlpha = 1;

      // data pulses
      spawnPulse(now);
      pulses = pulses.filter(function (p) {
        p.x += p.vx; p.y += p.vy;
        const tailX = p.x - Math.sign(p.vx) * p.len, tailY = p.y - Math.sign(p.vy) * p.len;
        const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
        grad.addColorStop(0, "transparent");
        grad.addColorStop(1, p.c);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(p.vx ? tailX : p.x, p.vy ? tailY : p.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
        ctx.globalAlpha = 1;
        return p.x > -p.len && p.x < W + p.len && p.y < H + p.len;
      });
    }

    function drawMatrix() {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.font = "14px Martian Mono, monospace";
      for (let i = 0; i < drops.length; i++) {
        const ch = MATRIX_CHARS[(Math.random() * MATRIX_CHARS.length) | 0];
        const y = drops[i] * 16;
        ctx.fillStyle = Math.random() > 0.96 ? "#d6ffe4" : "#3ddc84";
        ctx.fillText(ch, i * 16, y);
        if (y > H && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.55;
      }
    }

    function frame(now) {
      if (!running) return;
      if (matrix) drawMatrix(); else drawGrid(now);
      raf = requestAnimationFrame(frame);
    }

    function start() { if (!running && visible && !document.hidden) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    hero.addEventListener("pointermove", function (e) {
      const r = hero.getBoundingClientRect();
      pointer.tx = e.clientX - r.left;
      pointer.ty = e.clientY - r.top;
      if (!pointer.on) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
      pointer.on = true;
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { pointer.on = false; });

    if (io) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      }).observe(hero);
    }
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    document.addEventListener("themechange", function () { readColors(); if (matrix) ctx.clearRect(0, 0, W, H); });
    let rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 120); });

    Site.toggleMatrix = function () {
      matrix = !matrix;
      root.classList.toggle("matrix", matrix);
      ctx.clearRect(0, 0, W, H);
      return matrix;
    };

    readColors();
    resize();
    start();
  }

  /* ---------------- Konami code → matrix mode ---------------- */
  function setupKonami() {
    const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let pos = 0;
    document.addEventListener("keydown", function (e) {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = k === seq[pos] ? pos + 1 : (k === seq[0] ? 1 : 0);
      if (pos === seq.length) {
        pos = 0;
        if (Site.toggleMatrix) {
          const on = Site.toggleMatrix();
          if (Site.toast) Site.toast(on ? "Konami code accepted. Matrix mode on." : "Matrix mode off");
          window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        }
      }
    });
  }

  /* ---------------- start ---------------- */
  setupMarquee();
  setupCounters();
  prepareHeadings();
  setupReveal();
  setupCodeBadge();
  setupScroll();
  setupPointer();
  setupCanvas();
  setupKonami();
  runBoot(heroIntro);
})();
