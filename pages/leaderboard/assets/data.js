// Мок-данные Лидерборда. Всё детерминировано: никакой сети и серверной логики.
import { get, userName } from "../../../assets/js/core/state.js";
const rngS = (seed) => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const fmt = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
export const UPDATED = "11 дек 2026, 12:00";

export const RARITY = [["Обычная", 1, "#8a7a66"], ["Необычная", 3, "#2fa36b"], ["Редкая", 7, "#3b82f6"], ["Эпическая", 15, "#a855f7"], ["Мифическая", 30, "#d4342a"], ["Легендарная", 50, "#e0a91b"]];

/* три идентичности: каждая задаёт основной показатель и категорию по умолчанию */
export const MODES = {
  collectors: { id: "collectors", n: "Коллекционеры", en: "Collectors", metric: "Collection Score", unit: "очков", noun: "коллекционеров", cat: "collection", icon: "gem", desc: "Кто собрал самую ценную коллекцию",
    my: { rank: 1284, pts: 8450, d: 126, total: 125000, best: 936, bestWhen: "сезон 3, 2026", next: 120, top: 1.0 } },
  connoisseurs: { id: "connoisseurs", n: "Знатоки", en: "Connoisseurs", metric: "Knowledge Score", unit: "очков знаний", noun: "знатоков", cat: "knowledge", icon: "book", desc: "Кто лучше всех разбирается в искусстве",
    my: { rank: 3412, pts: 6120, d: 48, total: 98400, best: 2870, bestWhen: "сезон 2, 2026", next: 85, top: 3.5 } },
  champions: { id: "champions", n: "Чемпионы", en: "Champions", metric: "Battle Rating", unit: "рейтинга", noun: "бойцов", cat: "battle", icon: "swords", desc: "Кто сильнее всех в битвах",
    my: { rank: 2057, pts: 1740, d: -14, total: 64200, best: 1402, bestWhen: "сезон 3, 2026", next: 60, top: 3.2 } },
};
export const CATS = [["collection", "Коллекция"], ["knowledge", "Знания"], ["explorer", "Исследователь"], ["battle", "Битвы"], ["weekly", "Неделя"]];
export const TIMES = [["all", "За всё время"], ["season", "Сезон 4"], ["month", "Месяц"], ["week", "Неделя"], ["day", "Сегодня"]];
export const STREAK = get().streak; // серия и уровень пользователя — из единого состояния; чужие очки — мок

/* ---------- игроки ---------- */
const NICKS = ["aurora.vz", "monetfan", "pixel_lorenzo", "kira_art", "vermeer_cat", "dali.drips", "nora_k", "galleryghost", "timur.b", "lena_frames", "rembrandt_r", "baroque_bob", "sakura.ink", "art_nomad", "cubist_max", "bluehour", "ochre", "marlowe", "tessa_p", "iris.gold", "viktor_c", "oleander", "sfumato", "chiaro", "pointillist", "fresco_f", "ludo.v", "mira_oil", "caravaggista", "atelier9", "umber", "lapis.lazuli", "gesso", "siena_s", "carmine", "ultramarine", "wabi.sabi", "ukiyo_e", "rococo_rex", "nabi_n", "fauve_fox", "tempera", "impasto", "chroma_c", "salon_75", "plein.air", "naive_n", "dada_d", "arte_povera", "opart"];
const COLORS = ["#a0522d", "#2f5fa8", "#7c5cd6", "#2fa36b", "#c2412d", "#d38fa0", "#57534e", "#b8861a", "#3b82f6", "#5a3d26"];
export const TITLES = {
  "Legendary Collector": "Собрал 100+ легендарных картин и ни одной не потерял в обмене",
  "Master Collector": "Закрыл 10 коллекций художественных направлений на 100%",
  "Art Connoisseur": "30 идеальных тестов подряд и 95% точности за сезон",
  "Renaissance Soul": "Изучил все картины эпохи Возрождения и прошёл путь целиком",
  "Museum Curator": "Открыл 25 музейных коллекций и собрал в них 500 картин",
  "Arena Champion": "Выиграл 5 недельных финалов Арены подряд",
  "Perfect Duelist": "Победил в 25 битвах без единой ошибки",
};
const TNAMES = Object.keys(TITLES);
const lvOf = (pts) => Math.max(8, Math.min(60, Math.round(Math.sqrt(pts) / 3.2)));

