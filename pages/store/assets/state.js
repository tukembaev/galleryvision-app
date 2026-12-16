// Экономика магазина: монеты, осколки, коллекция, очки стиля по направлениям, открытые пути.
// Хранение — единое состояние (core/state.js): монеты, осколки и карточки — общие; своё — в state.store.
import { WORKS, BY_ID, RAR, MOVE, MOVES, PATH_POINTS, PATH_PRICE, PACK, packPool, RORDER, ACH, EPOCHS } from "./data.js";
import { get, update, commit, view, mergeOwned, pathAccess } from "../../../assets/js/core/state.js";
import { grant as grantReward, spend } from "../../../assets/js/core/rewards.js";
import { isDev } from "../../../assets/js/core/dev.js";
import { planPackRarities, commitPity, rankIndex } from "../../../assets/js/core/economy.js";
const START_OWNED = ["met-437879", "met-437881", "met-436535", "met-436947", "met-438817", "met-437430", "met-459110", "met-437299", "met-436964", "met-435876", "met-459092", "met-435868", "met-435844", "met-438822", "met-437835", "met-435882", "met-438417", "met-435896", "met-436819"];
const DAY = 864e5;
function fresh() {
  const t0 = Date.now() - 21 * DAY;
  const owned = {}; const pts = {};
  START_OWNED.forEach((id, i) => { owned[id] = { n: 1, t: t0 + i * 3600e3 }; const w = BY_ID[id]; pts[w.mov] = (pts[w.mov] || 0) + w.pts; });
  owned["met-437879"].n = 2; owned["met-436947"].n = 3;
  return { v: 2, coins: 3200, shards: 180, owned, pts, paths: { cubism: { t: t0 + 2 * DAY } }, hist: [], packs: 2, shardsEarned: 35, noteSeen: false, ach: { path1: t0 + 2 * DAY } };
}
// Своё у магазина: история, паки, очки направлений, открытые пути, достижения. Монеты/осколки из fresh() не используются — кошелёк общий.
function storePart(f) { return { pts: f.pts, paths: f.paths, hist: f.hist, packs: f.packs, shardsEarned: f.shardsEarned, noteSeen: f.noteSeen, ach: f.ach, achInit: false }; }
if (!get().store) update((s) => { const f = fresh(); s.store = storePart(f); for (const [id, o] of Object.entries(f.owned)) mergeOwned(s.owned, id, o); });
export const S = view("store", { coins: "coins", shards: "shards", owned: "owned" });
export function save() { commit(); }
export function reset() { if (!isDev()) return S; update((s) => { s.store = storePart(fresh()); }); initAch(); save(); return S; }

export const owns = (id) => !!S.owned[id];
export const ptsOf = (m) => S.pts[m] || 0;
// Доступ к пути — только по правилам core/economy.js (pathAccess): кубизм открыт всегда и бесплатно, остальные — «Скоро»
export const pathOpen = (m) => pathAccess(m).open;
export const pathSoon = (m) => !MOVE[m].noPath && pathAccess(m).soon;
export const pathReady = (m) => !MOVE[m].noPath && !pathOpen(m) && !pathSoon(m) && ptsOf(m) >= PATH_POINTS;
export const pathSince = (m) => (S.paths[m] ? S.paths[m].t : null);
export const ownedIn = (m) => WORKS.filter((w) => w.mov === m && S.owned[w.id]).length;
export const totalIn = (m) => WORKS.filter((w) => w.mov === m).length;
function log(kind, text) { S.hist.unshift({ t: Date.now(), kind, text }); S.hist = S.hist.slice(0, 40); }

