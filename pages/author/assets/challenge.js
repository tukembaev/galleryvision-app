// Испытание художника: мини-викторина из трёх раундов (демо).
import { $, $$, esc, ic, toast, confetti } from "../../../assets/js/core/ui.js";
import { WORKS, QUIZ } from "./data.js";
import { thumb } from "./thumbs.js";
import { secH } from "./sections.js?v=au2";

const W = (id) => WORKS.find((w) => w.id === id);
const SHUF = [2, 0, 3, 1];
export const challengeHTML = () => secH("Испытание художника", "Проверь, как хорошо ты <em>знаешь Ван Гога</em>", "Три коротких раунда. Результаты демонстрационные.") + `<div class="card ch" id="chb"></div>`;
export function initChallenge(root) {
  const box = $("#chb", root); let step = 0, score = 0;
  const dots = () => `<div class="ch-d">${[0, 1, 2].map((i) => `<i class="${i < step ? "done" : i === step ? "now" : ""}"></i>`).join("")}<span class="mono">Раунд ${Math.min(step + 1, 3)} / 3</span></div>`;
  const next = (ok) => { if (ok) score++; return `<div class="ch-f"><span class="chip ${ok ? "ok" : ""}">${ok ? "Верно" : "Не совсем"}</span><button class="btn" data-nx>${step === 2 ? "Результат" : "Дальше"} ${ic("arrow", 12)}</button></div>`; };
  const finish = () => {
    const rew = score >= 2; box.innerHTML = `<div class="ch-r"><div class="ch-big">${score}<small>/ 3</small></div><h3>${score === 3 ? "Безупречно!" : score === 2 ? "Хороший результат" : "Есть что изучить"}</h3><p class="muted">${rew ? "Награда: +30 XP и 10 монет" : "Изучите ещё пару картин и попробуйте снова"}</p><button class="btn" data-again>Пройти ещё раз</button></div>`;
    if (rew) { toast("Награда за испытание: +30 XP · +10 монет"); confetti && confetti(); }
  };
  const round = () => {
    if (step > 2) return finish();
    if (step === 0) { const q = QUIZ.guess; box.innerHTML = dots() + `<p class="eyebrow">Угадай картину</p><div class="ch-g"><img src="${thumb(W(q.work))}" alt=""><div class="ch-o">${q.opts.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join("")}</div></div><div id="chf"></div>`; }
    if (step === 1) { box.innerHTML = dots() + `<p class="eyebrow">Расставь по годам: нажимай от ранней к поздней</p><div class="ch-ord">${SHUF.map((k) => `<button data-w="${QUIZ.order[k]}"><img src="${thumb(W(QUIZ.order[k]))}" alt=""><span>${esc(W(QUIZ.order[k]).t)}</span><i class="no"></i></button>`).join("")}</div><div id="chf"></div>`; }
    if (step === 2) { const q = QUIZ.period; box.innerHTML = dots() + `<p class="eyebrow">К какому периоду относится картина?</p><div class="ch-g"><img src="${thumb(W(q.work))}" alt=""><div class="ch-o">${[["nl", "Ранний"], ["paris", "Парижский"], ["arles", "Арль"], ["sr", "Сен-Реми"], ["auvers", "Овер"]].map(([k, n]) => `<button data-k="${k}">${n}</button>`).join("")}</div></div><div id="chf"></div>`; }
  };
  const done = (ok) => { $("#chf", box).innerHTML = next(ok); };
  box.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-again]")) { step = 0; score = 0; return round(); }
    if (t.closest("[data-nx]")) { step++; return round(); }
    const o = t.closest("[data-o]"); if (o && !box.dataset.lock) { const ok = +o.dataset.o === QUIZ.guess.ok; $$("[data-o]", box).forEach((b) => { b.disabled = true; b.classList.toggle("ok", +b.dataset.o === QUIZ.guess.ok); }); !ok && o.classList.add("bad"); return done(ok); }
    const k = t.closest("[data-k]"); if (k) { const ok = k.dataset.k === QUIZ.period.ok; $$("[data-k]", box).forEach((b) => { b.disabled = true; b.classList.toggle("ok", b.dataset.k === QUIZ.period.ok); }); !ok && k.classList.add("bad"); return done(ok); }
    const w = t.closest("[data-w]"); if (w && !w.classList.contains("pk")) { w.classList.add("pk"); const n = $$(".pk", box).length; $("i", w).textContent = n; w.dataset.n = n;
      if (n === 4) { const got = $$("[data-w]", box).sort((a, b) => a.dataset.n - b.dataset.n).map((x) => x.dataset.w), ok = got.join() === QUIZ.order.join(); $$("[data-w]", box).forEach((x) => (x.disabled = true)); box.querySelector(".ch-ord").classList.add(ok ? "ok" : "bad"); done(ok); } }
  });
  round();
}
