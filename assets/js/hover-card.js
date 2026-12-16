// Hover card — большая картина при наведении, без текста (название и автор уже есть на самой карточке).
// Общий переиспользуемый модуль Heart Gallery (vanilla JS, без зависимостей).
//
// Подключение на странице:
//   <link rel="stylesheet" href="../../assets/css/hover-card.css">
//   import { attachHoverCard } from "../../assets/js/hover-card.js";
//   const detach = attachHoverCard(rootEl, {
//     selector: "[data-hc]",          // элементы внутри rootEl, на которых показывать картину (делегирование: элементы можно перерисовывать)
//     getPainting: (el) => ({          // данные картины для элемента или null (тогда ничего не показывается)
//       img: "url",                    // обязательно (путь/URL Met или любой адрес)
//       rarity: { label, color },      // необязательно: цвет тонкой рамки редкости
//       // остальные поля (title, artist, year, movement, owned, font, extra…) принимаются для совместимости и не показываются
//     }),
//     delay: 250,                      // мс до показа (по умолчанию 250); между соседними картинами — быстрее (80 мс)
//   });
//   detach();                          // снять обработчики; DOM-узел удаляется, когда отписаны все корни
//
// Поведение: один DOM-узел на страницу (div.hc в body), pointer-events: none, aria-hidden. Работает только при
// matchMedia("(hover: hover) and (pointer: fine)"), на тач-устройствах ничего не делает. Сразу показывает уже загруженную
// миниатюру (берёт <img> самого элемента, если он есть), поверх плавно подгружается крупная версия (wsrv, IMG_W.large).
// Размер подгоняется под пропорции картины и экран; позиция — сбоку от элемента (где больше места), прижимается к краям окна.
// Прячется при уходе курсора, нажатии, прокрутке, клавише, скрытии вкладки. Анимации — только opacity / transform.

import { metImg, IMG_W } from "./catalog/museum-lib.js";
const MQ = matchMedia("(hover: hover) and (pointer: fine)");
const GAP = 14, EDGE = 10, QUICK = 80, MAXW = 760, MAXH = 920, MINSIDE = 0.55;
let node = null, lo = null, hi = null, refs = 0, timer = 0, cur = null, ratio = 0.8, curEl = null;

function ensureNode() {
  if (node) return node;
  node = document.createElement("div");
  node.className = "hc"; node.setAttribute("aria-hidden", "true");
  node.innerHTML = '<div class="hc-in"><div class="hc-art"><img class="hc-lo" alt="" decoding="async"><img class="hc-hi" alt="" decoding="async"></div></div>';
  lo = node.querySelector(".hc-lo"); hi = node.querySelector(".hc-hi");
  hi.addEventListener("load", () => { if (hi.getAttribute("src")) hi.classList.add("ld"); });
  lo.addEventListener("load", () => { if (lo.naturalWidth && lo.naturalHeight && !hi.classList.contains("ld")) { const r = lo.naturalWidth / lo.naturalHeight; if (Math.abs(r - ratio) > 0.01) { ratio = r; if (curEl && node.classList.contains("on")) layout(curEl); } } if (node.classList.contains("wait")) reveal(); });
  document.body.appendChild(node);
  return node;
}
// размер под пропорции картины и доступное место, позиция сбоку от элемента
function layout(el) {
  const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
  const spR = vw - r.right - GAP - EDGE, spL = r.left - GAP - EDGE;
  const side = spR >= spL ? "r" : "l", sp = Math.max(spR, spL);
  const capW = Math.min(MAXW, vw - EDGE * 2), capH = Math.min(MAXH, vh - EDGE * 2);
  const useSide = sp >= capW * MINSIDE || sp >= Math.min(capH * ratio, capW);
  const availW = useSide ? Math.min(capW, sp) : capW;
  let w = Math.min(availW, capH * ratio), h = w / ratio;
  w = Math.round(w); h = Math.round(h);
  let x, y = r.top + r.height / 2 - h / 2;
  if (useSide) x = side === "r" ? r.right + GAP : r.left - GAP - w;
  else x = r.left + r.width / 2 - w / 2; // места сбоку мало: поверх, по центру элемента
  x = Math.max(EDGE, Math.min(vw - w - EDGE, x)); y = Math.max(EDGE, Math.min(vh - h - EDGE, y));
  node.style.width = w + "px"; node.style.height = h + "px";
  node.style.transform = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
}
function reveal() {
  if (!node) return;
  node.classList.remove("wait");
  if (curEl) layout(curEl);
  node.classList.add("on");
}
function fill(d, el) {
  const big = d.img ? metImg(d.img, IMG_W.large) : "";
  const small = d.img ? metImg(d.img, IMG_W.hover) : "";
  // уже загруженная картинка самого элемента — мгновенная миниатюра
  const own = el.tagName === "IMG" ? el : el.querySelector && el.querySelector("img");
  const ownOk = own && own.complete && own.naturalWidth && own.currentSrc ? own : null;
  const loSrc = ownOk ? ownOk.currentSrc : small;
  const rar = d.rarity && typeof d.rarity === "object" ? d.rarity : null;
  node.style.setProperty("--hc-rc", (rar && rar.color) || "#8a7a66");
  node.dataset.r = (rar && rar.key) || "";
  node.dataset.glow = rar && rar.color ? "1" : "";
  const known = ownOk ? ownOk.naturalWidth / ownOk.naturalHeight : 0;
  if (lo.getAttribute("src") !== loSrc) lo.src = loSrc;
  const loKnown = lo.complete && lo.naturalWidth ? lo.naturalWidth / lo.naturalHeight : 0;
  ratio = known || loKnown || 0.8;
  const hiSrc = big && big !== loSrc ? big : "";
  if ((hi.getAttribute("src") || "") !== hiSrc) { hi.classList.remove("ld"); if (hiSrc) hi.src = hiSrc; else hi.removeAttribute("src"); if (hiSrc && hi.complete && hi.naturalWidth) hi.classList.add("ld"); }
  else if (hiSrc && hi.complete && hi.naturalWidth) hi.classList.add("ld");
  return !!(known || loKnown);
}
function show(el, getPainting) {
  timer = 0;
  if (cur !== el || !el.isConnected || document.hidden) return;
  let d = null; try { d = getPainting(el); } catch (e) { d = null; }
  if (!d || !d.img) { hide(); return; }
  ensureNode();
  const was = node.classList.contains("on");
  node.classList.toggle("mv", was); // между соседними картинами — плавный переезд, первый показ — сразу на месте
  curEl = el;
  const sized = fill(d, el);
  if (sized || was) reveal(); else node.classList.add("wait"); // пропорции ещё неизвестны: ждём миниатюру (не дольше 600 мс)
  if (!sized && !was) setTimeout(() => { if (node && node.classList.contains("wait") && curEl === el) reveal(); }, 600);
}
function hide() {
  clearTimeout(timer); timer = 0; cur = null; curEl = null;
  if (node) node.classList.remove("on", "mv", "wait");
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
    if (next && root.contains(next)) return; // pointerover соседа сам переключит картину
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
    if (--refs === 0) { listen(false); hide(); if (node) { node.remove(); node = null; lo = hi = null; } }
  };
}
export const hideHoverCard = hide;
