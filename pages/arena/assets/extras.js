// Блоки старой «Главной», перенесённые внутрь режимов: события, загадка дня, марафон, слабые места, таблица лидеров.
// Используются в «Испытаниях» (загадка, марафон, события), «Тренировке» (слабые места) и «С друзьями» (рейтинг).
import * as D from "./data.js";
import { userName } from "../../../assets/js/core/state.js";
import { $, ic, coin, pic, art, ava, meter, secH, subTabs, toast, fmt, gain, confetti } from "./ui.js";
import { quickRun, weakExtra } from "./flows.js";
import { buildQs, runQuiz, stageClose } from "./quiz.js";

export const eventsSection = () => `
<section class="sec">${secH("События", "Сейчас <em>в Арене</em>")}
  <div class="evs">${D.EVENTS.map((e, k) => `<article class="ev" style="animation-delay:${k * 70}ms"><div class="ev-art"><img src="${art(e.art === "renaissance" ? "mona-lisa" : e.art)}" alt="" loading="lazy"><span class="chip">${e.end}</span></div>
    <div class="ev-b"><h4>${e.title}</h4><p>${e.desc}</p>${meter((e.prog / e.max) * 100)}<div class="ev-m"><span>${e.prog}/${e.max} · ${fmt(e.part)} участников</span><span>${e.reward}</span></div><button class="btn sm" data-ev="${e.id}">${e.prog ? "Продолжить" : "Участвовать"}</button></div></article>`).join("")}</div>
</section>`;

export const riddleSection = () => {
  const R = D.RIDDLE; return `
<section class="sec riddle">${secH("Загадка дня", "Что это <em>за картина?</em>", R.day + " · одна картина, три вопроса")}
  <div class="rd"><div class="rd-art"><img id="rd-img" class="blur" src="${art(R.art)}" alt="" draggable="false"></div>
    <div class="rd-b"><p class="muted">Картина откроется по мере ответов. Чем меньше подсказок — тем больше награда.</p><div class="rd-rw"><span class="rwc">${coin}+25</span><span class="rwc xp">+30 XP</span></div><button class="btn" id="rd-go">Отгадать ${ic("arrow", 13)}</button>
      <div class="rd-fr"><p class="eyebrow">Друзья уже сыграли</p>${R.friends.map((x) => { const f = D.FRIENDS.find((q) => q.id === x.id); return `<div class="rd-f">${ava(f, "sm")}<span>${f.name}</span><i class="stars">${[1, 2, 3].map((k) => `<s class="${k <= x.s ? "on" : ""}"></s>`).join("")}</i></div>`; }).join("")}</div>
    </div></div>
</section>`;
};

export const marathonSection = () => `
<section class="sec">${secH("Музейный марафон", "Залы <em>по эпохам</em>", "Проходите залы по порядку — новые картины открываются после каждого.")}
  <div class="halls">${D.HALLS.map((h, k) => `<div class="hall ${h.state}" style="animation-delay:${k * 60}ms"><span class="hall-i">${h.state === "lock" ? ic("lock", 14) : h.state === "done" ? ic("check", 14) : k + 1}</span><div><b>${h.n}</b><small>${h.mov}</small></div>${meter((h.done / h.of) * 100)}<span class="hall-c">${h.done}/${h.of}</span>${h.state === "cur" ? `<button class="btn sm" data-hall="1">Продолжить</button>` : ""}</div>`).join("")}</div>
</section>`;

export const weakSection = () => `
<section class="sec">${secH("Слабые места", "Тренировка <em>из ошибок</em>", "Арена собирает её автоматически из ваших последних ответов.")}
  <div class="weak">${D.WEAK.map((w, k) => `<article class="wk" style="animation-delay:${k * 60}ms"><div class="wk-t"><b>${w.what}</b><span class="mono">${w.pct}%</span></div>${meter(w.pct, "var(--challenge)")}<div class="wk-p">${w.ids.map((i) => pic(i)).join("")}</div><button class="btn ghost sm" data-weak="${k}">Потренировать</button></article>`).join("")}</div>
  <div class="row-c l"><button class="btn" data-weak="all">Собрать тренировку из слабых мест</button></div>
</section>`;

