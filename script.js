{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;

/* ---------- Preloader ---------- */
const loader = $("#loader"), bar = $("#loaderBar"), pct = $("#loaderPct");
document.body.classList.add("loading");
let p = 0, loaded = false;
addEventListener("load", () => (loaded = true));
setTimeout(() => (loaded = true), 2500); // never block longer than this
const tick = setInterval(() => {
  p = Math.min(loaded ? p + 9 : p + Math.random() * 6, loaded ? 100 : 90);
  bar.style.width = p + "%"; pct.textContent = Math.round(p);
  if (p >= 100) { clearInterval(tick); setTimeout(finishLoad, 200); }
}, reduce ? 1 : 40);
function finishLoad() {
  loader.classList.add("done");
  document.body.classList.remove("loading");
  splitIn();
}

/* ---------- Split-letter hero title ---------- */
const h1 = $(".split");
h1.innerHTML = [...h1.textContent].map((c, i) =>
  c === " " ? '<span class="sp"> </span>' : `<span class="ch" aria-hidden="true" style="transition-delay:${i * 45}ms">${c}</span>`
).join("");
function splitIn() { h1.classList.add("in"); }

/* ---------- Typewriter ---------- */
const typed = $("#typed");
const words = typed.dataset.words.split("|");
if (!reduce) {
  let w = 0, c = words[0].length, del = true;
  const type = () => {
    const word = words[w];
    c += del ? -1 : 1;
    typed.textContent = word.slice(0, c);
    let wait = del ? 35 : 70;
    if (!del && c === word.length) { del = true; wait = 2200; }
    else if (del && c === 0) { del = false; w = (w + 1) % words.length; wait = 350; }
    setTimeout(type, wait);
  };
  setTimeout(type, 3200);
}

/* ---------- Nav: scrolled, hide on scroll down, active pill ---------- */
const nav = $("#nav"), progress = $("#progress"), fab = $("#fabTop"), fabCircle = $("#fabCircle");
let lastY = scrollY;
const onScroll = () => {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  const r = max > 0 ? y / max : 0;
  nav.classList.toggle("scrolled", y > 20);
  nav.classList.toggle("hide", y > lastY && y > 400 && !links.classList.contains("open"));
  lastY = y;
  progress.style.transform = `scaleX(${r})`;
  fab.classList.toggle("show", y > 600);
  fabCircle.style.strokeDashoffset = 144.5 * (1 - r);
  drawTimeline();
};
addEventListener("scroll", onScroll, { passive: true });

const toggle = $("#navToggle"), links = $("#navLinks"), pill = $("#navPill");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
$$("a", links).forEach(a => a.addEventListener("click", () => {
  links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false");
}));

const navAnchors = $$("a:not(.nav-cta)", links);
function movePill(a) {
  if (!a) { pill.style.opacity = 0; return; }
  pill.style.opacity = 1;
  pill.style.width = a.offsetWidth + "px";
  pill.style.transform = `translateX(${a.offsetLeft}px)`;
}
const sectionIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const a = navAnchors.find(x => x.getAttribute("href") === "#" + e.target.id);
  navAnchors.forEach(x => x.classList.toggle("active", x === a));
  movePill(a);
}), { rootMargin: "-45% 0px -50% 0px" });
$$("main section[id]").forEach(s => sectionIO.observe(s));
addEventListener("resize", () => movePill($("a.active", links)));

/* ---------- Custom cursor ---------- */
if (fine && !reduce) {
  document.body.classList.add("has-cursor");
  const dot = $("#cursorDot"), ring = $("#cursorRing");
  let mx = -100, my = -100, rx = mx, ry = my;
  addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; });
  addEventListener("pointerdown", () => ring.classList.add("down"));
  addEventListener("pointerup", () => ring.classList.remove("down"));
  document.addEventListener("pointerover", e => ring.classList.toggle("hover", !!e.target.closest("a,button,.filter,.tilt,input")));
  const follow = () => { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(follow); };
  follow();
}

