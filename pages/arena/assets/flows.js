// Готовые сценарии: быстрый прогон вопросов + экран результата + начисление наград.
import * as D from "./data.js";
import { buildQs, runQuiz, showResult, stageClose } from "./quiz.js";
import { gain, toast, state, ic, shuffle } from "./ui.js";

/** o: { title, sub, n, kinds, ids, mode, lives, perQ, total, endless, stages, rewards, entry, pts, win, hasNext } → результат */
export async function quickRun(o) {
  if (o.entry) { if (o.entry.energy && state.energy < o.entry.energy) { toast("Не хватает энергии — она восстанавливается со временем"); return null; } if (o.entry.shards && state.shards < o.entry.shards) { toast("Не хватает осколков для входа"); return null; } gain({ shards: -(o.entry.shards || 0), energy: -(o.entry.energy || 0) }); }
  const n = o.n || 10;
  const cfg = { title: o.title, sub: o.sub, mode: o.mode, lives: o.lives, perQ: o.perQ, total: o.total, endless: o.endless, stages: o.stages, pts: o.pts, n: o.endless ? 60 : n, rival: o.rival, auto: o.auto };
  if (o.endless) cfg.next = (i) => buildQs(1, [i % 2 ? "author" : ["title", "year", "movement", "museum", "workOf", "portrait"][Math.min(5, Math.floor(i / 5))]], o.ids)[0];
  else if (o.total) cfg.next = (i) => buildQs(1, o.kinds, o.ids)[0];
  else cfg.qs = o.qs || buildQs(n, o.kinds || ["title", "author", "year"], o.ids);
  if (o.total) cfg.n = 60;
  const r = await runQuiz(cfg);
  if (r.ended === "exit" && !r.hist.length) { stageClose(); return r; }
  const share = r.total ? r.correct / r.total : 0; const good = o.endless || o.total ? r.correct >= 3 : share >= (o.win ?? 0.5);
  const base = o.rewards || { xp: 30 }; const k = good ? 1 : 0.4; const got = {}; for (const key of ["coins", "shards", "xp"]) if (base[key]) got[key] = Math.round(base[key] * (key === "xp" ? Math.max(k, 0.5) : k)) || (key === "xp" ? 5 : 0);
  gain(got);
  const title = o.endless ? "Серия окончена" : o.total ? "Время вышло" : good ? "Испытание пройдено" : "В этот раз не вышло";
  const act = await showResult({ eyebrow: o.title, title, sub: r.ended === "stage" ? "Вы забрали награду этапа" : good ? "Хороший результат — знания растут" : "Награда уменьшена, но опыт засчитан. Повторите — вход не потерян.", win: good, big: { n: o.endless || o.total ? r.correct : r.correct + " / " + r.total, label: o.endless || o.total ? "верных ответов" : "верных ответов" }, stats: [["Верно", r.correct + " из " + r.total], ["Серия", r.maxStreak], ["Точность", Math.round(share * 100) + "%"]], rewards: got, rewardText: good ? o.rewardText : "", extra: o.extra ? o.extra(r) : "", actions: [{ id: "again", label: "Ещё раз", ghost: true }, { id: "close", label: "Готово" }] });
  stageClose(); if (act === "again" && o.again !== false) return quickRun({ ...o, entry: o.entry });
  return r;
}
export const weakExtra = (r) => { const bad = r.hist.filter((h) => !h.ok).slice(0, 3); return bad.length ? `<div class="res-x"><p class="eyebrow">Подтянуть</p>${bad.map((h) => `<span class="chip">${h.q.p.title}</span>`).join(" ")}</div>` : ""; };