/* рейтинговый список по категории: ровно 50 строк, затем «разрыв» и соседи пользователя */
const metricFor = {
  collection: (r, k) => [Math.round(52000 * Math.pow(0.935, k) + 20 * (1 - r())), 40 + Math.round(r() * 300) , Math.round(8 + r() * 60)],
  knowledge: (r, k) => [Math.round(31000 * Math.pow(0.94, k) + 10 * r()), 60 + Math.round(r() * 400), Math.round(92 + r() * 7) ],
  explorer: (r, k) => [Math.round(1800 * Math.pow(0.95, k) + 4 * r()), Math.round(6 + r() * 30), Math.round(5 + r() * 20)],
  battle: (r, k) => [Math.round(3200 * Math.pow(0.985, k) + 6 * r()), 400 + Math.round(r() * 1800), Math.round(66 + r() * 22)],
  weekly: (r, k) => [Math.round(4300 * Math.pow(0.95, k) + 5 * r()), Math.round(r() * 5) , 7 - Math.round(r() * 2)],
};
export const COLS = {
  collection: [["Очки коллекции", "pts"], ["Картин", ""], ["Легендарных", ""]],
  knowledge: [["Очки знаний", "pts"], ["Изучено", ""], ["Точность", "%"]],
  explorer: [["Очки исследователя", "pts"], ["Путей", ""], ["Направлений", ""]],
  battle: [["Рейтинг", "pts"], ["Битв", ""], ["Побед", "%"]],
  weekly: [["Очки за неделю", "pts"], ["Лига", "lg"], ["Дней подряд", ""]],
};
const worldCache = {};
export function world(cat) {
  if (worldCache[cat]) return worldCache[cat];
  const r = rngS("world" + cat), order = NICKS.map((n, i) => [r(), n, i]).sort((a, b) => a[0] - b[0]);
  const rows = order.map(([, nick, ix], k) => { const v = metricFor[cat](r, k); return { rank: k + 1, nick, c: COLORS[ix % COLORS.length], lv: lvOf(v[0] * (cat === "collection" ? 1 : 3)), chg: Math.round((r() - 0.42) * 14), vals: v, title: k < 5 ? TNAMES[k] : "" }; });
  if (cat === "collection") TOP3.forEach((t, k) => { rows[k] = { ...rows[k], nick: t.nick, c: t.c, lv: t.lv, title: t.title, vals: [t.pts, t.paint, t.leg] }; });
  return (worldCache[cat] = rows);
}
export function neighbors(mode, cat) {
  const my = MODES[mode].my, g = [[-2, 410], [-1, 120], [0, 0], [1, -38], [2, -97]];
  const r = rngS("nb" + mode + cat);
  const scale = { collection: 1, knowledge: 1, explorer: 1, battle: 1, weekly: 1 }[cat];
  return g.map(([o, dv], i) => ({ rank: my.rank + o, me: o === 0, nick: o === 0 ? userName() : NICKS[(i * 7 + 3) % NICKS.length] + "_" + (10 + i), c: o === 0 ? "#57534e" : COLORS[(i * 3) % COLORS.length], lv: 14 + (o === 0 ? 0 : Math.round(r() * 2) - 1), chg: o === 0 ? my.d : Math.round((r() - 0.4) * 10),
    vals: cat === "collection" ? [my.pts + dv, 128 + o * 3, 14 + (o > 0 ? -1 : 0)] : cat === "knowledge" ? [6120 + dv, 86 + o, 94] : cat === "explorer" ? [940 + Math.round(dv / 5), 12, 7] : cat === "battle" ? [1740 + Math.round(dv / 4), 62 + o, 68] : [1640 + Math.round(dv / 3), 2, STREAK] }));
}
export const myValues = (cat) => ({ collection: [8450, 128, 14], knowledge: [6120, 86, 74], explorer: [940, 12, 7], battle: [1740, 62, 68], weekly: [1640, 2, STREAK] }[cat]);

/* ---------- топ-3 ---------- */
export const TOP3 = [
  { place: 1, nick: "aurora.vz", c: "#b8861a", lv: 52, pts: 51840, paint: 612, leg: 104, title: "Legendary Collector" },
  { place: 2, nick: "monetfan", c: "#2f5fa8", lv: 49, pts: 48220, paint: 574, leg: 91, title: "Master Collector" },
  { place: 3, nick: "pixel_lorenzo", c: "#7c5cd6", lv: 47, pts: 45310, paint: 540, leg: 83, title: "Museum Curator" },
];
export const TITLE_ROWS = TNAMES.map((n) => [n, TITLES[n]]);

/* ---------- история позиции ---------- */
export const HISTORY = { "4": [1410, 1388, 1340, 1284], "12": [1920, 1850, 1790, 1810, 1690, 1580, 1610, 1520, 1466, 1410, 1340, 1284], "52": [4210, 3600, 3050, 2610, 2310, 2090, 1870, 1690, 1520, 1410, 1340, 1284] };

