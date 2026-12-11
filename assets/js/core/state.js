// Единое состояние пользователя Heart Gallery: один объект, один ключ localStorage "hg:v3" (имя ключа прежнее; версия схемы — поле v).
// Списки картин (owned, likes, studied) — по каноническим id каталога (assets/js/catalog/). Схема 4: id переведены со старых (см. migrateIds).
// API: get(), update(fn), save(), subscribe(fn), view(ns, map, computed, custom) — «окно» для старого кода страниц,
// kvGet/kvSet — старые ключи deep/author (hg-deep-*, hg-author-*), которые теперь живут внутри состояния.
// Изменения сразу видны на других вкладках (событие storage): подписчики получают meta.remote = true.
// Правила миграции со старых ключей — docs/MIGRATION.md. Старые ключи НЕ удаляются.
import { ENERGY_START, ENERGY_MAX, tickEnergy, setEnergy, levelOf, pathAccess } from "./economy.js";
import { dayKey } from "./format.js";
import { ALIASES } from "../catalog/aliases.js";
import { movementKey } from "../catalog/movements.js";

export const KEY = "hg:v3";
export const SCHEMA = 4;
const HOUR = 3600e3, DAY = 24 * HOUR;

/* ---------- стартовые наборы (перенесены из стартовых моков profile, store, world) ---------- */
export const PROFILE_START_OWNED = ["pearl-earring", "scream", "starry-night", "great-wave", "birth-venus", "night-watch", "milkmaid", "meninas", "impression-sunrise", "cafe-terrace", "kiss-klimt", "hunters-snow", "ninth-wave", "sunflowers", "third-may", "arnolfini", "grande-jatte", "moulin-galette"];
const PROFILE_PUBLIC = new Set(["great-wave", "starry-night", "night-watch", "kiss-klimt", "scream", "meninas", "impression-sunrise"]);
const PROFILE_TWO = new Set(["night-watch", "impression-sunrise", "cafe-terrace"]);
export const STORE_START_OWNED = ["pearl-earring", "milkmaid", "starry-night", "impression-sunrise", "moulin-galette", "waterlilies", "parasol", "boulevard-montmartre", "paris-rain", "bar-folies", "gris", "vollard", "braque",
  "demoiselles", "musicians", "guernica", "bee", "elephants", "son-of-man", "treachery", "wanderer-fog", "lady-ermine", "kandinsky"];
export const PROFILE_START_LIKES = ["mona-lisa", "night-watch", "great-wave", "fighting-temeraire", "kiss-klimt", "garden-delights"];
export const WORLD_START_LIKES = ["starry-night", "great-wave", "kiss-klimt", "nighthawks", "ninth-wave", "wanderer-fog"];
export const START = { coins: 1240, shards: 85, xp: 1130, streak: 0, energy: ENERGY_START };

// Слить запись о карточке: копий — максимум, время — самое раннее, видимость — из профиля (иначе «private»)
export function mergeOwned(map, id, e) {
  const o = map[id];
  if (!o) { map[id] = { n: e.n || 1, vis: e.vis || "private", t: e.t || 0 }; return; }
  o.n = Math.max(o.n || 1, e.n || 1); if (e.t && (!o.t || e.t < o.t)) o.t = e.t; if (!o.vis) o.vis = e.vis || "private";
}
export const freshPath = () => ({ done: {}, attempts: {}, seen: {}, boxes: {}, unlockAll: false, log: [], days: {}, lastRun: null });
const freshDeep = () => ({ read: {}, mine: [], votes: {}, mode: "base" });
const freshAuthor = () => ({ fav: {}, add: {} });

