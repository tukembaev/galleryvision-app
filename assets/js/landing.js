// Heart Gallery — одностраничный лендинг. Библиотека: motion (vanilla-сборка Framer Motion) через CDN.
import { scroll } from "https://cdn.jsdelivr.net/npm/motion@11.18.2/+esm";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* 1) Верхняя полоска прогресса: пружина (stiffness 140, damping 30, mass 0.4), как на heypcb.ai */
const bar = $("#progress");
let target = 0, x = 0, v = 0, last = performance.now();
scroll(p => { target = p; });
(function tick(now) {
  const dt = Math.min(0.032, (now - last) / 1000); last = now;
  const k = 140, c = 30, m = 0.4;
  v += ((-k * (x - target) - c * v) / m) * dt;
  x += v * dt;
  bar.style.transform = "scaleX(" + Math.max(0, Math.min(1, x)) + ")";
  requestAnimationFrame(tick);
})(last);

/* 2) Закреплённая сцена «Разбор картины»: 4 этапа */
const story = $("#story") || $("#analysis");
const steps = $$("#steps button"), copies = $$(".copy"), shots = $$(".shot");
const N = steps.length;
if (!story || !N) console.warn("[heart-gallery] scroll scene elements not found");
const labels = ["ОБЩИЙ ВИД", "НЕБО И ФУДЗИ", "ЛОДКИ И ЛЮДИ", "ВОЛНА И ПЕНА"];
let current = -1;

/* 2b) Зум только для мелких дальних деталей. Иконка-переключатель в правом верхнем углу картины */
const panelEl = $("#panels");
const zoomToggle = $("#zoomToggle");
const ZOOM_MAX_AREA = 0.05; // деталь меньше 5% площади картины считается мелкой и дальней
const MAX_ZOOM = 2.2;
// зум доступен, если деталь мелкая; data-zoom="off" отключает его вручную
function isZoomable(shot) {
  if (shot.dataset.zoom === "off") return false;
  const [, , w, h] = shot.dataset.region.split(" ").map(Number);
  return w * h <= ZOOM_MAX_AREA;
}
function focusVars(shot) {
  const [x, y, w, h] = shot.dataset.region.split(" ").map(Number);
  const z = Math.max(1, Math.min(MAX_ZOOM, 0.72 / Math.max(w, h)));
  // центр окна зажимаем в границах картинки, чтобы не показывать пустоту по краям
  const cx = Math.min(Math.max(x + w / 2, 0.5 / z), 1 - 0.5 / z);
  const cy = Math.min(Math.max(y + h / 2, 0.5 / z), 1 - 0.5 / z);
  const pct = v => (v * 100).toFixed(3) + "%";
  panelEl.style.setProperty("--z", z.toFixed(3));
  panelEl.style.setProperty("--tx", pct(z * (0.5 - cx)));
  panelEl.style.setProperty("--ty", pct(z * (0.5 - cy)));
  panelEl.style.setProperty("--hx", pct(0.5 + z * (x - cx)));
  panelEl.style.setProperty("--hy", pct(0.5 + z * (y - cy)));
  panelEl.style.setProperty("--hw", pct(z * w));
  panelEl.style.setProperty("--hh", pct(z * h));
}
// вызывается при смене шага (on=false) и при нажатии на иконку
function syncFocus(on) {
  const shot = shots[Math.max(0, current)];
  zoomToggle.hidden = !isZoomable(shot);
  const active = on && !zoomToggle.hidden;
  if (active) focusVars(shot);
  panelEl.classList.toggle("is-focus", active);
  zoomToggle.setAttribute("aria-pressed", String(active));
}
zoomToggle.addEventListener("click", () => syncFocus(!panelEl.classList.contains("is-focus")));
scroll(p => {
  const f = Math.min(N - 1e-6, Math.max(0, p * N));
  const i = Math.floor(f);
  steps.forEach((s, k) => {
    s.style.setProperty("--p", k < i ? 1 : k === i ? (f - i).toFixed(3) : 0);
    s.classList.toggle("done", k < i); s.classList.toggle("on", k === i);
  });
  if (i !== current) {
    current = i;
    syncFocus(false);
    copies.forEach((c, k) => c.classList.toggle("on", k === i));
    shots.forEach((c, k) => c.classList.toggle("on", k === i));
    $("#state").textContent = "0" + (i + 1) + " / 0" + N + " · " + labels[i];
    story.dataset.stage = i;
  }
}, { target: story, offset: ["start start", "end end"] });

// клик по шагу прокручивает к нужному этапу
steps.forEach((s, k) => s.addEventListener("click", () => {
  const top = story.getBoundingClientRect().top + scrollY;
  const range = story.offsetHeight - innerHeight;
  scrollTo({ top: top + range * (k + 0.5) / N, behavior: "smooth" });
}));

/* 3) Лёгкий parallax фигуры в hero */
const fig = $("#figure");
const hero = $(".hero");
if (fig && hero) {
  scroll(p => { fig.style.transform = "translateY(" + (-p * 120).toFixed(1) + "px)"; },
    { target: hero, offset: ["start start", "end start"] });
}

/* 4) Появление блоков при скролле */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
$$(".card, .path, .block h2, .block .sub, .cta > *, .coin, .spine, .entry, .beat").forEach(el => { el.classList.add("rv"); io.observe(el); });

/* 5) Halftone-сердце из точек, реагирует на курсор */
const cv = $("#halftone");
if (cv) {
const g = cv.getContext("2d");
let mx = null, my = null, W, H;
const dpr = () => devicePixelRatio || 1;
function size() { const r = cv.getBoundingClientRect(); W = cv.width = r.width * dpr(); H = cv.height = r.height * dpr(); }
size(); addEventListener("resize", size);
cv.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) * dpr(); my = (e.clientY - r.top) * dpr(); });
cv.addEventListener("pointerleave", () => { mx = my = null; });
(function draw(t) {
  g.clearRect(0, 0, W, H); g.fillStyle = "#09090b";
  const step = 8 * dpr();
  for (let y = step / 2; y < H; y += step) for (let xx = step / 2; xx < W; xx += step) {
    // неявная функция сердца: (x²+y²-1)³ - x²y³ <= 0
    const nx = (xx - W / 2) / (W * 0.30), ny = -(y - H * 0.5) / (H * 0.34);
    const a = nx * nx + ny * ny - 1, f = a * a * a - nx * nx * ny * ny * ny;
    if (f > 0) continue;
    const depth = Math.min(1, -f * 2.2);
    let r = (0.25 + 0.75 * depth) * step * 0.5 * (0.8 + 0.2 * Math.sin(t / 650 + nx * 4 + ny * 3));
    if (mx != null) { const d = Math.hypot(xx - mx, y - my); r *= 1 + Math.max(0, 1 - d / (90 * dpr())) * 0.8; }
    g.beginPath(); g.arc(xx, y, Math.max(0.3, r), 0, 6.283); g.fill();
  }
  requestAnimationFrame(draw);
})(0);
}
