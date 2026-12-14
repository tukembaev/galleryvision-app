// Ежедневное повторение: очередь Лейтнера из картин пройденных узлов, 5 форматов карточек.
import { PAINTINGS, PBY, ARTISTS, PERIODS, NBY } from "./assets/data.js";
import * as st from "./assets/store.js";
import { lesson, challenge, rng, shuffle } from "./assets/quiz.js";
import { get, commit } from "../../assets/js/core/state.js";
import { spendEnergy, QUIZ_ENERGY } from "../../assets/js/core/economy.js";
import { mountHeader, mountDev, isDev, esc, ICON, img, plural, toast, confetti, refreshStats, fmtDate } from "./assets/ui.js";
const $ = (s, r = document) => r.querySelector(s);
const picker = (n) => (n.type === "challenge" ? challenge(n).pids : lesson(n).pids);
mountHeader("review"); mountDev(picker);
const DEV = isDev(); const view = $("#view");
const LIMIT = 10; const FMT_NAMES = { recall: "Вспомните название", pick: "Найдите картину", picasso: "Найдите Сезанна", period: "Назовите период", known: "Знакомая или новая?" };
let queue = [], qi = 0, res = [], cur = null, answered = false, sel = -1;

function boxesHTML() {
  const cnt = [0, 0, 0, 0, 0, 0]; for (const b of Object.values(st.S.boxes)) cnt[b.box]++; const max = Math.max(1, ...cnt);
  return '<div class="boxes" role="list" aria-label="Уровни знания">' + [1, 2, 3, 4, 5].map((b) => '<div class="bx" role="listitem"><div class="bx-col"><i style="--h:' + cnt[b] / max + '"></i></div><b class="mono">' + cnt[b] + '</b><span>' + st.BOX_NAMES[b] + '</span><em class="mono">' + (st.BOXES[b] ? "каждые " + st.BOXES[b] + " д." : "сразу") + "</em></div>").join("") + "</div>";
}
function home() {
  const total = Object.keys(st.S.boxes).length; const due = st.due();
  let main;
  if (!total) main = '<div class="empty rise"><div class="ic">' + ICON.review + '</div><h2>Повторять пока нечего</h2><p>Пройдите первый урок — картины из него появятся здесь.</p><a class="btn" href="index.html#current">' + ICON.path + "К карте пути</a></div>";
  else if (!due.length) { const nd = st.nextDue(); main = '<div class="empty rise done-today"><div class="ic">' + ICON.check + '</div><h2>На сегодня всё</h2><p>Следующее повторение — ' + (nd ? new Date(nd).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "позже") + '.</p><a class="btn ghost" href="index.html#current">Продолжить путь</a></div>'; }
  else main = '<div class="start scard rise"><div class="start-l"><p class="eyebrow">Сегодня</p><h2 class="serif"><span class="big">' + Math.min(due.length, LIMIT) + "</span> " + plural(Math.min(due.length, LIMIT), "карточка", "карточки", "карточек").replace(/^\d+ /, "") + '</h2><p class="muted">' + (due.length > LIMIT ? "Ещё " + (due.length - LIMIT) + " — в следующей сессии. " : "") + "≈ " + Math.max(1, Math.round(Math.min(due.length, LIMIT) * 0.4)) + ' мин</p></div><div class="start-thumbs" aria-hidden="true">' + due.slice(0, 4).map((pid, i) => '<div class="pic" style="--i:' + i + '">' + img(pid, 200, "") + "</div>").join("") + '</div><button class="btn lg" type="button" id="start">' + ICON.play + "Начать повторение</button></div>";
  view.innerHTML = '<header class="rv-head rise"><p class="eyebrow">Интервальное повторение · система Лейтнера</p><h1 class="serif">Повторение</h1><p class="muted">Картины из пройденных узлов возвращаются, пока не запомнятся.</p></header>' + main +
    (total ? '<section class="rv-stats rise" style="animation-delay:.1s"><p class="eyebrow">Уровни знания · ' + plural(total, "картина", "картины", "картин") + "</p>" + boxesHTML() + "</section>" : "");
  const s = $("#start"); if (s) s.addEventListener("click", start);
  requestAnimationFrame(() => requestAnimationFrame(() => view.classList.add("grown")));
  window.__ready = true;
}