export function defaults(now = Date.now()) {
  const owned = {};
  PROFILE_START_OWNED.forEach((id, i) => { owned[id] = { n: PROFILE_TWO.has(id) ? 2 : 1, vis: PROFILE_PUBLIC.has(id) ? "public" : "private", t: now - (i < 6 ? (2 + i * 3) * HOUR : (i * 1.7) * DAY) }; });
  const t0 = now - 21 * DAY;
  STORE_START_OWNED.forEach((id, i) => mergeOwned(owned, id, { n: id === "pearl-earring" ? 2 : id === "impression-sunrise" ? 3 : 1, t: t0 + i * HOUR }));
  const likesAt = {}; WORLD_START_LIKES.forEach((id, i) => { likesAt[id] = now - i * DAY; });
  return {
    v: SCHEMA, user: { name: "lilrain" },
    coins: START.coins, shards: START.shards, energy: START.energy, energyAt: now, xp: START.xp, level: levelOf(START.xp),
    streak: START.streak, lastDay: null, freezes: 0,
    owned, likes: [...new Set([...PROFILE_START_LIKES, ...WORLD_START_LIKES])], likesAt, studied: {},
    pathProgress: freshPath(), deep: freshDeep(), author: freshAuthor(),
    store: null, profile: null, arena: {}, log: [],
    meta: { createdAt: now, migratedFrom: [] },
  };
}

/* ---------- миграция со старых ключей (правила — docs/MIGRATION.md) ---------- */
const parse = (raw) => { if (raw == null) return undefined; try { return JSON.parse(raw); } catch (e) { return undefined; } };
const num = (v) => (typeof v === "number" && isFinite(v) ? v : undefined);
export function migrate(ls, now = Date.now()) {
  const s = defaults(now); const from = [];
  const keys = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith("hg-")) keys.push(k); }
  const P = parse(ls.getItem("hg-profile-v1")), St = parse(ls.getItem("hg-store-v2")), Pa = parse(ls.getItem("hg-path-v1")), Db = parse(ls.getItem("hg-deep-bal"));
  const WL = parse(ls.getItem("hg-world-likes-v1")), EC = parse(ls.getItem("hg-explore-collection"));
  const p = P && typeof P === "object" ? P : null, st = St && typeof St === "object" ? St : null, pa = Pa && typeof Pa === "object" ? Pa : null, db = Db && typeof Db === "object" ? Db : null;
  // кошелёк: профиль главный; если профиля нет — максимум из store и deep; иначе старт
  const pick = (k) => { if (p && num(p[k]) !== undefined) return p[k]; const c = [st && num(st[k]), db && num(db[k])].filter((x) => typeof x === "number"); return c.length ? Math.max(...c) : undefined; };
  for (const k of ["coins", "shards"]) { const v = pick(k); if (v !== undefined) s[k] = v; }
  { const v = p && num(p.xp) !== undefined ? p.xp : db && num(db.xp) !== undefined ? db.xp : undefined; if (v !== undefined) s.xp = v; }
  if (p) {
    from.push("hg-profile-v1");
    if (num(p.energy) !== undefined) s.energy = Math.min(ENERGY_MAX, p.energy);
    if (num(p.energyAt) !== undefined) s.energyAt = p.energyAt;
    if (num(p.streak) !== undefined) s.streak = p.streak;
    if (num(p.freezes) !== undefined) s.freezes = p.freezes;
    s.owned = {}; if (p.cards && typeof p.cards === "object") for (const [id, c] of Object.entries(p.cards)) mergeOwned(s.owned, id, c || {});
    s.profile = { giftNext: p.giftNext || 0, claimed: p.claimed || [], badges: p.badges || [], pulls: p.pulls || [], styles: p.styles || [], since: p.since || now };
  }
  if (st) {
    from.push("hg-store-v2");
    if (!p) { s.owned = {}; }
    if (st.owned && typeof st.owned === "object") for (const [id, c] of Object.entries(st.owned)) mergeOwned(s.owned, id, c || {});
    s.store = { pts: st.pts || {}, paths: st.paths || {}, hist: st.hist || [], packs: st.packs || 0, shardsEarned: st.shardsEarned || 0, noteSeen: !!st.noteSeen, ach: st.ach || {}, achInit: !!st.achInit };
  }
  // лайки: объединение лайков профиля (id карточек) и лайков World (id каталога) с их временем
  const baseLikes = p && Array.isArray(p.likes) ? p.likes : PROFILE_START_LIKES;
  const wl = Array.isArray(WL) ? WL.filter((l) => l && typeof l.id === "string") : WORLD_START_LIKES.map((id, i) => ({ id, t: now - i * DAY }));
  if (Array.isArray(WL)) from.push("hg-world-likes-v1");
  s.likes = [...new Set([...baseLikes, ...wl.map((l) => l.id)])];
  s.likesAt = {}; for (const l of wl) s.likesAt[l.id] = l.t || now;
  if (Array.isArray(EC)) { from.push("hg-explore-collection"); s.saved = [...new Set(EC.filter((x) => typeof x === "string"))]; }
  if (pa) {
    from.push("hg-path-v1");
    const f = freshPath(); for (const k of Object.keys(f)) if (pa[k] !== undefined) f[k] = pa[k];
    f.legacy = { xp: pa.xp || 0, coins: pa.coins || 0 }; // заработок внутри пути — справочно, в кошелёк не добавляется
    s.pathProgress = f;
    for (const [pid, x] of Object.entries(pa.seen || {})) s.studied[pid] = (x && x.first) || now;
    const days = Object.keys(pa.days || {}).sort(); if (days.length) s.lastDay = days[days.length - 1];
  }
  if (db) from.push("hg-deep-bal");
  const dm = parse(ls.getItem("hg-deep-mine")); if (Array.isArray(dm)) { s.deep.mine = dm; from.push("hg-deep-mine"); }
  const dv = parse(ls.getItem("hg-deep-votes")); if (dv && typeof dv === "object") { s.deep.votes = dv; from.push("hg-deep-votes"); }
  const dmo = parse(ls.getItem("hg-deep-mode")); if (dmo === "base" || dmo === "community") { s.deep.mode = dmo; from.push("hg-deep-mode"); }
  for (const k of keys) {
    let m;
    if ((m = /^hg-deep-read-(.+)$/.exec(k))) { const v = parse(ls.getItem(k)); if (v && typeof v === "object") { s.deep.read[m[1]] = v; from.push(k); } }
    else if ((m = /^hg-author-fav-(.+)$/.exec(k))) { s.author.fav[m[1]] = !!parse(ls.getItem(k)); from.push(k); }
    else if ((m = /^hg-author-add-(.+)$/.exec(k))) { s.author.add[m[1]] = parse(ls.getItem(k)) || 1; from.push(k); }
  }
  s.level = levelOf(s.xp);
  s.meta.migratedFrom = from;
  if (!from.length) return s; // старых ключей нет — стартовый набор уже с каноническими id
  s.v = 3; // данные старых ключей — со старыми id; переводим как схему 3
  return migrateIds(s, now);
}

