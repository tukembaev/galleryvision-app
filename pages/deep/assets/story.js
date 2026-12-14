// «Разбор картины на слои»: полный перенос закреплённой сцены с лендинга (шаги, копирайт, шоты, зум-окно).
// Отличия от оригинала: число этапов не фиксировано (6–7), прогресс скролла считается локально (без CDN-библиотеки),
// шоты строятся кодом из базовой картины, а содержание — о том, ЧТО изображено и какие реальные места/объекты за этим стоят.
import { $, $$, esc } from "./ui.js";
import { imageUrl, metImg, IMG_W } from "../../../assets/js/catalog/index.js";
import { layerShots } from "../../../assets/js/core/scene-art.js";

const pad = (n) => String(n).padStart(2, "0");
const ZOOM_MAX_AREA = 0.05; // деталь меньше 5% площади картины считается мелкой и дальней
const MAX_ZOOM = 2.2;

export function storyHTML(P) {
  const L = P.chapters.depicted.layers, N = L.length;
  return `<section class="story" id="analysis" aria-label="Разбор картины" style="--n:${N};--ratio:${P.ratio}">
  <div class="stage">
    <div class="sent"><span>Разбор картины: ${esc(P.artist)}, «${esc(P.title)}»</span><span class="mono" id="state">01 / ${pad(N)} · ${L[0].lb}</span></div>
    <nav class="steps" id="steps" aria-label="Этапы разбора" style="grid-template-columns:repeat(${N},1fr)">${L.map((l, i) => `<button type="button" data-go="${i}"><span class="fill"></span><span class="n mono">${pad(i + 1)}</span><span class="w">${l.w}</span></button>`).join("")}</nav>
    <div class="content">
      <div class="copybox" id="copies">${L.map((l) => `<div class="copy"><h3>${l.h}</h3>${l.p.map((t) => `<p>${t}</p>`).join("")}<div class="real"><b class="mono">Реальная основа</b><span>${l.real}</span></div><div class="chips">${l.c.map((c) => `<span>${c}</span>`).join("")}</div><div class="teaser"><b class="mono">${l.q[0]}</b>${l.q[1]}</div></div>`).join("")}</div>
      <div class="panel" id="panels">
        <button type="button" class="zoom-toggle" id="zoomToggle" aria-pressed="false" aria-label="Увеличить область" title="Увеличить область" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path class="zt-plus" d="M11 8v6M8 11h6"/><path class="zt-minus" d="M8 11h6"/><path d="M16.5 16.5 21 21"/></svg></button>
        ${L.map((l, i) => `<img class="shot" data-region="${l.r.join(" ")}" alt="${i ? "Слой " + i + ": " + esc(l.w) : "Общий вид"}" width="1024">`).join("")}
        <div class="focus-hole" aria-hidden="true"></div>
      </div>
    </div>
  </div></section>`;
}

/* Локальный прогресс скролла секции (замена motion.scroll с offset start start → end end) */
function sectionProgress(node, cb) {
  let queued = false;
  const calc = () => { queued = false; const r = node.getBoundingClientRect(); const range = Math.max(1, node.offsetHeight - innerHeight); cb(Math.min(1, Math.max(0, -r.top / range))); };
  const on = () => { if (!queued) { queued = true; requestAnimationFrame(calc); } };
  addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); calc();
}

export async function initStory(P, { onDone } = {}) {
  const story = $("#analysis"); const L = P.chapters.depicted.layers;
  const steps = $$("#steps button"), copies = $$(".copy", story), shots = $$(".shot", story), N = steps.length;
  const panelEl = $("#panels"), zoomToggle = $("#zoomToggle"), labels = L.map((l) => l.lb);
  let current = -1, done = false;
  // картинки шотов: базовая картина + затемнение с вырезом области слоя
  // шоты строятся из настоящего музейного изображения (P.img): затемнение с вырезом области слоя; без canvas/CORS — само изображение
  const src = P.img ? metImg(P.img, IMG_W.large) : imageUrl(P.pid, IMG_W.large);
  shots.forEach((sh) => { sh.src = src; });
  layerShots(src, L.map((l) => l.r)).then((urls) => urls.forEach((u, i) => { if (u) shots[i].src = u; })).catch(() => {});

  const isZoomable = (shot) => { if (shot.dataset.zoom === "off") return false; const [, , w, h] = shot.dataset.region.split(" ").map(Number); return w * h <= ZOOM_MAX_AREA; };
  function focusVars(shot) {
    const [x, y, w, h] = shot.dataset.region.split(" ").map(Number);
    const z = Math.max(1, Math.min(MAX_ZOOM, 0.72 / Math.max(w, h)));
    const cx = Math.min(Math.max(x + w / 2, 0.5 / z), 1 - 0.5 / z), cy = Math.min(Math.max(y + h / 2, 0.5 / z), 1 - 0.5 / z);
    const pct = (v) => (v * 100).toFixed(3) + "%";
    const s = panelEl.style;
    s.setProperty("--z", z.toFixed(3)); s.setProperty("--tx", pct(z * (0.5 - cx))); s.setProperty("--ty", pct(z * (0.5 - cy)));
    s.setProperty("--hx", pct(0.5 + z * (x - cx))); s.setProperty("--hy", pct(0.5 + z * (y - cy))); s.setProperty("--hw", pct(z * w)); s.setProperty("--hh", pct(z * h));
  }
  function syncFocus(on) {
    const shot = shots[Math.max(0, current)];
    zoomToggle.hidden = !isZoomable(shot);
    const active = on && !zoomToggle.hidden;
    if (active) focusVars(shot);
    panelEl.classList.toggle("is-focus", active);
    zoomToggle.setAttribute("aria-pressed", String(active));
  }
  zoomToggle.addEventListener("click", () => syncFocus(!panelEl.classList.contains("is-focus")));

  sectionProgress(story, (p) => {
    const f = Math.min(N - 1e-6, Math.max(0, p * N)), i = Math.floor(f);
    steps.forEach((s, k) => { s.style.setProperty("--p", k < i ? 1 : k === i ? (f - i).toFixed(3) : 0); s.classList.toggle("done", k < i); s.classList.toggle("on", k === i); });
    if (i !== current) {
      current = i; syncFocus(false);
      copies.forEach((c, k) => c.classList.toggle("on", k === i)); shots.forEach((c, k) => c.classList.toggle("on", k === i));
      $("#state").textContent = pad(i + 1) + " / " + pad(N) + " · " + labels[i]; story.dataset.stage = i;
      if (i === N - 1 && !done) { done = true; onDone && onDone(); }
    }
  });
  steps.forEach((s, k) => s.addEventListener("click", () => {
    const top = story.getBoundingClientRect().top + scrollY, range = story.offsetHeight - innerHeight;
    scrollTo({ top: top + (range * (k + 0.5)) / N, behavior: "smooth" });
  }));
}
