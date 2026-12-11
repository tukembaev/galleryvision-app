// Движок «показа»: вопросы строятся из мок-набора картин, ответы соперника — сценарий, награды — фиксированные.
import * as D from "./data.js";
import { $, $$, el, sleep, shuffle, ic, art, ring, setRing, confetti, countUp, artistAva, fmt } from "./ui.js";

const PORTRAIT = { "mona-lisa": "Лиза Герардини", "pearl-earring": "Неизвестная девушка (тронье)", arnolfini: "Чета Арнольфини", meninas: "Инфанта Маргарита Тереза" };
const PORTRAIT_FAKE = ["Симонетта Веспуччи", "Мария Медичи", "Жанна Самари", "Баттиста Сфорца", "Саския ван Эйленбюрх"];
const norm = (s) => String(s).toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]/g, "");
const pick = (arr, n, ex) => shuffle(arr.filter((x) => x !== ex)).slice(0, n);
const yearAlt = (p, off) => p.year.replace(/\d{4}/g, (m) => String(+m + off));

/** Вопрос по картине. kind: title | author | year | movement | museum | portrait | workOf */
export function makeQ(p, kind) {
  const others = D.P.filter((x) => x.id !== p.id);
  const uniq = (v, f) => [...new Set(others.map(f))].filter((x) => x !== v);
  let prompt, answer, opts, showArt = true, fact = p.fact;
  if (kind === "portrait" && !PORTRAIT[p.id]) kind = "author";
  if (kind === "workOf" && !D.ARTISTS[p.artist]) kind = "title";
  if (kind === "title") { prompt = "Как называется эта картина?"; answer = p.title; opts = pick(uniq(p.title, (x) => x.title), 5, p.title); }
  else if (kind === "author") { prompt = "Кто автор картины?"; answer = p.artist; opts = pick(uniq(p.artist, (x) => x.artist), 5, p.artist); }
  else if (kind === "year") { prompt = "Когда создана картина?"; answer = p.year; opts = shuffle([-30, -17, 12, 26, 41, -48]).map((o) => yearAlt(p, o)); }
  else if (kind === "movement") { prompt = "К какому направлению относится картина?"; answer = p.mov; opts = pick(D.MOVS, 5, p.mov); }
  else if (kind === "museum") { prompt = "Где хранится картина?"; answer = p.museum; opts = pick(uniq(p.museum, (x) => x.museum), 5, p.museum); }
  else if (kind === "portrait") { prompt = "Кто изображён на портрете?"; answer = PORTRAIT[p.id]; opts = pick([...PORTRAIT_FAKE, ...Object.values(PORTRAIT)], 5, answer); }
  else { prompt = "Какое произведение написал " + p.artist + "?"; answer = p.title; showArt = false; opts = pick(D.P.filter((x) => x.artist !== p.artist).map((x) => x.title), 5, p.title); }
  const all = shuffle([answer, ...opts.slice(0, 5)]);
  return { p, kind, prompt, answer, showArt, fact, opts6: all, opts4: shuffle([answer, ...opts.slice(0, 3)]), opts3: shuffle([answer, ...opts.slice(0, 2)]) };
}
export const KIND_NAME = { title: "Название", author: "Автор", year: "Год", movement: "Направление", museum: "Музей", portrait: "Портрет", workOf: "Произведение автора" };
export function buildQs(n, kinds, ids = D.P.map((p) => p.id)) {
  const pool = shuffle(ids); const out = [];
  for (let i = 0; i < n; i++) out.push(makeQ(D.BY[pool[i % pool.length]], kinds[i % kinds.length]));
  return out;
}

/* ---------- Оверлей ---------- */
export const stageEl = () => $("#stage");
export function stageOpen(html) { const s = stageEl(); $("#stage-in").innerHTML = html; s.hidden = false; requestAnimationFrame(() => s.classList.add("open")); document.body.classList.add("noscroll"); }
export function stageClose() { const s = stageEl(); s.classList.remove("open"); document.body.classList.remove("noscroll"); setTimeout(() => { s.hidden = true; $("#stage-in").innerHTML = ""; }, 240); }

/**
 * cfg: { title, sub, qs | next(i), n, mode:"std"|"hints", lives, perQ, total, rival:{name,color,script[]}, endless, stageSize, stages[], pts }
 */
