// Heart Gallery · Профиль — достижения: определения, расчёт прогресса и визуал медалей (только CSS + inline-SVG, без файлов-картинок).
// Прогресс считается из единого состояния (hg:v3) — main.js собирает объект stats и передаёт его сюда.

export const TIERS = {
  bronze: { label: "Бронза", rank: 1 },
  silver: { label: "Серебро", rank: 2 },
  gold: { label: "Золото", rank: 3 },
  platinum: { label: "Платина", rank: 4 },
};
// Контуры иконок 24×24 (stroke)
const ICONS = {
  frame: "M4 5h16v14H4zM8.5 9.5h7v5h-7z",
  gem: "M6 4h12l4 6-10 11L2 10zM2 10h20M9 4l-2 6 5 11 5-11-2-6",
  crown: "M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z",
  heart: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  flame: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
  book: "M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13",
  pin: "M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3z",
  star: "m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  share: "M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.2 10.8l7.6-4M8.2 13.2l7.6 4",
  bolt: "M13 2 4 14h6l-1 8 9-12h-6z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
  copy: "M9 9h10v10H9zM5 15V5h10",
};
export const icon = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n] || ICONS.star}"/></svg>`;

/** stats: { owned, liked, pub, rareUp, epicUp, legendary, movs, dups, pins, streak, level, lessons, studied } */
export const DEFS = [
  { id: "first", name: "Первый экспонат", desc: "Собрать первую карточку", tier: "bronze", icon: "frame", goal: 1, val: (s) => s.owned },
  { id: "c25", name: "Коллекционер", desc: "25 карточек в коллекции", tier: "silver", icon: "frame", goal: 25, val: (s) => s.owned },
  { id: "c60", name: "Хранитель музея", desc: "60 карточек в коллекции", tier: "gold", icon: "crown", goal: 60, val: (s) => s.owned },
  { id: "rare5", name: "Глаз на редкое", desc: "5 редких карточек и выше", tier: "silver", icon: "eye", goal: 5, val: (s) => s.rareUp },
  { id: "epic", name: "Эпический улов", desc: "Получить эпическую карточку", tier: "gold", icon: "gem", goal: 1, val: (s) => s.epicUp },
  { id: "legend", name: "Легенда на стене", desc: "Получить легендарную карточку", tier: "platinum", icon: "star", goal: 1, val: (s) => s.legendary },
  { id: "eras", name: "По эпохам", desc: "Карточки из 5 направлений", tier: "silver", icon: "globe", goal: 5, val: (s) => s.movs },
  { id: "eras2", name: "Всемирный музей", desc: "Карточки из 10 направлений", tier: "platinum", icon: "globe", goal: 10, val: (s) => s.movs },
  { id: "likes", name: "Ценитель", desc: "Поставить 10 лайков", tier: "bronze", icon: "heart", goal: 10, val: (s) => s.liked },
  { id: "pub", name: "Открытые двери", desc: "Опубликовать 5 карточек", tier: "silver", icon: "share", goal: 5, val: (s) => s.pub },
  { id: "wall", name: "Главная стена", desc: "Закрепить 5 шедевров", tier: "gold", icon: "pin", goal: 5, val: (s) => s.pins },
  { id: "streak7", name: "Неделя в музее", desc: "Серия 7 дней подряд", tier: "silver", icon: "flame", goal: 7, val: (s) => s.streak },
  { id: "streak30", name: "Постоянный гость", desc: "Серия 30 дней подряд", tier: "platinum", icon: "flame", goal: 30, val: (s) => s.streak },
  { id: "lvl10", name: "Опытный глаз", desc: "Достичь 10 уровня", tier: "bronze", icon: "bolt", goal: 10, val: (s) => s.level },
  { id: "lessons", name: "Ученик искусства", desc: "Пройти 10 уроков стилей", tier: "bronze", icon: "book", goal: 10, val: (s) => s.lessons },
  { id: "dups", name: "Эхо коллекции", desc: "3 карточки в нескольких копиях", tier: "bronze", icon: "copy", goal: 3, val: (s) => s.dups },
];

export function compute(stats) {
  return DEFS.map((d) => { const v = Math.max(0, Math.round(d.val(stats) || 0)); const p = Math.min(1, v / d.goal); return { ...d, v: Math.min(v, d.goal), raw: v, p, done: v >= d.goal }; });
}
/** Три лучшие для витрины: самые «дорогие» из полученных, затем ближайшие к получению */
export function top3(list) {
  const done = list.filter((a) => a.done).sort((a, b) => TIERS[b.tier].rank - TIERS[a.tier].rank || b.goal - a.goal);
  const next = list.filter((a) => !a.done).sort((a, b) => b.p - a.p || TIERS[b.tier].rank - TIERS[a.tier].rank);
  return done.concat(next).slice(0, 3);
}

/** Медаль: кольцо прогресса (conic-gradient), диск цвета тира, эмблема. size — px. */
export function medal(a, size = 72) {
  return `<span class="medal t-${a.tier} ${a.done ? "" : "lock"}" style="--p:${Math.round(a.p * 100)};--ms:${size}px" role="img" aria-label="${a.name}: ${a.done ? "получено" : a.raw + " из " + a.goal}">${icon(a.done ? a.icon : a.p > 0 ? a.icon : "lock", Math.round(size * 0.44))}</span>`;
}
export function showcaseHtml(list) {
  return top3(list).map((a) => `<div class="sc-item ${a.done ? "" : "is-lock"}">${medal(a, 76)}<b>${a.name}</b><span>${a.done ? TIERS[a.tier].label : a.raw + " / " + a.goal}</span></div>`).join("");
}
export function gridHtml(list, filter = "all") {
  const rows = list.filter((a) => filter === "all" || (filter === "done" ? a.done : !a.done)).sort((a, b) => Number(b.done) - Number(a.done) || TIERS[b.tier].rank - TIERS[a.tier].rank || b.p - a.p);
  return rows.map((a, i) => `<article class="ach ${a.done ? "done" : ""}" style="animation-delay:${Math.min(i, 12) * 40}ms">${medal(a, 64)}<div class="ach-b"><b>${a.name}</b><span>${a.desc}</span><div class="ach-m"><i class="tier t-${a.tier}">${TIERS[a.tier].label}</i><em>${a.done ? "Получено" : a.raw + " / " + a.goal}</em></div></div></article>`).join("");
}
