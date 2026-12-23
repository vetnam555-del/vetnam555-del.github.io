(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  var hd = $("[data-hd]");
  function onScroll() {
    if (hd && !hd.classList.contains("is-fixed-solid")) hd.classList.toggle("is-solid", w.scrollY > 24);
    var bar = $("[data-progress]");
    if (bar) {
      var h = root.scrollHeight - w.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, w.scrollY / h) : 0) + ")";
    }
  }
  w.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  var mb = $("[data-menu]"), mn = $("#mnav");
  function setMenu(open) {
    if (!mb || !mn) return;
    mb.setAttribute("aria-expanded", open ? "true" : "false");
    root.classList.toggle("menu-open", open);
    if (open) { mn.hidden = false; requestAnimationFrame(function () { mn.classList.add("on"); }); }
    else { mn.classList.remove("on"); setTimeout(function () { if (!root.classList.contains("menu-open")) mn.hidden = true; }, 320); }
  }
  if (mb && mn) {
    mb.addEventListener("click", function () { setMenu(mb.getAttribute("aria-expanded") !== "true"); });
    mn.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); mb.focus(); } });
    w.addEventListener("resize", function () { if (w.innerWidth > 1023 && root.classList.contains("menu-open")) setMenu(false); });
  }
  var rv = $$("[data-rv]");
  function showAll() { rv.forEach(function (el) { el.classList.add("in"); }); }
  if (reduce || !("IntersectionObserver" in w)) showAll();
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -3% 0px", threshold: 0.01 });
    rv.forEach(function (el) { io.observe(el); });
    w.addEventListener("beforeprint", showAll);
    setTimeout(function () { rv.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < w.innerHeight && r.bottom > 0) el.classList.add("in"); }); }, 1800);
  }
  function countUp(el) {
    var final = el.textContent, m = final.match(/-?\d[\d,]*(\.\d+)?/);
    if (!m || reduce) return;
    var numStr = m[0], dec = (numStr.split(".")[1] || "").length, target = parseFloat(numStr.replace(/,/g, ""));
    var from = parseFloat(el.getAttribute("data-count") || "0"), t0 = null, dur = 1100;
    var pre = final.slice(0, m.index), post = final.slice(m.index + numStr.length), comma = numStr.indexOf(",") > -1;
    function fmt(v) { var s = v.toFixed(dec); if (comma) { var p = s.split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); s = p.join("."); } return s; }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + fmt(from + (target - from) * e) + post;
      if (k < 1) requestAnimationFrame(step); else el.textContent = final;
    }
    requestAnimationFrame(step);
  }
  var cs = $$("[data-count]");
  if (cs.length && "IntersectionObserver" in w && !reduce) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { cio.unobserve(x.target); countUp(x.target); } });
    }, { threshold: 0.6 });
    cs.forEach(function (el) { cio.observe(el); });
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      var v = b.getAttribute("data-copy"), label = $("[data-copy-label]", b) || b, old = label.textContent, done = b.getAttribute("data-copied") || "복사했습니다";
      function ok() { label.textContent = done; b.classList.add("is-done"); setTimeout(function () { label.textContent = old; b.classList.remove("is-done"); }, 2200); }
      if (navigator.clipboard && navigator.clipboard.writeText) { e.preventDefault(); navigator.clipboard.writeText(v).then(ok, function () { w.location.href = "mailto:" + v; }); }
    });
  });
  var lb = $("[data-lb]"), lbImg = $("[data-lb-img]"), lbCap = $("[data-lb-cap]"), lastFocus = null;
  function closeLb() { if (!lb || lb.hidden) return; lb.classList.remove("on"); root.classList.remove("lb-open"); setTimeout(function () { lb.hidden = true; lbImg.removeAttribute("src"); }, 220); if (lastFocus) lastFocus.focus(); }
  if (lb) {
    d.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-zoom]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); lastFocus = a;
      lbImg.style.maxWidth = a.getAttribute("data-w") ? "min(100%, " + a.getAttribute("data-w") + "px)" : ""; lbImg.src = a.getAttribute("href"); lbImg.alt = a.getAttribute("data-alt") || ""; lbCap.textContent = a.getAttribute("data-cap") || "";
      lb.hidden = false; root.classList.add("lb-open"); requestAnimationFrame(function () { lb.classList.add("on"); }); $("[data-lb-x]").focus();
    });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.closest("[data-lb-x]") || e.target === lbImg.parentNode) closeLb(); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); if (e.key === "Tab" && !lb.hidden) { e.preventDefault(); $("[data-lb-x]").focus(); } });
  }
  var vids = $$("video[data-loop]"), userPaused = false;
  var saveData = navigator.connection && navigator.connection.saveData;
  function playV(v) { if (userPaused || reduce || saveData) return; if (!v.getAttribute("src") && v.getAttribute("data-src")) v.setAttribute("src", v.getAttribute("data-src")); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (vids.length && "IntersectionObserver" in w) {
    var vio = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) playV(x.target); else x.target.pause(); }); }, { threshold: 0.35 });
    vids.forEach(function (v) { v.muted = true; vio.observe(v); });
  }
  $$("[data-vtoggle]").forEach(function (b) {
    if (reduce || saveData) { userPaused = true; b.setAttribute("aria-pressed", "true"); }
    b.addEventListener("click", function () {
      userPaused = !userPaused; b.setAttribute("aria-pressed", userPaused ? "true" : "false");
      var scope = b.closest("[data-vscope]") || d;
      $$("video[data-loop]", scope).forEach(function (v) { if (userPaused) v.pause(); else { var r = v.getBoundingClientRect(); if (r.top < w.innerHeight && r.bottom > 0) playV(v); } });
    });
  });
  var links = $$("[data-toc] a[href^='#'], .hd__nav a[href^='#']");
  if (links.length && "IntersectionObserver" in w) {
    var map = {};
    links.forEach(function (a) { var id = a.getAttribute("href").slice(1), el = id && d.getElementById(id); if (el) (map[id] = map[id] || []).push(a); });
    var watched = [];
    Object.keys(map).forEach(function (id) { watched.push({ el: d.getElementById(id), key: id, on: false }); });
    $$("[data-nav]").forEach(function (el) { var k = el.getAttribute("data-nav"); if (map[k]) watched.push({ el: el, key: k, on: false }); });
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (x) { watched.forEach(function (o) { if (o.el === x.target) o.on = x.isIntersecting; }); });
      var cur = null;
      watched.forEach(function (o) { if (o.on) cur = o.key; });
      links.forEach(function (a) { a.removeAttribute("aria-current"); });
      if (cur) map[cur].forEach(function (a) { a.setAttribute("aria-current", "true"); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    watched.forEach(function (o) { sio.observe(o.el); });
  }
  $$("[data-tabs]").forEach(function (box) {
    var tabs = $$("[role=tab]", box), panels = $$("[role=tabpanel]", box);
    function pick(i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(i); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); pick((i + 1) % tabs.length, true); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); pick((i - 1 + tabs.length) % tabs.length, true); }
      });
    });
  });
  $$("[data-mix]").forEach(function (box) {
    function at(k) { return parseFloat(box.getAttribute("data-" + k)); }
    var r = $("input", box), a = at("a"), b = at("b"), base = at("base"), max = at("max"), raf = 0;
    var v = $("[data-mix-v]", box), dl = $("[data-mix-d]", box), wv = $("[data-mix-w]", box), bar = $("[data-mix-bar]", box);
    if (!r) return;
    function draw() {
      var s = parseFloat(r.value), t = (a * s + b * (100 - s)) / 100, p = (t / base - 1) * 100, q = Math.abs(p).toFixed(1), same = q === "0.0";
      var txt = same ? box.getAttribute("data-eq") : box.getAttribute(p > 0 ? "data-up" : "data-down").replace("{p}", q);
      v.textContent = t.toFixed(2); dl.textContent = txt; wv.textContent = s.toFixed(1) + "%";
      bar.style.width = (t / max * 100).toFixed(2) + "%";
      box.classList.toggle("is-down", p < 0 && !same);
      r.style.setProperty("--p", ((s - r.min) / (r.max - r.min) * 100).toFixed(2) + "%");
      r.setAttribute("aria-valuetext", s.toFixed(1) + "%, " + t.toFixed(2) + ", " + txt);
    }
    function go(goal) {
      var from = parseFloat(r.value), t0 = null;
      cancelAnimationFrame(raf);
      if (reduce) { r.value = goal; draw(); return; }
      raf = requestAnimationFrame(function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / 500), e = 1 - Math.pow(1 - k, 3);
        r.value = k < 1 ? from + (goal - from) * e : goal;
        draw();
        if (k < 1) raf = requestAnimationFrame(step);
      });
    }
    r.addEventListener("input", function () { cancelAnimationFrame(raf); draw(); });
    $$("[data-mix-to]", box).forEach(function (x) { x.addEventListener("click", function () { go(parseFloat(x.getAttribute("data-mix-to"))); }); });
    draw();
  });
})();