// Выдать картину: новая — очки стиля её направления, повтор — осколки (автоматически)
function grant(w) {
  const o = S.owned[w.id];
  if (o) { o.n++; const sh = RAR[w.rarity].dup; grantReward({ shards: sh }, "Store: повтор «" + w.title + "»", { save: false }); S.shardsEarned = (S.shardsEarned || 0) + sh; return { isNew: false, shards: sh, w }; }
  S.owned[w.id] = { n: 1, t: Date.now() }; S.pts[w.mov] = (S.pts[w.mov] || 0) + w.pts;
  return { isNew: true, pts: w.pts, mov: MOVE[w.mov].short, movKey: w.mov, w };
}
// Покупка конкретной картины монетами или осколками
export function buyWork(id, cur, price) {
  const w = BY_ID[id]; if (!w || S.owned[id]) return { ok: false, err: "Уже в коллекции" };
  if (cur === "coins" ? S.coins < price : S.shards < price) return { ok: false, err: "Не хватает " + (cur === "coins" ? "монет" : "осколков") };
  if (price) spend(cur === "coins" ? { coins: price } : { shards: price }, "Store: «" + w.title + "»", { save: false });
  const res = grant(w); log("buy", "«" + w.title + "» за " + price + (cur === "coins" ? " монет" : " осколков")); save(); checkAch(); return { ok: true, res };
}
// Реальные шансы пака: если в пуле нет какой-то редкости, её шанс переходит к ближайшей доступной
function byRarity(p) { const by = {}; packPool(p).forEach((w) => (by[w.rarity] ||= []).push(w)); return by; }
function nearest(by, r) { if (by[r]) return r; const i = RORDER.indexOf(r); for (let d = 1; d < RORDER.length; d++) { if (by[RORDER[i - d]]) return RORDER[i - d]; if (by[RORDER[i + d]]) return RORDER[i + d]; } return null; }
export function effOdds(p) { const by = byRarity(p); const e = {}; for (const r of RORDER) { const n = nearest(by, r); if (n) e[n] = (e[n] || 0) + p.odds[r]; } return e; }
export function guaranteeOk(p) { if (!p.guarantee) return null; const by = byRarity(p); const gi = RORDER.indexOf(p.guarantee); return RORDER.some((r) => RORDER.indexOf(r) >= gi && by[r]) ? p.guarantee : null; }
export function roll(p) {
  const by = byRarity(p); const pick = (arr, out) => { const c = arr.filter((w) => !out.includes(w)); const a = c.length ? c : arr; return a[(Math.random() * a.length) | 0]; };
  const out = [];
  for (const r of planPackRarities(p.odds, p.count, get().pity, guaranteeOk(p))) { const n = nearest(by, r); if (n) out.push(pick(by[n], out)); }
  const g = guaranteeOk(p);
  if (g) { const gi = RORDER.indexOf(g); if (!out.some((w) => RORDER.indexOf(w.rarity) >= gi)) { const r = RORDER.find((k) => RORDER.indexOf(k) >= gi && by[k]); if (r) out[out.length - 1] = pick(by[r], out); } }
  commitPity(get().pity, out.map((w) => w.rarity));
  return out.sort((a, b) => RORDER.indexOf(a.rarity) - RORDER.indexOf(b.rarity));
}
export function buyPack(id) {
  const p = PACK[id]; if (S.coins < p.price) return { ok: false, err: "Не хватает монет" };
  spend({ coins: p.price }, "Store: пак «" + p.name + "»", { save: false }); const list = roll(p); const results = list.map(grant); S.packs = (S.packs || 0) + 1;
  const fresh = results.filter((r) => r.isNew).length;
  log("pack", "Пак «" + p.name + "»: новых " + fresh + " из " + results.length); save(); const ach = checkAch(); return { ok: true, results, ach };
}
export function unlockPath(m) {
  if (!pathReady(m)) return { ok: false, err: "Нужно " + PATH_POINTS + " очков стиля" };
  if (S.coins < PATH_PRICE) return { ok: false, err: "Не хватает монет" };
  spend({ coins: PATH_PRICE }, "Store: путь «" + MOVE[m].name + "»", { save: false }); S.paths[m] = { t: Date.now() }; // очки стиля не тратятся
  log("path", "Открыт учебный путь «" + MOVE[m].name + "»"); save(); const ach = checkAch(); return { ok: true, ach };
}
export function stats() {
  const ids = Object.keys(S.owned); const ws = ids.map((id) => BY_ID[id]).filter(Boolean);
  const byMov = {}; ws.forEach((w) => (byMov[w.mov] = (byMov[w.mov] || 0) + 1));
  const arts = {}; WORKS.forEach((w) => { const a = (arts[w.artist] ||= [0, 0]); a[1]++; if (S.owned[w.id]) a[0]++; });
  const multi = Object.entries(arts).filter(([, v]) => v[1] >= 3);
  const best = multi.map(([, v]) => v).sort((a, b) => b[0] / b[1] - a[0] / a[1])[0] || [0, 3];
  return { owned: ws.length, byMov, movs: Object.keys(byMov).length, leg: ws.filter((w) => rankIndex(w.rarity) >= rankIndex("legendary")).length,
    epochs: new Set(ws.map((w) => w.epoch)).size, paths: Object.keys(S.paths).length, fullArtist: multi.some(([, v]) => v[0] === v[1]), bestArtist: best };
}
// Возвращает список только что полученных достижений
export function checkAch() { const x = stats(); const got = []; for (const a of ACH) if (!S.ach[a.id] && a.test(S, x)) { S.ach[a.id] = Date.now(); got.push(a); } if (got.length) save(); return got; }
export function dev(kind, arg) {
  if (!isDev()) return; // отладочные начисления — только ?dev=1
  if (kind === "coins") grantReward({ coins: 1000 }, "dev", { save: false });
  if (kind === "shards") grantReward({ shards: 300 }, "dev", { save: false });
  if (kind === "pts") S.pts[arg] = (S.pts[arg] || 0) + 25;
  save();
}

// Достижения, выполненные стартовой (мок) коллекцией, считаются полученными заранее — без всплывающих уведомлений
function initAch() { if (S.achInit) return; const x = stats(); for (const a of ACH) if (!S.ach[a.id] && a.test(S, x)) S.ach[a.id] = Date.now() - 20 * DAY; S.achInit = true; save(); }
initAch();
