/* 김선일 포트폴리오 v3: 화면 동작. 스크립트가 없어도 본문은 모두 보인다. */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  /* 머리 메뉴: 내려가면 바탕을 깐다 */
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

  /* 좁은 화면 메뉴 */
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

  /* 화면에 들어올 때 드러내기 */
  var rv = $$("[data-rv]");
  function showAll() { rv.forEach(function (el) { el.classList.add("in"); }); }
  if (reduce || !("IntersectionObserver" in w)) showAll();
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -3% 0px", threshold: 0.01 });
    rv.forEach(function (el) { io.observe(el); });
    /* 인쇄와 탭 전환 등으로 관찰이 멈춰도 글이 비지 않게 한다 */
    w.addEventListener("beforeprint", showAll);
    setTimeout(function () { rv.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < w.innerHeight && r.bottom > 0) el.classList.add("in"); }); }, 1800);
  }

  /* 숫자 올리기: 화면의 최종 글자는 HTML 에 적힌 값 그대로다 */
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

  /* 이메일 주소 복사 */
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      var v = b.getAttribute("data-copy"), label = $("[data-copy-label]", b) || b, old = label.textContent, done = b.getAttribute("data-copied") || "복사했습니다";
      function ok() { label.textContent = done; b.classList.add("is-done"); setTimeout(function () { label.textContent = old; b.classList.remove("is-done"); }, 2200); }
      if (navigator.clipboard && navigator.clipboard.writeText) { e.preventDefault(); navigator.clipboard.writeText(v).then(ok, function () { w.location.href = "mailto:" + v; }); }
    });
  });

  /* 이미지 크게 보기 */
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

  /* 소리 없는 반복 영상: 화면에 들어온 것만 재생하고, 멈춤 버튼을 둔다 */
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

  /* 지금 보고 있는 구간을 메뉴에 표시 */
  var links = $$("[data-toc] a[href^='#'], .hd__nav a[href^='#']");
  if (links.length && "IntersectionObserver" in w) {
    var map = {};
    links.forEach(function (a) { var id = a.getAttribute("href").slice(1), el = id && d.getElementById(id); if (el) (map[id] = map[id] || []).push(a); });
    /* data-nav 로 같은 메뉴에 묶인 구간(대표 사례 펼침면들)도 함께 본다 */
    var watched = [];
    Object.keys(map).forEach(function (id) { watched.push({ el: d.getElementById(id), key: id, on: false }); });
    $$("[data-nav]").forEach(function (el) { var k = el.getAttribute("data-nav"); if (map[k]) watched.push({ el: el, key: k, on: false }); });
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (x) { watched.forEach(function (o) { if (o.el === x.target) o.on = x.isIntersecting; }); });
      /* 메뉴에 없는 구간(수상, 개인 프로젝트)을 지날 때는 표시를 지운다 */
      var cur = null;
      watched.forEach(function (o) { if (o.on) cur = o.key; });
      links.forEach(function (a) { a.removeAttribute("aria-current"); });
      if (cur) map[cur].forEach(function (a) { a.setAttribute("aria-current", "true"); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    watched.forEach(function (o) { sio.observe(o.el); });
  }

  /* 탭 묶음(뉴발란스 재고 상황 등) */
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
})();
