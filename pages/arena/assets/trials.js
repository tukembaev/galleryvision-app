// Режим «Испытания»: ежедневные (+ загадка дня), башня знаний (+ музейный марафон), платные (с прозрачными правилами), бесконечное, на время, особые (+ события).
import * as D from "./data.js";
import { userName } from "../../../assets/js/core/state.js";
import { $, $$, ic, secH, subTabs, modal, toast, meter, state, gain, pic, art, coin, shard, rw, confetti, shuffle } from "./ui.js";
import { quickRun, weakExtra } from "./flows.js";
import { playOrder } from "./train.js";
import { riddleSection, eventsSection, marathonSection, bindExtras } from "./extras.js";
import { TRIAL_ENTRY_SHARDS } from "../../../assets/js/core/economy.js";
// Вход в платные испытания — по правилам core/economy.js (сейчас 0 осколков = бесплатно; p.cost в data.js больше не списывается)
const entryCost = () => TRIAL_ENTRY_SHARDS;
const costText = (suffix) => (entryCost() ? shard + " " + entryCost() + suffix : "Бесплатно");

const towers = structuredClone(D.TOWERS); const doneDaily = new Set(D.DAILY.filter((d) => d.done).map((d) => d.id)); let streak = 5; let sel = "works", towerKey = "works";
/** Сводка для главного экрана Арены: прогресс башни и ежедневных заданий. */
export function trialsSummary() {
  const T = towers[towerKey]; const done = T.floors.filter((f) => f[2] === "done").length; const ci = T.floors.findIndex((f) => f[2] === "cur");
  return { tower: { name: T.name, done, total: T.floors.length, cur: ci >= 0 ? ci + 1 : null, curName: ci >= 0 ? T.floors[ci][0] : "Башня покорена", states: T.floors.map((f) => f[2]) }, daily: { done: doneDaily.size, total: D.DAILY.length }, streak };
}
const bolts = () => `<div class="en"><div class="en-c">${Array.from({ length: state.emax }, (_, i) => `<i class="${i < state.energy ? "on" : ""}">${ic("bolt", 11, true)}</i>`).join("")}</div><div><b>Энергия ${state.energy} / ${state.emax}</b><span>+1 каждые 12 минут · нужна для платных испытаний</span></div></div>`;