/* ---------- друзья ---------- */
export const FRIENDS = [
  { n: "maria.l", name: "Мария Л.", c: "#d38fa0", lv: 31, pts: 12450, week: 520, studied: 142, wins: 61, streak: 4 },
  { n: "igor_k", name: "Игорь К.", c: "#2f5fa8", lv: 20, pts: 8790, week: 380, studied: 101, wins: 38, streak: 2 },
  { n: userName(), name: "Ты", c: "#57534e", lv: get().level, pts: 8450, week: 410, studied: 86, wins: 42, streak: STREAK, me: true },
  { n: "alex_r", name: "Александр Р.", c: "#c2412d", lv: 19, pts: 8330, week: 530, studied: 94, wins: 35, streak: 3 },
  { n: "dina.art", name: "Дина М.", c: "#2fa36b", lv: 17, pts: 7610, week: 340, studied: 120, wins: 22, streak: 7 },
  { n: "timur.b", name: "Тимур Б.", c: "#7c5cd6", lv: 16, pts: 6980, week: 150, studied: 77, wins: 47, streak: 1 },
  { n: "lena_frames", name: "Лена Ф.", c: "#a0522d", lv: 15, pts: 6240, week: 260, studied: 69, wins: 18, streak: 6 },
  { n: "oleg.v", name: "Олег В.", c: "#3b82f6", lv: 13, pts: 5105, week: 90, studied: 51, wins: 29, streak: 0 },
  { n: "katya_p", name: "Катя П.", c: "#b8861a", lv: 12, pts: 4390, week: 210, studied: 63, wins: 9, streak: 3 },
  { n: "artem_s", name: "Артём С.", c: "#5a3d26", lv: 10, pts: 3280, week: 120, studied: 38, wins: 14, streak: 2 },
  { n: "yar.k", name: "Ярослав К.", c: "#57534e", lv: 9, pts: 2150, week: 60, studied: 24, wins: 6, streak: 0 },
  { n: "nastya_o", name: "Настя О.", c: "#d4342a", lv: 8, pts: 1020, week: 30, studied: 12, wins: 3, streak: 1 },
];
export const FRIEND_METRICS = [["pts", "Очки"], ["week", "За неделю"], ["studied", "Изучено"], ["wins", "Побед"]];

/* ---------- лига ---------- */
export const MY_LEAGUE = 2;
export function leagueTable() {
  const r = rngS("league"), names = NICKS.slice(6, 36);
  const pts = names.map((_, k) => Math.round(3100 * Math.pow(0.9, k) + r() * 24));
  const rows = names.map((n, k) => ({ rank: k + 1, nick: n, c: COLORS[k % COLORS.length], lv: 12 + (k % 9), pts: pts[k], chg: Math.round((r() - 0.5) * 6) }));
  rows[6] = { ...rows[6], nick: userName(), c: "#57534e", lv: get().level, me: true, pts: 1640 };
  return rows;
}
export const LEAGUE_REWARDS = [["coin", "+600", "Монеты", "За повышение"], ["shard", "+18", "Осколки", "Топ-10"], ["frame", "Gold", "Рамка профиля «Золотая»", "Топ-10"], ["title", "Gold Finalist", "Титул сезона", "Топ-3"], ["pack", "Импрессионисты", "Тематический пак", "Топ-3"]];

/* ---------- направления, художники ---------- */
export const MOVEMENTS = [
  { id: "imp", n: "Импрессионизм", en: "Impressionism", g: "fauve", paint: 24, pts: 310, studied: 17, know: 78, path: 82, rank: 214, of: 18400 },
  { id: "cub", n: "Кубизм", en: "Cubism", g: "cub", paint: 11, pts: 205, studied: 9, know: 71, path: 55, rank: 408, of: 9100 },
  { id: "ren", n: "Возрождение", en: "Renaissance", g: "sur", paint: 18, pts: 360, studied: 18, know: 84, path: 100, rank: 97, of: 21500 },
  { id: "bar", n: "Барокко", en: "Baroque", g: "guern", paint: 9, pts: 140, studied: 6, know: 64, path: 40, rank: 733, of: 12300 },
  { id: "sur", n: "Сюрреализм", en: "Surrealism", g: "mag", paint: 7, pts: 118, studied: 5, know: 69, path: 30, rank: 560, of: 7800 },
];
export const ARTISTS = [
  { n: "Ван Гог", en: "Van Gogh", c: "#b8861a", got: 9, of: 12, pts: 395, know: 81, ch: 14, rank: 38, of2: 24600, title: "Van Gogh Specialist", have: true, need: "" },
  { n: "Пикассо", en: "Picasso", c: "#2f5fa8", got: 6, of: 14, pts: 220, know: 63, ch: 6, rank: 311, of2: 17900, title: "Picasso Expert", have: false, need: "ещё 4 испытания" },
  { n: "Леонардо", en: "Leonardo da Vinci", c: "#7c5cd6", got: 4, of: 6, pts: 410, know: 88, ch: 9, rank: 64, of2: 15200, title: "Leonardo Scholar", have: true, need: "" },
  { n: "Хокусай", en: "Hokusai", c: "#d4342a", got: 8, of: 10, pts: 205, know: 74, ch: 7, rank: 52, of2: 8400, title: "Hokusai Expert", have: false, need: "ещё 1 картина и 3 испытания" },
];

