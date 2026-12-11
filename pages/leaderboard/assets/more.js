// Разделы 5–11: Лига, Знатоки, Битвы, Направления, Художники, Статистика, Достижения.
import { $, $$, el, esc, ic, ava, fmt, toast, coin, shard } from "../../../assets/js/core/ui.js";
import { MODES, leagueTable, MY_LEAGUE, LEAGUE_REWARDS, MOVEMENTS, ARTISTS, STATS, METRICS, ACH, TIERS, EARNED_TITLES, SEASONALS, world, UPDATED, STREAK } from "./data.js";
import { leagueBadge, LEAGUES, frame, medal, ring, spark } from "./badges.js";
import { chg, person, tile, meter, secH } from "./parts.js";
import { lbTable } from "./views.js";
import { genArt, monogram } from "../../../assets/js/core/gen.js";

/* 5. Недельная лига */
let timer = 0;
const pad = (n) => String(n).padStart(2, "0");
export function stopTimers() { clearInterval(timer); }
export function viewLeague(S) {
  const rows = leagueTable(), L = LEAGUES[MY_LEAGUE], me = rows.find((r) => r.me), cut = rows[5].pts - me.pts;
  const tr = (r, i) => `<div class="lgr ${r.me ? "me" : ""} ${r.rank <= 10 ? "up" : r.rank > 25 ? "dn" : ""}" style="--i:${i}"><span class="rk ${r.rank <= 3 ? "m" + r.rank : ""}">${r.rank}</span>${chg(r.chg)}${person(r)}<span class="v pts">${fmt(r.pts)}</span><span class="zn">${r.rank <= 10 ? ic("up", 12) : r.rank > 25 ? ic("down", 12) : ""}</span></div>`;
  const html = `<article class="card lg-hero"><div class="lg-b">${leagueBadge(MY_LEAGUE, 112)}</div><div class="lg-t"><p class="eyebrow">Недельная лига · сезон 4 · неделя 3</p><h2>${L.n.replace("Золотая", "<em>Золотая</em>")}</h2><p class="muted">Ты на ${me.rank}-м месте из 30. Топ-10 поднимается в Алмазную лигу, последние 5 опускаются в Серебряную.</p>
    <div class="lg-chips"><span class="chip ok">${ic("up", 10)} Зона повышения</span><span class="chip">+${fmt(me.pts)} очков за неделю</span><span class="chip">до 6-го места — ${cut} очков</span></div></div>
    <div class="cd-b"><p class="eyebrow">До конца сезона</p><div class="cdn" id="cdn"><div><b id="cd-d">3</b><small>дн</small></div><div><b id="cd-h">14</b><small>ч</small></div><div><b id="cd-m">22</b><small>мин</small></div><div><b id="cd-s">00</b><small>сек</small></div></div></div></article>
  <div class="ladder">${LEAGUES.map((l, i) => `<div class="step ${i < MY_LEAGUE ? "done" : i === MY_LEAGUE ? "cur" : "next"}" style="--i:${i}"><div class="sb">${leagueBadge(i, i === MY_LEAGUE ? 64 : 48, i > MY_LEAGUE)}</div><b>${l.s}</b><small>${i < MY_LEAGUE ? "пройдена" : i === MY_LEAGUE ? "ты здесь" : "впереди"}</small></div>`).join("")}</div>
  <div class="two-c lgw"><article class="card0"><div class="lgr lgh"><span>№</span><span>Δ</span><span>Игрок</span><span>Очки лиги</span><span></span></div>
    <div class="zl up">${ic("up", 12)} Зона повышения · топ-10</div>${rows.slice(0, 10).map(tr).join("")}<div class="zl">Безопасная зона</div>${rows.slice(10, 25).map((r, i) => tr(r, i + 10)).join("")}<div class="zl dn">${ic("down", 12)} Зона понижения · последние 5</div>${rows.slice(25).map((r, i) => tr(r, i + 25)).join("")}</article>
    <div class="col-s"><article class="card"><p class="eyebrow">Награды сезона</p><h3 class="h3">Что получишь за <em>повышение</em></h3><div class="rw-l">${LEAGUE_REWARDS.map(([k, v, n, w], i) => `<div class="rw" style="--i:${i}"><span class="rw-v">${k === "coin" ? coin : k === "shard" ? shard : k === "frame" ? frame("#ffe38f", "#b9861a", 40) : k === "pack" ? `<img src="${genArt("gen:fauve:" + v)}" alt="">` : ic("trophy", 22)}</span><div><b>${v}</b><small>${n}</small></div><span class="chip">${w}</span></div>`).join("")}</div></article>
    <article class="card note-c">${ic("shield", 16)}<p class="muted">Очки недельной лиги — отдельный счёт. Они обнуляются каждый понедельник и не влияют на постоянный Collection Ranking.</p></article></div></div>`;
  return { html, after(root) {
    stopTimers(); let left = 3 * 86400 + 14 * 3600 + 22 * 60;
    timer = setInterval(() => { left--; $("#cd-d") && ($("#cd-d").textContent = Math.floor(left / 86400), $("#cd-h").textContent = pad(Math.floor((left % 86400) / 3600)), $("#cd-m").textContent = pad(Math.floor((left % 3600) / 60)), $("#cd-s").textContent = pad(left % 60)); }, 1000);
  } };
}