/* ---------- схема 3 -> 4: старые id картин -> канонические (правила — docs/MIGRATION.md, раздел «Схема 4») ---------- */
// Store и Profile пишут одни и те же id карточек (profile — подмножество store); лайк World отличают по наличию likesAt.
const rid = (id, src) => { const t = ALIASES[src]; return (t && t[id]) || id; };
const remapKeys = (o, src) => { const r = {}; if (!o || typeof o !== "object") return r; for (const [k, v] of Object.entries(o)) { const c = src === "mov" ? movementKey(k) || k : rid(k, src); if (!(c in r)) r[c] = v; } return r; };
export function migrateIds(s, now = Date.now()) {
  if (s.v >= 4 && !s.saved) return s;
  const owned = {}; for (const [id, o] of Object.entries(s.owned || {})) mergeOwned(owned, rid(id, "store"), o || {});
  s.owned = owned;
  const likesAt = {}, likes = [];
  const at = s.likesAt || {};
  for (const id of s.likes || []) { const world = id in at; const c = world ? rid(id, "world") : rid(id, "store"); if (!likes.includes(c)) likes.push(c); if (world) likesAt[c] = at[id]; }
  // «Добавить в коллекцию» в Explore — это кнопка «нравится» (см. DECISIONS.md Q-S5-2): бывшее поле saved вливается в likes
  for (const id of s.saved || []) { const c = rid(id, "world"); if (!likes.includes(c)) likes.push(c); if (!(c in likesAt)) likesAt[c] = now; }
  s.likes = likes; s.likesAt = likesAt; delete s.saved;
  s.studied = remapKeys(s.studied, "path");
  if (s.pathProgress) { s.pathProgress.seen = remapKeys(s.pathProgress.seen, "path"); s.pathProgress.boxes = remapKeys(s.pathProgress.boxes, "path"); }
  if (s.store) { s.store.pts = remapKeys(s.store.pts, "mov"); s.store.paths = remapKeys(s.store.paths, "mov"); }
  if (s.profile && Array.isArray(s.profile.pulls)) s.profile.pulls = s.profile.pulls.map((x) => (x && x.id ? { ...x, id: rid(x.id, "store") } : x));
  if (s.author) s.author.add = remapKeys(s.author.add, "author");
  if (s.meta) s.meta.migratedFrom = [...(s.meta.migratedFrom || []), "schema-3-ids"];
  s.v = 4;
  return s;
}

