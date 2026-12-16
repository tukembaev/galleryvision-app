// Heart Gallery · Профиль. Разделы: Обзор · Мой музей · Коллекция (Все / Мои карточки / Понравившиеся) · Статистика.
// Старые адреса: ?tab=cards → Коллекция/Мои карточки, ?tab=liked → Коллекция/Понравившиеся, ?tab=wall|gallery → Мой музей.
// Состояние — единое состояние приложения (core/state.js, ключ "hg:v3"): кошелёк, энергия, серия, XP, карточки, лайки; своё — в state.profile.
import { CARDS, META } from "../../assets/js/core/base-cards.js";
import { RARITY, buildCard, getStill, makeTile, releaseTiles, openPackFlow } from "../../assets/js/cards.js";
import { openPainting } from "../../assets/js/painting-modal.js";
import { get, update, commit, view, subscribe, resetAll, userName } from "../../assets/js/core/state.js";
import * as E from "../../assets/js/core/economy.js";
import { grant, spend } from "../../assets/js/core/rewards.js";
import { exposeDev } from "../../assets/js/core/dev.js";
import { bindHeader } from "../../assets/js/core/header.js";
import { bindLinks } from "../../assets/js/core/links.js";
import * as AC from "./assets/achievements.js";
import { MAX_PINS, RAR_ORDER, mainWall, roomHtml, pickerHtml, miniWall, groupBy, byRarity, worksWord } from "./assets/museum.js";
import { parseShare, openShare } from "./assets/share.js";

const MIN = 60e3, HOUR = 3600e3, DAY = 24 * HOUR;
const ENERGY_MAX = E.ENERGY_MAX, ENERGY_EVERY = E.ENERGY_EVERY; // правило энергии — core/economy.js
// Цены и правила — core/economy.js (значения Store). Подписи редкостей Profile — свои, ключи общие.
const PACK_PRICE = E.packPrice(E.PROFILE_PACK), FREEZE_PRICE = E.FREEZE_PRICE, REFILL_PRICE = E.REFILL_PRICE, FREEZE_MAX = E.FREEZE_MAX;
const CRAFT = E.CRAFT;
const DUP = E.DUP;
const DAY_REWARDS = [
  { kind: "coins", n: 50 }, { kind: "coins", n: 50 }, { kind: "shards", n: 10 }, { kind: "coins", n: 75 },
  { kind: "shards", n: 15 }, { kind: "coins", n: 100 }, { kind: "gift", n: 1 },
];
const XP_TRACK = [
  { xp: 150, kind: "frame", label: "Рамка «Дубовый багет»" },
  { xp: 300, kind: "coins", n: 100, label: "+100 монет" },
  { xp: 500, kind: "shards", n: 40, label: "+40 осколков" },
  { xp: 750, kind: "title", label: "Титул «Ценитель»" },
  { xp: 1050, kind: "pack", label: "Пак «Шедевры»" },
  { xp: 1400, kind: "frame", label: "Рамка «Золотой багет»" },
  { xp: 1800, kind: "shards", n: 150, label: "+150 осколков" },
  { xp: 2250, kind: "title", label: "Титул «Знаток барокко»" },
  { xp: 2750, kind: "pack", label: "Легендарный пак" },
];
const STYLE_POOL = [
  { name: "Барокко", total: 15, lessons: ["Что такое барокко", "Караваджо: свет и тень", "Рембрандт и групповой портрет", "Веласкес и придворная сцена", "Вермеер и тишина"] },
  { name: "Импрессионизм", total: 12, lessons: ["Пленэр", "Серии Моне", "Ренуар и свет на коже"] },
  { name: "Укиё-э", total: 10, lessons: ["Гравюра на дереве", "36 видов Фудзи", "Волна и перспектива"] },
  { name: "Романтизм", total: 12, lessons: ["Буря и драма", "Тёрнер и туман", "Жерико: факт как трагедия"] },
  { name: "Ренессанс", total: 14, lessons: ["Перспектива Брунеллески", "Леонардо и сфумато", "Микеланджело: тело как архитектура"] },
];
const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const $ = (s, r = document) => r.querySelector(s);
const fmt = (n) => Math.round(n).toLocaleString("ru-RU");
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
const rel = (t) => { const d = Date.now() - t; if (d < HOUR) return Math.max(1, Math.round(d / MIN)) + " мин назад"; if (d < DAY) return Math.round(d / HOUR) + " ч назад"; const n = Math.round(d / DAY); return n + " " + plural(n, "день", "дня", "дней") + " назад"; };
const clock = (ms) => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60; return h ? h + " ч " + String(m).padStart(2, "0") + " мин" : String(m).padStart(2, "0") + ":" + String(ss).padStart(2, "0"); };
const levelOf = E.levelOf, xpFor = E.xpFor; // формула уровня — core/economy.js
const bonusPct = (streak) => Math.min(50, Math.max(0, 10 * (streak - 1)));

/* ---------- состояние ---------- */
// Своё у профиля (подарки, трек XP, пулы, стили) — в state.profile; заполняется стартовым моком при первом запуске.
function profileSeed() {
  const now = Date.now(); const own = get().owned;
  const ids = ["met-437879", "met-436819", "met-436535", "met-36491", "met-436918", "met-437394"].filter((id) => own[id]);
  const recent = ids.map((id, i) => ({ id, t: own[id].t, src: i < 5 ? "Пак «Барокко»" : "Ежедневный подарок", dup: i === 1 ? DUP[byId[id].rarity] : 0 }));
  return {
    giftNext: 0,
    claimed: XP_TRACK.filter((r) => r.xp <= 1050).map((r) => r.xp), badges: ["Рамка «Дубовый багет»", "Титул «Ценитель»"],
    pulls: recent,
    styles: [{ name: "Барокко", done: 6 }, { name: "Импрессионизм", done: 9 }, { name: "Укиё-э", done: 2 }],
    since: now - 24 * DAY,
    testKit: false,
  };
}
if (!get().profile) update((s) => { s.profile = profileSeed(); });
// Лайки профиля — id карточек из общего списка likes (там же лайки World с id каталога)
const S = view("profile",
  { coins: "coins", shards: "shards", energy: "energy", energyAt: "energyAt", streak: "streak", freezes: "freezes", xp: "xp", cards: "owned" }, {},
  { likes: { get: (s) => s.likes.filter((id) => byId[id]), set: (s, v) => { s.likes = s.likes.filter((id) => !byId[id]).concat(v); } } });
const save = () => { commit(); };
function tickEnergy() { const ch = E.tickEnergy(get()); if (ch) save(); return ch; }
tickEnergy(); save();

const owned = () => CARDS.filter((c) => S.cards[c.id]);
const isLiked = (id) => S.likes.includes(id);
const likesOf = (id) => META[id].likes + (isLiked(id) ? 1 : 0);
const rarLabel = (r) => { const x = RARITY[r] || RARITY.common; return x.label + " · " + x.rank; };
const rarColor = (r) => RARITY[r].color || RARITY[r].capColor;

/* ---------- тосты ---------- */
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; $("#toasts").appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

/* ---------- иконки ---------- */
const I = {
  flame: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/></svg>',
  book: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/></svg>',
  cards: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="4" width="7" height="9" rx="1.2"/><rect x="13.5" y="4" width="7" height="9" rx="1.2"/><path d="M3.5 17h7M13.5 17h7M3.5 20h7M13.5 20h7"/></svg>',
  heart: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>',
  share: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/></svg>',
  cal: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  chev: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>',
  frame: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="4.5" width="17" height="15" rx="1.2"/><rect x="7.5" y="8.5" width="9" height="7"/></svg>',
  pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3z"/></svg>',
  plus: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
};

