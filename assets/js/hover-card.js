// Hover card — быстрый бриф картины при наведении. Общий переиспользуемый модуль Heart Gallery (vanilla JS, без зависимостей).
//
// Подключение на странице:
//   <link rel="stylesheet" href="../../assets/css/hover-card.css">
//   import { attachHoverCard } from "../../assets/js/hover-card.js";
//   const detach = attachHoverCard(rootEl, {
//     selector: "[data-hc]",          // элементы внутри rootEl, на которых показывать карточку (делегирование: элементы можно перерисовывать)
//     getPainting: (el) => ({          // данные картины для элемента или null (тогда карточка не показывается)
//       img: "url",                    // обязательно
//       title: "Название", artist: "Автор", year: "1889",
//       movement: "Постимпрессионизм", movementColor: "#…",   // направление / стиль (цвет — необязательно)
//       rarity: { label: "Легендарная", color: "#…" },         // или null
//       owned: true | false | 2,       // есть ли у пользователя (число — сколько копий); undefined — строку не показывать
//       font: { fam, w, upper },       // необязательно: шрифт названия по направлению — titleFontOf(c) из assets/js/cards.js
//       extra: "+7 очков стиля",       // необязательно: одна короткая строка
//     }),
//     delay: 250,                      // мс до показа (по умолчанию 250); между соседними картинами — быстрее (80 мс)
//   });
//   detach();                          // снять обработчики; DOM-узел удаляется, когда отписаны все корни
//
// Поведение: один DOM-узел на страницу (div.hc в body), pointer-events: none, aria-hidden (дублирует подписи — у самих
// элементов должны быть aria-label). Работает только при matchMedia("(hover: hover) and (pointer: fine)"), на тач-устройствах
// ничего не делает. Прячется при уходе курсора, нажатии, прокрутке, клавише, скрытии вкладки. Позиция: справа от элемента,
// иначе слева, иначе снизу / сверху; прижимается к краям окна. Анимации — только opacity / transform; reduce-motion — без них.