/* ---------- хранилище, подписки, вкладки ---------- */
let LS = typeof localStorage !== "undefined" ? localStorage : null;
let WIN = typeof window !== "undefined" ? window : null;
let S, lastRaw = null, pending = false, timer = null;
const subs = new Set();

function normalize(s, now) {
  const d = defaults(now);
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  for (const k of ["pathProgress", "deep", "author"]) { const f = k === "pathProgress" ? freshPath() : k === "deep" ? freshDeep() : freshAuthor(); for (const x of Object.keys(f)) if (s[k][x] === undefined) s[k][x] = f[x]; }
  for (const o of Object.values(s.owned)) if (o && !o.vis) o.vis = "private";
  s.v = SCHEMA; return s;
}
function load(now = Date.now()) {
  let s;
  const raw = LS ? LS.getItem(KEY) : null;
  if (raw != null) { const x = parse(raw); if (x && x.v === 3) s = normalize(migrateIds(x, now), now); else if (x && x.v === SCHEMA) s = normalize(x, now); }
  if (!s) s = LS && raw == null ? migrate(LS, now) : defaults(now);
  tickEnergy(s, now); s.level = levelOf(s.xp);
  return s;
}
function persist() {
  S.level = levelOf(S.xp);
  const raw = JSON.stringify(S);
  if (raw === lastRaw) return false;
  lastRaw = raw; try { LS && LS.setItem(KEY, raw); } catch (e) {}
  return true;
}
function emit(meta) { for (const fn of [...subs]) { try { fn(S, meta); } catch (e) { console.error(e); } } }
function onStorage(e) {
  if (e.key !== KEY || e.newValue == null || e.newValue === lastRaw) return;
  const x = parse(e.newValue); if (!x || x.v !== SCHEMA) return;
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, normalize(x, Date.now())); lastRaw = e.newValue;
  emit({ remote: true });
}
// Инициализация (в браузере — автоматически; в тестах — с подставными storage/window)
export function _setup({ storage = LS, win = WIN, now = Date.now() } = {}) {
  if (WIN && WIN.removeEventListener) WIN.removeEventListener("storage", onStorage);
  if (timer) clearInterval(timer);
  LS = storage; WIN = win; subs.clear(); lastRaw = null; pending = false;
  S = load(now); persist();
  if (WIN && WIN.addEventListener) WIN.addEventListener("storage", onStorage);
  if (WIN && WIN.setInterval) timer = WIN.setInterval(() => { if (tickEnergy(S)) commit(); }, 30e3);
  return S;
}

export const get = () => S;
// Отметить картины изученными (Path — пройденный узел, Deep — все главы); id — канонические
export function markStudied(ids, now = Date.now()) { let ch = false; for (const id of [].concat(ids || [])) if (id && !S.studied[id]) { S.studied[id] = now; ch = true; } if (ch) commit(); return ch; }
export function commit() { if (persist()) emit({ remote: false }); return S; }
export const save = commit;
export function update(fn) { fn(S); return commit(); }
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
function touch() { if (pending) return; pending = true; queueMicrotask(() => { pending = false; commit(); }); }
export function resetAll(now = Date.now()) { const d = defaults(now); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, d); return commit(); }