export async function runQuiz(cfg) {
  const n = cfg.n || (cfg.qs ? cfg.qs.length : 10), rv = cfg.rival;
  const res = { correct: 0, total: 0, points: 0, hist: [], rival: 0, ended: "done", lives: cfg.lives ?? 0, maxStreak: 0 };
  let streak = 0, exit = false, totalLeft = cfg.total || 0, totalTimer;
  stageOpen(`
  <div class="qz">
    <header class="qz-top">
      <button class="qz-x" data-q="exit" aria-label="Выйти">${ic("x", 16)}</button>
      <div class="qz-t"><p class="eyebrow" id="qz-sub">${cfg.sub || ""}</p><h3>${cfg.title}</h3></div>
      <div class="qz-stats">
        ${cfg.total ? `<div class="qz-ring">${ring("qz-total", 56)}<small>всего</small></div>` : ""}
        ${cfg.perQ ? `<div class="qz-ring">${ring("qz-ring", 56)}<small>на вопрос</small></div>` : ""}
        ${cfg.lives ? `<div class="qz-lives" id="qz-lives"></div>` : ""}
        <div class="qz-score"><b id="qz-pts">0</b><small>${cfg.mode === "hints" ? "очков" : cfg.endless || cfg.total ? "верно" : "очков"}</small></div>
      </div>
    </header>
    ${rv ? `<div class="qz-vs"><div class="vs-p"><span class="ava" style="--c:#09090b">Я</span><b id="vs-me">0</b></div><div class="vs-bar"><i id="vs-bar-me"></i><i id="vs-bar-rv"></i></div><div class="vs-p r"><b id="vs-rv">0</b><span class="ava" style="--c:${rv.color}">${rv.name[0]}</span><small id="vs-st">думает…</small></div></div>` : ""}
    <div class="qz-prog" id="qz-prog"></div>
    <div class="qz-body" id="qz-body"></div>
  </div>`);
  const root = $("#stage-in"); $("[data-q=exit]", root).onclick = () => { exit = true; res.ended = "exit"; root.dispatchEvent(new Event("qz-stop")); };
  const prog = $("#qz-prog"); const drawProg = (i) => { prog.innerHTML = Array.from({ length: cfg.endless ? Math.max(i + 2, 8) : n }, (_, k) => `<i class="${res.hist[k] ? (res.hist[k].ok ? "ok" : "bad") : k === i ? "cur" : ""}"></i>`).join(""); };
  const drawLives = () => { const l = $("#qz-lives"); if (l) l.innerHTML = Array.from({ length: cfg.lives }, (_, k) => `<i class="hrt ${k < res.lives ? "" : "off"}"></i>`).join(""); };
  const addPts = (d) => { res.points += d; const b = $("#qz-pts"); if (b) countUp(b, cfg.total || cfg.endless ? res.correct : res.points, 450, +b.textContent.replace(/\D/g, "") || 0); };
  drawLives();
  if (cfg.total) { setRing("qz-total", 1, cfg.total + "с"); totalTimer = setInterval(() => { totalLeft -= 0.1; setRing("qz-total", Math.max(0, totalLeft / cfg.total), Math.ceil(Math.max(0, totalLeft)) + "с"); if (totalLeft <= 0) { exit = true; res.ended = "time"; root.dispatchEvent(new Event("qz-stop")); } }, 100); }
  const stopped = new Promise((r) => root.addEventListener("qz-stop", r, { once: true }));
  const rivalPlay = (i) => { if (!rv) return; const ok = rv.script[i % rv.script.length]; const st = $("#vs-st"); if (st) st.textContent = "думает…"; return setTimeout(() => { if (!$("#vs-rv")) return; if (ok) res.rival++; if (st) st.textContent = ok ? "ответил верно" : "ошибся"; const v = $("#vs-rv"); countUp(v, res.rival, 400, res.rival - (ok ? 1 : 0)); syncBars(); }, 1400 + ((i * 677) % 2200)); };
  const syncBars = () => { const a = $("#vs-bar-me"), b = $("#vs-bar-rv"); if (a) a.style.width = (res.correct / n) * 50 + "%"; if (b) b.style.width = (res.rival / n) * 50 + "%"; const m = $("#vs-me"); if (m) m.textContent = res.correct; };

  for (let i = 0; i < n && !exit; i++) {
    const q = cfg.qs ? cfg.qs[i] : cfg.next(i); drawProg(i); res.total++;
    if (cfg.endless && i && i % 5 === 0) { const s = $("#qz-sub"); if (s) s.textContent = "Сложность " + (1 + i / 5); }
    const rt = rivalPlay(i);
    const out = await askOne(q, i, cfg, stopped, () => exit);
    clearTimeout(rt); if (!out.answered) { res.total--; break; }
    const ok = out.ok; if (ok) { res.correct++; streak++; res.maxStreak = Math.max(res.maxStreak, streak); } else { streak = 0; if (cfg.lives) { res.lives--; drawLives(); } }
    addPts(out.pts); res.hist.push({ q, ok, pts: out.pts, hint: out.hint, ms: out.ms }); drawProg(i + 1); syncBars();
    if (rv) { await sleep(300); }
    if (cfg.lives && res.lives <= 0) { res.ended = "lives"; break; }
    if (cfg.stages) { let acc = 0; for (let s = 0; s < cfg.stages.length; s++) { acc += cfg.stages[s].n; if (i + 1 === acc && i + 1 < n) { if (!(await stageBreak(cfg.stages, s, res))) { res.ended = "stage"; exit = true; } } } }
  }
  clearInterval(totalTimer); if (rv) { const w = n - res.hist.length; if (w > 0 && res.ended !== "done") for (let k = 0; k < w; k++) res.rival += rv.script[(res.hist.length + k) % rv.script.length] ? 1 : 0; }
  return res;
}
async function stageBreak(stages, s, res) {
  const body = $("#qz-body"); body.innerHTML = `<div class="qz-break"><p class="eyebrow">Этап ${s + 1} из ${stages.length} пройден</p><h4>Промежуточная награда: ${stages[s].rw}</h4><p class="muted">Можно продолжить или забрать награду этапа и выйти — вход не возвращается, но и больше ничего не списывается.</p><div class="row-c"><button class="btn ghost" data-a="stop">Забрать и выйти</button><button class="btn" data-a="go">Следующий этап ${ic("arrow", 13)}</button></div></div>`;
  confetti(24);
  return new Promise((ok) => { body.onclick = (e) => { const b = e.target.closest("[data-a]"); if (b) ok(b.dataset.a === "go"); }; });
}
function askOne(q, i, cfg, stopped, isExit) {
  return new Promise((done) => {
    const body = $("#qz-body"); const t0 = performance.now(); let level = cfg.mode === "hints" ? 1 : 2, tm, left = cfg.perQ || 0, fin = false;
    const lab = ["A", "B", "C", "D", "E", "F"];
    const draw = () => {
      const list = level === 1 ? [] : level === 2 ? (cfg.mode === "hints" ? q.opts6 : q.opts4) : q.opts3;
      body.innerHTML = `
      <div class="qz-q ${q.showArt ? "" : "noart"}">
        ${q.showArt ? `<div class="qz-art flip"><img src="${art(q.p.id)}" alt="" draggable="false"><span class="qz-no">${String(i + 1).padStart(2, "0")}</span></div>` : `<div class="qz-art who flip">${artistAva(q.p.artist)}<b>${q.p.artist}</b><span class="qz-no">${String(i + 1).padStart(2, "0")}</span></div>`}
        <div class="qz-main">
          <p class="eyebrow">${KIND_NAME[q.kind]}${cfg.mode === "hints" ? " · " + D.HINTS[level - 1].pts + " очков" : ""}</p>
          <h4>${q.prompt}</h4>
          ${level === 1 ? `<form class="qz-form" id="qz-form"><input id="qz-in" autocomplete="off" placeholder="Введите ответ…"><button class="btn" type="submit">Ответить</button></form>` : `<div class="opts" id="opts">${list.map((o, k) => `<button class="opt" data-v="${String(o).replace(/"/g, "&quot;")}"><b>${lab[k]}</b><span>${o}</span></button>`).join("")}</div>`}
          ${cfg.mode === "hints" ? `<div class="hints">${D.HINTS.map((h) => `<span class="hint ${h.l < level ? "used" : h.l === level ? "cur" : ""}"><b>${h.name}</b>${h.how} · ${h.pts}</span>`).join("")}</div>
          ${level < 3 ? `<button class="btn ghost sm" id="hint-btn">Подсказка: ${D.HINTS[level].how.toLowerCase()} (${D.HINTS[level].pts})</button>` : ""}` : ""}
          <div class="qz-fb" id="qz-fb" hidden></div>
        </div>
      </div>`;
      const inp = $("#qz-in"); if (inp) inp.focus();
      const hb = $("#hint-btn"); if (hb) hb.onclick = () => { level++; draw(); };
      const form = $("#qz-form"); if (form) form.onsubmit = (e) => { e.preventDefault(); const v = norm(inp.value); const a = norm(q.answer); const digits = (q.answer.match(/\d{4}/) || [""])[0]; finish(v.length >= 3 && (a.includes(v) || v.includes(a)) || (q.kind === "year" && v.includes(digits) && digits), null); };
      const opts = $("#opts"); if (opts) opts.onclick = (e) => { const b = e.target.closest(".opt"); if (b && !fin) finish(b.dataset.v === q.answer, b); };
    };
    const finish = async (ok, btn, timeout) => {
      if (fin) return; fin = true; clearInterval(tm); const ms = performance.now() - t0; const pts = ok ? (cfg.mode === "hints" ? D.HINTS[level - 1].pts : cfg.pts || 100) : 0;
      $$(".opt", body).forEach((b) => { b.disabled = true; if (b.dataset.v === q.answer) b.classList.add("ok"); else if (b === btn) b.classList.add("bad"); });
      const inp = $("#qz-in"); if (inp) { inp.disabled = true; inp.classList.add(ok ? "ok" : "bad"); }
      const fb = $("#qz-fb"); fb.hidden = false; fb.className = "qz-fb " + (ok ? "ok" : "bad");
      fb.innerHTML = `<b>${ok ? "Верно" + (pts && cfg.mode === "hints" ? " · +" + pts : "") : timeout ? "Время вышло" : "Не угадали"}</b><span>${ok ? "" : "Правильный ответ: " + q.answer + ". "}${q.fact}</span>`;
      if (ok) body.querySelector(".qz-art")?.classList.add("pop-ok");
      await sleep(cfg.auto ?? 1500); done({ ok, pts, hint: level, ms, answered: true, timeout: !!timeout });
    };
    stopped.then(() => { if (!fin) { fin = true; clearInterval(tm); done({ ok: false, pts: 0, answered: false }); } });
    if (cfg.perQ) { setRing("qz-ring", 1, left + "с"); tm = setInterval(() => { left -= 0.1; setRing("qz-ring", Math.max(0, left / cfg.perQ), Math.ceil(Math.max(0, left)) + "с"); if (left <= 0) finish(false, null, true); }, 100); }
    draw();
  });
}

