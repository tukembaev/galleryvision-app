// Прогресс маршрута: пройденные узлы, награды, просмотренные картины, интервальное повторение (Лейтнер).
// Хранение — state.pathProgress единого состояния (core/state.js); опыт и монеты — общий кошелёк.
import { NODES, NBY, SECTIONS } from "./data.js";
import { get, update, commit, view, markStudied } from "../../../assets/js/core/state.js";
import { dayKey } from "../../../assets/js/core/format.js";
import { markActive, pathReward, REVIEW_XP, pathAccess } from "../../../assets/js/core/economy.js";
import { grant } from "../../../assets/js/core/rewards.js";
import { isDev } from "../../../assets/js/core/dev.js";
// Доступ к программе пути — по правилам core/economy.js (кубизм бесплатный и открыт всегда)
export const ACCESS = pathAccess("cubism");
const DAY = 864e5;
export const BOXES = [0, 0, 1, 3, 7, 16]; // интервалы в днях для коробок 1–5
export const BOX_NAMES = ["", "Новая", "Знакомая", "Уверенно", "Хорошо", "Мастер"];
const fresh = () => ({ v: 1, done: {}, attempts: {}, xp: 0, coins: 120, seen: {}, boxes: {}, unlockAll: false, log: [], days: {} });
export const S = view("pathProgress", { xp: "xp", coins: "coins" });
export function load() { return S; }
export function save() { commit(); }
// Сброс прогресса пути (dev): только state.pathProgress, общий кошелёк не трогается
export function reset() { update((s) => { const f = fresh(); delete f.v; delete f.xp; delete f.coins; s.pathProgress = f; }); return S; }
export const isDone = (id) => !!S.done[id];
export function current() { return NODES.find((n) => !S.done[n.id]) || null; }
export function status(n) {
  if (S.done[n.id]) return "done"; const c = current(); if (c && c.id === n.id) return "current";
  return S.unlockAll && isDev() ? "available" : "locked"; // «открыть все узлы» работает только в dev-режиме
}
export function lockReason(n) {
  const sec = SECTIONS[n.si]; const prevSec = SECTIONS[n.si - 1];
  if (prevSec && !S.done[prevSec.nodes[prevSec.nodes.length - 1].id]) return "Откроется после испытания раздела " + prevSec.n;
  const prev = sec.nodes[n.i - 1]; return prev ? "Сначала пройдите «" + prev.title + "»" : "";
}
export function secProgress(sec) { const d = sec.nodes.filter((n) => S.done[n.id]).length; return { done: d, total: sec.nodes.length, pct: d / sec.nodes.length }; }
export function secStatus(sec) {
  if (S.done[sec.nodes[sec.nodes.length - 1].id]) return "done";
  const c = current(); if (c && c.si === SECTIONS.indexOf(sec)) return "active";
  return S.unlockAll && isDev() ? "open" : "locked";
}
export function overall() { const d = NODES.filter((n) => S.done[n.id]).length; return { done: d, total: NODES.length, pct: d / NODES.length }; }
export function canOpen(n) { const st = status(n); return st !== "locked"; }
const today = () => dayKey(); // локальный календарный день, не UTC
function touchDay() { S.days[today()] = (S.days[today()] || 0) + 1; markActive(get()); save(); }
export function streak() { return get().streak; } // одна серия на всё приложение (core/economy.js markActive)

export function introduce(pids, nodeId, now = Date.now(), ok) {
  for (const pid of pids) {
    if (!S.seen[pid]) S.seen[pid] = { first: now, hist: [] };
    S.seen[pid].hist.push(ok === false ? { t: now, k: "lesson", node: nodeId, ok: false } : { t: now, k: "lesson", node: nodeId });
    if (!S.boxes[pid]) S.boxes[pid] = { box: 1, due: now };
  }
}
export function complete(nodeId, res) {
  const n = NBY[nodeId]; const first = !S.done[nodeId]; const now = Date.now();
  const { xp, coins } = pathReward(n.type, first); // награды — core/economy.js
  S.done[nodeId] = { at: (S.done[nodeId] && S.done[nodeId].at) || now, last: now, score: res.score, total: res.total, count: ((S.done[nodeId] && S.done[nodeId].count) || 0) + 1 };
  grant({ xp, coins }, "Path: «" + n.title + "»", { save: false }); introduce(res.pids || [], nodeId, now); markStudied(res.pids || [], now); touchDay();
  S.log.unshift({ t: now, node: nodeId, ok: true, score: res.score, total: res.total }); S.log.length = Math.min(S.log.length, 60);
  save();
  const sectionDone = n.last && first; const next = SECTIONS[n.si + 1];
  return { xp, coins, first, sectionDone, nextSection: sectionDone && next ? next : null };
}
// Итог прохода узла: начисление ровно один раз на проход run (= узел + номер попытки). Защита сохраняется в state.pathProgress.lastRun,
// поэтому повторная отрисовка результата или повторный вызов ничего не начисляют. Возвращает итог complete(), false (не пройдено) или null (уже засчитано).
export function finishRun(nodeId, run, res, pass) {
  if (S.lastRun === run) return null;
  S.lastRun = run;
  if (pass) return complete(nodeId, res);
  fail(nodeId, res); return false;
}
export function fail(nodeId, res) {
  S.attempts[nodeId] = (S.attempts[nodeId] || 0) + 1; introduce(res.pids || [], nodeId, Date.now(), false); touchDay();
  S.log.unshift({ t: Date.now(), node: nodeId, ok: false, score: res.score, total: res.total }); save();
}
export function bumpAttempt(nodeId) { S.attempts[nodeId] = (S.attempts[nodeId] || 0) + 1; save(); }
export function due(now = Date.now()) { return Object.entries(S.boxes).filter(([, b]) => b.due <= now).sort((a, b) => a[1].due - b[1].due).map(([pid]) => pid); }
export function nextDue() { const d = Object.values(S.boxes).map((b) => b.due).filter((t) => t > Date.now()); return d.length ? Math.min(...d) : null; }
export function grade(pid, ok, kind, now = Date.now()) {
  const b = S.boxes[pid] || (S.boxes[pid] = { box: 1, due: now });
  b.box = ok ? Math.min(5, b.box + 1) : 1; b.due = now + Math.max(BOXES[b.box] * DAY, ok ? 0 : 0) + (ok && BOXES[b.box] === 0 ? 10 * 6e4 : 0);
  if (!S.seen[pid]) S.seen[pid] = { first: now, hist: [] };
  S.seen[pid].hist.push({ t: now, k: kind || "review", ok }); touchDay();
  if (ok) grant({ xp: REVIEW_XP }, "Path: повторение", { save: false }); save(); return b;
}
// --- dev ---
export function devUnlock(on) { if (!isDev()) return; S.unlockAll = on; save(); }
export function devCompleteThrough(si, picker) {
  if (!isDev()) return;
  for (const n of NODES) { if (n.si > si) break; if (!S.done[n.id]) complete(n.id, { score: n.type === "challenge" ? 8 : 3, total: n.type === "challenge" ? 8 : 3, pids: picker ? picker(n) : [] }); }
}
export function devAgeReviews(days) { if (!isDev()) return; for (const b of Object.values(S.boxes)) b.due -= days * DAY; for (const s of Object.values(S.seen)) s.first -= days * DAY; save(); }
