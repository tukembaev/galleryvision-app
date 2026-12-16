// Heart Gallery · Профиль — «Мой музей»: стена с картинами в рамках, залы по направлениям и редкости, выбор шедевров главной стены.
// Только разметка (строки HTML) и CSS из museum.css: картины настоящие (Met через imageUrl → wsrv.nl), без 3D, изображения ленивые.
import { imageUrl, IMG_W } from "../../../assets/js/catalog/index.js";
import { RARITY } from "../../../assets/js/cards.js";
import { RARITIES } from "../../../assets/js/core/economy.js";
import { icon } from "./achievements.js";

export const MAX_PINS = 5;
export const RAR_ORDER = [...RARITIES].reverse();
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
export const worksWord = (n) => n + " " + plural(n, "работа", "работы", "работ");
export const imgOf = (c, w) => imageUrl(c.id, w) || c.img;

/** Одна картина в раме. c — карточка; o: { h, mx, w, lamp, tag, tools } */
export function frameHtml(c, o = {}) {
  const h = o.h || 200, mx = o.mx || Math.round(h * 1.35), w = o.w || IMG_W.thumb;
  const face = RARITY[c.rarity] || RARITY.common;
  const rl = face.label + " · " + face.rank;
  const tag = o.tag === "liked" ? `<span class="tg" title="Понравившаяся">${icon("heart", 11)}</span>` : o.tag === "private" ? `<span class="tg" title="Приватная — не попадёт в ссылку">${icon("lock", 11)}</span>` : "";
  return `<figure class="hang ${o.lamp ? "lamp" : ""}" style="--h:${h}px;--mx:${mx}px">
    ${o.tools || ""}
    <button class="frm" type="button" data-r="${c.rarity}" data-open="${c.id}" title="${esc(c.title)}" aria-label="Открыть: ${esc(c.title)} (${rl})"><span class="mat"><img src="${imgOf(c, w)}" alt="" loading="lazy" decoding="async" draggable="false"></span>${tag}</button>
    <figcaption class="plq"><b>${esc(c.title)}</b><span>${esc(c.artist)} · ${esc(c.year)}</span></figcaption>
  </figure>`;
}

/* ---------- главная стена: до 5 работ, центральная крупнее ---------- */
const POS = { 0: [], 1: [0], 2: [1, 0], 3: [1, 0, 2], 4: [3, 1, 0, 2], 5: [3, 1, 0, 2, 4] }; // порядок слева направо (индексы закреплений)
const SIZE = [{ h: 290, mx: 330 }, { h: 225, mx: 250 }, { h: 225, mx: 250 }, { h: 170, mx: 190 }, { h: 170, mx: 190 }];
const tools = (i, n) => `<span class="tools">${i > 0 ? `<button type="button" data-act="wall-center" data-i="${i}" title="В центр стены" aria-label="В центр стены">${icon("star", 12)}</button>` : ""}<button type="button" data-act="wall-unpin" data-i="${i}" title="Снять со стены" aria-label="Снять со стены"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></span>`;
export function mainWall(pins, { edit = false, tagOf = () => "" } = {}) {
  const lights = `<div class="rail" aria-hidden="true"></div>`;
  if (edit) {
    const slots = POS[5].map((i) => {
      const c = pins[i], z = SIZE[i];
      return c ? frameHtml(c, { ...z, w: i === 0 ? IMG_W.card : IMG_W.thumb, lamp: true, tag: tagOf(c), tools: tools(i, pins.length) })
        : `<figure class="hang lamp" style="--h:${z.h}px;--mx:${z.mx}px"><button class="slot" type="button" data-act="wall-pick" aria-label="Выбрать шедевр для стены"><span>+</span><small>Свободное место</small></button></figure>`;
    });
    return `<div class="wall main">${lights}<div class="row-hang">${slots.join("")}</div><div class="floor"></div></div>`;
  }
  if (!pins.length) return `<div class="wall main empty">${lights}<div class="wall-empty"><b>Главная стена пока пуста</b><span>Закрепите до пяти любимых шедевров — они повиснут здесь в центре зала.</span></div><div class="floor"></div></div>`;
  const items = POS[Math.min(pins.length, 5)].map((i) => frameHtml(pins[i], { ...SIZE[i], w: i === 0 ? IMG_W.card : IMG_W.thumb, lamp: true, tag: tagOf(pins[i]) }));
  return `<div class="wall main">${lights}<div class="row-hang">${items.join("")}</div><div class="floor"></div></div>`;
}