/* 6. Знатоки */
export function viewKnow(S) {
  const html = `<div class="kn-top"><article class="card km"><p class="eyebrow">Knowledge Mastery</p>${ring(72, 96, "72%", "средний уровень")}<small>Среднее знание твоих картин</small></article>
    <div class="kn-t">${tile("Место среди знатоков", "№ " + fmt(3412), "из 98 400")}${tile("Очки знаний", `<span data-cu="6120">0</span>`, "+48 мест за неделю")}${tile("Точность", "74%", "86 картин изучено")}</div>
    <article class="card how"><p class="eyebrow">Как считается</p>${[["Проверки знаний", 50], ["Успешные испытания", 30], ["Идеальные тесты", 20]].map(([n, p]) => `<div class="hw"><span>${n}</span><b>${p}%</b>${meter(p)}</div>`).join("")}<p class="lockn">${ic("lock", 13)} Покупка картин не влияет на этот рейтинг</p></article></div>
  <div class="sec">${secH("Knowledge Ranking", "Лучшие <em>знатоки искусства</em>")}<div class="card0">${lbTable(S, "knowledge", { limit: 10, showAll: false })}</div></div>
  <p class="foot-n">Повторное прохождение одного теста не даёт рейтинговых очков. Обновлено ${UPDATED}.</p>`;
  return { html };
}

/* 7. Битвы */
export function viewBattles(S) {
  const html = `<div class="kn-top"><article class="card km"><p class="eyebrow">Battle Win Rate</p>${ring(68, 96, "68%", "42 из 62")}<small>Побед в битвах</small></article>
    <div class="kn-t">${tile("Рейтинг битв", `<span data-cu="1740">0</span>`, "№ " + fmt(2057) + " из 64 200")}${tile("Всего битв", `<span data-cu="62">0</span>`, "42 победы · 20 поражений")}${tile("Лучшая серия", "9 побед", "сейчас — 3")}</div>
    <article class="card how"><p class="eyebrow">Форма за 10 битв</p><div class="form">${"WWLWWWLWWW".split("").map((c, i) => `<i class="${c === "W" ? "w" : "l"}" style="--i:${i}">${c === "W" ? "П" : "Н"}</i>`).join("")}</div>${spark([1620, 1650, 1640, 1690, 1710, 1700, 1730, 1740], 200, 40)}<small class="muted">Рейтинг за последние 8 битв</small><a class="btn sm" href="../arena/index.html?tab=battles">${ic("swords", 12)} В Арену</a></article></div>
  <div class="sec">${secH("Battle Ranking", "Лучшие <em>бойцы</em>")}<div class="card0">${lbTable(S, "battle", { limit: 10, showAll: false })}</div></div>`;
  return { html };
}