function daily() {
  return `<div class="strk">${["пн", "вт", "ср", "чт", "пт", "сб", "вс"].map((d, i) => `<span class="sd ${i < 4 ? "done" : i === 4 ? "today" : ""}">${i < 4 ? ic("check", 11) : ""}<small>${d}</small></span>`).join("")}<p><b>Серия: ${streak} дней</b><span>Пройдите хотя бы одно задание сегодня — серия не прервётся. Награда за 7 дней: пак.</span></p></div>
  <div class="tgrid">${D.DAILY.map((d, k) => `<article class="tc ${doneDaily.has(d.id) ? "done" : ""}" style="animation-delay:${k * 60}ms"><div class="tc-h"><span class="tc-n">${String(k + 1).padStart(2, "0")}</span>${doneDaily.has(d.id) ? `<span class="chip ok">${ic("check", 10)} Пройдено</span>` : `<span class="chip">${d.n} шт.</span>`}</div><h4>${d.title}</h4><p>${d.desc}</p><div class="tc-f"><div class="rws">${rw(d.rw)}</div><button class="btn sm ${doneDaily.has(d.id) ? "ghost" : ""}" data-d="${d.id}">${doneDaily.has(d.id) ? "Повторить" : "Начать"}</button></div></article>`).join("")}</div>`;
}
async function runDaily(id) {
  const d = D.DAILY.find((x) => x.id === id);
  if (id === "d4") { const ok = await playOrder(0, "Ежедневное задание"); if (!ok) return; if (!doneDaily.has(id)) gain(d.rw); } else {
    const r = await quickRun({ title: d.title, sub: "Ежедневное задание", n: d.n, kinds: d.kinds, ids: id === "d3" ? ["mona-lisa", "birth-venus", "creation-adam", "last-supper", "school-athens", "arnolfini"] : id === "d5" ? ["impression-sunrise", "moulin-galette", "sunflowers", "cafe-terrace"] : undefined, rewards: d.rw, again: false }); if (!r || !r.hist.length) return; }
  doneDaily.add(id); toast("Ежедневное засчитано"); redraw();
}
const paid = () => `<div class="tgrid p">${D.PAID.map((p, k) => `<article class="tc paid" style="animation-delay:${k * 70}ms"><div class="tc-h"><span class="chip ${p.dn === 3 ? "dark" : ""}">${p.diff}</span><span class="chip">${p.q} вопросов · ${p.stages.length} этапа</span></div><h4>${p.title}</h4><p>Только изученные картины · ${p.lives} жизни</p>
  <div class="stg">${p.stages.map((s, i) => `<div><i>${i + 1}</i><span>${s.n} вопр.</span><b>${s.rw}</b></div>`).join("")}</div>
  <div class="tc-f"><div class="cost"><span>Вход</span><b>${costText("")}</b><span>${ic("bolt", 11, true)} ${p.energy}</span></div><button class="btn sm" data-p="${p.id}">Войти</button></div></article>`).join("")}</div>
<p class="foot-n">Максимальная стоимость входа указана на карточке. Кроме входа ничего не списывается: ошибки стоят жизни, а не ресурсов.</p>`;
function paidModal(p) {
  const m = modal(`<p class="eyebrow">Платное испытание</p><h3 class="m-h">${p.title}</h3>
  <div class="rl"><div><b>${p.q} вопросов</b><span>3 этапа по 5 вопросов, сложность растёт</span></div><div><b>${p.lives} жизни</b><span>Каждая ошибка — одна жизнь. Без жизней — испытание заканчивается</span></div><div><b>Только изученные картины</b><span>Те, что открыты в вашей коллекции</span></div></div>
  <p class="eyebrow">Награды по этапам</p><div class="stg">${p.stages.map((s, i) => `<div><i>${i + 1}</i><span>Этап ${i + 1}</span><b>${s.rw}</b></div>`).join("")}</div>
  <div class="pay"><div><span>Стоимость входа</span><b>${costText(" осколков")}</b></div><div><span>Энергия</span><b>${ic("bolt", 12, true)} ${p.energy}</b></div><div><span>Ваш баланс</span><b>${shard} ${state.shards}</b></div></div>
  <p class="muted">Награду пройденного этапа можно забрать и выйти. Больше ничего не списывается.</p>
  <div class="row-c"><button class="btn ghost" data-close>Отмена</button><button class="btn" id="enter">${entryCost() ? "Войти за " + entryCost() + " осколков" : "Войти"}</button></div>`);
  $("#enter").onclick = async () => { if (state.shards < entryCost()) return toast("Не хватает осколков"); m.close(); await quickRun({ title: p.title, sub: p.diff + " · 3 этапа · " + p.lives + " жизни", n: p.q, kinds: ["author", "year", "title", "museum", "movement", "portrait"], ids: p.pool.concat(["scream", "great-wave", "mona-lisa"]), mode: "std", lives: p.lives, stages: p.stages, entry: { shards: entryCost(), energy: p.energy }, rewards: { coins: 150, shards: 4, xp: 120 }, rewardText: p.extra, win: 0.6, again: false }); redraw(); };
}
function tower() {
  const T = towers[towerKey]; const fl = T.floors.map((f, i) => ({ n: i + 1, name: f[0], q: f[1], st: f[2] })).reverse();
  return `<div class="tw-sel">${Object.entries(towers).map(([k, t]) => `<button class="fbtn ${k === towerKey ? "on" : ""}" data-tw="${k}">${t.name}</button>`).join("")}</div>
  <div class="tw"><div class="tw-top"><span class="tw-crown">${ic("trophy", 22)}</span><p class="eyebrow">Награда за башню</p><b>${T.reward}</b></div>
  ${fl.map((f, k) => `<div class="fl ${f.st}" style="animation-delay:${k * 70}ms"><b class="fl-n">${String(f.n).padStart(2, "0")}</b><div><h4>${f.name}</h4><span>${f.q} вопросов ${f.st === "done" ? "· пройдено" : f.st === "cur" ? "· текущий этаж" : "· закрыто"}</span></div>${f.st === "done" ? `<span class="chip ok">${ic("check", 10)} Пройдено</span>` : f.st === "cur" ? `<button class="btn sm" data-fl="${f.n}">Начать этаж</button>` : `<span class="lk">${ic("lock", 14)}</span>`}</div>`).join("")}<div class="tw-base">Основание башни</div></div>`;
}
async function runFloor(n) {
  const T = towers[towerKey]; const f = T.floors[n - 1]; const r = await quickRun({ title: "Этаж " + String(n).padStart(2, "0") + " · " + f[0], sub: "Башня знаний · " + T.name.toLowerCase(), n: f[1], kinds: ["title", "author", "year", "movement", "museum"], rewards: { coins: 20 + n * 10, xp: 30 + n * 10 }, win: 0.6, again: false, ids: n === 3 ? ["mona-lisa", "birth-venus", "creation-adam", "last-supper", "school-athens", "arnolfini", "demoiselles", "kiss-klimt"] : undefined });
  if (r && r.total && r.correct / r.total >= 0.6) { f[2] = "done"; if (T.floors[n]) T.floors[n][2] = "cur"; else { confetti(120); gain({ coins: 300, shards: 5 }); toast("Башня покорена: " + T.reward); } } redraw();
}
const endless = () => `<div class="two"><section class="card"><p class="eyebrow">Бесконечное испытание</p><h3 class="m-h">Сколько вы <em>продержитесь?</em></h3><ul class="rules"><li>${ic("check", 13)}Сложность растёт каждые 5 ответов</li><li>${ic("check", 13)}Одна ошибка — конец серии</li><li>${ic("check", 13)}Рекорд сравнивается с друзьями</li></ul><div class="rec-big"><b>${D.ENDLESS_REC.me}</b><span>ваш рекорд</span></div><button class="btn big" data-endless="1">Начать серию</button></section>
<section class="card"><p class="eyebrow">Рекорды среди друзей</p><div class="list">${[...D.ENDLESS_REC.list].sort((a, b) => b[1] - a[1]).map(([n, v], i) => `<div class="lb-r ${n === userName() ? "me" : ""}"><b class="lb-n">${i + 1}</b><span class="lb-name">${n}</span><span class="lb-bar">${meter((v / 31) * 100, n === userName() ? "var(--text)" : "#a1a1aa")}</span><b class="lb-v">${v}</b></div>`).join("")}</div></section></div>`;
const timed = () => `<div class="tgrid">${D.TIMED.map((t, k) => `<article class="tc tm" style="animation-delay:${k * 60}ms"><div class="tm-r"><b>${t.sec >= 120 ? "2:00" : "0:" + t.sec}</b><small>таймер</small></div><h4>${t.title}</h4><p>${t.desc}</p><div class="tm-s"><span>Ваш рекорд <b>${t.rec}</b></span><span>Друзья: ${t.fr}</span></div><button class="btn sm" data-t="${t.id}">Старт ${t.sec} с</button></article>`).join("")}</div>`;
const special = () => `<div class="tgrid">${D.SPECIAL.map((s, k) => `<article class="tc sp" style="animation-delay:${k * 60}ms"><div class="tc-h"><span class="chip">${s.tag}</span>${s.cost ? `<span class="chip">${ic("bolt", 10, true)} ${s.cost > 10 ? 2 : 1}</span>` : ""}</div><h4>${s.title}</h4><p>${s.desc}</p><div class="tc-f"><span class="rwc">${s.rw}</span><button class="btn sm" data-sp="${s.id}">Начать</button></div></article>`).join("")}</div>`;