/* ---------- маршрутизация ---------- */
const TABS = [
  { id: "overview", label: "Обзор", icon: I.book },
  { id: "museum", label: "Мой музей", icon: I.frame },
  { id: "collection", label: "Коллекция", icon: I.cards },
  { id: "stats", label: "Статистика", icon: I.flame },
];
// старые значения ?tab= → новые (cards/liked дополнительно задают сегмент Коллекции)
const ALIAS = { boards: "collection", streak: "stats", libraries: "overview", credited: "overview", cards: "collection", liked: "collection", wall: "museum", gallery: "museum" };
const SEGS = ["all", "mine", "liked"], ROOMS = ["main", "style", "rarity", "liked"], SRCS = ["all", "mine", "liked"], SORTS = ["new", "liked", "copies"];
const SHARE = parseShare(location.search); // ?tab=museum&v=1&… — музей другого человека, только просмотр
function route() {
  const p = new URLSearchParams(location.search);
  const raw = p.get("tab") || "overview"; let tab = ALIAS[raw] || raw; if (!TABS.some((t) => t.id === tab)) tab = "overview";
  if (SHARE) tab = "museum";
  let seg = p.get("seg"); if (raw === "cards" && !seg) seg = "mine"; else if (raw === "liked") seg = "liked"; if (!SEGS.includes(seg)) seg = "all";
  const pick = (k, list, d) => (list.includes(p.get(k)) ? p.get(k) : d);
  return { tab, seg, room: pick("room", ROOMS, "main"), src: pick("src", SRCS, "all"), vis: pick("vis", ["public", "private"], "all"), sort: pick("sort", SORTS, "new"), rar: pick("rar", RAR_ORDER, "all"), cols: pick("cols", ["3", "4", "5", "6"], "3") };
}
let R = route();
function go(patch, { push = true } = {}) {
  R = Object.assign({}, R, patch);
  const p = SHARE ? new URLSearchParams(location.search) : new URLSearchParams({ tab: R.tab });
  const setp = (k, v, d) => { if (v !== d) p.set(k, v); else p.delete(k); };
  if (R.tab === "collection") {
    setp("seg", R.seg, "all"); setp("vis", R.seg === "mine" ? R.vis : "all", "all"); setp("sort", R.sort, "new"); setp("rar", R.rar, "all"); setp("cols", R.seg !== "liked" ? R.cols : "3", "3");
  }
  if (R.tab === "museum") { setp("room", R.room, "main"); setp("src", R.room === "style" || R.room === "rarity" ? R.src : "all", "all"); }
  const url = "?" + p.toString();
  if (push) history.pushState(null, "", url); else history.replaceState(null, "", url);
  render();
}
addEventListener("popstate", () => { R = route(); render(); });

/* ---------- каркас ---------- */
const app = $("#app");
app.innerHTML = '<aside class="p-side" id="side"></aside><section class="p-main"><div class="tabs-row"><nav class="tabs" id="tabs" aria-label="Разделы профиля"></nav><div class="tab-acts"><button class="txt-btn" data-act="goto-craft" type="button">Крафт</button><button class="txt-btn strong" data-act="goto-pack" type="button">' + I.plus + 'Открыть пак</button></div></div><div class="panel" id="panel"></div></section>';
const panel = $("#panel");

function renderSide() {
  if (SHARE) {
    $("#side").innerHTML = '<div class="p-ava" aria-hidden="true">' + esc(SHARE.name.charAt(0).toUpperCase()) + '</div><h1 class="p-name">' + esc(SHARE.name) + '</h1><div class="p-handle">@' + esc(SHARE.name) + '</div>';
    return;
  }
  const mine = owned();
  const styleCount = {}; const genreCount = {};
  mine.forEach((c) => { const m = META[c.id]; styleCount[m.style] = (styleCount[m.style] || 0) + 1; m.genres.forEach((g) => { genreCount[g] = (genreCount[g] || 0) + 1; }); });
  const topStyles = Object.entries(styleCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topGenres = Object.entries(genreCount).sort((a, b) => b[1] - a[1]).slice(0, 4).map((g) => g[0]);
  const lvl = levelOf(S.xp);
  const title = S.badges.filter((b) => b.startsWith("Титул")).slice(-1)[0];
  const since = new Date(S.since).toLocaleDateString("ru-RU", { month: "long", year: "numeric" }).replace(" г.", "");
  const sinceGen = since.replace(/^(\S+)/, (m) => ({ "январь": "января", "февраль": "февраля", "март": "марта", "апрель": "апреля", "май": "мая", "июнь": "июня", "июль": "июля", "август": "августа", "сентябрь": "сентября", "октябрь": "октября", "ноябрь": "ноября", "декабрь": "декабря" })[m.toLowerCase()] || m);
  $("#side").innerHTML =
    '<div class="p-ava" aria-hidden="true">' + esc(userName().charAt(0).toUpperCase()) + '</div>' +
    '<h1 class="p-name">' + esc(userName()) + '</h1>' +
    '<div class="p-handle">@' + esc(userName()) + (title ? " · " + esc(title.replace("Титул ", "")) : "") + '</div>' +
    '<p class="p-bio">Собираю барокко и морские пейзажи. Учусь видеть свет, как Вермеер.</p>' +
    '<div class="p-actions"><button class="btn-out" type="button" data-act="edit">Редактировать профиль</button></div>' +
    '<button class="btn-share side-share" type="button" data-act="share">' + I.share + 'Поделиться музеем</button>' +
    '<div class="p-follow"><span><b>12</b> подписчиков</span><span><b>8</b> подписок</span></div>' +
    '<div class="p-stats"><div><b>' + mine.length + '</b><span>карточек</span></div><div><b>' + lvl + '</b><span>уровень</span></div><div><b>' + S.streak + '</b><span>дн. подряд</span></div></div>' +
    '<div class="p-since">' + I.cal + '<span>В Heart Gallery с ' + esc(sinceGen) + '</span></div>' +
    '<div class="p-rule"></div>' +
    (R.tab === "overview" ? "" :
      '<div class="p-fav"><div class="fav-label">Любимые стили</div><div class="fav-bar"></div>' +
      topStyles.map(([s, n], i) => '<div class="fav-row"><i class="' + ["", "g", "l"][i] + '"></i><span>' + esc(s) + '</span><span>' + n + " " + plural(n, "карточка", "карточки", "карточек") + '</span></div>').join("") +
      '<div class="pills">' + topGenres.map((g) => '<span class="pill">' + esc(g) + '</span>').join("") + '</div>' +
      '<p class="fav-note">Считается по вашей коллекции. Другие видят это по общедоступным карточкам.</p></div>');
}

function renderTabs() {
  $("#tabs").innerHTML = TABS.map((t) => {
    const n = t.id === "collection" ? '<span class="n">' + owned().length + '</span>' : t.id === "stats" ? '<span class="n">' + S.streak + '</span>' : "";
    const icon = t.id === "stats" ? '<span class="fl">' + t.icon + '</span>' : t.icon;
    const q = t.id === "overview" ? "overview" : t.id;
    return '<a class="tab' + (R.tab === t.id ? " on" : "") + '" href="?tab=' + q + '" data-tab="' + t.id + '"' + (R.tab === t.id ? ' aria-current="page"' : "") + '>' + icon + t.label + n + '</a>';
  }).join("");
  $("#streak-chip-n").textContent = S.streak;
}

let panelAnim = true;
function render() {
  releaseTiles(panel);
  app.classList.toggle("wide", R.tab === "museum"); app.classList.toggle("is-share", !!SHARE);
  renderTabs(); renderSide();
  panel.innerHTML = "";
  panel.classList.remove("anim"); void panel.offsetWidth; if (panelAnim) panel.classList.add("anim");
  checkAch();
  ({ overview: renderOverview, museum: renderMuseum, collection: renderCollection, stats: renderStats })[R.tab]();
  document.title = SHARE ? "Музей " + SHARE.name + " · Heart Gallery" : userName() + " · " + TABS.find((t) => t.id === R.tab).label + " · Heart Gallery";
  panelAnim = true;
}
const rerender = () => { panelAnim = false; render(); };

/* ---------- модалка «Подробнее»: общий модуль assets/js/painting-modal.js (как в магазине) ---------- */
function openCard(c, still) {
  openPainting(c.id, { still: still || getStill(c), onChange: () => rerender() });
}
// still — статичная плитка без 3D-вращения (вкладка «Карточки» и «Недавно из паков»)
const tile = (c, i, animate = true, still = false) => makeTile(c, { index: i, animate: animate && panelAnim, onOpen: openCard, still });

/* ---------- Обзор ---------- */
function renderOverview() {
  const A = achList(), pins = pinIds().map((id) => byId[id]);
  panel.insertAdjacentHTML("beforeend",
    '<section class="ov-show"><div class="ov-ach"><div class="sec-head"><h2>Витрина достижений</h2><button class="txt-btn" type="button" data-act="goto-ach">Все · ' + A.filter((a) => a.done).length + " из " + A.length + '</button></div><div class="sc-row">' + AC.showcaseHtml(A) + '</div></div>' +
    '<div class="ov-mus"><div class="sec-head"><h2>Главная стена музея</h2><button class="txt-btn strong" type="button" data-tab="museum">Открыть музей</button></div>' +
    (pins.length ? miniWall(pins) : '<p class="empty">Закрепите любимые шедевры — они повиснут на главной стене.</p>') +
    '<div class="ov-mus-a"><button class="btn-share" type="button" data-act="share">' + I.share + 'Поделиться музеем</button><span class="muted">' + worksWord(unionCards().length) + ' · ' + pins.length + ' на стене</span></div></div></section><div class="sec-rule"></div>');
  const pulls = S.pulls.slice(0, 5);
  const head = '<div class="sec-head"><h2>Недавно из паков</h2><button class="txt-btn" type="button" disabled aria-disabled="true" title="Скоро">Посмотреть ещё</button></div>';
  panel.insertAdjacentHTML("beforeend", head);
  if (!pulls.length) panel.insertAdjacentHTML("beforeend", '<p class="empty">Пока пусто — откройте первый пак во вкладке «Статистика».</p>');
  else {
    const g = document.createElement("div"); g.className = "pgrid recent";
    pulls.forEach((p, i) => {
      const c = byId[p.id]; if (!c) return; const w = document.createElement("div"); w.className = "pc";
      w.appendChild(tile(c, i, true, true));
      w.insertAdjacentHTML("beforeend", '<div class="mono-meta recent-meta">' + esc(p.src) + " · " + rel(p.t) + '<br>' + (p.dup ? "повтор → +" + p.dup + " осколков" : rarLabel(c.rarity) + " · новая") + '</div>');
      g.appendChild(w);
    });
    panel.appendChild(g);
  }
  // Прогресс изучения стилей (вместо «Журнала работы»)
  const totalDone = S.styles.reduce((a, s) => a + s.done, 0);
  const pool = (n) => STYLE_POOL.find((p) => p.name === n);
  let html = '<div class="sec-rule"></div><div class="sec-head"><h2>Прогресс изучения стилей</h2><div class="sum"><b>' + totalDone + " " + plural(totalDone, "урок", "урока", "уроков") + '</b> пройдено с ' + new Date(S.since).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }) + '</div></div>' +
    '<div class="sec-sub">Текущий путь: ' + esc(S.styles[0].name) + '</div><div class="styles">';
  S.styles.forEach((s, i) => {
    const p = pool(s.name); const pct = Math.round((s.done / p.total) * 100);
    const next = s.done >= p.total ? "Путь пройден" : "Следующий урок: «" + p.lessons[s.done % p.lessons.length] + "»";
    html += '<div class="st"><div class="st-top"><b>' + esc(s.name) + '</b>' + (i === 0 ? '<span class="tag">Основной</span>' : "") + '<span class="les">' + s.done + " / " + p.total + ' уроков</span><span class="pct">' + pct + '%</span></div>' +
      '<div class="st-bar" role="progressbar" aria-label="' + esc(s.name) + '" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%;animation-delay:' + (150 + i * 90) + 'ms"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div>' +
      '<div class="st-next mono-meta"><span>' + esc(next) + '</span><span>' + (pct < 25 ? "Введение" : pct < 50 ? "Мастера" : pct < 75 ? "Техники" : pct < 100 ? "Экзамен" : "Готово") + '</span></div></div>';
  });
  html += '</div><div class="legend"><span>Меньше</span><i></i><i class="f"></i><span>Пройдено</span><span class="sp"></span><span>· 4 этапа: введение, мастера, техники, экзамен</span></div>';
  const free = STYLE_POOL.filter((p) => !S.styles.some((s) => s.name === p.name));
  if (free.length) html += '<div style="margin-top:16px"><button class="txt-btn" type="button" data-act="add-style">' + I.plus + 'Добавить стиль: ' + esc(free[0].name) + '</button></div>';
  panel.insertAdjacentHTML("beforeend", html);
  panel.insertAdjacentHTML("beforeend", '<div class="sec-rule"></div><div id="ach-sec"><div class="sec-head"><h2>Достижения</h2><div class="sum"><b>' + A.filter((a) => a.done).length + '</b> из ' + A.length + ' получено</div></div>' +
    '<div class="filters ach-f"><div class="fgroup">' + [["all", "Все"], ["done", "Получены"], ["todo", "В процессе"]].map(([k, l]) => '<button class="fbtn' + (achFilter === k ? " on" : "") + '" type="button" data-act="ach-filter" data-v="' + k + '" aria-pressed="' + (achFilter === k) + '">' + l + '</button>').join("") + '</div>' +
    '<div class="tiers">' + Object.entries(AC.TIERS).map(([k, t]) => '<span class="tier t-' + k + '">' + t.label + '</span>').join("") + '</div></div>' +
    '<div class="ach-grid" id="ach-grid">' + AC.gridHtml(A, achFilter) + '</div></div>');
}

