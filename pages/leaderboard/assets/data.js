// Мок-данные Лидерборда. Всё детерминировано: никакой сети и серверной логики.
import { get, userName } from "../../../assets/js/core/state.js";
const rngS = (seed) => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const fmt = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
export const UPDATED = "11 дек 2026, 12:00";
export const STREAK = get().streak; // серия и уровень пользователя — из единого состояния; чужие очки — мок

/* ---------- игроки ---------- */
const NICKS = ["aurora.vz", "monetfan", "pixel_lorenzo", "kira_art", "vermeer_cat", "dali.drips", "nora_k", "galleryghost", "timur.b", "lena_frames", "rembrandt_r", "baroque_bob", "sakura.ink", "art_nomad", "cubist_max", "bluehour", "ochre", "marlowe", "tessa_p", "iris.gold", "viktor_c", "oleander", "sfumato", "chiaro", "pointillist", "fresco_f", "ludo.v", "mira_oil", "caravaggista", "atelier9", "umber", "lapis.lazuli", "gesso", "siena_s", "carmine", "ultramarine", "wabi.sabi", "ukiyo_e", "rococo_rex", "nabi_n", "fauve_fox", "tempera", "impasto", "chroma_c", "salon_75", "plein.air", "naive_n", "dada_d", "arte_povera", "opart"];
const COLORS = ["#a0522d", "#2f5fa8", "#7c5cd6", "#2fa36b", "#c2412d", "#d38fa0", "#57534e", "#b8861a", "#3b82f6", "#5a3d26"];

/* ---------- категории рейтинга (шаг 8: три вместо пяти, без «Битв» и «Исследователя») ---------- */
export const CATS = [["collection", "Коллекция"], ["knowledge", "Знания"], ["weekly", "Неделя"]];
export const COLS = {
  collection: [["Очки", "pts"], ["Картин", ""]],
  knowledge: [["Очки", "pts"], ["Точность", "%"]],
  weekly: [["Очки", "pts"], ["Дней подряд", ""]],
};
const lvOf = (pts) => Math.max(8, Math.min(60, Math.round(Math.sqrt(pts) / 3.2)));
const metricFor = {
  collection: (r, k) => [Math.round(52000 * Math.pow(0.935, k) + 20 * (1 - r())), 40 + Math.round(r() * 300)],
  knowledge: (r, k) => [Math.round(31000 * Math.pow(0.94, k) + 10 * r()), Math.round(92 + r() * 7)],
  weekly: (r, k) => [Math.round(4300 * Math.pow(0.95, k) + 5 * r()), 7 - Math.round(r() * 2)],
};
/* моя позиция по категориям */
export const MY = {
  collection: { rank: 1284, total: 125000, d: 126, vals: [8450, 128], next: 120 },
  knowledge: { rank: 3412, total: 98400, d: 48, vals: [6120, 74], next: 85 },
  weekly: { rank: 2210, total: 61300, d: -12, vals: [1640, STREAK], next: 60 },
};
export const TOP3 = [
  { nick: "aurora.vz", c: "#b8861a", lv: 52, vals: [51840, 612] },
  { nick: "monetfan", c: "#2f5fa8", lv: 49, vals: [48220, 574] },
  { nick: "pixel_lorenzo", c: "#7c5cd6", lv: 47, vals: [45310, 540] },
];
const cache = {};
/** топ-10 категории */
export function top(cat, n = 10) {
  if (!cache[cat]) {
    const r = rngS("world" + cat), order = NICKS.map((nick, i) => [r(), nick, i]).sort((a, b) => a[0] - b[0]);
    cache[cat] = order.slice(0, 10).map(([, nick, ix], k) => { const v = metricFor[cat](r, k); return { rank: k + 1, nick, c: COLORS[ix % COLORS.length], lv: lvOf(v[0] * (cat === "collection" ? 1 : 3)), chg: Math.round((r() - 0.42) * 14), vals: v }; });
    if (cat === "collection") TOP3.forEach((t, k) => { cache[cat][k] = { ...cache[cat][k], ...t }; });
  }
  return cache[cat].slice(0, n);
}
/** соседи пользователя: двое выше, он сам, двое ниже */
export function neighbors(cat) {
  const my = MY[cat], r = rngS("nb" + cat);
  return [[-2, 410], [-1, 120], [0, 0], [1, -38], [2, -97]].map(([o, dv], i) => ({ rank: my.rank + o, me: o === 0, nick: o === 0 ? userName() : NICKS[(i * 7 + 3) % NICKS.length] + "_" + (10 + i), c: o === 0 ? "#57534e" : COLORS[(i * 3) % COLORS.length],
    lv: o === 0 ? get().level : 14 + Math.round(r() * 2) - 1, chg: o === 0 ? my.d : Math.round((r() - 0.4) * 10), vals: [my.vals[0] + (cat === "collection" ? dv : Math.round(dv / 3)), o === 0 ? my.vals[1] : Math.max(1, my.vals[1] + (cat === "knowledge" ? -o : o * 3))] }));
}

/* ---------- друзья ---------- */
export const FRIENDS = [
  { n: "maria.l", name: "Мария Л.", c: "#d38fa0", lv: 31, pts: 12450, week: 520, studied: 142, streak: 4 },
  { n: "igor_k", name: "Игорь К.", c: "#2f5fa8", lv: 20, pts: 8790, week: 380, studied: 101, streak: 2 },
  { n: userName(), name: "Ты", c: "#57534e", lv: get().level, pts: 8450, week: 410, studied: 86, streak: STREAK, me: true },
  { n: "alex_r", name: "Александр Р.", c: "#c2412d", lv: 19, pts: 8330, week: 530, studied: 94, streak: 3 },
  { n: "dina.art", name: "Дина М.", c: "#2fa36b", lv: 17, pts: 7610, week: 340, studied: 120, streak: 7 },
  { n: "timur.b", name: "Тимур Б.", c: "#7c5cd6", lv: 16, pts: 6980, week: 150, studied: 77, streak: 1 },
  { n: "lena_frames", name: "Лена Ф.", c: "#a0522d", lv: 15, pts: 6240, week: 260, studied: 69, streak: 6 },
  { n: "oleg.v", name: "Олег В.", c: "#3b82f6", lv: 13, pts: 5105, week: 90, studied: 51, streak: 0 },
  { n: "katya_p", name: "Катя П.", c: "#b8861a", lv: 12, pts: 4390, week: 210, studied: 63, streak: 3 },
  { n: "artem_s", name: "Артём С.", c: "#5a3d26", lv: 10, pts: 3280, week: 120, studied: 38, streak: 2 },
];
export const FRIEND_METRICS = [["pts", "Очки"], ["week", "За неделю"], ["studied", "Изучено"]];
