// Вкладка «Главная»: профиль, лестница званий, быстрый старт, события, рейтинг, загадка дня, турниры, марафон, слабые места, экономика.
import * as D from "./data.js";
import { userName, userLetter } from "../../../assets/js/core/state.js";

import { $, $$, el, ic, coin, shard, pic, art, ava, meter, secH, subTabs, modal, toast, countUp, fmt, state, gain, confetti, sleep, kBadge, shuffle, levelLadder } from "./ui.js";
import { quickRun, weakExtra } from "./flows.js";
import { buildQs, runQuiz, showResult, stageClose } from "./quiz.js";

const titleIdx = () => D.TITLES.reduce((a, t, i) => (state.level >= t.lvl ? i : a), 0);
const spark = (v) => { const mn = Math.min(...v), mx = Math.max(...v), w = 120, h = 34; const pts = v.map((x, i) => (i / (v.length - 1)) * w + "," + (h - 3 - ((x - mn) / (mx - mn || 1)) * (h - 6))).join(" "); return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" pathLength="100"/></svg>`; };

function profile() {
  const ti = titleIdx(), nx = D.TITLES[ti + 1], t = D.TITLES[ti];
  const st = [["Уровень", ME("level")], ["Победы / поражения", D.ME.wins + " / " + D.ME.losses], ["Верных ответов", D.ME.acc + "%"], ["Серия побед", D.ME.streak], ["Сыграно битв", D.ME.played], ["Лучшее испытание", D.ME.best]];
  return `
  <section class="prof hero-rise">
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
const ME = (k) => state[k] ?? D.ME[k];
const ladder = () => `<section class="sec"><div class="ladder">${D.TITLES.map((t, i) => `<div class="ld ${i < titleIdx() ? "done" : i === titleIdx() ? "cur" : ""}"><i>${i < titleIdx() ? ic("check", 12) : i + 1}</i><b>${t.n}</b><small>с уровня ${t.lvl}</small></div>`).join("<span class=\"ld-l\"></span>")}</div></section>`;

const quick = () => `
<section class="sec"><div class="qs">
  ${[["random", "swords", "Найти соперника", "Случайная битва на 10 вопросов — рейтинг, монеты, опыт", "battles"], ["friend", "user", "Вызвать друга", "Вызов коллекционера: ваши 5 карточек против его 5", "battles"], ["trial", "tower", "Начать испытание", "Башня знаний, ежедневные и платные испытания", "trials"]].map(([id, i, t, d, tab], k) => `<button class="qcard" data-go="${tab}" data-p="${id}" style="animation-delay:${k * 70}ms"><span class="qc-i">${ic(i, 22)}</span><b>${t}</b><span>${d}</span><em>${ic("arrow", 15)}</em></button>`).join("")}
</div></section>`;

const events = () => `
<section class="sec">${secH("События", "Сейчас <em>в Арене</em>")}
  <div class="evs">${D.EVENTS.map((e, k) => `<article class="ev" style="animation-delay:${k * 70}ms"><div class="ev-art"><img src="${art(e.art === "renaissance" ? "mona-lisa" : e.art)}" alt="" loading="lazy"><span class="chip">${e.end}</span></div>
    <div class="ev-b"><h4>${e.title}</h4><p>${e.desc}</p>${meter((e.prog / e.max) * 100)}<div class="ev-m"><span>${e.prog}/${e.max} · ${fmt(e.part)} участников</span><span>${e.reward}</span></div><button class="btn sm" data-ev="${e.id}">${e.prog ? "Продолжить" : "Участвовать"}</button></div></article>`).join("")}</div>
</section>`;

const recent = () => `
<section class="sec">${secH("История", "Недавние <em>результаты</em>")}
  <div class="list">${D.RECENT.map((r, k) => `<div class="lr" style="animation-delay:${k * 50}ms"><span class="lr-i ${r.kind}">${ic(r.kind === "win" || r.kind === "record" ? "trophy" : r.kind === "loss" ? "x" : "tower", 14)}</span><div><b>${r.title}</b><span>${r.meta}</span></div><time>${r.time}</time></div>`).join("")}</div>
</section>`;

const board = () => `
<section class="sec">${secH("Рейтинг", "Таблица <em>лидеров</em>", "Очки считаются за знания — без учёта монет и редкости карточек.")}
  <div class="lb-top"><div class="stabs" id="lb-tabs"></div><select id="lb-mov" class="slct" hidden>${D.MOVS.map((m) => `<option>${m}</option>`).join("")}</select></div>
  <div class="lb" id="lb"></div>
</section>`;
function drawBoard(tab, mov) {
  const rows = tab === "friends" ? [...D.FRIENDS.map((f) => ({ n: f.name, v: f.rating, me: false, d: (f.wins % 7) - 3 })), { n: userName(), v: D.ME.rating, me: true, d: 2 }].sort((a, b) => b.v - a.v) : D.leaderboard(tab, mov); const top = rows[0].v; const unit = tab === "friends" ? "рейтинг" : "очков";
  $("#lb").innerHTML = rows.map((r, i) => `<div class="lb-r ${r.me ? "me" : ""}" style="animation-delay:${i * 45}ms"><b class="lb-n">${i + 1}</b><span class="ava sm" style="--c:${r.me ? "#09090b" : "#" + ((r.n.charCodeAt(0) * 4099) % 0xcccccc + 0x222222).toString(16).slice(0, 6).padEnd(6, "5")}">${r.n[0]}</span><span class="lb-name">${r.n}${r.me ? " · вы" : ""}</span><span class="lb-bar">${meter((r.v / top) * 100, r.me ? "var(--text)" : "#a1a1aa")}</span><b class="lb-v">${fmt(r.v)} <small>${unit}</small></b><span class="lb-d ${r.d > 0 ? "up" : r.d < 0 ? "dn" : ""}">${r.d > 0 ? "▲" + r.d : r.d < 0 ? "▼" + -r.d : "–"}</span></div>`).join("");
}

const riddle = () => {
  const R = D.RIDDLE; return `
<section class="sec riddle">${secH("Загадка дня", "Что это <em>за картина?</em>", R.day + " · одна картина, три вопроса")}
  <div class="rd"><div class="rd-art"><img id="rd-img" class="blur" src="${art(R.art)}" alt="" draggable="false"></div>
    <div class="rd-b"><p class="muted">Картина откроется по мере ответов. Чем меньше подсказок — тем больше награда.</p><div class="rd-rw"><span class="rwc">${coin}+25</span><span class="rwc xp">+30 XP</span></div><button class="btn" id="rd-go">Отгадать ${ic("arrow", 13)}</button>
      <div class="rd-fr"><p class="eyebrow">Друзья уже сыграли</p>${R.friends.map((x) => { const f = D.FRIENDS.find((q) => q.id === x.id); return `<div class="rd-f">${ava(f, "sm")}<span>${f.name}</span><i class="stars">${[1, 2, 3].map((k) => `<s class="${k <= x.s ? "on" : ""}"></s>`).join("")}</i></div>`; }).join("")}</div>
    </div></div>
</section>`;
};

function bracket(size, registered) {
  const rounds = Math.log2(size), names = [userName(), "Anna K.", "Timur B.", "Aigerim", "Dina_R", "kolya.art", "marta_v", "sasha_e", "olga.k", "Dan_R", "Leya M.", "Marat S.", "Oleg V.", "eldar_k", "ruslan", "diana_sh", "sofia_t", "nika.g", "artem_f", "vika", "pasha_l", "bek.a", "zhan", "tima", "alya", "ilya_w", "sam_r", "kira", "yan", "mila", "oscar", "nur"].slice(0, size);
  const order = []; const seed = (a) => (a.length === 1 ? a : [...seed(a.filter((_, i) => i % 2 === 0)), ...seed(a.filter((_, i) => i % 2))]);
  let cur = names.map((n, i) => ({ n, i })), cols = [], cr = rounds - 2;
  for (let r = 0; r < rounds; r++) { const ms = []; for (let i = 0; i < cur.length; i += 2) { const a = cur[i], b = cur[i + 1]; const played = r < cr; ms.push({ a, b, w: r <= cr && !(r === cr && (a.i === 0 || b.i === 0)) ? (a.i < b.i ? a : b) : null, played, mine: r === cr && (a.i === 0 || b.i === 0) }); } cols.push(ms); cur = ms.map((m) => m.w || (m.mine ? { n: "?", i: 99 } : { n: "—", i: 99 })); }
  const rn = ["1/16 финала", "1/8 финала", "Четвертьфинал", "Полуфинал", "Финал"]; const lbl = (r) => rn[5 - rounds + r];
  return `<div class="br" style="--cols:${rounds}">${cols.map((ms, r) => `<div class="br-c"><p class="eyebrow">${lbl(r)}</p><div class="br-ms">${ms.map((m) => `<div class="br-m ${m.mine ? "mine" : ""}">${[m.a, m.b].map((p) => `<div class="br-p ${m.w === p ? "w" : m.w ? "l" : ""} ${p.i === 0 ? "me" : ""}"><span>${p.n}</span>${m.w ? `<b>${m.w === p ? 6 + ((p.i * 3) % 3) : 3 + ((p.i * 2) % 3)}</b>` : ""}</div>`).join("")}${m.mine ? `<button class="btn sm" data-br="play">Играть матч</button>` : ""}</div>`).join("")}</div></div>`).join("")}</div>`;
}
const tourney = () => `
<section class="sec">${secH("Турниры", "Сетка <em>плей-офф</em>", "Матч — 5 вопросов, победитель проходит дальше. Места в сетке — по рейтингу.")}
  <div class="lb-top"><div class="stabs" id="tn-tabs"></div><button class="btn ghost sm" id="tn-reg">Записаться</button></div>
  <div class="br-wrap" id="br"></div>
</section>`;

const marathon = () => `
<section class="sec">${secH("Музейный марафон", "Залы <em>по эпохам</em>", "Проходите залы по порядку — новые картины открываются после каждого.")}
  <div class="halls">${D.HALLS.map((h, k) => `<div class="hall ${h.state}" style="animation-delay:${k * 60}ms"><span class="hall-i">${h.state === "lock" ? ic("lock", 14) : h.state === "done" ? ic("check", 14) : k + 1}</span><div><b>${h.n}</b><small>${h.mov}</small></div>${meter((h.done / h.of) * 100)}<span class="hall-c">${h.done}/${h.of}</span>${h.state === "cur" ? `<button class="btn sm" data-hall="1">Продолжить</button>` : ""}</div>`).join("")}</div>
</section>`;

const weak = () => `
<section class="sec">${secH("Слабые места", "Тренировка <em>из ошибок</em>", "Арена собирает её автоматически из ваших последних ответов.")}
  <div class="weak">${D.WEAK.map((w, k) => `<article class="wk" style="animation-delay:${k * 60}ms"><div class="wk-t"><b>${w.what}</b><span class="mono">${w.pct}%</span></div>${meter(w.pct, "var(--challenge)")}<div class="wk-p">${w.ids.map((i) => pic(i)).join("")}</div><button class="btn ghost sm" data-weak="${k}">Потренировать</button></article>`).join("")}</div>
  <div class="row-c l"><button class="btn" data-weak="all">Собрать тренировку из слабых мест</button></div>
</section>`;

const econ = () => `
<section class="sec econ"><div class="econ-in"><div><p class="eyebrow">Экономика</p><h3>Как всё <em>связано</em></h3><div class="loop">${D.LOOP.map((l, i) => `<span>${l}</span>${i < 5 ? ic("arrow", 12) : ""}`).join("")}</div></div><button class="btn ghost" data-econ="1">Награды по режимам</button></div></section>`;
export function econModal() {
  modal(`<p class="eyebrow">Награды</p><h3 class="m-h">За что что <em>дают</em></h3><p class="muted">Рейтинг показывает знания, а не монеты или редкость карточек. Проигрыш не обнуляет ресурсы.</p>
  <table class="et">${D.ECON.map(([m, r, n]) => `<tr><td><b>${m}</b></td><td>${r}</td><td class="mono">${n}</td></tr>`).join("")}</table>
  <div class="loop sm">${D.LOOP.map((l, i) => `<span>${l}</span>${i < 5 ? ic("arrow", 11) : ""}`).join("")}</div><div class="row-c"><button class="btn" data-close>Понятно</button></div>`);
}

export function render(root, ctx) {
  root.innerHTML = profile() + ladder() + quick() + events() + riddle() + weak() + board() + recent() + tourney() + marathon() + econ();
  $$("[data-count]", root).forEach((n) => countUp(n, +n.dataset.count, 1200));
  let lbTab = "friends", mov = D.MOVS[0];
  subTabs($("#lb-tabs"), [["friends", "Друзья"], ["week", "Неделя"], ["month", "Месяц"], ["all", "Всё время"], ["mov", "По направлениям"]], lbTab, (s) => { lbTab = s; $("#lb-mov").hidden = s !== "mov"; drawBoard(s, mov); });
  $("#lb-mov").onchange = (e) => { mov = e.target.value; drawBoard("mov", mov); }; drawBoard(lbTab, mov);
  let size = 8, reg = true; const drawBr = () => { $("#br").innerHTML = bracket(size, reg); $("#tn-reg").textContent = reg ? "Вы в турнире" : "Записаться"; $("#tn-reg").classList.toggle("on", reg); };
  subTabs($("#tn-tabs"), [["8", "8 игроков"], ["16", "16 игроков"], ["32", "32 игрока"]], "8", (s) => { size = +s; reg = size === 8; drawBr(); }); drawBr();
  $("#tn-reg").onclick = () => { reg = !reg; toast(reg ? "Вы записаны в турнир — старт в субботу, 19:00" : "Запись отменена"); drawBr(); };
  const tn = () => quickRun({ title: "Матч турнира · полуфинал", sub: "5 вопросов · против Timur B.", n: 5, kinds: ["author", "year", "title", "movement", "museum"], rival: { name: "Timur B.", color: "#2f5fa8", script: [true, false, true, true, false] }, rewards: { coins: 40, xp: 60 }, rewardText: "Выход в финал" });
  root.onclick = async (e) => {
    const t = e.target;
    const g = t.closest("[data-go]"); if (g) return ctx.go(g.dataset.go, { go: g.dataset.p });
    if (t.closest("[data-br]")) return tn();
    const ev = t.closest("[data-ev]"); if (ev) { const x = D.EVENTS.find((q) => q.id === ev.dataset.ev); return quickRun({ title: x.title, sub: "Событие · 5 вопросов", n: 5, kinds: x.id === "vg" ? ["title", "year", "museum"] : ["author", "title", "year"], ids: x.id === "impr" ? ["impression-sunrise", "moulin-galette", "persistence", "cafe-terrace"] : x.id === "vg" ? ["starry-night", "sunflowers", "cafe-terrace"] : x.id === "ren" ? ["mona-lisa", "birth-venus", "creation-adam", "last-supper", "school-athens"] : undefined, rewards: { coins: 50, xp: 60 }, rewardText: x.reward }); }
    const rd = t.closest("#rd-go"); if (rd) { const p = D.BY["starry-night"]; const qs = [["author"], ["year"], ["museum"]].map(([k]) => (buildQs(1, [k], ["starry-night"])[0])); const r = await runQuiz({ title: "Загадка дня " + D.RIDDLE.day, sub: "Картина открывается с каждым ответом", qs, auto: 1200 }); stageClose(); if (r.hist.length) { $("#rd-img").classList.remove("blur"); gain({ coins: 25, xp: 30 }); toast("Загадка разгадана — " + r.correct + " из 3"); if (r.correct === 3) confetti(60); } return; }
    const h = t.closest("[data-hall]"); if (h) return quickRun({ title: "Зал «Барокко и золотой век»", sub: "Музейный марафон · 6 вопросов", n: 6, kinds: ["title", "author", "year", "museum"], ids: ["pearl-earring", "night-watch", "meninas", "calling-matthew", "prodigal-son", "judith"], rewards: { coins: 35, xp: 45 }, rewardText: "Открывается следующая картина зала" });
    const w = t.closest("[data-weak]"); if (w) { const all = w.dataset.weak === "all"; const ids = all ? [...new Set(D.WEAK.flatMap((x) => x.ids))] : D.WEAK[+w.dataset.weak].ids; return quickRun({ title: all ? "Тренировка по слабым местам" : D.WEAK[+w.dataset.weak ? +w.dataset.weak : 0].what, sub: "Без риска · только опыт", n: all ? 8 : 5, kinds: ["year", "author", "museum", "title"], ids, rewards: { xp: 40 }, extra: weakExtra }); }
    if (t.closest("[data-econ]")) econModal();
  };
}