/* ---------- статистика и метрики ---------- */
export const STATS = [["128", "Всего картин", "frame"], ["14", "Легендарных картин", "crown"], ["86", "Изучено картин", "book"], ["12", "Завершено путей", "compass"], ["74%", "Точность ответов", "target"], ["42", "Выигранные битвы", "swords"]];
export const METRICS = [
  ["Collection Completion", "Процент собранных картин из доступных", "31%", 31, "Собрано 128 из 412"],
  ["Battle Win Rate", "Процент побед в битвах", "68%", 68, "Лучше, чем у 71% игроков"],
  ["Total Battles", "Общее количество битв", "62", 62, "За всё время"],
  ["Art Explorer", "Изучено художественных направлений", "7 / 15", 47, "Ещё 3 до «World Explorer»"],
  ["Artist Collection", "Разных художников в коллекции", "34", 55, "Из 62 доступных"],
  ["Museum Explorer", "Изучено музейных коллекций", "9 / 25", 36, "Ещё 16 до «Museum Curator»"],
  ["Daily Streak", "Дней активности подряд", STREAK + " дн.", 17, "Рекорд — 29 дней"],
  ["Perfect Answers", "Тестов без ошибок", "11", 37, "Ещё 14 до «Perfect Mind»"],
];

/* ---------- достижения ---------- */
export const TIERS = [["Bronze", "#b87333"], ["Silver", "#9aa0a8"], ["Gold", "#e0a91b"], ["Legendary", "#7c5cd6"]];
export const ACH = [
  { n: "First 100", ru: "Первая сотня", cond: "Набрать очки коллекции", icon: "star", t: [100, 1000, 5000, 10000], cur: 8450 },
  { n: "Art Collector", ru: "Коллекционер", cond: "Собрать картины", icon: "frame", t: [50, 100, 250, 500], cur: 128 },
  { n: "Legendary Hunter", ru: "Охотник за легендами", cond: "Получить легендарные картины", icon: "crown", t: [5, 10, 25, 50], cur: 14 },
  { n: "Art Historian", ru: "Историк искусства", cond: "Изучить картины", icon: "book", t: [25, 50, 100, 250], cur: 86 },
  { n: "World Explorer", ru: "Исследователь мира", cond: "Изучить направления", icon: "globe", t: [3, 6, 10, 15], cur: 7 },
  { n: "Battle Master", ru: "Мастер битв", cond: "Выиграть битвы", icon: "swords", t: [10, 25, 50, 100], cur: 42 },
  { n: "Perfect Mind", ru: "Безупречный разум", cond: "Пройти испытания без ошибок", icon: "target", t: [3, 10, 25, 50], cur: 11 },
  { n: "Renaissance Expert", ru: "Знаток Возрождения", cond: "Изучить картины эпохи Возрождения", icon: "gem", t: [5, 15, 30, 60], cur: 18 },
];
export const EARNED_TITLES = ["Van Gogh Specialist", "Leonardo Scholar", "Gold Finalist · сезон 3", "Art Collector II", "Early Bird"];
export const SEASONALS = [
  { n: "Зимняя выставка", sub: "Собирай картины зимних пейзажей", end: "17 д 6 ч", rank: 312, of: 41200, pct: 46, reward: "Рамка «Иней» + 20 осколков", live: true },
  { n: "Ночь музеев", sub: "Изучай музейные коллекции", end: "до 6 янв", rank: 1450, of: 29800, pct: 22, reward: "Тематический пак", live: true },
  { n: "Осень импрессионистов", sub: "Завершён · сезон 3", end: "завершён", rank: 188, of: 38000, pct: 100, reward: "Титул «Gold Finalist»", live: false },
];
export const nickColor = (n) => COLORS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
export const rng = rngS;
