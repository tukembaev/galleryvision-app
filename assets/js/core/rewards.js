// Единая точка начислений и списаний: монеты, осколки, XP.
// Пишет в общее состояние и в журнал state.log.
// Все страницы (Path, Deep, Arena, Profile, Store, Workshop) меняют ресурсы только через grant() / spend().
import { get, commit } from "./state.js";
import { levelOf } from "./economy.js";

export const LOG_MAX = 200; // журнал хранит последние ~200 записей
const KEYS = ["coins", "shards", "xp"];
const n = (v) => (typeof v === "number" && isFinite(v) ? Math.round(v) : 0);

// Хватает ли средств на списание cost = { coins, shards, xp } (положительные числа)
export function canAfford(cost = {}, s = get()) {
  return KEYS.every((k) => !n(cost[k]) || (s[k] || 0) >= Math.abs(n(cost[k])));
}

// Начислить (или списать — отрицательными значениями). reason — короткая причина для журнала.
// opts.save = false — не сохранять сразу (страница сохранит вместе со своими изменениями).
export function grant(d = {}, reason = "", opts = {}) {
  const s = get();
  const e = { t: Date.now(), reason: String(reason || ""), coins: n(d.coins), shards: n(d.shards), xp: n(d.xp) };
  if (!e.coins && !e.shards && !e.xp) return e;
  for (const k of KEYS) if (e[k]) s[k] = Math.max(0, (s[k] || 0) + e[k]);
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
  return grant(d, reason, opts);
}
// Последние записи журнала, новые первыми
export const history = (limit = 20) => (get().log || []).slice(-limit).reverse();