/* 8. Направления */
export function viewMoves(S) {
  const cur = MOVEMENTS.find((m) => m.id === S.mv) || MOVEMENTS[0];
  const detail = (m) => `<div class="mv-d" id="mvd"><div class="mv-art"><img src="${genArt("gen:" + m.g + ":" + m.id)}" alt=""><div class="mv-rk"><small>Твоё место</small><b>№ ${fmt(m.rank)}</b><small>из ${fmt(m.of)}</small></div></div>
    <div class="mv-s"><p class="eyebrow">${m.en} Ranking</p><h3 class="h3">${m.n}</h3><div class="mv-g"><div><b>${m.paint}</b>картин</div><div><b>${fmt(m.pts)}</b>очков</div><div><b>${m.studied}</b>изучено</div></div>
    <div class="mv-b"><span>Средний уровень знания<b>${m.know}%</b></span>${meter(m.know, "var(--shard)")}</div><div class="mv-b"><span>Учебный путь<b>${m.path}%</b></span>${meter(m.path, m.path === 100 ? "var(--ok)" : "")}</div>
    <div class="mv-top">${[1, 2, 3].map((k) => `<div><span class="rk m${k}">${k}</span>${ava("user" + m.id + k, ["#b8861a", "#2f5fa8", "#7c5cd6"][k - 1])}<b>${["art_nomad", "umber", "ochre"][k - 1]}</b><span class="v pts">${fmt(m.pts * (3.4 - k * 0.4))}</span></div>`).join("")}</div></div></div>`;
  const html = `<div class="chips-r" id="mvs">${MOVEMENTS.map((m) => `<button class="mvc ${m.id === cur.id ? "on" : ""}" data-m="${m.id}"><img src="${genArt("gen:" + m.g + ":" + m.id)}" alt=""><span><b>${m.n}</b><small>№ ${fmt(m.rank)}</small></span></button>`).join("")}</div>${detail(cur)}
  <p class="foot-n">Специализируйся на любимом направлении: рейтинг считается только по его картинам и пути.</p>`;
  return { html, after(root) { $("#mvs", root).onclick = (e) => { const b = e.target.closest("[data-m]"); if (!b) return; $$("#mvs button", root).forEach((x) => x.classList.toggle("on", x === b)); const m = MOVEMENTS.find((x) => x.id === b.dataset.m); const n = el(detail(m).replace("mv-d", "mv-d enter")); $("#mvd", root).replaceWith(n); requestAnimationFrame(() => requestAnimationFrame(() => $$("[data-w]", n).forEach((i) => i.style.setProperty("--p", i.dataset.w + "%")))); }; } };
}

/* 9. Художники */
export function viewArtists() {
  const html = `<div class="art-g">${ARTISTS.map((a, i) => `<article class="card ar" style="--i:${i}"><div class="ar-h"><img src="${monogram("gen:mono:" + a.en, a.n, a.c)}" alt=""><div><p class="eyebrow">${a.en} Collectors</p><h3 class="h3">${a.n}</h3><small>№ ${fmt(a.rank)} из ${fmt(a.of2)}</small></div>${ring(a.know, 64, a.know + "%")}</div>
    <div class="ar-m"><div><b>${a.got}<small>/${a.of}</small></b>работ собрано</div><div><b>${fmt(a.pts)}</b>очков</div><div><b>${a.ch}</b>испытаний</div></div>${meter(Math.round((a.got / a.of) * 100))}
    <div class="ar-t ${a.have ? "have" : ""}">${a.have ? ic("check", 13) : ic("lock", 13)}<b>${a.title}</b><span>${a.have ? "титул получен" : a.need}</span></div></article>`).join("")}</div>
  <p class="foot-n">Можно быть лучшим коллекционером Ван Гога и при этом не входить в топ-1000 мира.</p>`;
  return { html };
}

