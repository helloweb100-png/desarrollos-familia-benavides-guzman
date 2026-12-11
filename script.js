/* ==========================================================
   Desarrollos Familia Benavides Guzmán — «El plano dorado»
   Vanilla JS. Cada módulo va aislado en safe() para que, si uno
   falla, el resto de la página (y todo el contenido) siga visible.
   ========================================================== */

/* ---- ÚNICA constante del número de WhatsApp ---- */
const WHATSAPP_NUMBER = "523221985484";

/* Asesores (de las fichas del cliente) */
const ASESORES = {
  joel:     { nombre: "Joel Benavides Guzmán",         num: "523221985484" },
  adelaida: { nombre: "Adelaida Guzmán Cárdenas",      num: "523221018309" },
  jatziri:  { nombre: "Jatziri Benavides Guzmán",      num: "523222153833" },
  angel:    { nombre: "Ángel Rafael Benavides Guzmán", num: "523222375954" },
  genesis:  { nombre: "Génesis Benavides Guzmán",      num: "523223051727" }
};

(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  const safe = (fn, name) => { try { fn(); } catch (e) { if (window.console) console.warn("módulo", name || fn.name, e); } };

  /* ================= WhatsApp ================= */
  function waUrl(texto, numero) {
    return "https://wa.me/" + (numero || WHATSAPP_NUMBER) + "?text=" + encodeURIComponent(texto || "");
  }
  function abrirWhatsApp(texto, numero = WHATSAPP_NUMBER) {
    if (!numero) return;
    const w = window.open(waUrl(texto, numero), "_blank", "noopener");
    if (!w) window.location.href = waUrl(texto, numero);
  }

  safe(function initWhatsApp() {
    const els = $$("[data-wa]");
    if (!WHATSAPP_NUMBER) {
      els.forEach(e => { e.hidden = true; });
      const f = $("#fSend"); if (f) f.hidden = true;
      return;
    }
    $$("[data-as-btn]").forEach(b => {
      const a = ASESORES[b.dataset.asBtn];
      if (a) b.dataset.waNum = a.num;
    });
    els.forEach(e => {
      const num = e.dataset.waNum || WHATSAPP_NUMBER;
      e.href = waUrl(e.dataset.wa, num);
      e.target = "_blank";
      e.rel = "noopener";
    });
    document.addEventListener("click", ev => {
      const a = ev.target.closest("a[data-wa]");
      if (!a) return;
      ev.preventDefault();
      abrirWhatsApp(a.dataset.wa, a.dataset.waNum || WHATSAPP_NUMBER);
    });
  }, "whatsapp");

  /* ================= Cargador ================= */
  safe(function initLoader() {
    const loader = $("#loader"); if (!loader) return;
    const num = $("#ldNum"), bar = $("#ldBar");
    const t0 = performance.now();
    let done = false;
    function tick(now) {
      const p = clamp((now - t0) / 1600);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, "0");
      if (bar) bar.style.width = (p * 100) + "%";
      if (p < 1 && !done) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    function exit() {
      if (done) return; done = true;
      if (num) num.textContent = "100";
      if (bar) bar.style.width = "100%";
      loader.classList.add("out");
      setTimeout(() => loader.classList.add("gone"), 650);
    }
    setTimeout(exit, 1700);
  }, "loader");

  /* ================= Observador + respaldo por geometría ================= */
  const pending = new Map();
  let io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) fire(e.target); });
    }, { rootMargin: "0px 0px -8% 0px" });
  }
  function fire(el) {
    const cb = pending.get(el);
    if (!cb) return;
    pending.delete(el);
    if (io) io.unobserve(el);
    try { cb(el); } catch (e) { /* nada */ }
  }
  function watch(el, cb) {
    pending.set(el, cb);
    if (io) io.observe(el); else fire(el);
  }
  function geo() {
    const h = window.innerHeight, w = window.innerWidth;
    pending.forEach((cb, el) => {
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.95 && r.bottom > 0 && r.left < w && r.right > 0) fire(el);
    });
  }

  /* ================= Contadores ================= */
  function tweenText(el, from, to, fmt, dur) {
    const t0 = performance.now();
    el._tw = (el._tw || 0) + 1; const id = el._tw;
    function step(now) {
      if (el._tw !== id) return;
      const p = clamp((now - t0) / dur);
      const v = from + (to - from) * easeOutExpo(p);
      el.textContent = fmt(v);
      el._v = v;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function countUp(el) {
    const to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    const fmt = v => pre + (dec ? v.toFixed(dec).replace(".", ",") : Math.round(v).toLocaleString("en-US")) + suf;
    if (reduced) { el.textContent = fmt(to); return; }
    tweenText(el, 0, to, fmt, 1800);
  }
  safe(function initCounters() {
    $$("[data-count]").forEach(el => {
      const inHero = !!el.closest(".stats");
      watch(el, () => { if (inHero) setTimeout(() => countUp(el), 2100); else countUp(el); });
    });
  }, "contadores");

  /* ================= Revelados ================= */
  safe(function initReveal() {
    $$(".acard.deal").forEach((c, i) => {
      c.style.setProperty("--k", i);
      c.style.setProperty("--r", (i % 2 ? 5 : -6) + "deg");
    });
    $$(".reveal, [data-io], .deal").forEach(el => {
      watch(el, e => {
        e.classList.add("in");
        if (e.classList.contains("bt")) setTimeout(() => e.classList.add("settled"), 1500);
      });
    });
    window.addEventListener("load", geo);
    setTimeout(geo, 2000);
    setTimeout(geo, 4500);
  }, "reveal");

  /* ================= Marquesinas ================= */
  safe(function initMarquee() {
    function build() {
      $$(".mq-track").forEach(track => {
        const first = track.firstElementChild; if (!first) return;
        if (!track.dataset.src) track.dataset.src = first.outerHTML;
        const w = first.getBoundingClientRect().width || 600;
        const k = Math.ceil((window.innerWidth * 1.2) / w) + 1;
        track.innerHTML = track.dataset.src.repeat(k * 2);
      });
    }
    build();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  }, "marquesinas");

  /* ================= Menú ================= */
  safe(function initMenu() {
    const b = $("#burger"), m = $("#menu"); if (!b || !m) return;
    $$("nav a", m).forEach((a, i) => a.style.setProperty("--k", i));
    function set(open) {
      b.setAttribute("aria-expanded", open);
      b.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      m.classList.toggle("open", open);
      m.setAttribute("aria-hidden", !open);
      document.body.style.overflow = open ? "hidden" : "";
    }
    b.addEventListener("click", () => set(!m.classList.contains("open")));
    $$("a", m).forEach(a => a.addEventListener("click", () => set(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  }, "menu");

  /* ================= Hero: brújula, canvas, tilt ================= */
  safe(function initCompass() {
    const o = $("#cmpOuter"), n = $("#cmpInner"); if (!o || !n) return;
    let s = '<circle r="96" fill="none" stroke="currentColor" stroke-width=".8"/>';
    for (let a = 0; a < 360; a += 5) {
      const long = a % 30 === 0, r1 = long ? 86 : 90;
      const c = Math.cos(a * Math.PI / 180), si = Math.sin(a * Math.PI / 180);
      s += `<line x1="${(c * r1).toFixed(2)}" y1="${(si * r1).toFixed(2)}" x2="${(c * 96).toFixed(2)}" y2="${(si * 96).toFixed(2)}" stroke="currentColor" stroke-width="${long ? 1.2 : .6}"/>`;
    }
    s += '<g font-family="JetBrains Mono,monospace" font-size="9" fill="currentColor" text-anchor="middle"><text y="-72">N</text><text x="74" y="3">E</text><text y="80">S</text><text x="-74" y="3">O</text></g>';
    o.innerHTML = s;
    let t = '<circle r="64" fill="none" stroke="currentColor" stroke-width=".7" stroke-dasharray="3 5"/>';
    for (let a = 0; a < 360; a += 15) {
      const c = Math.cos(a * Math.PI / 180), si = Math.sin(a * Math.PI / 180);
      t += `<line x1="${(c * 58).toFixed(2)}" y1="${(si * 58).toFixed(2)}" x2="${(c * 64).toFixed(2)}" y2="${(si * 64).toFixed(2)}" stroke="currentColor" stroke-width=".7"/>`;
    }
    n.innerHTML = t;
  }, "brujula");

  const mouse = { x: 0.5, y: 0.5, active: 0 };
  window.addEventListener("pointermove", e => {
    mouse.x = e.clientX / window.innerWidth;
    mouse.y = e.clientY / window.innerHeight;
    mouse.active = performance.now();
  }, { passive: true });
  let orient = null;
  window.addEventListener("deviceorientation", e => {
    if (e.gamma == null) return;
    orient = { x: clamp(e.gamma / 45, -1, 1), y: clamp((e.beta - 45) / 45, -1, 1) };
  }, { passive: true });

  safe(function initHero() {
    const hero = $("#inicio"), c = $("#heroCanvas"), tilt = $("#logoTilt");
    if (!hero || !c) return;
    const ctx = c.getContext("2d");
    let W = 0, H = 0, dpr = 1, visible = true, raf = 0;
    const parts = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, s: 0.0004 + Math.random() * 0.0009, ph: Math.random() * 6.28 }));
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    let rx = 0, ry = 0;
    function draw(ms) {
      const t = ms / 1000;
      ctx.clearRect(0, 0, W, H);
      const my = (mouse.y - 0.5), mx = (mouse.x - 0.5);
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        for (let x = 0; x <= W + 12; x += 12) {
          const y = H * (0.30 + i * 0.038) + Math.sin(x * 0.004 + t * 0.3 + i * 0.5) * 18 + Math.sin(x * 0.011 - t * 0.2 + i) * 8 + my * i * 3 + mx * Math.sin(x * 0.01) * 4;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(201,151,28,${(0.10 + 0.22 * (i / 15)).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (const p of parts) {
        p.y -= p.s * 16; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const px = (p.x + Math.sin(t * 0.6 + p.ph) * 0.012) * W, py = p.y * H;
        const a = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.4 + p.ph));
        ctx.beginPath(); ctx.arc(px, py, p.r, 0, 6.283);
        ctx.fillStyle = `rgba(227,181,58,${a.toFixed(2)})`; ctx.fill();
      }
      // tilt de la tarjeta-logo
      if (tilt && !reduced) {
        let tx, ty;
        if (finePointer && performance.now() - mouse.active < 2500) { tx = (mouse.y - 0.5) * -16; ty = (mouse.x - 0.5) * 16; }
        else if (orient) { tx = orient.y * -8; ty = orient.x * 8; }
        else { tx = Math.sin(t * 0.6) * 2; ty = Math.sin(t * 0.45) * 3; }
        rx = lerp(rx, tx, 0.08); ry = lerp(ry, ty, 0.08);
        tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
    }
    function loop(ms) { draw(ms); if (visible && !document.hidden) raf = requestAnimationFrame(loop); else raf = 0; }
    function start() { if (!raf && !reduced) raf = requestAnimationFrame(loop); }
    draw(0);
    if (!reduced) start();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }).observe(hero);
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
    window.addEventListener("resize", () => { size(); draw(performance.now()); });
  }, "hero");

  /* ================= Polvo dorado genérico ================= */
  function dust(canvas, count) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, vis = false, raf = 0;
    const ps = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2, s: 0.0003 + Math.random() * 0.0006, ph: Math.random() * 6.28 }));
    function size() {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    function draw(ms) {
      const t = ms / 1000; ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.y -= p.s; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        ctx.beginPath(); ctx.arc((p.x + Math.sin(t * 0.5 + p.ph) * 0.01) * W, p.y * H, p.r, 0, 6.283);
        ctx.fillStyle = `rgba(247,222,139,${(0.15 + 0.5 * Math.abs(Math.sin(t + p.ph))).toFixed(2)})`; ctx.fill();
      }
    }
    function loop(ms) { draw(ms); raf = vis && !document.hidden ? requestAnimationFrame(loop) : 0; }
    size(); draw(0);
    window.addEventListener("resize", () => { size(); draw(performance.now()); });
    if (reduced || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); }).observe(canvas);
  }
  safe(() => { dust($("#dustDev"), 40); dust($("#dustCon"), 30); }, "polvo");

  /* ================= Manifiesto: palabras que se encienden ================= */
  let words = [], keys = [];
  safe(function initManifest() {
    const p = $("#manifestText"); if (!p || reduced) return;
    (function walk(node) {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(tok));
            else { const s = document.createElement("span"); s.className = "w"; s.textContent = tok; frag.appendChild(s); words.push(s); }
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    })(p);
    keys = $$(".key", p).map(k => ({ el: k, ws: $$(".w", k) }));
    p.classList.add("ready");
  }, "manifiesto");

  /* ================= Lotificación SVG por tarjeta ================= */
  safe(function initLots() {
    $$(".dcard[data-lot]").forEach(card => {
      const svg = $(".lotmap", card); if (!svg) return;
      const [lw, lh] = card.dataset.lot.split("x").map(parseFloat);
      const m2 = card.dataset.m2;
      const cols = 6, rows = 2;
      const u = Math.min(280 / (cols * lw), 148 / (rows * lh));
      const W = cols * lw * u, H = rows * lh * u, ox = (300 - W) / 2, oy = 6;
      let s = "";
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, mine = (i === 8);
        s += `<rect class="${mine ? "mine" : ""}" style="--n:${i}" x="${(ox + c * lw * u + 1.5).toFixed(1)}" y="${(oy + r * lh * u + 1.5).toFixed(1)}" width="${(lw * u - 3).toFixed(1)}" height="${(lh * u - 3).toFixed(1)}" rx="2"/>`;
      }
      s += `<text x="150" y="${Math.min(176, oy + H + 14).toFixed(0)}" text-anchor="middle">TU LOTE${m2 ? " · " + m2 + " m²" : ""}</text>`;
      svg.setAttribute("viewBox", "0 0 300 180");
      svg.innerHTML = s;
    });
  }, "lotes");

  /* ================= Bento: foco de luz + inclinación ================= */
  safe(function initBento() {
    if (!finePointer) return;
    $$(".bt").forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", (x * 100) + "%"); el.style.setProperty("--my", (y * 100) + "%");
        if (el.classList.contains("settled")) el.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 6).toFixed(2)}deg) rotateY(${((x - 0.5) * 6).toFixed(2)}deg)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }, "bento");

  /* ================= Botones magnéticos + cursor ================= */
  safe(function initMagnet() {
    if (!finePointer) return;
    $$(".magnet, .hero .btn, .btn-gold.shimmer").forEach(b => {
      b.addEventListener("pointermove", e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = `translate(${(dx * 10).toFixed(1)}px,${(dy * 8).toFixed(1)}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }, "magnetico");

  safe(function initCursor() {
    const c = $("#cursor");
    if (!c || !finePointer || window.innerWidth < 1024) return;
    document.body.classList.add("has-cursor");
    let x = -100, y = -100, cx = -100, cy = -100;
    window.addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; }, { passive: true });
    document.addEventListener("pointerover", e => { c.classList.toggle("big", !!e.target.closest("a,button,.bt,.dcard,.acard,.mchip,.cf-card")); });
    (function loop() { cx = lerp(cx, x, 0.2); cy = lerp(cy, y, 0.2); c.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`; requestAnimationFrame(loop); })();
  }, "cursor");

  /* ================= Medidas ================= */
  safe(function initMedidas() {
    const svg = $("#medSvg"); if (!svg) return;
    const rect = $("#medRect"), top = $("#medTop"), side = $("#medSide"), area = $("#medArea");
    const where = $("#medWhere"), cta = $("#medCta");
    const chips = $$(".mchip");
    let cur = { w: 150, h: 70 }, auto = true, idx = 0, raf = 0;
    const fm = n => (Math.round(n * 10) / 10).toString();
    function render(wpx, hpx, m2) {
      const x = 160 - wpx / 2, y = 120 - hpx / 2;
      rect.setAttribute("x", x); rect.setAttribute("y", y); rect.setAttribute("width", wpx); rect.setAttribute("height", hpx);
      top.setAttribute("x", 160); top.setAttribute("y", y - 6);
      side.setAttribute("x", x - 8); side.setAttribute("y", 123);
      area.textContent = Math.round(m2) + " m²";
    }
    function select(chip, user) {
      const m2 = +chip.dataset.m2, fr = parseFloat(chip.dataset.w), fo = parseFloat(chip.dataset.h);
      chips.forEach(c => c.classList.toggle("on", c === chip));
      if (where) where.textContent = chip.dataset.where;
      top.textContent = fm(fo) + " m"; side.textContent = fm(fr) + " m";
      if (cta) { cta.dataset.wa = `Hola, quiero un terreno de ${m2} m² (${fm(fr)} × ${fm(fo)} m). ¿Qué opciones tienes?`; if (WHATSAPP_NUMBER) cta.href = waUrl(cta.dataset.wa); }
      const from = { w: cur.w, h: cur.h }, to = { w: fo * 10, h: fr * 10 };
      const t0 = performance.now(); cancelAnimationFrame(raf);
      function step(now) {
        const p = easeOutExpo(clamp((now - t0) / 700));
        cur = { w: lerp(from.w, to.w, p), h: lerp(from.h, to.h, p) };
        render(cur.w, cur.h, (cur.w / 10) * (cur.h / 10) * (m2 / (fr * fo)));
        if (p < 1) raf = requestAnimationFrame(step); else render(to.w, to.h, m2);
      }
      raf = requestAnimationFrame(step);
      if (user) auto = false;
    }
    chips.forEach(c => c.addEventListener("click", () => { select(c, true); }));
    select(chips[0], false);
    setInterval(() => {
      if (!auto || document.hidden || reduced) return;
      const r = svg.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      idx = (idx + 1) % chips.length; select(chips[idx], false);
    }, 3000);
  }, "medidas");

  /* ================= Simulador Portonovo ================= */
  safe(function initSim() {
    const tabs = $$(".tab"), ind = $("#tabInd"), panels = $$(".panel");
    if (!tabs.length) return;
    const money = v => "$" + Math.round(v).toLocaleString("en-US");
    function place() {
      const t = tabs.find(x => x.classList.contains("on")) || tabs[0];
      if (!ind || !t.offsetWidth) return;
      ind.style.width = t.offsetWidth + "px"; ind.style.height = t.offsetHeight + "px";
      ind.style.transform = `translate(${t.offsetLeft - 6}px,${t.offsetTop - 6}px)`;
    }
    function animatePanel(p) {
      $$("[data-sim]", p).forEach(el => { tweenText(el, 0, +el.dataset.sim, money, 1400); });
      if (p.id === "pn2") setLevel(+range.value, true);
    }
    function show(i) {
      tabs.forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-selected", k === i); });
      panels.forEach((p, k) => p.classList.toggle("on", k === i));
      place(); if (!reduced) animatePanel(panels[i]);
    }
    tabs.forEach((t, i) => t.addEventListener("click", () => show(i)));
    const range = $("#enRange"), en = $("#enVal"), bo = $("#bonoVal"), pct = $("#enPct");
    const ENG = [0, 74550, 149100, 223650], BONO = [0, 30000, 60000, 100000];
    function setLevel(l, anim) {
      pct.textContent = (l * 10) + " %";
      if (anim && !reduced) { tweenText(en, en._v || 0, ENG[l], money, 700); tweenText(bo, bo._v || 0, BONO[l], money, 700); }
      else { en.textContent = money(ENG[l]); bo.textContent = money(BONO[l]); en._v = ENG[l]; bo._v = BONO[l]; }
    }
    range.addEventListener("input", () => setLevel(+range.value, true));
    setLevel(0, false);
    place();
    window.addEventListener("resize", place);
    window.addEventListener("load", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  }, "simulador");

  /* ================= Zonas (mapa esquemático) ================= */
  const zones = [
    { n: "Valle de Banderas, Nay.", d: "Terrenos Bahía", x: 240, y: 90 },
    { n: "Ixtapa", d: "Ankara · Los Puertos", x: 190, y: 205 },
    { n: "Carretera a Las Palmas", d: "Hacienda Doña Ingracia", x: 315, y: 295 },
    { n: "Cañadas", d: "Roma · Cañadas Vallarta", x: 225, y: 350 },
    { n: "El Colorado", d: "Santo Santiago", x: 285, y: 420 },
    { n: "La Desembocada", d: "Portonovo", x: 160, y: 268 }
  ];
  let setZone = () => {};
  safe(function initZones() {
    const g = $("#zpins"); if (!g) return;
    g.innerHTML = zones.map((z, i) => `<g class="pin-g${i === 0 ? " on" : ""}" data-i="${i}" transform="translate(${z.x} ${z.y})"><circle class="pin-r" r="10"/><circle class="pin-r r2" r="10"/><circle class="pin-d" r="6"/><text class="pin-t" x="${z.x > 200 ? -14 : 14}" y="4" text-anchor="${z.x > 200 ? "end" : "start"}">${z.n}</text></g>`).join("");
    const items = $$("#zlist li"), pins = $$(".pin-g", g);
    const name = $("#zcName"), dev = $("#zcDev");
    let cur = -1;
    setZone = function (i) {
      if (i === cur) return; cur = i;
      pins.forEach((p, k) => p.classList.toggle("on", k === i));
      items.forEach((l, k) => l.classList.toggle("on", k === i));
      if (name) name.textContent = zones[i].n; if (dev) dev.textContent = zones[i].d;
    };
    pins.forEach(p => p.addEventListener("click", () => setZone(+p.dataset.i)));
    setZone(0);
  }, "zonas");

  /* ================= Lightbox ================= */
  safe(function initLightbox() {
    const dlg = $("#lb"); if (!dlg) return;
    const img = $("#lbImg"), cap = $("#lbCap");
    const items = $$(".cf-card").map(c => ({ key: c.dataset.lb, src: $("img", c).getAttribute("src"), alt: $("img", c).alt, name: c.dataset.name }));
    let i = 0;
    function render() { const it = items[i]; img.src = it.src; img.alt = it.alt; cap.textContent = it.name; }
    function open(key) {
      const k = items.findIndex(x => x.key === key); if (k < 0) return;
      i = k; render();
      if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
    }
    function close() { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
    function go(d) { i = (i + d + items.length) % items.length; render(); }
    document.addEventListener("click", e => { const b = e.target.closest("[data-lb]"); if (b) { e.preventDefault(); open(b.dataset.lb); } });
    $("#lbX").addEventListener("click", close);
    $("#lbP").addEventListener("click", () => go(-1));
    $("#lbN").addEventListener("click", () => go(1));
    dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
    dlg.addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); if (e.key === "Escape") close(); });
  }, "lightbox");

  /* ================= FAQ ================= */
  safe(function initFaq() {
    $$(".fq button").forEach(b => b.addEventListener("click", () => {
      b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true");
    }));
  }, "faq");

  /* ================= Formulario ================= */
  safe(function initForm() {
    const f = $("#leadForm"); if (!f) return;
    f.addEventListener("submit", e => {
      e.preventDefault();
      const nom = $("#fNombre"), fld = nom.closest(".fld");
      const nombre = nom.value.trim();
      fld.classList.toggle("bad", !nombre);
      if (!nombre) { nom.focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      let des = $("#fDes").value, pago = $("#fPago").value;
      const as = ASESORES[$("#fAs").value] || ASESORES.joel;
      const msg = $("#fMsg").value.trim();
      const parteDes = /^Aún no/.test(des) ? "quiero que me ayuden a elegir un desarrollo" : "me interesa " + des;
      const partePago = /asesoren/i.test(pago) ? "quiero que me asesoren sobre cómo pagar" : "prefiero pagar a " + pago.toLowerCase();
      const texto = `Hola, soy ${nombre}. ${parteDes[0].toUpperCase() + parteDes.slice(1)} y ${partePago}.${msg ? " " + msg : ""}`;
      abrirWhatsApp(texto, as.num);
    });
    $("#fNombre").addEventListener("input", e => e.target.closest(".fld").classList.remove("bad"));
  }, "formulario");

  /* ================= Pins, scroll y efectos ligados al scroll ================= */
  const pinManifest = $(".pin-manifest"), pinExpand = $(".pin-expand"), pinCf = $(".pin-cf");
  const devPin = $("#devPin"), rail = $("#rail");
  const cfEl = pinCf ? $(".cf", pinCf) : null, cards = $$(".cf-card");
  let railW = 0, hOn = false, cfOn = false;

  function setupPins() {
    const desk = window.innerWidth >= 1024 && !reduced;
    hOn = desk && !!devPin;
    if (devPin) {
      devPin.classList.toggle("h-pin", hOn);
      if (hOn) { railW = rail.scrollWidth; devPin.style.height = Math.max(window.innerHeight, railW - window.innerWidth + window.innerHeight) + "px"; }
      else { devPin.style.height = ""; if (rail) rail.style.removeProperty("--tx"); }
    }
    cfOn = desk && !!cfEl;
    if (pinCf) {
      pinCf.classList.toggle("cf-pin", cfOn);
      if (cfEl) cfEl.classList.toggle("cf-on", cfOn);
      if (!cfOn) cards.forEach(c => { c.style.transform = ""; c.style.opacity = ""; c.style.zIndex = ""; });
    }
  }
  safe(setupPins, "pins");
  window.addEventListener("load", () => { safe(setupPins, "pins"); requestAnimationFrame(update); });
  setTimeout(() => { safe(setupPins, "pins"); update(); }, 1200);

  const nav = $(".nav-d"), navLinks = $$(".nav-d a"), navLine = $(".nav-line");
  const spyIds = navLinks.map(a => a.getAttribute("href").slice(1));
  const hdr = $(".site-header"), prog = $("#orbRing"), waF = $("#waFloat");
  const fills = $$("[data-fill]"), steps = $$(".step"), hs = $$(".hs"), proc = $("#proc"), stepsBox = $(".steps");
  const zItems = $$("#zlist li"), zmapEl = $(".zmap");
  let lastY = window.scrollY, spyCur = "", waShown = false;

  function pinP(el) {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
  }

  function update() {
    const vh = window.innerHeight, sy = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const sp = clamp(sy / max);
    root.style.setProperty("--sp", sp.toFixed(4));
    if (prog) prog.style.strokeDashoffset = (1 - sp).toFixed(4);

    // header
    if (hdr) {
      const menuOpen = $("#menu") && $("#menu").classList.contains("open");
      if (sy > vh * 0.9 && sy > lastY + 6 && !menuOpen) hdr.classList.add("hide");
      else if (sy < lastY - 6 || sy < vh * 0.9) hdr.classList.remove("hide");
    }
    lastY = sy;

    // botón flotante
    if (waF) {
      const show = sy > vh * 0.8 && !!WHATSAPP_NUMBER;
      waF.classList.toggle("show", show);
      if (show && !waShown) { waShown = true; setTimeout(() => { waF.classList.add("label"); setTimeout(() => waF.classList.remove("label"), 5000); }, 6000); }
    }

    // manifiesto
    if (pinManifest && words.length) {
      const p = pinP(pinManifest);
      pinManifest.style.setProperty("--p", p.toFixed(3));
      const n = Math.round(clamp(p / 0.85) * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < n));
      keys.forEach(k => k.el.style.setProperty("--k", k.ws.every(w => w.classList.contains("on")) ? 1 : 0));
      const cta = $("#manifestCta"); if (cta) cta.classList.toggle("on", p > 0.9);
    } else if (pinManifest) pinManifest.style.setProperty("--p", pinP(pinManifest).toFixed(3));

    // imagen que se abre
    if (pinExpand && !reduced) {
      const p = pinP(pinExpand);
      const e = easeOutExpo(clamp(p / 0.7)) * 0 + clamp(p / 0.7);
      const eased = e * e * (3 - 2 * e);
      pinExpand.style.setProperty("--e", eased.toFixed(4));
      pinExpand.style.setProperty("--v", clamp((eased - 0.7) / 0.3).toFixed(3));
    }

    // carril horizontal
    if (hOn && devPin) {
      const p = pinP(devPin);
      const tx = -p * Math.max(0, railW - window.innerWidth);
      rail.style.setProperty("--tx", tx.toFixed(1) + "px");
      const bar = $("#devBar"), cnt = $("#devCount");
      if (bar) bar.style.setProperty("--hp", Math.max(0.05, p).toFixed(3));
      if (cnt) { const total = $$(".dcard").length; cnt.textContent = String(clamp(Math.round(p * (total - 1)) + 1, 1, total)).padStart(2, "0") + " / " + String(total).padStart(2, "0"); }
    }

    // cover-flow
    if (cfOn && cards.length) {
      const p = pinP(pinCf);
      const pos = clamp((p - 0.04) / 0.9) * (cards.length - 1);
      let near = 0;
      cards.forEach((c, i) => {
        const d = i - pos, ad = Math.abs(d), s = d < 0 ? -1 : 1;
        const tx = ad < 1 ? d * 55 : s * (55 + (ad - 1) * 32);
        const rot = clamp(-d * 38, -38, 38);
        const tz = -Math.min(ad, 1) * 220 - Math.max(0, ad - 1) * 60;
        const sc = 1 - Math.min(ad, 1) * 0.12;
        const op = ad < 1 ? 1 - ad * 0.5 : Math.max(0.15, 0.5 - (ad - 1) * 0.18);
        c.style.transform = `translateX(${tx.toFixed(1)}%) translateZ(${tz.toFixed(0)}px) rotateY(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        c.style.opacity = op.toFixed(2);
        c.style.zIndex = 100 - Math.round(ad * 10);
        if (ad < Math.abs(near - pos)) near = i;
      });
      const nm = $("#cfName"); if (nm && cards[near]) nm.textContent = cards[near].dataset.name;
    }

    // textos de contorno que se llenan
    fills.forEach(el => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--f", clamp((vh * 0.92 - r.top) / (vh * 0.55)).toFixed(3));
    });

    // proceso: línea y casa
    if (proc && stepsBox) {
      const r = stepsBox.getBoundingClientRect();
      stepsBox.style.setProperty("--lp", clamp((vh * 0.6 - r.top) / r.height).toFixed(3));
      let act = -1;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < vh * 0.62) act = i; });
      const started = proc.getBoundingClientRect().top < vh * 0.7;
      hs.forEach((h, i) => h.classList.toggle("on", started && i <= Math.max(act, 0)));
    }

    // zonas
    if (zItems.length && zmapEl) {
      const target = window.innerWidth >= 1024 ? vh * 0.5 : zmapEl.getBoundingClientRect().bottom + vh * 0.22;
      let best = 0, bd = 1e9;
      zItems.forEach((l, i) => { const r = l.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - target); if (d < bd) { bd = d; best = i; } });
      setZone(best);
    }

    // scrollspy
    let cur = "";
    spyIds.forEach(id => { const s = document.getElementById(id); if (s && s.getBoundingClientRect().top < vh * 0.4) cur = id; });
    if (cur !== spyCur) {
      spyCur = cur;
      navLinks.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur));
      const a = navLinks.find(x => x.classList.contains("on"));
      if (navLine) {
        if (a) { navLine.style.width = a.offsetWidth + "px"; navLine.style.transform = `translateX(${a.offsetLeft}px)`; }
        else navLine.style.width = "0";
      }
    }
  }

  let ticking = false;
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; safe(update, "scroll"); geo(); }); }
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  let rt = 0;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { safe(setupPins, "pins"); onScroll(); }, 120); });
  safe(update, "scroll");
})();
