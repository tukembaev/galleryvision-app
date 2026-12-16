// Единая точка начислений и списаний: монеты, осколки, XP, Эхо и эссенции Мастерской.
// Пишет в общее состояние и в журнал state.log.
// Все страницы (Path, Deep, Arena, Profile, Store, Workshop) меняют ресурсы только через grant() / spend().
import { get, commit } from "./state.js";
import { levelOf } from "./economy.js";
import { ASPECT_KEYS } from "./aspects.js";

export const LOG_MAX = 200; // журнал хранит последние ~200 записей
const KEYS = ["coins", "shards", "xp"];
const n = (v) => (typeof v === "number" && isFinite(v) ? Math.round(v) : 0);
const ASPECT = new Set(ASPECT_KEYS);

function essOf(d) {
  const src = d && d.ess;
  const o = {};
  if (!src || typeof src !== "object") return o;
  for (const [k, v] of Object.entries(src)) if (ASPECT.has(k) && n(v)) o[k] = n(v);
  return o;
}
function workshopOf(s) {
  if (!s.workshop || typeof s.workshop !== "object") return null;
  if (!s.workshop.ess || typeof s.workshop.ess !== "object") return null;
  return s.workshop;
}

// Хватает ли средств на списание cost = { coins, shards, xp, echo, ess } (положительные числа)
export function canAfford(cost = {}, s = get()) {
  if (!KEYS.every((k) => !n(cost[k]) || (s[k] || 0) >= Math.abs(n(cost[k])))) return false;
  const w = workshopOf(s);
  if (n(cost.echo) && (!w || (w.echo || 0) < Math.abs(n(cost.echo)))) return false;
  for (const [k, v] of Object.entries(essOf(cost))) if (!w || (w.ess[k] || 0) < Math.abs(v)) return false;
  return true;
}

// Начислить (или списать — отрицательными значениями). reason — короткая причина для журнала.
// opts.save = false — не сохранять сразу (страница сохранит вместе со своими изменениями).
export function grant(d = {}, reason = "", opts = {}) {
  const s = get();
  const ess = essOf(d);
  const e = { t: Date.now(), reason: String(reason || ""), coins: n(d.coins), shards: n(d.shards), xp: n(d.xp), echo: n(d.echo) };
  if (Object.keys(ess).length) e.ess = ess;
  if (!e.coins && !e.shards && !e.xp && !e.echo && !e.ess) return e;
  for (const k of KEYS) if (e[k]) s[k] = Math.max(0, (s[k] || 0) + e[k]);
  const w = workshopOf(s);
  if (w) {
    if (e.echo) w.echo = Math.max(0, (w.echo || 0) + e.echo);
    if (e.ess) for (const [k, v] of Object.entries(e.ess)) w.ess[k] = Math.max(0, (w.ess[k] || 0) + v);
  }
  s.level = levelOf(s.xp);
  if (!Array.isArray(s.log)) s.log = [];
  s.log.push(e); if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
  if (opts.save !== false) commit();
  return e;
}
// Списать cost (положительные числа). Не хватает — ничего не меняет и возвращает null.
export function spend(cost = {}, reason = "", opts = {}) {
  if (!canAfford(cost)) return null;
  const d = {};
  for (const k of KEYS) if (n(cost[k])) d[k] = -Math.abs(n(cost[k]));
  if (n(cost.echo)) d.echo = -Math.abs(n(cost.echo));
  const ess = essOf(cost);
  if (Object.keys(ess).length) { d.ess = {}; for (const [k, v] of Object.entries(ess)) d.ess[k] = -Math.abs(v); }
  return grant(d, reason, opts);
}
// Последние записи журнала, новые первыми
export const history = (limit = 20) => (get().log || []).slice(-limit).reverse();
