// Разделы 1–4: Моя позиция, Топ-3, Мировой рейтинг, Друзья.
import { $, $$, el, esc, ic, ava, fmt, toast, modal } from "../../../assets/js/core/ui.js";
import { MODES, CATS, TIMES, COLS, world, neighbors, myValues, TOP3, TITLES, HISTORY, FRIENDS, FRIEND_METRICS, UPDATED, STREAK } from "./data.js";
import { cup, lineChart } from "./badges.js";
import { chg, person, lbRow, lbHead, gapRow, tile, meter, secH } from "./parts.js";
import { rarityStrip, openRules } from "./rules.js";
import { genArt } from "../../../assets/js/core/gen.js";
import { userName } from "../../../assets/js/core/state.js";

/* 1. Моя позиция */
export function viewMy(S) {
  const M = MODES[S.mode], my = M.my, inv = my.rank / 1284;
  const hist = (k) => HISTORY[k].map((v) => Math.round(v * inv));
  const nb = neighbors(S.mode, M.cat);
  const html = `<div class="my-grid">
  <article class="card myhero"><p class="eyebrow">Твоя позиция в мире · ${M.en}</p>
    <div class="rank"><span class="no">№</span><b data-cu="${my.rank}">0</b></div>
    <div class="my-meta">${chg(my.d, true)}<span class="wk">за неделю</span><span class="pts"><b data-cu="${my.pts}">0</b> ${M.unit}</span></div>
    <p class="of">Из <b>${fmt(my.total)}</b> ${M.noun} · топ ${String(my.top).replace(".", ",")}%</p>
    <div class="pct">${meter(100 - my.top)}<small>впереди ${(100 - my.top).toFixed(1).replace(".", ",")}% участников</small></div></article>
  <div class="mini">
    <article class="card tl-c"><p class="eyebrow">До следующего места</p><b class="tv"><span data-cu="${my.next}">0</span> <small>очков</small></b>${meter(72)}<small>№ ${fmt(my.rank - 1)} · ${fmt(my.pts + my.next)}</small></article>
    <article class="card tl-c"><p class="eyebrow">Лучшее место</p><b class="tv">№ <span data-cu="${my.best}">0</span></b><small>${my.bestWhen}</small></article>
    <article class="card tl-c"><p class="eyebrow">Серия дней</p><b class="tv">${ic("flame", 20, true)} <span data-cu="${STREAK}">0</span></b><small>рекорд — 29 дней</small></article>
  </div></div>
  <div class="two-c">
    <article class="card"><div class="ch-h"><div><p class="eyebrow">История позиции</p><h3 class="h3">Ты поднялся на <em>${fmt(Math.abs(hist("12")[0] - my.rank))} мест</em></h3></div><div class="seg" id="hr"><button data-k="4">4 нед.</button><button class="on" data-k="12">12 нед.</button><button data-k="52">Год</button></div></div><div class="chbox" id="chbox">${lineChart(hist("12"), { fmtY: (v) => "№ " + fmt(v) })}</div></article>
    <article class="card"><div class="ch-h"><div><p class="eyebrow">Рядом с тобой</p><h3 class="h3">Соседи по <em>рейтингу</em></h3></div></div><div class="nbs">${nb.map((r, i) => `<div class="nb ${r.me ? "me" : ""}" style="--i:${i}"><span class="rk">${fmt(r.rank)}</span>${person(r)}<span class="v pts">${fmt(r.vals[0])}</span></div>`).join("")}</div><div class="row-c l"><button class="btn ghost sm" data-tab="world">Весь рейтинг ${ic("arrow", 12)}</button></div></article>
  </div>
  <article class="card rar-c"><div class="ch-h"><div><p class="eyebrow">Очки за редкость</p><h3 class="h3">Каждая картина — <em>свои очки</em></h3></div><button class="btn ghost sm" data-rules>${ic("shield", 12)} Правила начисления</button></div>${rarityStrip()}<p class="muted">Дубликаты очков не дают — они превращаются в осколки. Обновлено ${UPDATED}.</p></article>`;
  return { html, after(root) { $("#hr", root).onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; $$("#hr button", root).forEach((x) => x.classList.toggle("on", x === b)); $("#chbox", root).innerHTML = lineChart(hist(b.dataset.k), { fmtY: (v) => "№ " + fmt(v) }); }; } };
}