/* ---------- Hero neural-network canvas ---------- */
const cv = $("#heroCanvas"), ctx = cv.getContext("2d");
let W, H, nodes = [], mouse = { x: -999, y: -999 }, heroVisible = true;
function sizeCanvas() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.round(Math.min(90, W * H / 16000));
  nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.6 + .6 }));
}
const heroCanvasRO = new ResizeObserver(sizeCanvas); heroCanvasRO.observe(cv);
$(".hero").addEventListener("pointermove", e => { const b = cv.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
$(".hero").addEventListener("pointerleave", () => (mouse.x = mouse.y = -999));
const heroIO = new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)); heroIO.observe(cv);
function frame() {
  if (heroVisible && W) {
    ctx.clearRect(0, 0, W, H);
    for (const a of nodes) {
      a.x += a.vx; a.y += a.vy;
      if (a.x < 0 || a.x > W) a.vx *= -1;
      if (a.y < 0 || a.y > H) a.vy *= -1;
      const dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 140) { a.x += dx / d * 1.2; a.y += dy / d * 1.2; }
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) { ctx.strokeStyle = `rgba(255,122,69,${(1 - d / 130) * .35})`; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 200) { ctx.strokeStyle = `rgba(255,179,107,${(1 - md / 200) * .5})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      ctx.fillStyle = md < 200 ? "#ffb36b" : "rgba(255,122,69,.8)";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill();
    }
  }
  requestAnimationFrame(frame);
}
if (!reduce) frame();

/* ---------- Portrait parallax tilt ---------- */
const portrait = $("#portrait");
if (fine && !reduce) {
  $(".hero").addEventListener("pointermove", e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    portrait.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
  });
}

/* ---------- Reveal on scroll, staggered per group ---------- */
const gridSel = ".write-grid,.awards,.project-grid,.skill-groups,.cert-grid,.community-grid,.hero-stats";
$$(".about-text").forEach(el => el.classList.add("from-left"));
$$(".fact-card").forEach(el => el.classList.add("from-right"));
$$(".award-card,.cert,.comm").forEach(el => el.classList.add("reveal", "zoom"));
$$(".project").forEach(el => el.classList.add("reveal"));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target;
  el.classList.add("in");
  if (el.classList.contains("section-tag")) scramble(el);
  io.unobserve(el);
}), { threshold: .12, rootMargin: "0px 0px -40px 0px" });
$$(".reveal").forEach(el => {
  const grid = el.parentElement.closest(gridSel);
  const idx = grid ? [...el.parentElement.children].indexOf(el) : 0;
  el.style.transitionDelay = `${Math.min(idx, 6) * 90}ms`;
  io.observe(el);
});

/* ---------- Text scramble for section tags ---------- */
const glyphs = "!<>-_\\/[]{}=+*^?#01";
function scramble(el) {
  if (reduce) return;
  const final = el.textContent; let f = 0;
  const run = () => {
    el.textContent = [...final].map((ch, i) => i < f / 2 || ch === " " ? ch : glyphs[Math.random() * glyphs.length | 0]).join("");
    if (f++ < final.length * 2) requestAnimationFrame(run); else el.textContent = final;
  };
  run();
}

/* ---------- Count-up numbers ---------- */
$$(".hero-stats strong.mono, .metrics strong").forEach(el => {
  const m = el.textContent.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
  if (!m) return;
  el.dataset.count = m[2]; el.dataset.pre = m[1]; el.dataset.suf = m[3];
  if (!reduce) el.textContent = m[1] + (0).toFixed((m[2].split(".")[1] || "").length) + m[3];
});
const countIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); countIO.unobserve(e.target); } }), { threshold: .6 });
$$("[data-count]").forEach(el => countIO.observe(el));
function countUp(el) {
  if (el.dataset.done) return; el.dataset.done = 1;
  const raw = el.dataset.count, comma = raw.includes(","), target = parseFloat(raw.replace(/,/g, ""));
  const dec = (raw.split(".")[1] || "").length, dur = 1600, t0 = performance.now();
  const fmt = v => { let s = v.toFixed(dec); if (comma) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: dec }); return el.dataset.pre + s + el.dataset.suf; };
  if (reduce) { el.textContent = fmt(target); return; }
  const step = now => {
    const k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 4);
    el.textContent = fmt(target * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Spotlight + 3D tilt cards ---------- */
$$(".project,.cert,.comm,.write-card,.skill-group,.award-card,.fact-card").forEach(card => {
  card.classList.add("tilt");
  card.addEventListener("pointermove", e => {
    const b = card.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    card.style.setProperty("--mx", x + "px"); card.style.setProperty("--my", y + "px");
    if (fine && !reduce && !card.classList.contains("fact-card")) {
      const rx = (y / b.height - .5) * -6, ry = (x / b.width - .5) * 6;
      card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    }
  });
  card.addEventListener("pointerleave", () => (card.style.transform = ""));
});

/* ---------- Magnetic buttons + ripple ---------- */
$$(".btn,.icon-link,.nav-cta,.fab-top,.copy-btn").forEach(b => {
  b.classList.add("magnetic");
  if (fine && !reduce) {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    b.addEventListener("pointerleave", () => (b.style.transform = ""));
  }
});
$$(".btn,.filter,.copy-btn").forEach(b => b.addEventListener("click", e => {
  const r = b.getBoundingClientRect(), s = document.createElement("span"), d = Math.max(r.width, r.height);
  s.className = "ripple"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(s); setTimeout(() => s.remove(), 650);
}));

/* ---------- Project filter with FLIP animation ---------- */
const filterBtns = $$(".filter"), projects = $$(".project");
filterBtns.forEach(btn => btn.addEventListener("click", () => {
  const f = btn.dataset.filter;
  filterBtns.forEach(b => { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", b === btn); });
  const first = new Map(projects.map(p => [p, p.getBoundingClientRect()]));
  projects.forEach(p => {
    const show = f === "all" || p.dataset.cat.split(" ").includes(f);
    p.classList.toggle("is-hidden", !show);
    p.style.transform = ""; p.classList.add("in");
  });
  if (reduce) return;
  projects.forEach(p => {
    if (p.classList.contains("is-hidden")) return;
    const a = first.get(p), b = p.getBoundingClientRect();
    const wasHidden = a.width === 0;
    p.animate(wasHidden
      ? [{ opacity: 0, transform: "scale(.92) translateY(16px)" }, { opacity: 1, transform: "none" }]
      : [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: "none" }],
      { duration: 550, easing: "cubic-bezier(.22,1,.36,1)" });
  });
}));

/* ---------- Publications timeline draw ---------- */
const pubs = $("#pubs");
function drawTimeline() {
  const b = pubs.getBoundingClientRect();
  const k = Math.max(0, Math.min(1, (innerHeight * .75 - b.top) / b.height));
  pubs.style.setProperty("--draw", k);
}

/* ---------- Toast + copy email ---------- */
const toast = $("#toast"); let toastT;
function showToast(msg) { toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("show"), 2200); }
const copyBtn = $("#copyEmail");
async function copyEmail() {
  try { await navigator.clipboard.writeText(copyBtn.dataset.email); copyBtn.textContent = "Copied ✓"; showToast("Email copied to clipboard"); }
  catch {
    const range = document.createRange(); range.selectNodeContents($(".email-link"));
    getSelection().removeAllRanges(); getSelection().addRange(range);
    copyBtn.textContent = "Ctrl+C"; showToast("Email selected, press Ctrl+C");
  }
  setTimeout(() => (copyBtn.textContent = "Copy"), 1800);
}
copyBtn.addEventListener("click", copyEmail);

/* ---------- Command palette ---------- */
const palette = $("#palette"), pIn = $("#paletteInput"), pList = $("#paletteList");
const actions = [
  ...$$("main section[id]").map(s => ({ label: s.id === "hero" ? "Home" : ($(".section-tag", s)?.textContent.split("/")[1] || s.id).trim(), hint: "Section", run: () => s.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }) })),
  { label: "Copy email address", hint: "Action", run: copyEmail },
  { label: "Download CV", hint: "File", run: () => $(".hero-actions a[href$='.pdf']").click() },
  { label: "Open GitHub", hint: "Link", run: () => $(".icon-link[aria-label=GitHub]").click() },
  { label: "Open LinkedIn", hint: "Link", run: () => $(".icon-link[aria-label=LinkedIn]").click() },
];
let sel = 0, shown = actions;
function renderPalette() {
  const q = pIn.value.toLowerCase().trim();
  shown = actions.filter(a => a.label.toLowerCase().includes(q));
  sel = Math.min(sel, Math.max(shown.length - 1, 0));
  pList.innerHTML = shown.map((a, i) => `<li role="option" data-i="${i}" class="${i === sel ? "sel" : ""}" aria-selected="${i === sel}"><b>${a.label.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</b><small>${a.hint}</small></li>`).join("") || '<li>No matches</li>';
}
function openPalette() { palette.hidden = false; pIn.value = ""; sel = 0; renderPalette(); pIn.focus(); }
function closePalette() { palette.hidden = true; }
function runSel(i) { const a = shown[i]; if (!a) return; closePalette(); a.run(); }
$("#openPalette").addEventListener("click", openPalette);
palette.addEventListener("click", e => { if (e.target === palette) closePalette(); const li = e.target.closest("li[data-i]"); if (li) runSel(+li.dataset.i); });
pIn.addEventListener("input", () => { sel = 0; renderPalette(); });
addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); return; }
  if (palette.hidden) return;
  if (e.key === "Escape") closePalette();
  else if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % shown.length; renderPalette(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + shown.length) % shown.length; renderPalette(); }
  else if (e.key === "Enter") { e.preventDefault(); runSel(sel); }
});

/* ---------- CV link inside an embedded viewer: open instead of download ---------- */
// On GitHub Pages the normal download link works. Inside the Claude viewer, save through its downloads helper.
if (window.claude?.use) {
  window.claude.use("downloads").then(dl => {
    if (!dl) return;
    $$("a[href$='.pdf']").forEach(a => a.addEventListener("click", async e => {
      e.preventDefault();
      try {
        const data = await (await fetch(a.getAttribute("href"))).blob();
        await dl.save({ filename: "Faran-Saeed-CV.pdf", data });
        showToast("CV saved");
      } catch { showToast("Download cancelled"); }
    }));
  }).catch(() => {});
}

/* ---------- Footer year ---------- */
$("#year").textContent = new Date().getFullYear();

onScroll();
}
