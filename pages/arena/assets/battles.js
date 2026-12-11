// Вкладка «Битвы»: случайная битва (поиск → матч → 10 вопросов → результат), вызов коллекционера, рейтинг и история.
import * as D from "./data.js";
import { userName } from "../../../assets/js/core/state.js";
import { $, $$, el, ic, ava, secH, subTabs, toast, meter, state, gain, pic, kBadge, sleep, confetti, countUp, coin, art, shuffle, rw } from "./ui.js";
import { makeQ, KIND_NAME, runQuiz, showResult, stageOpen, stageClose, buildQs } from "./quiz.js";

let rating = D.ME.rating; const hist = [...D.BHIST];
const RIVALS = [{ name: "Dina_R", rating: 1301, color: "#7c5cd6", script: [true, true, false, true, false, true, true, false, true, false] }, { name: "kolya.art", rating: 1262, color: "#2fa36b", script: [true, false, true, true, false, false, true, true, false, true] }];
const COMMON = Object.keys(D.KNOW).slice(0, 20); let rvI = 0;
const KINDS = ["author", "title", "year", "movement", "museum", "portrait", "workOf"];
const elo = (me, op, s) => Math.round(24 * (s - 1 / (1 + Math.pow(10, (op - me) / 400))));

async function countdown() { stageOpen(`<div class="cd"><p class="eyebrow">Битва начинается</p><b id="cd-n">3</b></div>`); for (const n of [3, 2, 1]) { const b = $("#cd-n"); b.textContent = n; b.classList.remove("tick"); void b.offsetWidth; b.classList.add("tick"); await sleep(750); } }

/* ---------- Случайная битва ---------- */
function randomView(root, ctx) {
  const stage = $("#rb"); const idle = () => {
    stage.innerHTML = `
    <div class="rb-idle"><div class="rb-l"><p class="eyebrow">Рейтинговая битва</p><h3>Найти <em>соперника</em></h3><p class="muted">10 вопросов, у каждого свои 15 секунд. Соперник подбирается по рейтингу знаний.</p>
      <ul class="rules"><li>${ic("check", 13)}Типы вопросов чередуются: автор, название, год, направление, музей…</li><li>${ic("check", 13)}Рейтинг растёт за знания — монеты и редкость карточек на него не влияют.</li><li>${ic("check", 13)}Поражение не обнуляет ресурсы: вы теряете только часть рейтинга.</li></ul>
      <button class="btn big" id="rb-find">${ic("search", 14)} Найти соперника</button></div>
      <div class="rb-r"><div class="rate-c"><p class="eyebrow">Ваш рейтинг</p><b>${rating}</b><small>±16–24 за матч</small></div><div class="mini-ld">${D.TITLES.slice(0, 3).map((t, i) => `<span class="chip ${i === 1 ? "dark" : ""}">${t.n}</span>`).join("")}</div></div>
    </div>`;
    $("#rb-find").onclick = search;
  };
  const search = async () => {
    let cancelled = false, s = 0;
    stage.innerHTML = `<div class="radar-wrap"><div class="radar"><i></i><i></i><i></i><u></u><span class="blip" style="--a:40deg;--r:77px"></span><span class="blip" style="--a:150deg;--r:50px"></span><span class="blip" style="--a:250deg;--r:90px"></span><b>${ic("swords", 22)}</b></div><h3>Ищем соперника…</h3><p class="muted">Подбор по рейтингу и общим знаниям · <span id="rb-t" class="mono">0:00</span></p><button class="btn ghost sm" id="rb-cancel">Отмена</button></div>`;
    $("#rb-cancel").onclick = () => { cancelled = true; clearInterval(tm); idle(); }; const tm = setInterval(() => { s++; const t = $("#rb-t"); if (t) t.textContent = "0:0" + s; }, 1000);
    await sleep(3400); clearInterval(tm); if (cancelled || !$("#rb")) return; match();
  };
  const match = () => {
    const rv = RIVALS[rvI++ % RIVALS.length];
    stage.innerHTML = `
    <div class="match"><p class="eyebrow">Соперник найден</p>
      <div class="m-vs"><div class="m-p">${ava({ name: userName(), color: "#09090b" }, "xl")}<b>${userName()}</b><span class="mono">${rating}</span></div><span class="m-x">VS</span><div class="m-p">${ava({ name: rv.name, color: rv.color }, "xl")}<b>${rv.name}</b><span class="mono">${rv.rating}</span></div></div>
      <div class="venn"><div class="vc a"><b>100</b><small>ваших карточек</small></div><div class="vc b"><b>100</b><small>карточек соперника</small></div><div class="vi"><b>20</b><small>общих</small></div></div>
      <p class="venn-n"><b>Только эти 20 произведений участвуют в битве.</b> Вопросы подобраны под уровни знаний обоих игроков — ни у кого нет преимущества.</p>
      <div class="thumbs">${COMMON.slice(0, 10).map((id, k) => `<div class="th" style="animation-delay:${k * 40}ms">${pic(id)}${kBadge(id)}</div>`).join("")}<span class="th more">+10</span></div>
      <div class="row-c"><button class="btn ghost" id="rb-skip">Другой соперник</button><button class="btn big" id="rb-go">Начать битву</button></div></div>`;
    $("#rb-skip").onclick = search; $("#rb-go").onclick = () => play(rv);
  };
  const play = async (rv) => {
    await countdown();
    const qs = KINDS.concat(["title", "author", "year"]).slice(0, 10).map((k, i) => makeQ(D.BY[COMMON[(i * 3) % 20]], k));
    const r = await runQuiz({ title: "Битва с " + rv.name, sub: "Случайная битва · 10 вопросов", qs, perQ: 15, rival: rv, auto: 900 });
    if (!r.hist.length) { stageClose(); return idle(); }
    const my = r.correct, op = r.rival, win = my > op, draw = my === op; const d = elo(rating, rv.rating, win ? 1 : draw ? 0.5 : 0);
    const rewards = win ? { coins: 30, xp: 60 } : { coins: 8, xp: 25 }; rating += d; D.ME.rating = rating; gain(rewards);
    hist.unshift({ opp: rv.name, mode: "Рейтинг", me: my, op, d, t: "только что" });
    const act = await showResult({ eyebrow: "Случайная битва", title: win ? "Победа!" : draw ? "Ничья" : "Поражение", sub: "Счёт " + my + " : " + op + " · рейтинг учитывает только знания", win, big: { n: my, label: "верных из 10" }, stats: [["Соперник", op + " из 10"], ["Рейтинг", (d > 0 ? "+" : "") + d], ["Серия", r.maxStreak]], rewards, extra: `<div class="res-x rt"><p class="eyebrow">Рейтинг</p><b>${rating - d} → ${rating}</b><span class="delta ${d >= 0 ? "up" : "dn"}">${d > 0 ? "+" : ""}${d}</span></div>`, actions: [{ id: "again", label: "Реванш", ghost: true }, { id: "close", label: "Готово" }] });
    stageClose(); idle(); if (act === "again") search();
  };
  idle();
  if (ctx.params.go === "random") setTimeout(() => $("#rb-find")?.click(), 400);
}