/* 2. Топ-3 */
const EXTRA_T = { knowledge: ["Art Connoisseur", "Renaissance Soul", "Art Connoisseur"], battle: ["Arena Champion", "Perfect Duelist", "Arena Champion"] };
function top3(mode) {
  const cat = MODES[mode].cat; if (cat === "collection") return TOP3.map((t) => ({ ...t, a: t.paint, b: t.leg }));
  return world(cat).slice(0, 3).map((r, k) => ({ place: k + 1, nick: r.nick, c: r.c, lv: r.lv, pts: r.vals[0], a: r.vals[1], b: r.vals[2], title: EXTRA_T[cat][k] }));
}
export function viewTop(S) {
  const M = MODES[S.mode], cols = COLS[M.cat], tp = top3(S.mode), order = [tp[1], tp[0], tp[2]];
  const html = `<div class="podium">${order.map((p) => `<div class="pd-col p${p.place}" style="--i:${p.place}">
    <div class="pd-top">${cup(p.place, p.place === 1 ? 84 : 66)}<span class="pd-ava">${ava(p.nick, p.c, "xl")}</span><b class="pd-n">${esc(p.nick)}</b><span class="chip">${{ collectors: "Коллекционер", connoisseurs: "Знаток", champions: "Чемпион" }[S.mode]} · ур. ${p.lv}</span>
      <span class="chip ttl" tabindex="0">${ic("star", 10, true)} ${p.title}<span class="tip"><b>За что выдан</b>${TITLES[p.title]}</span></span></div>
    <div class="pd-card"><b class="pd-pts"><span data-cu="${p.pts}">0</span></b><small>${cols[0][0].toLowerCase()}</small><div class="pd-st"><span><b>${fmt(p.a)}</b>${cols[1][0]}</span><span><b>${fmt(p.b)}${cols[2][1] === "%" ? "%" : ""}</b>${cols[2][0]}</span></div></div>
    <div class="pd-base"><i>${p.place}</i></div></div>`).join("")}</div>
  <section class="sec">${secH("Титулы", "Выдаются за <em>конкретные достижения</em>", "Не за количество очков: у каждого титула своё условие. Наведите на титул, чтобы увидеть причину.")}
  <div class="ttl-g">${Object.entries(TITLES).map(([n, r], i) => `<article class="card ttl-i" style="--i:${i}">${ic(i % 2 ? "medal" : "trophy", 18)}<div><b>${n}</b><span>${r}</span></div></article>`).join("")}</div></section>`;
  return { html };
}