/* ---------- достижения ---------- */
let achFilter = "all";
function achStats() {
  const mine = owned();
  const w = wallState();
  const atLeast = (min) => mine.filter((c) => E.rankIndex(c.rarity) >= E.rankIndex(min)).length;
  return { owned: mine.length, liked: S.likes.length, pub: mine.filter((c) => S.cards[c.id].vis === "public").length, rareUp: atLeast("epic"), epicUp: atLeast("epic"), legendary: atLeast("legendary"),
    movs: new Set(mine.map((c) => META[c.id].style).filter(Boolean)).size, dups: mine.filter((c) => S.cards[c.id].n > 1).length, pins: w ? pinIds().length : 0, streak: S.streak, level: levelOf(S.xp), lessons: S.styles.reduce((a, s) => a + s.done, 0) };
}
const achList = () => AC.compute(achStats());
// Новые достижения: при первом запуске молча запоминаем уже полученные, дальше — тост о каждом новом
function checkAch() {
  if (SHARE) return;
  const done = achList().filter((a) => a.done); const ids = done.map((a) => a.id);
  if (!Array.isArray(S.achSeen)) { S.achSeen = ids; save(); return; }
  const fresh = done.filter((a) => !S.achSeen.includes(a.id)); if (!fresh.length) return;
  S.achSeen = ids; save(); setTimeout(() => toast("Достижение: «" + fresh[0].name + "»" + (fresh.length > 1 ? " и ещё " + (fresh.length - 1) : "")), 400);
}