/* ---------- Вызов коллекционера ---------- */
const STEPS = ["Ваши 5 карточек", "Друг готовит свои 5", "10 заданий", "Результат"];
function challengeView(root, ctx) {
  const ch = { step: 1, sel: new Map(), friend: ctx.params.f || "anna", res: null }; const box = $("#ch");
  const head = () => `<ol class="stp">${STEPS.map((s, i) => `<li class="${i + 1 < ch.step ? "done" : i + 1 === ch.step ? "cur" : ""}"><i>${i + 1 < ch.step ? ic("check", 12) : i + 1}</i><span>${s}</span></li>`).join("")}</ol>`;
  const draw = () => { box.innerHTML = head() + `<div class="stp-body anim" id="stp-b"></div>`; [step1, step2, step3, step4][ch.step - 1](); };
  const step1 = () => {
    const b = $("#stp-b"); const taskOpts = (id) => D.TASKS.map(([k, n]) => `<option value="${k}" ${ch.sel.get(id) === k ? "selected" : ""}>${n}</option>`).join("");
    b.innerHTML = `<p class="muted">Выберите 5 карточек из коллекции и задайте по заданию на каждую. Друг ответит на них, а вы — на его.</p>
    <div class="cgrid">${D.COLLECTION.map((id, k) => `<div class="cc ${ch.sel.has(id) ? "sel" : ""}" data-id="${id}" style="animation-delay:${k * 30}ms"><button class="cc-b" data-pick="${id}">${pic(id)}<i class="cc-ck">${ic("check", 12)}</i></button><b>${D.BY[id].title}</b>${kBadge(id)}<select class="slct" data-task="${id}" ${ch.sel.has(id) ? "" : "hidden"}>${taskOpts(id)}</select></div>`).join("")}</div>
    <div class="stp-f"><span class="mono" id="cnt">${ch.sel.size} / 5</span><button class="btn" id="n1" ${ch.sel.size === 5 ? "" : "disabled"}>Далее ${ic("arrow", 13)}</button></div>`;
    b.onclick = (e) => { const p = e.target.closest("[data-pick]"); if (!p) return; const id = p.dataset.pick; if (ch.sel.has(id)) ch.sel.delete(id); else if (ch.sel.size < 5) ch.sel.set(id, D.TASKS[ch.sel.size % 5][0]); else return toast("Выбрано уже 5 карточек"); step1(); };
    b.onchange = (e) => { const t = e.target.closest("[data-task]"); if (t) ch.sel.set(t.dataset.task, t.value); }; $("#n1").onclick = () => { ch.step = 2; draw(); };
  };
  const step2 = () => {
    const b = $("#stp-b"); const f = D.FRIENDS.find((x) => x.id === ch.friend);
    b.innerHTML = `<p class="muted">Выберите друга. Он увидит ваши 5 заданий и тоже выберет 5 карточек для вас.</p>
    <div class="fpick">${D.FRIENDS.slice(0, 5).map((x) => `<button class="fp ${x.id === ch.friend ? "on" : ""}" data-fp="${x.id}">${ava(x, "sm")}<b>${x.name}</b><small>${x.online ? "в сети" : "офлайн"}</small></button>`).join("")}</div>
    <div class="slots" id="slots">${Array.from({ length: 5 }, (_, i) => `<div class="slot"><div class="slot-in"><div class="sl-b">?</div><div class="sl-f"></div></div></div>`).join("")}</div>
    <div class="stp-f"><button class="btn ghost" id="b1">Назад</button><button class="btn" id="send">Отправить вызов ${ic("arrow", 13)}</button></div>`;
    b.onclick = (e) => { const p = e.target.closest("[data-fp]"); if (p) { ch.friend = p.dataset.fp; step2(); } };
    $("#b1").onclick = () => { ch.step = 1; draw(); };
    $("#send").onclick = async (e) => { e.target.disabled = true; e.target.innerHTML = `<span class="spinner"></span> ${f.name.split(" ")[0]} выбирает карточки…`; const sl = $$(".slot", b);
      for (let i = 0; i < 5; i++) { await sleep(650); if (!$("#slots")) return; const [id, task] = D.FRIEND_SET[i]; $(".sl-f", sl[i]).innerHTML = `${pic(id)}<span class="chip">${D.TASKS.find((x) => x[0] === task)[1]}</span>`; sl[i].classList.add("flipped"); }
      await sleep(500); e.target.disabled = false; e.target.innerHTML = `Начать 10 заданий ${ic("arrow", 13)}`; e.target.onclick = () => { ch.step = 3; draw(); }; };
  };
  const step3 = async () => {
    const b = $("#stp-b"); b.innerHTML = `<div class="rules-c"><h4>Как отвечать</h4><div class="hint-l">${D.HINTS.map((h) => `<div><b>${h.name}</b><span>${h.how}</span><em>${h.pts} очков</em></div>`).join("")}<div class="zero"><b>Ошибка</b><span>Неверный ответ</span><em>0 очков</em></div></div><p class="muted">Подсказку можно взять в любой момент — она уменьшает очки за вопрос. 10 заданий: 5 от друга и 5 ваших, друг отвечает на те же.</p><button class="btn big" id="go10">Поехали</button></div>`;
    $("#go10").onclick = async () => {
      const mine = [...ch.sel.entries()]; const fr = D.FRIEND_SET; const qs = []; for (let i = 0; i < 5; i++) { qs.push(makeQ(D.BY[fr[i][0]], fr[i][1])); qs.push(makeQ(D.BY[mine[i][0]], mine[i][1])); }
      await countdown(); const r = await runQuiz({ title: "Вызов коллекционера", sub: "Вы · против " + D.FRIENDS.find((x) => x.id === ch.friend).name, qs, mode: "hints", auto: 1400 });
      stageClose(); if (!r.hist.length) { ch.step = 2; return draw(); } ch.res = r; ch.step = 4; draw();
    };
  };
  const step4 = () => {
    const r = ch.res, f = D.FRIENDS.find((x) => x.id === ch.friend); const fp = [100, 60, 0, 100, 30, 60, 100, 0, 60, 100]; const fpts = fp.reduce((a, c) => a + c, 0); const win = r.points > fpts, draw = r.points === fpts;
    const hard = r.hist.filter((h) => !h.ok || h.hint === 3).slice(0, 3); const best = r.hist.filter((h) => h.ok && h.hint === 1).slice(0, 3);
    const rewards = win ? { xp: 90, coins: 40 } : { xp: 50, coins: 15 }; if (!ch.paid) { gain(rewards); ch.paid = true; if (win) confetti(90); }
    $("#stp-b").innerHTML = `
    <div class="chr"><div class="chr-w ${win ? "win" : ""}"><p class="eyebrow">${win ? "Победа" : draw ? "Ничья" : "Победил " + f.name}</p><h3>${win ? "Вы знаете " : "Счёт "}<em>${win ? "лучше" : r.points + " : " + fpts}</em></h3></div>
      <div class="chr-sc"><div class="sc me"><b data-to="${r.points}">0</b><span>вы · ${r.correct} верных из ${r.total}</span></div><div class="sc"><b data-to="${fpts}">0</b><span>${f.name} · ${fp.filter(Boolean).length} верных из 10</span></div></div>
      <div class="chr-g"><div><p class="eyebrow">Самые сложные вопросы</p>${hard.length ? hard.map((h) => `<div class="hq">${pic(h.q.p.id)}<span><b>${h.q.p.title}</b>${KIND_NAME[h.q.kind]} · ${h.ok ? "с подсказкой" : "ошибка"}</span></div>`).join("") : "<p class=\"muted\">Все вопросы — уверенно.</p>"}</div>
        <div><p class="eyebrow">Что вы знаете лучше</p>${(best.length ? best : r.hist.filter((h) => h.ok).slice(0, 3)).map((h) => `<div class="hq">${pic(h.q.p.id)}<span><b>${h.q.p.title}</b>${h.q.p.artist}</span></div>`).join("") || "<p class=\"muted\">Пока нет уверенных ответов.</p>"}</div>
        <div><p class="eyebrow">Что подтянуть</p>${hard.map((h) => `<span class="chip">${h.q.p.mov}</span>`).join(" ") || "—"}<p class="muted">Откройте «Тренировку» → «Повторение ошибок».</p></div></div>
      <div class="res-rw"><span class="eyebrow">Награда</span>${rw(rewards)}</div>
      <div class="row-c"><button class="btn ghost" id="again">Новый вызов</button><button class="btn" id="rev">Реванш</button></div></div>`;
    $$("[data-to]", $("#stp-b")).forEach((n) => countUp(n, +n.dataset.to, 1100));
    $("#again").onclick = () => { ch.sel.clear(); ch.step = 1; ch.paid = false; draw(); }; $("#rev").onclick = () => { ch.step = 3; ch.paid = false; draw(); };
  };
  draw();
}

