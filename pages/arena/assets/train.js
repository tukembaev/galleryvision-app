// Режим «Тренировка» (открыт из главного экрана Арены; мини-игра хранится в адресе #training/<игра>): без риска, только опыт. Мини-игры: сопоставление, угадай художника, цена, порядок, направление, по картине, ошибки + уровни знаний.
import * as D from "./data.js";
import { $, $$, el, ic, secH, toast, meter, state, gain, pic, art, ava, artistAva, shuffle, sleep, confetti, kBadge, levelLadder, modal, rw } from "./ui.js";
import { quickRun } from "./flows.js";
import { stageOpen, stageClose, buildQs } from "./quiz.js";
import { createPatchbay } from "./patchbay.js";
import { weakSection, bindExtras } from "./extras.js";

const done = (xp, msg) => { gain({ xp }); toast(msg || "Тренировка завершена · +" + xp + " XP"); };
const uniqBy = (arr, f) => { const s = new Set(); return arr.filter((x) => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };
const head = (title) => `<div class="g-h"><button class="txt-btn" data-back>← К тренировке</button><p class="eyebrow">${title}</p></div>`;
const doneBox = (xp, again) => `<div class="g-done"><span class="res-seal">${ic("check", 22)}</span><b>Готово · +${xp} XP</b><button class="btn" data-again>${again || "Ещё раз"}</button></div>`;

/* ---------- Сопоставление (коммутационная панель, assets/patchbay.js) ---------- */
// Левые гнёзда — картины или художники, правые — варианты ответа (художники, названия, годы, направления).
// Пары собираются по-прежнему здесь; правильные ответы остаются только в замыкании, в DOM их нет (кроме ?dev=1).
const MATCH_HEADS = { pa: ["Картины", "Авторы"], pt: ["Картины", "Названия"], ay: ["Художники", "Годы рождения"], am: ["Художники", "Направления"], py: ["Картины", "Годы"], aw: ["Художники", "Произведения"] };
function pairsFor(mode) {
  const base = shuffle(uniqBy(D.P.filter((p) => D.ARTISTS[p.artist]), (p) => p.artist)); const ps = (mode === "am" ? uniqBy(base, (p) => p.mov) : base).slice(0, 5);
  const T = (t, m) => ({ html: `<span class="mt-t ${m || ""}">${t}</span>`, label: String(t), key: String(t) });
  const L = (p) => ({ html: pic(p.id), label: "", pic: true }), A = (p) => T(p.artist);
  return ps.map((p) => { const [l, r] = mode === "pa" ? [L(p), T(p.artist)] : mode === "pt" ? [L(p), T(p.title)] : mode === "ay" ? [A(p), T(D.ARTISTS[p.artist].born, "mono")] : mode === "am" ? [A(p), T(p.mov)] : mode === "py" ? [L(p), T(p.year, "mono")] : [A(p), T(p.title)]; return { l, r }; });
}
function matching(box) {
  let mode = "pa", bay = null;
  const draw = () => {
    if (bay) bay.destroy();
    const pairs = pairsFor(mode), n = pairs.length, heads = MATCH_HEADS[mode], modeName = D.MATCH_MODES.find((m) => m.id === mode).n;
    // id гнёзд — просто номера строк; правый столбец перемешан, поэтому номера ничего не выдают
    const columns = pairs.map((p, i) => ({ id: "c" + i, html: p.l.html, label: p.l.pic ? "Картина " + (i + 1) : p.l.label }));
    const ansOf = new Map(pairs.map((p, i) => ["c" + i, p.r.key]));
    const fields = shuffle(pairs.map((p) => p.r)).map((r, j) => ({ id: "f" + j, html: r.html, label: r.label, key: r.key }));
    const keyOf = new Map(fields.map((f) => [f.id, f.key]));
    const correctField = (cid) => fields.find((f) => f.key === ansOf.get(cid)).id;
    let rewarded = false;
    box.innerHTML = head("Сопоставление") + `<div class="mfilt">${D.MATCH_MODES.map((m) => `<button class="fbtn ${m.id === mode ? "on" : ""}" data-m="${m.id}">${m.n}</button>`).join("")}</div>
    <p class="muted pb-hint">Потяните кабель от элемента слева к ответу справа. С клавиатуры: Enter берёт элемент, стрелки выбирают ответ, Enter соединяет, Delete отсоединяет.</p><div id="mt-pb"></div>`;
    bay = createPatchbay($("#mt-pb", box), {
      columns, fields, title: modeName, sub: n + " " + (n === 1 ? "пара" : "пар") + " · соедините все и проверьте", badge: n + "×" + n, leftTitle: heads[0], rightTitle: heads[1],
      confirmLabel: "Проверить", againLabel: "Ещё раз", rowHeight: 64, gutterWidth: 96, sag: 0.18,
      check: (cid, fid) => keyOf.get(fid) === ansOf.get(cid),
      correctLabel: (cid) => ansOf.get(cid),
      correctField,
      onChecked: ({ ok, total }) => {
        if (rewarded) return; rewarded = true;
        // награда как раньше: 25 XP за все пары; за неполный результат — по 5 XP за верную пару
        const xp = ok === total ? 25 : ok * 5;
        if (ok === total) { confetti(50); done(xp); } else if (ok > 0) done(xp, "Верно " + ok + " из " + total + " · +" + xp + " XP"); else toast("Ни одной верной пары — попробуйте ещё раз");
      },
    });
  };
  box.onclick = (e) => {
    const m = e.target.closest("[data-m]"); if (m) { mode = m.dataset.m; return draw(); }
    if (e.target.closest("[data-again]")) return draw();
  };
  draw();
}

/* ---------- Угадай художника ---------- */
function guessArtist(box) {
  let variant = "pa";
  const start = () => {
    const items = shuffle(uniqBy(D.P.filter((p) => D.ARTISTS[p.artist]), (p) => p.artist)).slice(0, 5); let i = 0, score = 0;
    const step = () => {
      if (i >= 5) { done(15 + score * 4); box.innerHTML = head("Угадай художника") + `<div class="g-done"><span class="res-seal">${ic("trophy", 22)}</span><b>${score} из 5 · +${15 + score * 4} XP</b><button class="btn" data-again>Ещё раз</button></div>`; return; }
      const p = items[i]; const names = shuffle([p, ...shuffle(D.P.filter((x) => x.artist !== p.artist && D.ARTISTS[x.artist])).slice(0, 3)]);
      const painters = uniqBy(D.P.filter((x) => x.artist !== p.artist && D.ARTISTS[x.artist]), (x) => x.artist);
      const opts = variant === "pa" ? shuffle([p, ...painters.slice(0, 3)]) : shuffle([p, ...D.P.filter((x) => x.artist !== p.artist).slice(0, 3)]);
      box.innerHTML = head("Угадай художника") + `<div class="ga-prog">${items.map((_, k) => `<i class="${k < i ? "ok" : k === i ? "cur" : ""}"></i>`).join("")}</div>
      <div class="ga">${variant === "pa" ? `<div class="ga-art flip">${pic(p.id)}</div><div><h4>Кто написал эту картину?</h4><div class="ga-o">${opts.map((o) => `<button class="ga-b" data-v="${o.id}">${artistAva(o.artist)}<b>${o.artist}</b></button>`).join("")}</div></div>` : `<div class="ga-art who flip">${artistAva(p.artist)}<b>${p.artist}</b></div><div><h4>Какую картину написал этот художник?</h4><div class="ga-o pics">${opts.map((o) => `<button class="ga-b pic" data-v="${o.id}">${pic(o.id)}</button>`).join("")}</div></div>`}</div>
      <div class="g-f"><div class="mfilt"><button class="fbtn ${variant === "pa" ? "on" : ""}" data-var="pa">Картина → автор</button><button class="fbtn ${variant === "ap" ? "on" : ""}" data-var="ap">Автор → картина</button></div></div>`;
      box.onclick = async (e) => {
        const v = e.target.closest("[data-var]"); if (v) { variant = v.dataset.var; return start(); }
        const a = e.target.closest("[data-again]"); if (a) return start();
        const b = e.target.closest(".ga-b"); if (!b || b.disabled) return; const okk = b.dataset.v === p.id; $$(".ga-b", box).forEach((x) => { x.disabled = true; if (x.dataset.v === p.id) x.classList.add("ok"); }); if (!okk) b.classList.add("bad"); else score++;
        await sleep(950); i++; step();
      };
    };
    step();
  };
  start();
}

/* ---------- Диапазон цены ---------- */
const RANGES = [["до $100 млн", 0, 100], ["$100–250 млн", 100, 250], ["$250–500 млн", 250, 500], ["более $500 млн", 500, 1e9]];
function priceRange(box) {
  let i = 0, score = 0;
  const step = () => {
    if (i >= D.PRICES.length) { done(10 + score * 5); box.innerHTML = head("Диапазон цены") + `<div class="g-done"><span class="res-seal">${ic("trophy", 22)}</span><b>${score} из ${D.PRICES.length} · +${10 + score * 5} XP</b><button class="btn" data-again>Ещё раз</button></div>`; box.onclick = (e) => { if (e.target.closest("[data-back]")) return; if (e.target.closest("[data-again]")) { i = 0; score = 0; step(); } }; return; }
    const p = D.PRICES[i]; const pp = { ...p, art: p.art, id: p.id }; box.innerHTML = head("Диапазон цены") + `<div class="ga">${pic2(p)}<div><p class="eyebrow">${p.artist} · ${p.where}</p><h4>«${p.title}»</h4><div class="lbl"><b>Что угадываем</b>Историческую цену продажи на аукционе, в миллионах долларов (с учётом комиссии).</div><div class="ga-o rng">${RANGES.map((r, k) => `<button class="ga-b" data-r="${k}"><b>${r[0]}</b></button>`).join("")}</div><div class="qz-fb" id="pfb" hidden></div></div></div><p class="foot-n">Цены в этом режиме — публичные результаты аукционов. Цены остальных работ в Арене условные (мок-данные).</p>`;
    box.onclick = async (e) => { if (e.target.closest("[data-back]")) return; const b = e.target.closest("[data-r]"); if (!b || b.disabled) return; const r = RANGES[+b.dataset.r]; const okk = p.ans >= r[1] && p.ans < r[2]; $$(".ga-b", box).forEach((x, k) => { x.disabled = true; const q = RANGES[k]; if (p.ans >= q[1] && p.ans < q[2]) x.classList.add("ok"); }); if (!okk) b.classList.add("bad"); else score++; const f = $("#pfb"); f.hidden = false; f.className = "qz-fb " + (okk ? "ok" : "bad"); f.innerHTML = `<b>$${String(p.ans).replace(".", ",")} млн</b><span>${p.where}</span>`; await sleep(1900); i++; step(); };
  };
  step();
}
const pic2 = (p) => `<div class="ga-art flip"><img class="pic" src="${paintOf(p)}" alt=""></div>`;
import { paint } from "./art.js";
const paintOf = (p) => paint(p);

/* ---------- Расставь по порядку ---------- */
function orderGame(box, idx, onDone, title) {
  const o = D.ORDERS[idx % D.ORDERS.length]; const items = shuffle(o.items); let picked = [], checked = false;
  const draw = () => {
    box.innerHTML = (onDone ? "" : head("Расставь по порядку")) + `<h4 class="ord-t">${o.t}</h4><p class="muted">От раннего к позднему: нажимайте на элементы в нужном порядке. Нажатие на выбранный — снимает его.</p>
    <div class="ord">${items.map((it) => { const k = picked.indexOf(it); const real = o.items.indexOf(it); return `<button class="ord-i ${k >= 0 ? "pk" : ""} ${checked ? (k === real ? "ok" : "bad") : ""}" data-i="${o.items.indexOf(it)}" ${checked ? "disabled" : ""}><i>${k >= 0 ? k + 1 : ""}</i><span>${it[0]}</span>${checked ? `<b class="mono">${it[1]}</b>` : ""}</button>`; }).join("")}</div>
    <div class="g-f"><button class="btn ghost sm" data-reset ${checked ? "hidden" : ""}>Сбросить</button><button class="btn" data-check ${picked.length === 5 && !checked ? "" : "disabled"}>Проверить</button></div>`;
  };
  draw();
  box.onclick = async (e) => {
    const i = e.target.closest("[data-i]"); if (i && !checked) { const it = o.items[+i.dataset.i]; const k = picked.indexOf(it); if (k >= 0) picked.splice(k, 1); else picked.push(it); return draw(); }
    if (e.target.closest("[data-reset]")) { picked = []; return draw(); }
    if (e.target.closest("[data-check]")) { checked = true; const okk = picked.every((it, k) => it === o.items[k]); draw(); if (okk) { confetti(40); toast("Верный порядок"); } else toast("Есть ошибки — верные годы подписаны"); await sleep(1600); if (onDone) return onDone(okk); done(okk ? 20 : 8); box.insertAdjacentHTML("beforeend", doneBox(okk ? 20 : 8, "Другая подборка")); }
    if (e.target.closest("[data-again]")) { orderGame(box, idx + 1, onDone); }
  };
}
export function playOrder(idx, title) {
  return new Promise((res) => {
    stageOpen(`<div class="qz"><header class="qz-top"><button class="qz-x" data-q="x">${ic("x", 16)}</button><div class="qz-t"><p class="eyebrow">${title}</p><h3>Расставьте по порядку</h3></div></header><div class="qz-body" id="ord-box"></div></div>`);
    $("[data-q=x]", $("#stage-in")).onclick = () => { stageClose(); res(false); };
    orderGame($("#ord-box"), idx, (okk) => { stageClose(); res(true); }, title);
  });
}

/* ---------- Найди направление ---------- */
function findMov(box, idx = 0) {
  const f = D.FINDS[idx % D.FINDS.length]; const sel = new Set(); let checked = false;
  const draw = () => {
    box.innerHTML = head("Найди направление") + `<h4 class="ord-t">${f.t}</h4><p class="muted">Отметьте все подходящие картины. Верных может быть несколько.</p>
    <div class="fgrid">${f.ids.map((id) => { const ok = D.BY[id].mov === f.mov; return `<button class="fg ${sel.has(id) ? "pk" : ""} ${checked ? (ok && sel.has(id) ? "ok" : ok ? "miss" : sel.has(id) ? "bad" : "") : ""}" data-id="${id}" ${checked ? "disabled" : ""}>${pic(id)}<i>${ic("check", 12)}</i>${checked ? `<span>${D.BY[id].title}<small>${D.BY[id].mov}</small></span>` : ""}</button>`; }).join("")}</div>
    <div class="g-f"><span class="mono">Выбрано: ${sel.size}</span><button class="btn" data-check ${sel.size && !checked ? "" : "disabled"}>Проверить</button></div>`;
  };
  draw();
  box.onclick = async (e) => {
    const b = e.target.closest(".fg"); if (b && !checked) { const id = b.dataset.id; sel.has(id) ? sel.delete(id) : sel.add(id); return draw(); }
    if (e.target.closest("[data-check]")) { checked = true; draw(); const right = f.ids.filter((id) => D.BY[id].mov === f.mov); const okk = right.length === sel.size && right.every((id) => sel.has(id)); if (okk) confetti(40); done(okk ? 20 : 8); box.insertAdjacentHTML("beforeend", doneBox(okk ? 20 : 8, "Другая подборка")); }
    if (e.target.closest("[data-again]")) findMov(box, idx + 1);
  };
}

/* ---------- По конкретной картине ---------- */
function focus(box, pre) {
  const draw = () => {
    box.innerHTML = head("Тренировка по картине") + `<p class="muted">Выберите картину из коллекции — Арена подготовит серию из 5 вопросов только по ней и только на известных вам уровнях.</p>
    <div class="cgrid">${D.COLLECTION.map((id, k) => `<div class="cc" style="animation-delay:${k * 30}ms"><button class="cc-b" data-f="${id}">${pic(id)}</button><b>${D.BY[id].title}</b>${kBadge(id)}</div>`).join("")}</div>`;
  };
  draw();
  box.onclick = async (e) => { const b = e.target.closest("[data-f]"); if (!b) return; const id = b.dataset.f; const lv = D.LEVELS[Math.max(0, (D.KNOW[id] || 1) - 1)];
    await quickRun({ title: D.BY[id].title, sub: "Серия по картине · уровень знаний " + (D.KNOW[id] || 1) + " из 5", n: 5, kinds: lv.kinds, ids: [id], rewards: { xp: 25 }, again: false }); };
  if (pre) setTimeout(() => $("[data-f=" + pre + "]", box)?.click(), 0);
}

/* ---------- Повторение ошибок ---------- */
function mistakes(box) {
  const list = [...D.MISTAKES];
  const draw = () => {
    box.innerHTML = head("Повторение ошибок") + (list.length ? `<p class="muted">Картины, в которых вы ошибались недавно. Без риска, награда — только опыт.</p><div class="mis">${list.map((m, k) => `<div class="mi" style="animation-delay:${k * 50}ms">${pic(m.id)}<div><b>${D.BY[m.id].title}</b><span>${m.note}</span></div>${kBadge(m.id)}</div>`).join("")}</div><div class="g-f"><button class="btn" data-rep>Повторить ошибки (${list.length})</button></div>` : `<div class="g-done"><span class="res-seal">${ic("check", 22)}</span><b>Ошибок не осталось</b><span class="muted">Новые ошибки появятся после испытаний.</span></div>`);
  };
  draw();
  box.onclick = async (e) => { if (!e.target.closest("[data-rep]")) return; const ids = list.map((m) => m.id); const r = await quickRun({ title: "Повторение ошибок", sub: "Без риска · только опыт", n: ids.length * 2, kinds: ["year", "museum", "movement", "author"], ids, rewards: { xp: 40 }, again: false });
    if (r && r.hist) { const good = new Set(r.hist.filter((h) => h.ok).map((h) => h.q.p.id)); for (let k = list.length - 1; k >= 0; k--) if (good.has(list[k].id)) list.splice(k, 1); draw(); } };
}

/* ---------- Уровни знаний ---------- */
const NOTE = ["Уровень растёт только после нескольких успешных попыток в разные дни.", "Вопросы ограничены известными уровнями: на уровне 2 вас спросят про автора и название, но не про музей.", "Тренировка не стоит ни монет, ни энергии — вы получаете опыт."];
export function levelsPanel() {
  const ids = ["great-wave", "starry-night", "mona-lisa", "night-watch"]; let cur = "great-wave";
  const html = (id) => { const p = D.BY[id], n = D.KNOW[id] || 1; const att = (n * 2 + 1) % 5; return `
  <div class="kn-card"><div class="kn-art">${pic(id)}<span class="kn-lv">Уровень ${n} из 5</span></div>
    <div class="kn-i"><p class="eyebrow">Карточка из коллекции</p><h4>${p.title}</h4><p class="muted">${p.artist}, ${p.year}</p>${kBadge(id)}
      <div class="kn-att"><span class="muted">До уровня ${Math.min(5, n + 1)}</span><div>${[0, 1, 2, 3, 4].map((k) => `<i class="${k < att ? "on" : ""}"></i>`).join("")}</div><small>${att} из 5 успешных попыток · в 3 разных дня</small></div>
      <p class="muted kn-o">Открыто: ${D.LEVELS[n - 1].open}</p></div></div>
  <div class="kn-l">${levelLadder(n)}</div>`; };
  const box = el(`<section class="sec kn"><div id="kn-b"></div><div class="kn-notes">${NOTE.map((t) => `<p>${ic("check", 13)}<span>${t}</span></p>`).join("")}</div></section>`);
  const draw = () => { $("#kn-b", box).innerHTML = `<div class="kn-sel">${ids.map((id) => `<button class="fbtn ${id === cur ? "on" : ""}" data-k="${id}">${D.BY[id].title}</button>`).join("")}</div><div class="kn-g anim">${html(cur)}</div>`; };
  box.onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { cur = b.dataset.k; draw(); } }; draw(); return box;
}