/* ---------- зал: «салонная» развеска ---------- */
const SALON = [150, 190, 168, 220, 160, 200, 178, 236, 156, 208];
export function salon(list, { tagOf = () => "" } = {}) {
  return `<div class="salon">${list.map((c) => { const h = SALON[hash(c.id) % SALON.length]; return frameHtml(c, { h, mx: Math.round(h * 1.3), tag: tagOf(c) }); }).join("")}</div>`;
}
export function roomHtml(key, title, sub, list, { open = false, limit = 9, tagOf } = {}) {
  const shown = open ? list : list.slice(0, limit);
  const more = list.length > limit ? `<button class="txt-btn room-more" type="button" data-act="room-more" data-k="${esc(key)}">${open ? "Свернуть зал" : "Показать все · " + list.length}</button>` : "";
  return `<section class="room"><header class="room-h"><div><p class="eyebrow">${esc(sub)}</p><h3>${esc(title)}</h3></div><span class="room-n">${worksWord(list.length)}</span></header>
    <div class="wall"><div class="rail" aria-hidden="true"></div>${salon(shown, { tagOf })}<div class="floor"></div></div>${more ? `<div class="room-foot">${more}</div>` : ""}</section>`;
}
export function groupBy(list, keyOf) { const m = new Map(); for (const c of list) { const k = keyOf(c); if (!m.has(k)) m.set(k, []); m.get(k).push(c); } return m; }
export const byRarity = (a, b) => RAR_ORDER.indexOf(a.rarity) - RAR_ORDER.indexOf(b.rarity);

/* ---------- выбор шедевров главной стены ---------- */
export function pickerHtml(cands, pinIds, tagOf = () => "") {
  const n = pinIds.length;
  return `<section class="pick" id="pick"><div class="pick-h"><div><p class="eyebrow">Развеска</p><h3>Шедевры главной стены</h3><p class="muted">Нажмите на работу, чтобы закрепить или снять. Закреплено <b>${n}</b> из ${MAX_PINS}. Первая — в центре стены.</p></div><div class="pick-a"><button class="btn-out" type="button" data-act="wall-auto">Подобрать автоматически</button><button class="btn-out" type="button" data-act="wall-clear"${n ? "" : " disabled"}>Очистить</button></div></div>
    <div class="pick-grid">${cands.map((c) => { const on = pinIds.includes(c.id); const t = tagOf(c); return `<button class="pk ${on ? "on" : ""}" type="button" data-act="wall-toggle" data-id="${c.id}" data-r="${c.rarity}" aria-pressed="${on}" title="${esc(c.title)}"><img src="${imgOf(c, IMG_W.tile)}" alt="" loading="lazy" decoding="async" draggable="false"><span class="pk-n">${on ? pinIds.indexOf(c.id) + 1 : ""}</span>${t === "private" ? `<span class="pk-l" title="Приватная">${icon("lock", 10)}</span>` : ""}</button>`; }).join("")}</div></section>`;
}

/* ---------- мини-стена для «Обзора» ---------- */
export function miniWall(pins) {
  if (!pins.length) return "";
  const H = [118, 92, 92, 70, 70];
  return `<div class="wall mini"><div class="row-hang">${POS[Math.min(5, pins.length)].map((i) => `<figure class="hang" style="--h:${H[i]}px;--mx:${Math.round(H[i] * 1.3)}px"><button class="frm" type="button" data-r="${pins[i].rarity}" data-open="${pins[i].id}" aria-label="Открыть: ${esc(pins[i].title)}"><span class="mat"><img src="${imgOf(pins[i], IMG_W.tile)}" alt="" loading="lazy" decoding="async" draggable="false"></span></button></figure>`).join("")}</div><div class="floor"></div></div>`;
}