// «Окно» в состояние для старого кода страницы: поля из map — в корне состояния, computed — только чтение,
// custom — свои get/set, остальное — в подобъекте S[ns]. Запись автоматически сохраняется (микрозадача).
export function view(ns, map = {}, computed = {}, custom = {}) {
  const sub = () => { if (!S[ns] || typeof S[ns] !== "object") S[ns] = {}; return S[ns]; };
  return new Proxy({}, {
    get(_, k) {
      if (typeof k !== "string") return undefined;
      if (custom[k]) return custom[k].get(S);
      if (computed[k]) return computed[k](S);
      if (k in map) return S[map[k]];
      return sub()[k];
    },
    set(_, k, v) {
      if (custom[k]) custom[k].set(S, v);
      else if (computed[k]) return true;
      else if (k in map) { if (map[k] === "energy") setEnergy(S, v); else S[map[k]] = v; }
      else sub()[k] = v;
      touch(); return true;
    },
    has(_, k) { return !!custom[k] || !!computed[k] || k in map || k in sub(); },
    deleteProperty(_, k) { if (!(k in map)) delete sub()[k]; touch(); return true; },
    ownKeys() { return [...new Set([...Object.keys(map), ...Object.keys(custom), ...Object.keys(computed), ...Object.keys(sub())])]; },
    getOwnPropertyDescriptor(_, k) { return { enumerable: true, configurable: true, writable: true, value: this.get(_, k) }; },
  });
}

/* ---------- старые ключи deep / author поверх состояния (через lsGet/lsSet в core/ui.js) ---------- */
const KV = [
  [/^hg-deep-bal$/, () => ({ coins: S.coins, shards: S.shards, xp: S.xp }), (v) => { if (v) { S.coins = v.coins; S.shards = v.shards; S.xp = v.xp; } }],
  [/^hg-deep-read-(.+)$/, (m) => S.deep.read[m[1]], (v, m) => { S.deep.read[m[1]] = v; }],
  [/^hg-deep-mine$/, () => S.deep.mine, (v) => { S.deep.mine = v; }],
  [/^hg-deep-votes$/, () => S.deep.votes, (v) => { S.deep.votes = v; }],
  [/^hg-deep-mode$/, () => S.deep.mode, (v) => { S.deep.mode = v; }],
  [/^hg-author-fav-(.+)$/, (m) => S.author.fav[m[1]], (v, m) => { S.author.fav[m[1]] = v; }],
  [/^hg-author-add-(.+)$/, (m) => S.author.add[m[1]], (v, m) => { S.author.add[m[1]] = v; }],
];
const findKv = (k) => { for (const [re, g, st] of KV) { const m = re.exec(k); if (m) return { m, g, st }; } return null; };
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
export const isKv = (k) => !!findKv(k);
export function kvGet(k, d) { const r = findKv(k); if (!r) return d; const v = r.g(r.m); return v === undefined || v === null ? d : clone(v); }
export function kvSet(k, v) { const r = findKv(k); if (!r) return; if (JSON.stringify(r.g(r.m)) === JSON.stringify(v)) return; r.st(clone(v), r.m); commit(); }

export { dayKey, pathAccess };
// Пользователь — один объект state.user (имя по умолчанию "lilrain"); буква аватара — первая буква имени
export const userName = () => (S && S.user && typeof S.user.name === "string" && S.user.name.trim()) || "lilrain";
export const userLetter = (name = userName()) => (String(name).trim().charAt(0) || "?").toUpperCase();
export function setUserName(name) { const v = String(name || "").trim(); if (!v) return false; S.user = Object.assign({}, S.user, { name: v }); commit(); return true; }
// Сводка учебного пути для витрин (Store): реальные узлы и state.pathProgress, без заглушек
export function pathSummary(nodes, s = S) {
  const pp = (s && s.pathProgress) || {}; const done = pp.done || {};
  const n = nodes.filter((x) => done[x.id]).length; const next = nodes.find((x) => !done[x.id]);
  const seen = Object.keys(pp.seen || {}).length;
  const started = n > 0 || seen > 0 || Object.keys(pp.attempts || {}).length > 0;
  return { done: n, total: nodes.length, next: next ? next.title : "Маршрут пройден", seen, started };
}
if (LS) _setup();