/* 3. Мировой рейтинг (общая таблица используется и в разделах «Знатоки» и «Битвы») */
export function lbTable(S, cat, { limit = 15, showAll = true } = {}) {
  const rows = world(cat), nb = neighbors(S.mode, cat), M = MODES[S.mode];
  const rest = rows.length - limit, gap = nb[0].rank - rows.length - 1;
  return `<div class="lbt" data-cat="${cat}">${lbHead(cat)}<div class="lbb">${rows.slice(0, limit).map((r, i) => lbRow(r, cat, i)).join("")}</div>
  ${showAll && rest > 0 ? `<button class="lb-more" data-more>Показать ещё ${rest} ${ic("down", 12)}</button>` : ""}
  ${gapRow(gap)}<div class="lbb nbb">${nb.map((r, i) => lbRow(r, cat, i)).join("")}</div></div>`;
}
export function viewWorld(S) {
  const cat = S.cat, M = MODES[S.mode], my = neighbors(S.mode, cat)[2];
  const html = `<div class="tb"><div class="seg" id="cats">${CATS.map(([k, n]) => `<button data-c="${k}" class="${k === cat ? "on" : ""}">${n}</button>`).join("")}</div>
    <div class="tb-r"><select class="slct" id="time" aria-label="Период">${TIMES.map(([k, n]) => `<option value="${k}" ${k === S.time ? "selected" : ""}>${n}</option>`).join("")}</select><label class="srch">${ic("search", 13)}<input placeholder="Найти игрока" autocomplete="off"></label></div></div>
  <div class="card0" id="lbwrap">${lbTable(S, cat)}</div>
  <div class="me-pin" id="pin"><div class="pl">${ava(userName(), "#57534e")}<div><b>Ты · № ${fmt(my.rank)}</b><small>${fmt(my.vals[0])} · ${COLS[cat][0][0].toLowerCase()}</small></div></div>${chg(my.chg, true)}<button class="btn sm" data-gome>К моей позиции ${ic("down", 12)}</button></div>
  <p class="foot-n">Обновлено ${UPDATED}. Покупка картин не влияет на рейтинг знаний.</p>`;
  return { html, after(root) {
    const wrap = $("#lbwrap", root);
    wrap.addEventListener("click", (e) => { if (e.target.closest("[data-more]")) { const b = e.target.closest("[data-more]"); const rows = world(cat); $(".lbb", wrap).insertAdjacentHTML("beforeend", rows.slice(15).map((r, i) => lbRow(r, cat, i)).join("")); b.remove(); } });
    $("#cats", root).onclick = (e) => { const b = e.target.closest("[data-c]"); if (b) S.go("world", { cat: b.dataset.c }); };
    $("#time", root).onchange = (e) => { S.time = e.target.value; toast("Период: " + $("#time").selectedOptions[0].textContent); };
    $("[data-gome]", root).onclick = () => { const m = $("[data-me]", root); m && m.scrollIntoView({ behavior: "smooth", block: "center" }); };
    const m = $("[data-me]", root); if (m && typeof IntersectionObserver !== "undefined") new IntersectionObserver((es) => es.forEach((x) => $("#pin", root).classList.toggle("off", x.isIntersecting)), { threshold: 0.6 }).observe(m);
  } };
}

/* 4. Друзья */
const LEAD = FRIENDS[0], ME = FRIENDS.find((f) => f.me), RIVAL = FRIENDS.find((f) => f.n === "alex_r"), HOT = FRIENDS.find((f) => f.streak === 7);
const frRow = (f, i, place, key) => `<div class="frr ${f.me ? "me" : ""}" style="--i:${i}"><span class="rk ${place <= 3 ? "m" + place : ""}">${place}</span><div class="pl">${ava(f.n, f.c)}<div><b>${esc(f.name)}</b><small>@${f.n} · ур. ${f.lv}</small></div></div>
  ${FRIEND_METRICS.map(([k, n]) => `<span class="v ${k === key ? "pts hot" : ""}">${k === "week" ? "+" : ""}${fmt(f[k])}</span>`).join("")}
  <span class="acts">${f.me ? `<span class="chip dark">это ты</span>` : `<button class="ibtn" data-cmp="${f.n}" title="Сравнить коллекции">${ic("swap", 14)}</button><a class="ibtn" href="../profile/index.html" title="Открыть профиль">${ic("users", 14)}</a><button class="ibtn" data-ch="${f.n}" title="Вызвать на битву">${ic("swords", 14)}</button>`}</span></div>`;