/* ---------- Экран результата в том же оверлее ---------- */
import { rw } from "./ui.js";
export function showResult(o) {
  const root = $("#stage-in");
  root.innerHTML = `
  <div class="qz res">
    <div class="res-in">
      <div class="res-seal ${o.win === false ? "lose" : ""}">${ic(o.win === false ? "target" : "trophy", 26)}</div>
      <p class="eyebrow">${o.eyebrow}</p>
      <h3 class="res-t">${o.title}</h3>
      ${o.sub ? `<p class="muted res-sub">${o.sub}</p>` : ""}
      <div class="res-big"><b data-to="${o.big.n}">0</b><small>${o.big.label}</small></div>
      <div class="res-stats">${(o.stats || []).map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("")}</div>
      ${o.rewards ? `<div class="res-rw"><span class="eyebrow">Награда</span>${rw(o.rewards)}${o.rewardText ? `<span class="rwc">${o.rewardText}</span>` : ""}</div>` : ""}
      ${o.extra || ""}
      <div class="row-c">${(o.actions || [{ id: "close", label: "Закрыть" }]).map((a) => `<button class="btn ${a.ghost ? "ghost" : ""}" data-a="${a.id}">${a.label}</button>`).join("")}</div>
    </div>
  </div>`;
  const b = $(".res-big b", root); countUp(b, +b.dataset.to, 1100);
  setTimeout(() => $$(".res-stats div, .res-rw, .res-x", root).forEach((n, i) => (n.style.animationDelay = i * 70 + "ms")), 0);
  if (o.win !== false) confetti(o.win ? 90 : 40);
  return new Promise((ok) => { root.onclick = (e) => { const a = e.target.closest("[data-a]"); if (a) ok(a.dataset.a); }; });
}