function pickFormat(p, i, R) {
  const order = ["recall", "pick", "period", "picasso", "known"]; const studied = new Set(Object.keys(st.S.seen));
  for (let j = 0; j < order.length; j++) { const f = order[(i + j) % order.length];
    if (f === "period" && !p.per) continue; if (f === "picasso" && p.a !== "cezanne") continue;
    if (f === "known" && !PAINTINGS.some((x) => !studied.has(x.id))) continue; return f; }
  return "recall";
}
function build(pid, i) {
  const p = PBY[pid]; const R = rng(pid + ":" + i + ":" + Date.now() % 1000); const f = pickFormat(p, i, R);
  const others = (filter) => shuffle(PAINTINGS.filter((x) => x.id !== pid && filter(x)), R);
  if (f === "recall") return { f, pid, prompt: "Как называется эта картина?" };
  if (f === "pick") { const o = shuffle([p, ...others(() => true).slice(0, 3)], R); return { f, pid, prompt: "Где «" + p.t + "»?", opts: o.map((x) => ({ pid: x.id })), ans: o.indexOf(p) }; }
  if (f === "picasso") { const o = shuffle([p, ...others((x) => x.a !== "cezanne" && x.mv === "Постимпрессионизм").slice(0, 3)], R); return { f, pid, prompt: "Какая из работ — Сезанна?", opts: o.map((x) => ({ pid: x.id })), ans: o.indexOf(p) }; }
  if (f === "period") { const pool = shuffle(Object.keys(PERIODS).filter((k) => k !== p.per), R).slice(0, 3); const o = shuffle([p.per, ...pool], R); return { f, pid, prompt: "К какому периоду относится работа?", opts: o.map((k) => ({ label: PERIODS[k] })), ans: o.indexOf(p.per) }; }
  const studied = new Set(Object.keys(st.S.seen)); const u = others((x) => !studied.has(x.id))[0]; const o = shuffle([p, u], R);
  return { f, pid, prompt: "Какую из этих картин вы уже изучали?", opts: o.map((x) => ({ pid: x.id })), ans: o.indexOf(p) };
}
// Старт квиза-повторения стоит ровно QUIZ_ENERGY (1 ⚡) — по правилам core/economy.js; не хватает — тост, сессия не начинается
function start() {
  if (!spendEnergy(get(), QUIZ_ENERGY)) { toast("Не хватает энергии — она восстанавливается со временем"); return; }
  commit(); refreshStats();
  queue = st.due().slice(0, LIMIT).map((pid, i) => build(pid, i)); qi = 0; res = []; card();
}
function progressHTML() { return '<div class="ses-bar"><button class="lx" type="button" id="quit" aria-label="Завершить сессию">' + ICON.close + '</button><div class="lprog" role="progressbar" aria-valuemin="0" aria-valuemax="' + queue.length + '" aria-valuenow="' + qi + '"><i style="transform:scaleX(' + qi / queue.length + ')"></i></div><span class="mono">' + (qi + 1) + "/" + queue.length + "</span></div>"; }
function card() {
  cur = queue[qi]; answered = false; sel = -1; const p = PBY[cur.pid]; const b = st.S.boxes[cur.pid];
  let body;
  if (cur.f === "recall") body = '<div class="rc-media"><div class="pic">' + img(p.id, 560, "Картина") + '</div></div><div class="rc-side"><div class="reveal" id="reveal" hidden><h3 class="serif">' + esc(p.t) + "</h3><p>" + esc(ARTISTS[p.a].name) + " · " + p.y + '</p></div><button class="btn lg ghost" type="button" id="show">Показать ответ <span class="kbd">Space</span></button><div class="self" id="self" hidden><button class="btn lg bad" type="button" data-g="0">Не помню <span class="kbd">1</span></button><button class="btn lg ok" type="button" data-g="1">Помню <span class="kbd">2</span></button></div></div>';
  else if (cur.opts[0].pid) body = '<div class="rc-grid n' + cur.opts.length + '" role="radiogroup" aria-label="Варианты">' + cur.opts.map((o, i) => '<button type="button" class="opt img" role="radio" aria-checked="false" data-i="' + i + '"' + (DEV && i === cur.ans ? ' data-ok="1"' : "") + ' aria-label="Вариант ' + (i + 1) + '"><span class="pic">' + img(o.pid, 360, "Вариант " + (i + 1)) + '</span><span class="key mono">' + (i + 1) + "</span></button>").join("") + "</div>";
  else body = '<div class="rc-media"><div class="pic">' + img(p.id, 560, "Картина") + '</div></div><div class="rc-side"><div class="opts list" role="radiogroup" aria-label="Варианты">' + cur.opts.map((o, i) => '<button type="button" class="opt" role="radio" aria-checked="false" data-i="' + i + '"' + (DEV && i === cur.ans ? ' data-ok="1"' : "") + '><span class="key mono">' + (i + 1) + "</span>" + esc(o.label) + "</button>").join("") + "</div></div>";
  view.innerHTML = progressHTML() + '<article class="rcard f-' + cur.f + '"><div class="rc-head"><p class="eyebrow">' + FMT_NAMES[cur.f] + ' · уровень <span class="dots" aria-label="уровень ' + b.box + ' из 5">' + [1, 2, 3, 4, 5].map((i) => "<i" + (i <= b.box ? ' class="on"' : "") + "></i>").join("") + '</span></p><h2 class="serif" tabindex="-1">' + esc(cur.prompt) + "</h2></div>" + body + '<div class="rc-fb" id="rc-fb" aria-live="assertive"></div></article>';
  $("h2", view).focus({ preventScroll: true });
}
function answer(ok) {
  if (answered) return; answered = true; const b0 = st.S.boxes[cur.pid].box; const b = st.grade(cur.pid, ok, "review:" + cur.f); res.push({ pid: cur.pid, ok, from: b0, to: b.box });
  const p = PBY[cur.pid]; refreshStats();
  $("#rc-fb").innerHTML = '<div class="verdict ' + (ok ? "is-ok" : "is-bad") + '"><span class="vi">' + (ok ? ICON.check : ICON.close) + "</span><div><b>" + (ok ? "Верно" : "Повторим позже") + "</b><span>«" + esc(p.t) + "» — " + esc(ARTISTS[p.a].name) + ". Уровень " + b0 + " → " + b.box + '</span></div><button class="btn lg" type="button" id="rnext">' + (qi + 1 < queue.length ? "Дальше" : "Итоги") + ICON.arrow + "</button></div>";
  $("#rnext").focus();
}
function choose(i) { if (answered || !cur.opts) return; sel = i; view.querySelectorAll(".opt").forEach((b, j) => { b.disabled = true; b.classList.toggle("right", j === cur.ans); b.classList.toggle("wrong", j === i && i !== cur.ans); b.setAttribute("aria-checked", j === i); }); answer(i === cur.ans); }
function reveal() { if (cur.f !== "recall") return; const r = $("#reveal"); if (!r || !r.hidden) return; r.hidden = false; $("#show").hidden = true; $("#self").hidden = false; $("#self button").focus(); }
function next() { qi++; if (qi < queue.length) card(); else summary(); }
function summary() {
  const ok = res.filter((r) => r.ok).length; const up = res.filter((r) => r.to > r.from).length;
  view.innerHTML = '<div class="summary rise"><p class="eyebrow">Сессия завершена</p><h1 class="serif">' + ok + " из " + res.length + '</h1><p class="muted">' + (up ? plural(up, "картина поднялась", "картины поднялись", "картин поднялись") + " на уровень выше." : "Ничего страшного — ошибки вернутся завтра.") + '</p><ul class="sum-list">' +
    res.map((r) => '<li class="' + (r.ok ? "ok" : "bad") + '"><div class="pic">' + img(r.pid, 120) + "</div><span>" + esc(PBY[r.pid].t) + '</span><span class="mono lv">' + r.from + " → " + r.to + "</span></li>").join("") +
    '</ul><div class="r-act">' + (st.due().length ? '<button class="btn lg" type="button" id="again">' + ICON.review + "Ещё сессия</button>" : "") + '<a class="btn lg ' + (st.due().length ? "ghost" : "") + '" href="index.html#current">' + ICON.path + "К карте пути</a></div></div>";
  if (ok === res.length && res.length) confetti(innerWidth / 2, innerHeight / 3, 80);
  const a = $("#again"); if (a) a.addEventListener("click", start);
  mountHeaderBadge();
}
function mountHeaderBadge() { const b = document.querySelector('.hnav a[href="review.html"] .badge'); const n = st.due().length; if (b) { if (n) b.textContent = n; else b.remove(); } }
view.addEventListener("click", (e) => {
  const o = e.target.closest(".opt"); if (o) return choose(+o.dataset.i);
  if (e.target.closest("#show")) return reveal();
  const g = e.target.closest("[data-g]"); if (g) return answer(g.dataset.g === "1");
  if (e.target.closest("#rnext")) return next();
  if (e.target.closest("#quit")) { if (res.length) summary(); else home(); }
});
document.addEventListener("keydown", (e) => {
  if (!cur || !view.querySelector(".rcard")) return; if (e.target.closest && e.target.closest(".dev,select,input")) return;
  if (e.key === "Escape") { e.preventDefault(); if (res.length) summary(); else home(); return; }
  if (cur.f === "recall") { if (e.key === " " && !answered && $("#reveal").hidden) { e.preventDefault(); reveal(); return; } if (!$("#reveal").hidden && !answered && (e.key === "1" || e.key === "2")) { answer(e.key === "2"); return; } }
  else if (/^[1-4]$/.test(e.key) && cur.opts && +e.key <= cur.opts.length) { choose(+e.key - 1); return; }
  if (e.key === "Enter" && answered && document.activeElement && document.activeElement.id !== "rnext") { e.preventDefault(); next(); }
});
home();