/* ---------- Рейтинг и история ---------- */
function historyView() {
  const v = D.ME.ratingHist; const mn = Math.min(...v) - 10, mx = Math.max(...v, rating) + 10, w = 520, h = 140; const all = [...v.slice(0, -1), rating];
  const pts = all.map((x, i) => [(i / (all.length - 1)) * (w - 20) + 10, h - 12 - ((x - mn) / (mx - mn)) * (h - 24)]);
  $("#hv").innerHTML = `
  <div class="two"><section class="card"><p class="eyebrow">Рейтинг знаний</p><div class="hv-r"><b>${rating}</b><span class="delta up">+${rating - all[0]} за 10 матчей</span></div>
    <svg class="chart" viewBox="0 0 ${w} ${h}"><polyline class="area" points="${pts.map((p) => p.join(",")).join(" ")} ${w - 10},${h} 10,${h}"/><polyline class="line" pathLength="100" points="${pts.map((p) => p.join(",")).join(" ")}"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3"/>`).join("")}</svg>
    <p class="muted">Рейтинг не зависит от монет, паков и редкости карточек — только от того, что вы знаете о картинах.</p></section>
  <section class="card"><p class="eyebrow">История матчей</p><div class="list">${hist.slice(0, 7).map((x, k) => `<div class="lr" style="animation-delay:${k * 45}ms"><span class="lr-i ${x.me > x.op ? "win" : x.me < x.op ? "loss" : "record"}">${ic(x.me >= x.op ? "trophy" : "x", 13)}</span><div><b>${x.opp}</b><span>${x.mode} · ${x.me} : ${x.op}${x.pts ? " очков" : ""}</span></div><span class="delta ${x.d > 0 ? "up" : x.d < 0 ? "dn" : ""}">${x.d > 0 ? "+" : ""}${x.d || "—"}</span></div>`).join("")}</div></section></div>`;
}

export function render(root, ctx) {
  root.innerHTML = `${secH("Битвы", "Покажите, что <em>знаете</em>")}<div class="lb-top"><div class="stabs lg" id="bt-tabs"></div></div><div id="bt-body"></div>`;
  const open = (s) => { const b = $("#bt-body"); b.className = "anim"; void b.offsetWidth; b.className = "anim";
    if (s === "random") { b.innerHTML = `<section class="card rb" id="rb"></section>`; randomView(b, ctx); }
    else if (s === "friend") { b.innerHTML = `<section class="card ch" id="ch"></section>`; challengeView(b, ctx); }
    else { b.innerHTML = `<div id="hv"></div>`; historyView(); } };
  const first = ctx.params.go === "friend" ? "friend" : "random";
  subTabs($("#bt-tabs"), [["random", "Случайная битва"], ["friend", "Вызов коллекционера"], ["hist", "Рейтинг и история"]], first, open); open(first);
}