const MODES = [["match", "Сопоставление", "Картина ↔ автор, год, направление — шесть вариантов", "grid"], ["guess", "Угадай художника", "Картина → автор или автор → картина", "user"], ["price", "Диапазон цены", "Угадайте цену продажи на аукционе", "target"], ["order", "Расставь по порядку", "Хронология: художники, картины, стили", "infinity"], ["find", "Найди направление", "Выберите все картины одного стиля", "eye"], ["focus", "По картине", "Серия по одной картине из вашей коллекции", "book"], ["mis", "Повторение ошибок", "Картины, где вы недавно ошибались", "x"]];
export function render(root, ctx) {
  root.innerHTML = `${secH("Тренировка", "Учитесь <em>без риска</em>", "Только опыт — монеты, осколки и энергия не тратятся.")}<div id="kn-slot"></div><div id="tr-modes" class="modes">${MODES.map(([id, t, d, i], k) => `<button class="mode" data-mode="${id}" style="animation-delay:${k * 55}ms"><span class="qc-i">${ic(i, 18)}</span><b>${t}</b><span>${d}</span><em>${ic("arrow", 14)}</em></button>`).join("")}</div><div id="tr-weak">${weakSection()}</div><div id="tr-game" class="game anim" hidden></div>`;
  $("#kn-slot").append(levelsPanel()); bindExtras($("#tr-weak"));
  const game = $("#tr-game"), modes = $("#tr-modes");
  const open = (id, extra) => { modes.hidden = true; $("#tr-weak").hidden = true; $("#kn-slot").hidden = true; game.hidden = false; game.classList.remove("anim"); void game.offsetWidth; game.classList.add("anim"); ({ match: matching, guess: guessArtist, price: priceRange, order: (b) => orderGame(b, 0), find: findMov, focus: (b) => focus(b, extra), mis: mistakes })[id](game); };
  root.onclick = (e) => { const m = e.target.closest("[data-mode]"); if (m) return ctx.nav("training", m.dataset.mode); if (e.target.closest("[data-back]")) ctx.nav("training"); };
  if (MODES.some((m) => m[0] === ctx.sub)) open(ctx.sub, ctx.params.card);
}