export const boardSection = () => `
<section class="sec first">${secH("Рейтинг", "Таблица <em>лидеров</em>", "Очки считаются за знания — без учёта монет и редкости карточек.")}
  <div class="lb-top"><div class="stabs" id="lb-tabs"></div><select id="lb-mov" class="slct" hidden>${D.MOVS.map((m) => `<option>${m}</option>`).join("")}</select></div>
  <div class="lb" id="lb"></div>
</section>`;
function drawBoard(tab, mov) {
  const rows = tab === "friends" ? [...D.FRIENDS.map((f) => ({ n: f.name, v: f.rating, me: false, d: (f.level % 7) - 3 })), { n: userName(), v: D.ME.rating, me: true, d: 2 }].sort((a, b) => b.v - a.v) : D.leaderboard(tab, mov); const top = rows[0].v; const unit = tab === "friends" ? "рейтинг" : "очков";
  $("#lb").innerHTML = rows.map((r, i) => `<div class="lb-r ${r.me ? "me" : ""}" style="animation-delay:${i * 45}ms"><b class="lb-n">${i + 1}</b><span class="ava sm" style="--c:${r.me ? "#09090b" : "#" + ((r.n.charCodeAt(0) * 4099) % 0xcccccc + 0x222222).toString(16).slice(0, 6).padEnd(6, "5")}">${r.n[0]}</span><span class="lb-name">${r.n}${r.me ? " · вы" : ""}</span><span class="lb-bar">${meter((r.v / top) * 100, r.me ? "var(--text)" : "#a1a1aa")}</span><b class="lb-v">${fmt(r.v)} <small>${unit}</small></b><span class="lb-d ${r.d > 0 ? "up" : r.d < 0 ? "dn" : ""}">${r.d > 0 ? "▲" + r.d : r.d < 0 ? "▼" + -r.d : "–"}</span></div>`).join("");
}
export function initBoard() {
  let tab = "friends", mov = D.MOVS[0];
  subTabs($("#lb-tabs"), [["friends", "Друзья"], ["week", "Неделя"], ["month", "Месяц"], ["all", "Всё время"], ["mov", "По направлениям"]], tab, (s) => { tab = s; $("#lb-mov").hidden = s !== "mov"; drawBoard(s, mov); });
  $("#lb-mov").onchange = (e) => { mov = e.target.value; drawBoard("mov", mov); }; drawBoard(tab, mov);
}

/** Обработчики блоков выше; вешается один раз на контейнер, который сам не пересоздаётся. */
export function bindExtras(box) {
  box.addEventListener("click", async (e) => {
    const t = e.target;
    const ev = t.closest("[data-ev]"); if (ev) { const x = D.EVENTS.find((q) => q.id === ev.dataset.ev); return quickRun({ title: x.title, sub: "Событие · 5 вопросов", n: 5, kinds: x.id === "vg" ? ["title", "year", "museum"] : ["author", "title", "year"], ids: x.id === "impr" ? ["impression-sunrise", "moulin-galette", "persistence", "cafe-terrace"] : x.id === "vg" ? ["starry-night", "sunflowers", "cafe-terrace"] : x.id === "ren" ? ["mona-lisa", "birth-venus", "creation-adam", "last-supper", "school-athens"] : undefined, rewards: { coins: 50, xp: 60 }, rewardText: x.reward }); }
    const rd = t.closest("#rd-go"); if (rd) { const qs = [["author"], ["year"], ["museum"]].map(([k]) => (buildQs(1, [k], ["starry-night"])[0])); const r = await runQuiz({ title: "Загадка дня " + D.RIDDLE.day, sub: "Картина открывается с каждым ответом", qs, auto: 1200 }); stageClose(); if (r.hist.length) { const im = $("#rd-img"); if (im) im.classList.remove("blur"); gain({ coins: 25, xp: 30 }); toast("Загадка разгадана — " + r.correct + " из 3"); if (r.correct === 3) confetti(60); } return; }
    const h = t.closest("[data-hall]"); if (h) return quickRun({ title: "Зал «Барокко и золотой век»", sub: "Музейный марафон · 6 вопросов", n: 6, kinds: ["title", "author", "year", "museum"], ids: ["pearl-earring", "night-watch", "meninas", "calling-matthew", "prodigal-son", "judith"], rewards: { coins: 35, xp: 45 }, rewardText: "Открывается следующая картина зала" });
    const w = t.closest("[data-weak]"); if (w) { const all = w.dataset.weak === "all"; const ids = all ? [...new Set(D.WEAK.flatMap((x) => x.ids))] : D.WEAK[+w.dataset.weak].ids; return quickRun({ title: all ? "Тренировка по слабым местам" : D.WEAK[+w.dataset.weak].what, sub: "Без риска · только опыт", n: all ? 8 : 5, kinds: ["year", "author", "museum", "title"], ids, rewards: { xp: 40 }, extra: weakExtra }); }
  });
}