let redraw = () => {};
export function render(root, ctx) {
  root.innerHTML = `${secH("Испытания", "Проверьте <em>себя</em>", "Энергия ограничивает платные испытания — обычные и тренировка всегда доступны.")}<div class="card en-card" id="en"></div><div class="lb-top"><div class="stabs lg" id="tr-tabs"></div></div><div id="tr-body" class="anim"></div>`;
  const views = { daily: () => daily() + riddleSection(), paid, tower: () => tower() + marathonSection(), endless, timed, special: () => special() + eventsSection() };
  sel = views[ctx.sub] ? ctx.sub : ctx.params.go === "trial" ? "tower" : "daily"; bindExtras($("#tr-body"));
  redraw = () => { $("#en").innerHTML = bolts(); const b = $("#tr-body"); b.innerHTML = views[sel](); };
  subTabs($("#tr-tabs"), [["daily", "Ежедневные"], ["tower", "Башня знаний"], ["paid", "Платные"], ["endless", "Бесконечное"], ["timed", "На время"], ["special", "Особые и события"]], sel, (s) => { sel = s; ctx.setSub(s); const b = $("#tr-body"); b.classList.remove("anim"); void b.offsetWidth; b.classList.add("anim"); redraw(); }); redraw();
  $("#tr-body").onclick = async (e) => {
    const t = e.target; let x;
    if ((x = t.closest("[data-d]"))) return runDaily(x.dataset.d);
    if ((x = t.closest("[data-p]"))) return paidModal(D.PAID.find((p) => p.id === x.dataset.p));
    if ((x = t.closest("[data-tw]"))) { towerKey = x.dataset.tw; return redraw(); }
    if ((x = t.closest("[data-fl]"))) return runFloor(+x.dataset.fl);
    if (t.closest("[data-endless]")) { await quickRun({ title: "Бесконечное испытание", sub: "Сложность растёт · одна ошибка — конец", endless: true, lives: 1, rewards: { coins: 25, xp: 45 }, again: false, auto: 900 }); return redraw(); }
    if ((x = t.closest("[data-t]"))) { const c = D.TIMED.find((q) => q.id === x.dataset.t); await quickRun({ title: c.title, sub: "На время · " + c.sec + " секунд", total: c.sec, kinds: c.kind === "author" ? ["author"] : c.kind === "movement" ? ["movement"] : ["workOf"], rewards: { coins: 20, xp: 35 }, auto: 450, again: false }); return redraw(); }
    if ((x = t.closest("[data-sp]"))) { const s = D.SPECIAL.find((q) => q.id === x.dataset.sp); const ids = s.id === "legend" ? ["great-wave", "starry-night"] : s.id === "week" ? ["pearl-earring", "night-watch", "meninas", "arnolfini", "prodigal-son"] : s.id === "artist" ? ["impression-sunrise", "moulin-galette"] : undefined; await quickRun({ title: s.title, sub: s.tag, n: s.id === "m50" ? 12 : 6, kinds: ["title", "author", "year", "museum", "movement"], ids, entry: s.cost ? { energy: s.cost > 10 ? 2 : 1 } : undefined, rewards: { coins: 40, shards: 1, xp: 60 }, rewardText: s.rw, again: false }); redraw(); }
  };
}