import { metImg, IMG_W } from "./catalog/museum-lib.js";
const MQ = matchMedia("(hover: hover) and (pointer: fine)");
const GAP = 12, EDGE = 8, QUICK = 80;
let node = null, refs = 0, timer = 0, cur = null, onAt = 0;

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const CHECK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function ensureNode() {
  if (node) return node;
  node = document.createElement("div");
  node.className = "hc"; node.setAttribute("aria-hidden", "true");
  node.innerHTML = '<div class="hc-in"><div class="hc-art"><img alt="" decoding="async"></div><div class="hc-b"><p class="hc-r"></p><h4 class="hc-t"></h4><p class="hc-a"></p><p class="hc-m"></p><p class="hc-x"></p><p class="hc-own"></p></div></div>';
  const img = node.querySelector("img");
  const ld = () => img.classList.add("ld");
  img.addEventListener("load", ld); img.addEventListener("error", ld);
  document.body.appendChild(node);
  return node;
}
function fill(d) {
  const q = (s) => node.querySelector(s);
  const img = q("img");
  const src = d.img ? metImg(d.img, IMG_W.hover) : "";
  if (img.getAttribute("src") !== src) { img.classList.remove("ld"); img.src = src; if (img.complete && img.naturalWidth) img.classList.add("ld"); }
  const r = q(".hc-r"), rar = d.rarity && typeof d.rarity === "object" ? d.rarity : d.rarity ? { label: d.rarity } : null;
  r.hidden = !rar; if (rar) { r.style.setProperty("--hc-rc", rar.color || "#8a7a66"); r.innerHTML = "<i></i>" + esc(rar.label); }
  node.style.setProperty("--hc-rc", (rar && rar.color) || "#8a7a66");
  const t = q(".hc-t"), f = d.font;
  t.textContent = f && f.upper ? String(d.title || "").toUpperCase() : d.title || "";
  t.style.fontFamily = f ? "'" + f.fam + "', var(--font-display, Georgia, serif)" : "";
  t.style.fontWeight = f ? String(f.w || 400) : "";
  t.classList.toggle("hc-tf", !!f);
  q(".hc-a").textContent = [d.artist, d.year].filter(Boolean).join(" · ");
  const m = q(".hc-m"); m.hidden = !d.movement; m.innerHTML = d.movement ? '<i style="background:' + esc(d.movementColor || "currentColor") + '"></i>' + esc(d.movement) : "";
  const x = q(".hc-x"); x.hidden = !d.extra; x.textContent = d.extra || "";
  const o = q(".hc-own"); o.hidden = d.owned === undefined || d.owned === null;
  if (!o.hidden) { const n = typeof d.owned === "number" ? d.owned : d.owned ? 1 : 0; o.classList.toggle("yes", n > 0); o.innerHTML = n > 0 ? CHECK + "В коллекции" + (n > 1 ? " · ×" + n : "") : "Ещё нет в коллекции"; }
}
function place(el) {
  const r = el.getBoundingClientRect(), W = node.offsetWidth, H = node.offsetHeight, vw = innerWidth, vh = innerHeight;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let x, y;
  if (r.right + GAP + W <= vw - EDGE) { x = r.right + GAP; y = r.top + r.height / 2 - H / 2; }
  else if (r.left - GAP - W >= EDGE) { x = r.left - GAP - W; y = r.top + r.height / 2 - H / 2; }
  else { x = r.left + r.width / 2 - W / 2; y = r.bottom + GAP + H <= vh - EDGE ? r.bottom + GAP : r.top - GAP - H; }
  x = clamp(x, EDGE, Math.max(EDGE, vw - W - EDGE)); y = clamp(y, EDGE, Math.max(EDGE, vh - H - EDGE));
  node.style.transform = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
}
function show(el, getPainting) {
  timer = 0;
  if (cur !== el || !el.isConnected || document.hidden) return;
  let d = null; try { d = getPainting(el); } catch (e) { d = null; }
  if (!d || !d.img) { hide(); return; }
  ensureNode();
  const was = node.classList.contains("on");
  node.classList.toggle("mv", was); // между соседними картинами — плавный переезд, первый показ — сразу на месте
  fill(d); place(el);
  node.classList.add("on"); onAt = performance.now();
}
function hide() {
  clearTimeout(timer); timer = 0; cur = null;
  if (node) node.classList.remove("on", "mv");
}
const onGlobal = () => { if (cur || (node && node.classList.contains("on"))) hide(); };
const GLOBAL = [["pointerdown", true], ["wheel", true], ["scroll", true], ["keydown", true], ["blur", false], ["resize", false]];
function listen(on) {
  const f = on ? addEventListener : removeEventListener;
  for (const [ev, cap] of GLOBAL) f.call(window, ev, onGlobal, { capture: cap, passive: true });
  (on ? document.addEventListener : document.removeEventListener).call(document, "visibilitychange", onGlobal);
}

/** Подключить hover card к корню rootEl. Возвращает функцию отписки. */
export function attachHoverCard(root, { selector = "[data-hc]", getPainting, delay = 250 } = {}) {
  if (!root || typeof getPainting !== "function") return () => {};
  const over = (e) => {
    if (!MQ.matches || e.pointerType === "touch") return;
    const el = e.target.closest(selector);
    if (!el || !root.contains(el) || el === cur) return;
    clearTimeout(timer); cur = el;
    const quick = node && node.classList.contains("on");
    timer = setTimeout(() => show(el, getPainting), quick ? QUICK : delay);
  };
  const out = (e) => {
    if (!cur) return;
    const to = e.relatedTarget;
    if (to && cur.contains(to)) return;
    const next = to && to.closest ? to.closest(selector) : null;
    if (next && root.contains(next)) return; // pointerover соседа сам переключит карточку
    hide();
  };
  root.addEventListener("pointerover", over);
  root.addEventListener("pointerout", out);
  if (refs++ === 0) listen(true);
  let alive = true;
  return function detach() {
    if (!alive) return; alive = false;
    root.removeEventListener("pointerover", over);
    root.removeEventListener("pointerout", out);
    if (cur && root.contains(cur)) hide();
    if (--refs === 0) { listen(false); hide(); if (node) { node.remove(); node = null; } }
  };
}
export const hideHoverCard = hide;