/* 10. Статистика коллекционера */
export function viewStats() {
  const html = `<div class="st-g">${STATS.map(([v, k, ic_], i) => `<article class="card st" style="--i:${i}"><span class="st-i">${ic(ic_, 18)}</span><b ${/^\d+$/.test(v) ? `data-cu="${v}"` : ""}>${/^\d+$/.test(v) ? 0 : v}</b><small>${k}</small></article>`).join("")}</div>
  <div class="sep-g"><article class="card sep a"><p class="eyebrow">Collection Value</p><b class="tv"><span data-cu="8450">0</span> <small>очков</small></b><p class="muted">Ценность коллекции: сумма очков редкости уникальных картин.</p><span class="chip">Collection Ranking · № 1 284</span></article>
    <div class="sep-m mono">не суммируются</div>
    <article class="card sep b"><p class="eyebrow">Knowledge Mastery</p>${ring(72, 80, "72%")}<p class="muted">Средний уровень знания картин по результатам тестов.</p><span class="chip">Knowledge Ranking · № 3 412</span></article></div>
  <section class="sec">${secH("Collector Statistics", "Все <em>показатели</em>")}<div class="mt">${METRICS.map(([n, w, v, p, sub], i) => `<div class="mtr" style="--i:${i}"><div><b>${n}</b><small>${w}</small></div><span class="mv">${v}</span><div class="mb">${meter(p)}<small>${sub}</small></div></div>`).join("")}</div></section>`;
  return { html };
}

/* 11. Достижения */
export function viewAch() {
  const tierOf = (a) => a.t.filter((t) => a.cur >= t).length;
  const html = `<div class="ach-g">${ACH.map((a, i) => { const k = tierOf(a), nx = a.t[k], col = k ? TIERS[k - 1][1] : "#d4d4d8"; return `<article class="card ach" style="--i:${i}">${medal(a.icon, col, 24)}<div class="ach-b"><b>${a.n}</b><small>${a.cond}</small><div class="tiers">${TIERS.map(([n, c], j) => `<i class="${j < k ? "on" : ""}" style="--t:${c}" title="${n}"></i>`).join("")}</div>
    <div class="ach-p">${nx ? `<span>${fmt(a.cur)} / ${fmt(nx)} <em>→ ${TIERS[k][0]}</em></span>` : `<span>Максимальный уровень</span>`}${meter(nx ? Math.round((a.cur / nx) * 100) : 100, col)}</div></div><span class="chip tr" style="--t:${col}">${k ? TIERS[k - 1][0] : "Не начато"}</span></article>`; }).join("")}</div>
  <section class="sec">${secH("Титулы", "Полученные <em>титулы</em>")}<div class="ttls">${EARNED_TITLES.map((t, i) => `<span class="chip dark" style="--i:${i}">${ic("star", 10, true)} ${t}</span>`).join("")}</div></section>
  <section class="sec">${secH("Сезонные соревнования", "Сейчас <em>идёт</em>")}<div class="sea-g">${SEASONALS.map((s, i) => `<article class="card sea ${s.live ? "" : "past"}" style="--i:${i}"><div class="sea-h"><b>${s.n}</b><span class="chip ${s.live ? "ok" : ""}">${s.live ? "до конца " + s.end : s.end}</span></div><p class="muted">${s.sub}</p><div class="sea-p">${meter(s.pct)}<small>${s.pct}% · место № ${fmt(s.rank)} из ${fmt(s.of)}</small></div><div class="sea-r">${ic("gift", 13)} ${s.reward}</div>${s.live ? `<button class="btn sm" data-join="${esc(s.n)}">Участвовать</button>` : ""}</article>`).join("")}</div></section>`;
  return { html, after(root) { root.addEventListener("click", (e) => { const j = e.target.closest("[data-join]"); if (j) toast("Вы участвуете: " + j.dataset.join); }); } };
}
