// Главный экран Арены: три крупных режима (Испытания · Тренировка · С друзьями), ниже — профиль, звания, недавние результаты, экономика.
// Бывшие блоки «Главной» (события, загадка дня, марафон, слабые места, рейтинг) теперь внутри режимов — см. extras.js.
import * as D from "./data.js";
import { userName, userLetter } from "../../../assets/js/core/state.js";
import { $$, ic, pic, ava, meter, secH, modal, countUp, state } from "./ui.js";
import { trialsSummary } from "./trials.js";

const titleIdx = () => D.TITLES.reduce((a, t, i) => (state.level >= t.lvl ? i : a), 0);
const spark = (v) => { const mn = Math.min(...v), mx = Math.max(...v), w = 120, h = 34; const pts = v.map((x, i) => (i / (v.length - 1)) * w + "," + (h - 3 - ((x - mn) / (mx - mn || 1)) * (h - 6))).join(" "); return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" pathLength="100"/></svg>`; };
const ME = (k) => state[k] ?? D.ME[k];

/* ---------- три режима ---------- */
function trialsCard() {
  const S = trialsSummary(), T = S.tower;
  return `<article class="mc mc-main" data-go="trials" role="link" tabindex="0" aria-label="Испытания" style="animation-delay:0ms">
    <div class="mc-l">
      <div class="mc-top"><span class="chip">Главный режим</span><span class="mc-ico">${ic("tower", 20)}</span></div>
      <h2>Испытания</h2>
      <p class="d">Башня знаний, ежедневные задания, платные и особые испытания — с наградами, жизнями и рейтингом.</p>
      <div class="mc-cta"><button class="btn big" data-go="trials" data-sub="tower">Продолжить башню ${ic("arrow", 14)}</button><button class="btn ghost big" data-go="trials" data-sub="daily">Ежедневные · ${S.daily.done}/${S.daily.total}</button></div>
    </div>
    <div class="mc-panel">
      <div class="mc-pb"><p class="eyebrow">Башня знаний · ${T.name}</p>
        <div class="mc-row"><b class="big">${T.cur ? "Этаж " + T.cur : "Покорена"}</b><span>${T.done} из ${T.total} пройдено</span></div>
        <div class="floors">${T.states.map((s) => `<i class="${s}"></i>`).join("")}</div>
        <span class="mc-s">${T.curName}</span></div>
      <div class="mc-pb"><p class="eyebrow">Сегодня</p>
        <div class="mc-row"><div class="dots">${Array.from({ length: S.daily.total }, (_, i) => `<i class="${i < S.daily.done ? "on" : ""}">${i < S.daily.done ? ic("check", 11) : ""}</i>`).join("")}</div><span class="mc-fl">${ic("flame", 13)} серия ${S.streak} дн.</span></div>
        <span class="mc-s">Ежедневные ${S.daily.done} из ${S.daily.total} · хотя бы одно — и серия не прервётся</span></div>
    </div>
  </article>`;
}
const trainCard = () => `<article class="mc" data-go="training" role="link" tabindex="0" aria-label="Тренировка" style="animation-delay:80ms">
  <div class="mc-top"><span class="chip ok">Без риска · только опыт</span><span class="mc-ico">${ic("grid", 20)}</span></div>
  <h2>Тренировка</h2>
  <p class="d">Сопоставление, «угадай художника», хронология и другие игры. Монеты, осколки и энергия не тратятся.</p>
  <div class="thumbs">${["starry-night", "great-wave", "pearl-earring"].map((id) => `<span class="th">${pic(id)}</span>`).join("")}</div>
  <div class="mc-links"><button class="cb" data-go="training" data-sub="match">Сопоставление</button><button class="cb" data-go="training" data-sub="guess">Угадай художника</button><button class="cb" data-go="training" data-sub="order">Хронология</button></div>
</article>`;
const friendsCard = () => {
  const on = D.FRIENDS.filter((f) => f.online);
  return `<article class="mc" data-go="friends" role="link" tabindex="0" aria-label="С друзьями" style="animation-delay:160ms">
  <div class="mc-top"><span class="chip">${on.length} в сети</span><span class="mc-ico">${ic("user", 20)}</span></div>
  <h2>С друзьями</h2>
  <p class="d">Челленджи, сравнение знаний и рейтинг среди друзей — кто сегодня впереди.</p>
  <div class="avs">${D.FRIENDS.slice(0, 5).map((f) => ava(f, "md")).join("")}</div>
  <div class="mc-links"><button class="cb" data-go="friends" data-sub="challenges">Бросить вызов</button><button class="cb" data-go="friends" data-sub="list">Сравнить знания</button><button class="cb" data-go="friends" data-sub="board">Рейтинг</button></div>
</article>`;
};

/* ---------- профиль, звания, история, экономика ---------- */
function profile() {
  const ti = titleIdx(), nx = D.TITLES[ti + 1], t = D.TITLES[ti];
  const st = [["Уровень", ME("level")], ["Верных ответов", D.ME.acc + "%"], ["Пройдено испытаний", D.ME.trials], ["Лучшее испытание", D.ME.best]];
  return `
  <section class="prof">
    <div class="prof-l">
      <span class="ava xl" style="--c:#57534e">${userLetter()}</span>
      <div><p class="eyebrow">Игровой профиль</p><h2 class="prof-n">${userName()}</h2>
        <p class="prof-t"><span class="chip dark">${t.n}</span> до «${nx ? nx.n : "—"}» — ур. ${nx ? nx.lvl : "—"}</p>
        <div class="prof-xp">${meter(Math.min(100, ((state.level - t.lvl) / ((nx ? nx.lvl : 60) - t.lvl)) * 100))}</div></div>
    </div>
    <div class="prof-r"><div class="rate"><p class="eyebrow">Рейтинг знаний</p><b data-count="${D.ME.rating}">0</b>${spark(D.ME.ratingHist)}<small>+18 за неделю</small></div></div>
    <div class="prof-st">${st.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("")}</div>
  </section>`;
}
const ladder = () => `<section class="sec"><div class="ladder">${D.TITLES.map((t, i) => `<div class="ld ${i < titleIdx() ? "done" : i === titleIdx() ? "cur" : ""}"><i>${i < titleIdx() ? ic("check", 12) : i + 1}</i><b>${t.n}</b><small>с уровня ${t.lvl}</small></div>`).join('<span class="ld-l"></span>')}</div></section>`;
const recent = () => `
<section>${secH("История", "Недавние <em>результаты</em>")}
  <div class="list">${D.RECENT.map((r, k) => `<div class="lr" style="animation-delay:${k * 50}ms"><span class="lr-i ${r.kind}">${ic(r.kind === "win" || r.kind === "record" ? "trophy" : r.kind === "loss" ? "x" : "tower", 14)}</span><div><b>${r.title}</b><span>${r.meta}</span></div><time>${r.time}</time></div>`).join("")}</div>
</section>`;
const econ = () => `
<section class="sec econ"><div class="econ-in"><div><p class="eyebrow">Экономика</p><h3>Как всё <em>связано</em></h3><div class="loop">${D.LOOP.map((l, i) => `<span>${l}</span>${i < 5 ? ic("arrow", 12) : ""}`).join("")}</div></div><button class="btn ghost" data-econ="1">Награды по режимам</button></div></section>`;
export function econModal() {
  modal(`<p class="eyebrow">Награды</p><h3 class="m-h">За что что <em>дают</em></h3><p class="muted">Рейтинг показывает знания, а не монеты или редкость карточек. Проигрыш не обнуляет ресурсы.</p>
  <table class="et">${D.ECON.map(([m, r, n]) => `<tr><td><b>${m}</b></td><td>${r}</td><td class="mono">${n}</td></tr>`).join("")}</table>
  <div class="loop sm">${D.LOOP.map((l, i) => `<span>${l}</span>${i < 5 ? ic("arrow", 11) : ""}`).join("")}</div><div class="row-c"><button class="btn" data-close>Понятно</button></div>`);
}

export function render(root, ctx) {
  root.innerHTML = `<div class="hub">${trialsCard()}${trainCard()}${friendsCard()}</div>
  <div class="hub-2">${profile()}${recent()}</div>${ladder()}${econ()}`;
  $$("[data-count]", root).forEach((n) => countUp(n, +n.dataset.count, 1200));
  root.onclick = (e) => {
    const g = e.target.closest("[data-go]"); if (g) return ctx.nav(g.dataset.go, g.dataset.sub || "");
    if (e.target.closest("[data-econ]")) econModal();
  };
  root.onkeydown = (e) => { if (e.key !== "Enter" || e.target.tagName === "BUTTON") return; const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); ctx.nav(g.dataset.go, g.dataset.sub || ""); } };
}