function frList(key) { const rows = [...FRIENDS].sort((a, b) => b[key] - a[key]); return `<div class="frr frh"><span>№</span><span>Друг</span>${FRIEND_METRICS.map(([k, n]) => `<span>${n}</span>`).join("")}<span></span></div>${rows.map((f, i) => frRow(f, i, i + 1, key)).join("")}`; }
const bar = (a, b, label, suf = "") => `<div class="cmp-r"><span class="l">${fmt(a)}${suf}</span><div><small>${label}</small><div class="cb"><i class="${a >= b ? "w" : ""}" style="width:${(a / Math.max(a, b)) * 100}%"></i><i class="r ${b >= a ? "w" : ""}" style="width:${(b / Math.max(a, b)) * 100}%"></i></div></div><span class="l r">${fmt(b)}${suf}</span></div>`;
function openCompare(n) {
  const f = FRIENDS.find((x) => x.n === n), art = (s, id) => `<img src="${genArt("gen:" + s + ":" + id)}" alt="">`;
  modal(`<p class="eyebrow">Сравнение коллекций</p><h3 class="m-h">Ты и <em>${esc(f.name)}</em></h3>
  <div class="cmp-h"><div class="pl">${ava(userName(), "#57534e", "md")}<div><b>${userName()}</b><small>ур. ${ME.lv}</small></div></div><div class="pl r"><div><b>${f.n}</b><small>ур. ${f.lv}</small></div>${ava(f.n, f.c, "md")}</div></div>
  ${bar(ME.pts, f.pts, "Очки коллекции")}${bar(128, Math.round(f.pts / 66), "Картин")}${bar(14, Math.round(f.pts / 640), "Легендарных")}${bar(ME.studied, f.studied, "Изучено")}${bar(ME.wins, f.wins, "Побед в битвах")}${bar(ME.week, f.week, "За неделю", "")}
  <div class="cmp-art"><div>${art("fauve", "me1")}${art("cub", "me2")}${art("sur", "me3")}</div><div>${art("dots", n + "1")}${art("fut", n + "2")}${art("drip", n + "3")}</div></div><p class="muted">Общих картин: ${3 + (f.lv % 6)}. У тебя есть ${2 + (f.wins % 4)} картины, которых нет у друга.</p>
  <div class="row-c"><button class="btn ghost" data-close>Закрыть</button><a class="btn" href="../arena/index.html?tab=battles">${ic("swords", 13)} Вызвать на битву</a></div>`);
}
export function viewFriends(S) {
  const html = `<div class="fr-sum">${tile("Твоё место", `<span data-cu="3">0</span> <small>из 12</small>`, "среди друзей")}${tile("Лидер среди друзей", `<span data-cu="${LEAD.pts}">0</span>`, "@" + LEAD.n)}${tile("Твои очки", `<span data-cu="${ME.pts}">0</span>`, "+" + ME.week + " за неделю")}${tile("До второго места", `<span data-cu="340">0</span> <small>очков</small>`, "@igor_k")}${tile("Самый активный друг", `<span data-cu="7">0</span> <small>дней подряд</small>`, "@" + HOT.n)}</div>
  <article class="rival"><div class="rv-i">${ic("flame", 22, true)}</div><div class="rv-t"><p class="eyebrow">Friend Rivalry · недельный зачёт</p><h3>Ты отстаёшь от <em>Александра</em> всего на <b data-cu="120">0</b> очков</h3><div class="rv-b"><span>${userName()} · +${ME.week}</span><span class="meter"><i data-w="${Math.round((ME.week / RIVAL.week) * 100)}"></i></span><span>alex_r · +${RIVAL.week}</span></div></div>
    <div class="rv-a"><a class="btn" href="../arena/index.html?tab=battles">${ic("swords", 13)} Вызвать на битву</a><button class="btn ghost" data-cmp="alex_r">Сравнить коллекции</button><a class="btn ghost" href="../profile/index.html">Профиль</a></div></article>
  <div class="tb"><div class="seg" id="fk">${FRIEND_METRICS.map(([k, n]) => `<button data-k="${k}" class="${k === "pts" ? "on" : ""}">${n}</button>`).join("")}</div><button class="btn ghost sm" data-invite>${ic("plus", 12)} Пригласить друга</button></div>
  <div class="card0 frl" id="frl">${frList("pts")}</div>`;
  return { html, after(root) {
    $("#fk", root).onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; $$("#fk button", root).forEach((x) => x.classList.toggle("on", x === b)); $("#frl", root).innerHTML = frList(b.dataset.k); };
    root.addEventListener("click", (e) => { const c = e.target.closest("[data-cmp]"), h = e.target.closest("[data-ch]"); if (c) openCompare(c.dataset.cmp); else if (h) toast("Вызов на битву отправлен @" + h.dataset.ch); else if (e.target.closest("[data-invite]")) toast("Ссылка-приглашение скопирована"); });
  } };
}