/* ---------- Коллекция: Все / Мои карточки / Понравившиеся ---------- */
const likedCards = () => S.likes.map((id) => byId[id]).filter(Boolean);
const unionCards = () => { const m = new Map(); owned().forEach((c) => m.set(c.id, c)); likedCards().forEach((c) => m.set(c.id, c)); return [...m.values()]; };
const addedAt = (c) => (S.cards[c.id] && S.cards[c.id].t) || (get().likesAt && get().likesAt[c.id]) || 0;
const rarOk = (c) => R.rar === "all" || c.rarity === R.rar;
function sortCards(list, sort) {
  const by = { new: (a, b) => addedAt(b) - addedAt(a), liked: (a, b) => likesOf(b.id) - likesOf(a.id), copies: (a, b) => META[b.id].copies - META[a.id].copies };
  if (sort === "new" && R.seg === "liked") return list.slice().sort((a, b) => S.likes.indexOf(b.id) - S.likes.indexOf(a.id));
  return list.slice().sort(by[sort] || by.new);
}
function filtersHtml(withVis, withCols) {
  const b = (k, v, label) => '<button class="fbtn' + (R[k] === v ? " on" : "") + '" type="button" data-f="' + k + '" data-v="' + v + '"' + (R[k] === v ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + label + '</button>';
  const rar = '<select class="sel-mini" data-rar aria-label="Редкость"><option value="all">Любая редкость</option>' + RAR_ORDER.map((k) => '<option value="' + k + '"' + (R.rar === k ? " selected" : "") + '>' + rarLabel(k) + '</option>').join("") + '</select>';
  return '<div class="filters">' +
    (withVis ? '<div class="fgroup">' + b("vis", "all", "Все") + b("vis", "public", "Общедоступные") + b("vis", "private", "Приватные") + '</div>' : '<div></div>') +
    '<div class="fgroup">' + b("sort", "new", "Новые") + b("sort", "liked", "Больше всего лайков") + b("sort", "copies", "Больше всего копий") + '<span class="fdiv"></span>' + rar + (withCols ? '<span class="fdiv"></span><span class="flabel">В ряд</span>' + ["3", "4", "5", "6"].map((n) => b("cols", n, n)).join("") : "") + '</div></div>';
}
const heartBtn = (id) => '<button class="heart-btn' + (isLiked(id) ? " on" : "") + '" type="button" data-act="like" data-id="' + id + '" aria-pressed="' + isLiked(id) + '" aria-label="Нравится">' + I.heart + fmt(likesOf(id)) + '</button>';
const pinBtn = (id) => '<button class="pin-btn' + (pinIds().includes(id) ? " on" : "") + '" type="button" data-act="pin" data-id="' + id + '" aria-pressed="' + pinIds().includes(id) + '" title="На главную стену музея" aria-label="На главную стену музея">' + I.pin + '</button>';
function segHtml() {
  const n = { all: unionCards().length, mine: owned().length, liked: S.likes.length };
  return '<div class="seg" role="group" aria-label="Что показывать">' + [["all", "Все"], ["mine", "Мои карточки"], ["liked", "Понравившиеся"]].map(([id, l]) => '<button class="sbtn' + (R.seg === id ? " on" : "") + '" type="button" data-f="seg" data-v="' + id + '" aria-pressed="' + (R.seg === id) + '">' + l + '<span>' + n[id] + '</span></button>').join("") + '</div>';
}
function renderCollection() {
  panel.insertAdjacentHTML("beforeend", segHtml());
  ({ all: renderAllCards, mine: renderCards, liked: renderLiked })[R.seg]();
}
// Одна ячейка сетки: плитка + бейджи + действия (владение определяет, что показывать)
function cardCell(c, idx) {
  const o = S.cards[c.id]; const w = document.createElement("div"); w.className = "pc"; w.dataset.id = c.id;
  w.appendChild(tile(c, idx % 8, true, true));
  w.insertAdjacentHTML("afterbegin", (o ? '<span class="vis ' + (o.vis === "public" ? "pub" : "prv") + '"><i></i>' + (o.vis === "public" ? "Общедоступная" : "Приватная") + '</span>' + (o.n > 1 ? '<span class="cnt">×' + o.n + '</span>' : "") : '<span class="vis lk"><i></i>Понравилась</span>'));
  w.insertAdjacentHTML("beforeend", '<div class="pc-meta"><div class="mono-meta">' + rarLabel(c.rarity) + ' · ' + (o ? rel(o.t) : "крафт " + CRAFT[c.rarity] + " осколков") + '<br>' + fmt(META[c.id].copies) + " копий" + '</div><div class="pc-acts">' + heartBtn(c.id) + pinBtn(c.id) +
    (o ? (o.vis === "public" ? '<button class="pub-btn ghost" type="button" data-act="vis" data-id="' + c.id + '">Скрыть</button>' : '<button class="pub-btn" type="button" data-act="vis" data-id="' + c.id + '">Опубликовать</button>') : "") + '</div></div>');
  return w;
}
function renderAllCards() {
  panel.insertAdjacentHTML("beforeend", filtersHtml(false, true));
  const all = unionCards(); const list = sortCards(all.filter(rarOk), R.sort);
  panel.insertAdjacentHTML("beforeend", '<div class="showing">Показано ' + list.length + " из " + all.length + '</div>');
  if (!list.length) { panel.insertAdjacentHTML("beforeend", '<p class="empty">С такой редкостью пока ничего нет.</p>'); return; }
  const g = document.createElement("div"); g.className = "pgrid cols"; g.style.setProperty("--cols", R.cols);
  list.forEach((c, i) => g.appendChild(cardCell(c, i)));
  panel.appendChild(g);
  panel.insertAdjacentHTML("beforeend", '<p class="foot-note">Здесь и ваши карточки, и работы, которые вам понравились. Из любой можно собрать главную стену своего музея — значок кнопки-булавки на карточке.</p>');
}

/* ---------- Мои карточки ---------- */
function renderCards() {
  panel.insertAdjacentHTML("beforeend", filtersHtml(true, true));
  const all = owned();
  const list = sortCards(all.filter((c) => (R.vis === "all" || S.cards[c.id].vis === R.vis) && rarOk(c)), R.sort);
  panel.insertAdjacentHTML("beforeend", '<div class="showing">Показано ' + list.length + " из " + all.length + '</div>');
  const groups = R.vis === "all"
    ? [["public", "Общедоступные · видны всем"], ["private", "Приватные · только вы"]]
    : [[R.vis, R.vis === "public" ? "Общедоступные · видны всем" : "Приватные · только вы"]];
  let idx = 0;
  for (const [vis, label] of groups) {
    const items = list.filter((c) => S.cards[c.id].vis === vis);
    panel.insertAdjacentHTML("beforeend", '<div class="group-label">' + label + " · " + items.length + '</div>');
    if (!items.length) { panel.insertAdjacentHTML("beforeend", '<p class="empty">' + (vis === "public" ? "Вы ещё ничего не опубликовали." : "Приватных карточек нет.") + '</p>'); continue; }
    const g = document.createElement("div"); g.className = "pgrid cols"; g.style.setProperty("--cols", R.cols);
    items.forEach((c) => g.appendChild(cardCell(c, idx++)));
    panel.appendChild(g);
  }
  panel.insertAdjacentHTML("beforeend", '<p class="foot-note">Публикация показывает карточку на вашей странице и в «Галерее мира»: другие смогут поставить лайк и сделать копию к себе. Приватные карточки видите только вы — их можно опубликовать в любой момент и снова скрыть. В ссылку «Поделиться музеем» попадают только общедоступные.</p>');
}

/* ---------- Понравившиеся ---------- */
function renderLiked() {
  panel.insertAdjacentHTML("beforeend", filtersHtml(false, false));
  const list = sortCards(likedCards().filter(rarOk), R.sort);
  panel.insertAdjacentHTML("beforeend", '<div class="showing">Показано ' + list.length + " из " + S.likes.length + '</div>');
  if (!list.length) { panel.insertAdjacentHTML("beforeend", '<p class="empty">' + (S.likes.length ? "С такой редкостью понравившихся нет." : "Нажмите на сердце у карточки — и она будет ждать вас здесь.") + '</p>'); return; }
  const g = document.createElement("div"); g.className = "lgrid";
  list.forEach((c, i) => {
    const o = S.cards[c.id]; const w = document.createElement("article"); w.className = "lk"; w.dataset.id = c.id;
    const art = document.createElement("div"); art.className = "lk-art";
    art.appendChild(tile(c, i));
    art.insertAdjacentHTML("beforeend", '<button class="lk-heart" type="button" data-act="unlike" data-id="' + c.id + '" aria-label="Убрать из понравившихся">' + I.heart + fmt(likesOf(c.id)) + '</button>');
    art.addEventListener("click", (e) => { if (e.target === art) openCard(c); });
    w.appendChild(art);
    w.insertAdjacentHTML("beforeend", '<div class="lk-title">' + esc(c.title) + '</div><div class="lk-by">автор — ' + esc(c.artist) + '</div><p class="lk-desc">' + esc(c.text) + '</p>' +
      '<div class="lk-foot">' + (o ? '<span class="chip own">В коллекции' + (o.n > 1 ? " ×" + o.n : "") + '</span>' : '<span class="chip">Крафт · ' + CRAFT[c.rarity] + ' осколков</span>') + '<span class="chip">' + esc(META[c.id].style) + '</span>' + pinBtn(c.id) +
      '<span class="mono-meta"><span style="color:' + rarColor(c.rarity) + '">' + rarLabel(c.rarity) + '</span> · ' + esc(c.technique) + " · " + fmt(META[c.id].copies) + ' копий</span></div>');
    g.appendChild(w);
  });
  panel.appendChild(g);
}

/* ---------- Мой музей ---------- */
let wallEdit = false; const openRooms = new Set();
const wallState = () => (S.wall && Array.isArray(S.wall.pins) ? S.wall : null);
const autoPins = () => owned().slice().sort((a, b) => rarRank(a.rarity) - rarRank(b.rarity) || S.cards[b.id].n - S.cards[a.id].n || S.cards[b.id].t - S.cards[a.id].t).slice(0, MAX_PINS).map((c) => c.id);
const rarRank = (r) => RAR_ORDER.indexOf(r);
const pinIds = () => (wallState() ? wallState().pins : autoPins()).filter((id) => byId[id] && (S.cards[id] || isLiked(id))).slice(0, MAX_PINS);
const setPins = (ids) => { S.wall = { pins: ids.slice(0, MAX_PINS) }; save(); };
const likedTag = (c) => (S.cards[c.id] ? "" : "liked");
const editTag = (c) => (S.cards[c.id] ? (S.cards[c.id].vis === "private" ? "private" : "") : "liked");
const PLURAL = { common: "Обычные", uncommon: "Необычные", rare: "Редкие", epic: "Эпические", iconic: "Знаковые", sublime: "Возвышенные", legendary: "Легендарные", divine: "Божественные" };
function museumSrc() {
  const pool = R.src === "mine" ? owned() : R.src === "liked" ? likedCards() : unionCards();
  return pool;
}
function renderMuseum() {
  const ro = !!SHARE; let pins, pool, name, sub;
  if (ro) {
    pins = SHARE.pin.map((id) => byId[id]).filter(Boolean); const rest = SHARE.rest.map((id) => byId[id]).filter(Boolean);
    pool = pins.concat(rest.filter((c) => !pins.includes(c))); name = SHARE.name;
    sub = SHARE.n + " карточек · уровень " + SHARE.level + " · общедоступных: " + SHARE.pub;
    panel.insertAdjacentHTML("beforeend", '<div class="share-banner">' + I.share + '<span>Вы смотрите музей <b>' + esc(name) + '</b> — только общедоступные работы.</span><a class="btn-out" href="?tab=museum">Собрать свой музей</a></div>');
  } else {
    pins = pinIds().map((id) => byId[id]); pool = unionCards(); name = userName();
    sub = worksWord(pool.length) + " · " + pins.length + " на главной стене · " + owned().filter((c) => S.cards[c.id].vis === "public").length + " общедоступных";
  }
  const room = ro && R.room === "liked" ? "main" : R.room;
  const head = '<div class="mus-head"><div><p class="eyebrow">Личный музей</p><h2 class="mus-title">Музей <em>' + esc(name) + '</em></h2><p class="mus-sub">' + sub + '</p></div><div class="mus-acts">' +
    (ro ? '' : '<button class="btn-share" type="button" data-act="share">' + I.share + 'Поделиться музеем</button><button class="btn-out" type="button" data-act="wall-edit" aria-pressed="' + wallEdit + '">' + (wallEdit ? "Готово" : "Развесить шедевры") + '</button>') + '</div></div>';
  const rooms = ro ? [["main", "Главная стена"], ["style", "По направлениям"], ["rarity", "По редкости"]] : [["main", "Главная стена"], ["style", "По направлениям"], ["rarity", "По редкости"], ["liked", "Понравившиеся"]];
  const srcs = !ro && (room === "style" || room === "rarity") ? '<div class="fgroup"><span class="flabel">Показывать</span>' + [["all", "Все"], ["mine", "Мои"], ["liked", "Понравившиеся"]].map(([k, l]) => '<button class="fbtn' + (R.src === k ? " on" : "") + '" type="button" data-f="src" data-v="' + k + '">' + l + '</button>').join("") + '</div>' : "";
  const tabs = '<div class="mus-tabs"><div class="mtabs">' + rooms.map(([id, l]) => '<button class="mtab' + (room === id ? " on" : "") + '" type="button" data-f="room" data-v="' + id + '">' + l + '</button>').join("") + '</div>' + srcs + '</div>';
  let body = "";
  const src = ro ? pool : room === "liked" ? likedCards() : museumSrc();
  if (room === "main") {
    body = mainWall(pins, { edit: wallEdit && !ro, tagOf: wallEdit ? editTag : likedTag });
    if (!ro && !wallState() && !wallEdit && pins.length) body += '<p class="muted mus-hint">Стена подобрана автоматически по редкости. Нажмите «Развесить шедевры», чтобы выбрать свои.</p>';
    if (wallEdit && !ro) body += pickerHtml(pool.slice().sort(byRarity), pinIds(), editTag);
    const cnt = RAR_ORDER.map((k) => [k, (ro ? pool : pool).filter((c) => c.rarity === k).length]).filter((x) => x[1]);
    if (cnt.length) body += '<div class="rar-row">' + cnt.map(([k, n]) => '<span class="rr" data-r="' + k + '"><i></i>' + PLURAL[k] + ' <b>' + n + '</b></span>').join("") + '</div>';
  } else if (room === "style") {
    const groups = [...groupBy(src, (c) => META[c.id].style || "Другое")].sort((a, b) => b[1].length - a[1].length);
    body = groups.length ? groups.map(([k, list]) => roomHtml("s:" + k, k, "Зал · направление", list.slice().sort(byRarity), { open: openRooms.has("s:" + k), tagOf: likedTag })).join("") : '<p class="empty">В этом разделе пока нет работ.</p>';
  } else if (room === "rarity") {
    const g = groupBy(src, (c) => E.normalizeRarity(c.rarity));
    body = RAR_ORDER.filter((k) => g.has(k)).map((k) => roomHtml("r:" + k, PLURAL[k] + " · " + (RARITY[k] || RARITY.common).rank, "Зал · редкость", g.get(k), { open: openRooms.has("r:" + k), tagOf: likedTag })).join("") || '<p class="empty">В этом разделе пока нет работ.</p>';
  } else {
    body = src.length ? roomHtml("liked", "Понравившиеся", "Зал · любимое", src.slice().sort(byRarity), { open: openRooms.has("liked"), tagOf: (c) => (S.cards[c.id] ? "" : "liked") }) : '<p class="empty">Нажмите на сердце у карточки — работа появится в этом зале.</p>';
  }
  panel.insertAdjacentHTML("beforeend", head + tabs + '<div class="mus-body">' + body + '</div>');
}
// Модель для «Поделиться»: только общедоступное (приватные карточки не выходят за пределы устройства)
function shareModel() {
  const mine = owned(); const pubCards = mine.filter((c) => S.cards[c.id].vis === "public");
  const pin = pinIds().map((id) => byId[id]); const ok = pin.filter((c) => (S.cards[c.id] ? S.cards[c.id].vis === "public" : true));
  const pins = ok.length ? ok : pubCards.slice().sort(byRarity).slice(0, MAX_PINS); const set = new Set(pins.map((c) => c.id));
  return { name: userName(), level: levelOf(S.xp), n: mine.length, pub: pubCards.length, rare: mine.filter((c) => E.rankIndex(c.rarity) >= E.rankIndex("epic")).length, likes: S.likes.length,
    pins, rest: pubCards.filter((c) => !set.has(c.id)).sort(byRarity), hiddenPins: pin.length - ok.length };
}
function publishPinned() {
  let n = 0; pinIds().forEach((id) => { const o = S.cards[id]; if (o && o.vis !== "public") { o.vis = "public"; n++; } });
  if (n) { save(); toast("Опубликовано закреплённых: " + n); rerender(); }
}
function togglePin(id) {
  const cur = pinIds(); const i = cur.indexOf(id);
  if (i >= 0) cur.splice(i, 1); else { if (cur.length >= MAX_PINS) return toast("На главной стене максимум " + MAX_PINS + " работ — снимите одну"), false; cur.push(id); }
  setPins(cur); return true;
}

/* ---------- Статистика ---------- */
let econOpen = false, packGenre = "Любой", craftSel = "";
const GENRES = ["Любой"].concat([...new Set(CARDS.flatMap((c) => META[c.id].genres))]);
function dayReward(day) { return DAY_REWARDS[(day - 1) % 7]; }
function rewardShort(r) { return r.kind === "coins" ? "+" + r.n + " мон." : r.kind === "shards" ? "+" + r.n + " оск." : "подарок"; }
function rewardLong(r, withBonus) {
  if (r.kind === "coins") { const b = bonusPct(S.streak); return "+" + r.n + " монет" + (withBonus && b ? " (+" + b + "% за серию = " + Math.round(r.n * (1 + b / 100)) + ")" : ""); }
  if (r.kind === "shards") return "+" + r.n + " осколков";
  return "бесплатный жанровый пак и +30 осколков";
}
const giftReady = () => Date.now() >= S.giftNext;
function streakLine() {
  const next = S.streak + 1, r = dayReward(next);
  return giftReady()
    ? "День " + S.streak + " засчитан. Награда дня " + next + " уже ждёт: <b>" + rewardLong(r, true) + "</b> — заберите в «Ежедневном подарке»."
    : "День " + S.streak + " засчитан. День " + next + ' откроется через <b data-live="gift">' + clock(S.giftNext - Date.now()) + "</b>: <b>" + rewardLong(r, true) + "</b>.";
}
function renderStats() {
  tickEnergy();
  const lvl = levelOf(S.xp), lo = xpFor(lvl), hi = xpFor(lvl + 1), b = bonusPct(S.streak);
  const weekStart = Math.max(0, Math.floor((giftReady() ? S.streak : S.streak - 1) / 7) * 7);
  let week = '<ol class="week"><span class="track" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(0, ((Math.min(S.streak, weekStart + 7) - weekStart - 1) / 6) * 100)) + '%"></i></span>';
  for (let d = weekStart + 1; d <= weekStart + 7; d++) {
    const st = d <= S.streak ? "done" : d === S.streak + 1 ? "next" + (giftReady() ? " claim" : "") : "future";
    week += '<li class="' + st + '"><span class="dn">' + d + '</span><span class="dot">' + (d <= S.streak ? I.check : "") + '</span><span class="rw">' + rewardShort(dayReward(d)) + '</span></li>';
  }
  week += "</ol>";
  const energyLine = S.energy >= ENERGY_MAX ? "Полная" : '+1 через <span data-live="energy">' + clock(S.energyAt + ENERGY_EVERY - Date.now()) + "</span>";
  const testKit = !!(get().profile && get().profile.testKit);
  const top =
    '<div class="s-top"><div>' +
      '<div class="s-streak"><span class="fl">' + I.flame.replace('width="14" height="14"', 'width="22" height="22"') + '</span><span class="big">' + S.streak + '</span><span class="lbl">' + plural(S.streak, "день", "дня", "дн.") + ' подряд</span>' + (b ? '<span class="bonus">+' + b + "% к монетам</span>" : "") + (S.freezes ? '<span class="bonus" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">❄ ' + S.freezes + " заморозк" + (S.freezes === 1 ? "а" : "и") + "</span>" : "") + '</div>' +
      '<p class="s-line" id="s-line">' + streakLine() + '</p>' + week +
    '</div><div class="s-vr"></div><div class="bal"><div class="lbl2">Баланс</div><div class="bal-rows" style="margin-top:8px">' +
      '<div class="bal-row big"><span class="ic">◎</span>Монеты<b>' + fmt(S.coins) + '</b></div>' +
      '<div class="bal-row"><span class="ic">◆</span>Осколки<b>' + fmt(S.shards) + '</b></div>' +
      '<div class="bal-row"><span class="ic">◌</span>Эхо<b>' + fmt((get().workshop && get().workshop.echo) || 0) + '</b></div>' +
      '<div class="bal-row"><span class="ic">✦</span>Эссенции<b>' + fmt(Object.values((get().workshop && get().workshop.ess) || {}).reduce((a, n) => a + (n || 0), 0)) + '</b></div>' +
      '<div class="bal-row"><span class="ic">⚡</span>Энергия<b>' + S.energy + " / " + ENERGY_MAX + '</b></div>' +
      '<div class="bal-sub mono-meta"><span>' + energyLine + '</span><button class="mini" type="button" data-act="quiz"' + (S.energy < 1 ? " disabled" : "") + '>Квиз · −1 ⚡</button></div>' +
    '</div><div class="xp"><div class="xp-top"><b>Уровень ' + lvl + '</b><span>' + fmt(hi - S.xp) + " XP до уровня " + (lvl + 1) + '</span></div><div class="xp-bar"><i style="width:' + ((S.xp - lo) / (hi - lo)) * 100 + '%"></i></div><div class="mono-meta" style="margin-top:6px">' + fmt(S.xp) + ' XP всего</div></div></div></div>';

  // карточки действий
  const need = (have, price, unit) => have >= price ? null : "Нужно ещё " + fmt(price - have) + " " + unit;
  const missing = CARDS.filter((c) => !S.cards[c.id] && E.channels(c.rarity).craft && CRAFT[c.rarity] != null).sort((a, b2) => CRAFT[a.rarity] - CRAFT[b2.rarity]);
  if (craftSel && !missing.some((c) => c.id === craftSel)) craftSel = "";
  const craftCost = craftSel ? CRAFT[byId[craftSel].rarity] : 0;
  const nextXp = XP_TRACK.find((r) => !S.claimed.includes(r.xp));
  const act = (id, ic, title, desc, extra, btnLabel, disabled, ready) =>
    '<div class="act" id="act-' + id + '"><div class="act-h"><span class="ic">' + ic + '</span>' + title + '</div><p>' + desc + '</p>' + (extra || "") + '<span class="grow"></span><button class="act-btn' + (ready ? " ready" : "") + '" type="button" data-act="' + id + '"' + (disabled ? " disabled" : "") + '>' + btnLabel + '</button></div>';
  const pn = need(S.coins, PACK_PRICE, "монет");
  const cn = craftSel ? need(S.shards, craftCost, "осколков") : null;
  const fn = S.freezes >= FREEZE_MAX ? "Максимум 2 заморозки" : need(S.coins, FREEZE_PRICE, "монет");
  const rn = S.energy >= ENERGY_MAX ? "Энергия уже полная" : need(S.coins, REFILL_PRICE, "монет");
  const acts =
    act("pack", "▦", "Жанровый пак", "5 случайных картин выбранного жанра. Повторы превращаются в осколки.",
      '<select class="sel" data-sel="genre" aria-label="Жанр пака">' + GENRES.map((g) => '<option' + (g === packGenre ? " selected" : "") + '>' + esc(g) + '</option>').join("") + '</select>',
      pn || PACK_PRICE + " монет", !!pn) +
    act("craft", "◆", "Крафт картины", "Соберите недостающую картину из осколков: " + E.craftSpanText() + ".",
      '<select class="sel" data-sel="craft" aria-label="Картина для крафта"><option value="">Выберите картину…</option>' + missing.map((c) => '<option value="' + c.id + '"' + (c.id === craftSel ? " selected" : "") + '>' + esc(c.title) + " · " + rarLabel(c.rarity).toLowerCase() + " · " + CRAFT[c.rarity] + '</option>').join("") + '</select>' +
      '<a class="txt-btn strong" href="../workshop/index.html">Мастерская</a>',
      !missing.length ? "Коллекция собрана" : !craftSel ? "От " + CRAFT.common + " осколков" : cn || "Скрафтить за " + craftCost + " осколков", !missing.length || !craftSel || !!cn) +
    act("gift", "✦", "Ежедневный подарок", "Награда дня серии: " + rewardLong(dayReward(S.streak + 1), false) + ". Засчитывает день и даёт XP.", "",
      giftReady() ? "Забрать" : 'Через <span data-live="gift2">' + clock(S.giftNext - Date.now()) + "</span>", !giftReady(), giftReady()) +
    act("xp", "★", "Награды за XP", nextXp ? "Ближайшая: <b>" + nextXp.label + "</b> на " + fmt(nextXp.xp) + " XP. Открывает рамки, титулы, монеты, осколки и паки." : "Все награды трека получены.", "",
      !nextXp ? "Всё получено" : S.xp >= nextXp.xp ? "Забрать" : "Осталось " + fmt(nextXp.xp - S.xp) + " XP", !nextXp || S.xp < nextXp.xp, nextXp && S.xp >= nextXp.xp) +
    act("freeze", "❄", "Заморозка серии", "Сохраняет серию, если пропустите день. У вас " + S.freezes + " из " + FREEZE_MAX + ".", "",
      fn || FREEZE_PRICE + " монет", !!fn) +
    act("refill", "⚡", "Пополнить энергию", "Сразу до " + ENERGY_MAX + " единиц — для квизов и уроков без ожидания.", "",
      rn || REFILL_PRICE + " монет", !!rn);

  panel.insertAdjacentHTML("beforeend",
    '<div class="scard">' + top + '<div class="s-rule"></div>' +
    '<div class="s-head"><h3>Потратить ресурсы</h3><span>Траты не снижают уровень.</span></div><div class="acts">' + acts + '</div>' +
    '<div class="s-rule"></div><div class="s-foot"><p>Серия увеличивает награду в монетах до +50%. ' + E.energyRegenText() + '.</p>' +
    '<button class="prof-toggle" type="button" data-act="test-kit" aria-pressed="' + testKit + '"><span class="prof-sw" aria-hidden="true"></span><span>Тестовый набор</span></button>' +
    '<button class="econ-toggle" type="button" data-act="econ" aria-expanded="' + econOpen + '">Как устроена экономика' + I.chev + '</button></div>' +
    '<div class="econ"' + (econOpen ? "" : " hidden") + ' id="econ">' +
      '<div><b>◎ Монеты</b><p>За квизы, уроки, картину дня и квесты. Тратятся на паки, заморозки и энергию.</p></div>' +
      '<div><b>◆ Осколки</b><p>Падают из повторов в паках и из наград серии. ' + E.craftRuleText() + '.</p></div>' +
      '<div><b>⚡ Энергия</b><p>' + E.energyRuleText() + '. Квиз стоит 1, урок — 2.</p></div>' +
      '<div><b>🔥 Серия</b><p>Каждый день подряд добавляет 10% к монетам, до +50%. Пропуск обнуляет серию, если нет заморозки.</p></div>' +
      '<div><b>★ XP</b><p>За уроки, практику и экзамены. Уровень растёт и никогда не падает; трек XP открывает рамки, титулы, монеты, осколки и паки.</p></div>' +
    '</div></div>');
}

/* ---------- действия ---------- */
function drawPack(genre) {
  const planned = E.planPackRarities(E.PACK_ODDS.std, E.PACK_SIZE, get().pity, "rare");
  const pool = CARDS.slice(); const out = [];
  const take = (list) => { const c = list[(Math.random() * list.length) | 0]; pool.splice(pool.indexOf(c), 1); return c; };
  for (const r of planned) {
    const genreOk = (c) => genre === "Любой" || (META[c.id].genres || []).includes(genre);
    const prefer = pool.filter((c) => c.rarity === r && genreOk(c));
    const same = pool.filter((c) => c.rarity === r);
    if (prefer.length || same.length) { out.push(take(prefer.length ? prefer : same)); continue; }
    let best = null, bd = 99;
    for (const c of pool) { const d = Math.abs(E.rankIndex(c.rarity) - E.rankIndex(r)); if (d < bd) { bd = d; best = c.rarity; } }
    const near = pool.filter((c) => c.rarity === best);
    if (near.length) out.push(take(near));
  }
  if (!out.some((c) => E.rankIndex(c.rarity) >= E.rankIndex("rare"))) {
    const up = pool.filter((c) => E.rankIndex(c.rarity) >= E.rankIndex("rare")).sort((a, b) => E.rankIndex(a.rarity) - E.rankIndex(b.rarity))[0];
    if (up) out[out.length - 1] = up;
  }
  E.commitPity(get().pity, out.map((c) => c.rarity));
  return out;
}
function applyTestKit() {
  grant({ coins: 1000, shards: 1000 }, "Profile: тестовый набор", { save: false });
  const now = Date.now();
  for (let i = 0; i < 30; i++) {
    const c = CARDS[(Math.random() * CARDS.length) | 0];
    const t = now + i;
    const o = S.cards[c.id];
    if (o) { o.n++; o.t = t; }
    else S.cards[c.id] = { n: 1, vis: "private", t };
  }
  save();
}

function grantCards(list, src) {
  const now = Date.now(); let fresh = 0, dupSh = 0;
  list.forEach((c, i) => {
    const t = now + i; const o = S.cards[c.id];
    if (o) { o.n++; o.t = t; grant({ shards: DUP[c.rarity] }, "Profile: повтор «" + c.title + "»", { save: false }); dupSh += DUP[c.rarity]; S.pulls.unshift({ id: c.id, t, src, dup: DUP[c.rarity] }); }
    else { S.cards[c.id] = { n: 1, vis: "private", t }; fresh++; S.pulls.unshift({ id: c.id, t, src, dup: 0 }); }
  });
  S.pulls = S.pulls.slice(0, 30);
  return { fresh, dupSh };
}
let flow = null;
async function runPack(name, list, note) {
  const layer = $("#pack-layer");
  const old = $("#pack-btn"); const btn = old.cloneNode(false); btn.textContent = "Открыть"; btn.disabled = true; old.replaceWith(btn);
  $("#pack-holder").innerHTML = ""; $("#pack-holder").className = "pack-holder"; $("#pack-cards").innerHTML = ""; $("#pack-cards").className = "pack-cards";
  $("#pack-sub").textContent = "Пак «" + name + "» · 5 картин · у каждой своя редкость";
  const pity = $("#pack-pity"); if (pity) pity.textContent = E.pityText(get().pity);
  $("#pack-note").textContent = "";
  layer.hidden = false; document.body.style.overflow = "hidden";
  const built = await Promise.all(list.map((c) => buildCard(c)));
  btn.disabled = false;
  flow = openPackFlow(built, { packName: name, onDone: closePack, doneLabel: "В коллекцию", shuffleCards: true });
  btn.addEventListener("click", () => { if (flow && flow.state() === "opened") $("#pack-note").textContent = ""; });
  const obs = new MutationObserver(() => { if (flow && flow.state() === "opened") { $("#pack-note").textContent = note; obs.disconnect(); } });
  obs.observe(btn, { childList: true, characterData: true, subtree: true });
}
function closePack() {
  if (flow) { flow.dispose(); flow = null; }
  $("#pack-layer").hidden = true; document.body.style.overflow = "";
  $("#pack-holder").innerHTML = ""; $("#pack-cards").innerHTML = "";
  rerender();
}
$("#pack-layer").addEventListener("click", (e) => { if (e.target.classList.contains("pl-scrim") && (!flow || flow.state() !== "opening")) closePack(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#pack-layer").hidden && $("#modal").hidden && (!flow || flow.state() !== "opening")) closePack(); });

function buyPack(genre, free) {
  if (!free) { if (!spend({ coins: PACK_PRICE }, "Profile: пак «Шедевры»", { save: false })) return; }
  const list = drawPack(genre); const name = genre === "Любой" ? "Шедевры" : genre;
  const { fresh, dupSh } = grantCards(list, (free ? "Подарок · " : "") + "Пак «" + name + "»");
  save();
  runPack(name, list, "Новых: " + fresh + (dupSh ? " · повторы → +" + dupSh + " осколков" : " · без повторов") + (free ? "" : " · −" + PACK_PRICE + " монет"));
}

function flashAct(id) {
  const el = $("#act-" + id); if (!el) return;
  el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
}

document.addEventListener("click", (e) => {
  const op = e.target.closest("[data-open]");
  if (op) { e.preventDefault(); openPainting(op.dataset.open, { onChange: () => rerender() }); return; }
  const tabA = e.target.closest("[data-tab]");
  if (tabA) { e.preventDefault(); if (SHARE) return; if (tabA.dataset.tab !== R.tab) go({ tab: tabA.dataset.tab, vis: "all", sort: "new", rar: "all" }); else window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  const f = e.target.closest("[data-f]");
  if (f) { go({ [f.dataset.f]: f.dataset.v }, { push: false }); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  const id = a.dataset.id; const act = a.dataset.act;
  if (act === "goto-pack" || act === "goto-craft") { const target = act === "goto-pack" ? "pack" : "craft"; if (R.tab !== "stats") go({ tab: "stats" }); requestAnimationFrame(() => flashAct(target)); return; }
  if (act === "edit") return toast("Редактирование профиля появится позже — это демо-страница.");
  if (act === "share") return openShare({ model: shareModel, publish: publishPinned, toast });
  if (act === "goto-ach") { if (R.tab !== "overview") go({ tab: "overview" }); requestAnimationFrame(() => { const el = $("#ach-sec"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }); return; }
  if (act === "ach-filter") { achFilter = a.dataset.v; const g = $("#ach-grid"); if (g) g.innerHTML = AC.gridHtml(achList(), achFilter); document.querySelectorAll('[data-act="ach-filter"]').forEach((b) => { const on = b.dataset.v === achFilter; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return; }
  if (act === "wall-edit") { wallEdit = !wallEdit; if (wallEdit && R.room !== "main") go({ room: "main" }, { push: false }); else rerender(); return; }
  if (act === "wall-pick") { const pk = $("#pick"); if (pk) pk.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
  if (act === "wall-toggle") { togglePin(id); const y = scrollY, pg = $(".pick-grid"), st = pg ? pg.scrollTop : 0; rerender(); scrollTo(0, y); const ng = $(".pick-grid"); if (ng) ng.scrollTop = st; return; }
  if (act === "wall-unpin") { const cur = pinIds(); cur.splice(+a.dataset.i, 1); setPins(cur); rerender(); return; }
  if (act === "wall-center") { const cur = pinIds(); const [x] = cur.splice(+a.dataset.i, 1); cur.unshift(x); setPins(cur); toast("Работа перемещена в центр стены"); rerender(); return; }
  if (act === "wall-auto") { setPins(autoPins()); toast("Стена подобрана по редкости"); const y = scrollY; rerender(); scrollTo(0, y); return; }
  if (act === "wall-clear") { setPins([]); const y = scrollY; rerender(); scrollTo(0, y); return; }
  if (act === "room-more") { const k = a.dataset.k; if (openRooms.has(k)) openRooms.delete(k); else openRooms.add(k); const y = scrollY; rerender(); scrollTo(0, y); return; }
  if (act === "pin") { e.preventDefault(); const ok = togglePin(id); if (ok) toast(pinIds().includes(id) ? "Закреплено на главной стене: " + byId[id].title : "Снято со стены: " + byId[id].title); const y = scrollY; rerender(); scrollTo(0, y); return; }
  if (act === "like") { e.preventDefault(); S.likes = isLiked(id) ? S.likes.filter((x) => x !== id) : S.likes.concat(id); save(); a.classList.toggle("on", isLiked(id)); a.setAttribute("aria-pressed", isLiked(id)); a.innerHTML = I.heart + fmt(likesOf(id)); renderTabs(); return; }
  if (act === "unlike") {
    e.preventDefault(); const card = a.closest(".lk"); S.likes = S.likes.filter((x) => x !== id); save();
    toast("Убрано из понравившихся: " + byId[id].title);
    if (card) { card.style.opacity = "0"; card.style.transform = "scale(.97)"; setTimeout(rerender, 300); } else rerender();
    return;
  }
  if (act === "vis") { const o = S.cards[id]; o.vis = o.vis === "public" ? "private" : "public"; save(); toast(o.vis === "public" ? "Опубликовано: " + byId[id].title : "Скрыто: " + byId[id].title); rerender(); return; }
  if (act === "add-style") { const free = STYLE_POOL.find((p) => !S.styles.some((s) => s.name === p.name)); if (free) { S.styles.push({ name: free.name, done: 0 }); save(); toast("Стиль добавлен: " + free.name); rerender(); } return; }
  if (act === "test-kit") {
    const on = !(get().profile && get().profile.testKit);
    update((s) => { if (!s.profile) s.profile = profileSeed(); s.profile.testKit = on; });
    if (on) { applyTestKit(); toast("Тест: +1000 монет, +1000 осколков, 30 случайных карт (повторы в коллекции)"); }
    else save();
    rerender();
    return;
  }
  if (act === "econ") { econOpen = !econOpen; a.setAttribute("aria-expanded", econOpen); $("#econ").hidden = !econOpen; return; }
  if (act === "quiz") { location.href = "../path/review.html"; return; } // квиз = повторение пути; −1 ⚡ списывается там при старте
  if (act === "pack") return buyPack(packGenre, false);
  if (act === "craft") {
    if (!craftSel) return; const c = byId[craftSel]; const cost = CRAFT[c.rarity]; if (!spend({ shards: cost }, "Profile: крафт «" + c.title + "»", { save: false })) return;
    S.cards[c.id] = { n: 1, vis: "private", t: Date.now() }; S.pulls.unshift({ id: c.id, t: Date.now(), src: "Крафт", dup: 0 }); craftSel = ""; save();
    toast("Скрафчено: " + c.title + " (−" + cost + " осколков)"); rerender(); return;
  }
  if (act === "gift") {
    if (!giftReady()) return;
    const day = S.streak + 1, r = dayReward(day), b = bonusPct(S.streak);
    const xp = day === 1 || day === 2 || day % 7 === 0 ? 100 : 50;
    E.markActive(get()); grant({ xp }, "Profile: подарок дня " + day, { save: false }); S.giftNext = Date.now() + DAY; // серия — единое правило core/economy.js
    let msg = "День " + day + " засчитан: ";
    if (r.kind === "coins") { const n = Math.round(r.n * (1 + b / 100)); grant({ coins: n }, "Profile: подарок дня " + day, { save: false }); msg += "+" + n + " монет"; }
    else if (r.kind === "shards") { grant({ shards: r.n }, "Profile: подарок дня " + day, { save: false }); msg += "+" + r.n + " осколков"; }
    else { grant({ shards: 30 }, "Profile: подарок дня " + day, { save: false }); msg += "бесплатный пак и +30 осколков"; }
    save(); toast(msg + ", +" + xp + " XP"); rerender();
    if (r.kind === "gift") buyPack(packGenre, true);
    return;
  }
  if (act === "xp") {
    const r = XP_TRACK.find((x) => !S.claimed.includes(x.xp)); if (!r || S.xp < r.xp) return;
    S.claimed.push(r.xp);
    if (r.kind === "coins") grant({ coins: r.n }, "Profile: награда " + r.xp + " XP", { save: false }); else if (r.kind === "shards") grant({ shards: r.n }, "Profile: награда " + r.xp + " XP", { save: false }); else if (r.kind !== "pack") S.badges.push(r.label);
    save(); toast("Награда получена: " + r.label); rerender(); if (r.kind === "pack") buyPack("Любой", true); return;
  }
  if (act === "freeze") { if (S.freezes >= FREEZE_MAX || !spend({ coins: FREEZE_PRICE }, "Profile: заморозка", { save: false })) return; S.freezes++; save(); toast("Заморозка куплена: " + S.freezes + " из " + FREEZE_MAX); rerender(); return; }
  if (act === "refill") { if (S.energy >= ENERGY_MAX || !spend({ coins: REFILL_PRICE }, "Profile: энергия", { save: false })) return; S.energy = ENERGY_MAX; S.energyAt = Date.now(); save(); toast("Энергия пополнена до " + ENERGY_MAX); rerender(); return; }
});
document.addEventListener("change", (e) => {
  const rs = e.target.closest("[data-rar]"); if (rs) { go({ rar: rs.value }, { push: false }); return; }
  const s = e.target.closest("[data-sel]"); if (!s) return;
  if (s.dataset.sel === "genre") packGenre = s.value;
  if (s.dataset.sel === "craft") { craftSel = s.value; rerender(); requestAnimationFrame(() => { const el = $('[data-sel="craft"]'); el && el.focus(); }); }
});
$("#streak-chip").addEventListener("click", () => { if (!SHARE) go({ tab: "stats" }); });
panel.addEventListener("load", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("ld"); }, true); // плавное появление картин музея
$("#cmdk").addEventListener("click", () => toast("Поиск по карточкам появится в следующей версии"));
addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#cmdk").click(); } });

/* ---------- живые таймеры ---------- */
setInterval(() => {
  const changed = tickEnergy();
  if (R.tab !== "stats" || !$("#pack-layer").hidden) return;
  const wasReady = panel.dataset.gift === "1";
  if (changed || wasReady !== giftReady()) { rerender(); panel.dataset.gift = giftReady() ? "1" : "0"; return; }
  const en = $('[data-live="energy"]'); if (en) en.textContent = clock(S.energyAt + ENERGY_EVERY - Date.now());
  document.querySelectorAll('[data-live="gift"],[data-live="gift2"]').forEach((el) => { el.textContent = clock(S.giftNext - Date.now()); });
}, 1000);

/* ---------- старт ---------- */
setTimeout(() => {
  $("#session").hidden = true; app.hidden = false;
  go({}, { push: false });
  panel.dataset.gift = giftReady() ? "1" : "0";
  window.__ready = true;
}, 350);
exposeDev("__hg", { state: () => get(), reset: () => { resetAll(); location.reload(); } });
// Изменение с другой вкладки — перерисовать
subscribe((s, m) => { if (m && m.remote) rerender(); });
bindHeader();
bindLinks(toast); // Сообщество / X / Telegram / LinkedIn — адреса из core/links.js, пустые → «Скоро»
