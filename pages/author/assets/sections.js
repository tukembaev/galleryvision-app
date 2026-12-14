// Секции страницы автора: профиль, биография, периоды, произведения, география, факты, связи, коллекция.
import { $, $$, esc, ic, ava, fmt, toast, modal } from "../../../assets/js/core/ui.js";
import { ARTIST, PERIODS, WORKS, ST, BIO, CITIES, FACTS, RELATED } from "./data.js";
import { thumb, picOf } from "./thumbs.js";
import { monogram } from "../../../assets/js/core/gen.js";

const W = (id) => WORKS.find((w) => w.id === id), P = (id) => PERIODS.find((p) => p.id === id);
export const ring = (pct, size = 96, label = "", sub = "") => { const r = 34, c = 2 * Math.PI * r; return `<div class="ringw" style="width:${size}px;height:${size}px"><svg viewBox="0 0 84 84" width="${size}" height="${size}"><circle cx="42" cy="42" r="${r}" class="rg-bg"/><circle cx="42" cy="42" r="${r}" class="rg" stroke-dasharray="${c}" style="--len:${c};--to:${c * (1 - pct / 100)}" transform="rotate(-90 42 42)"/></svg><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</div></div>`; };
const meter = (p, c = "") => `<span class="meter"${c ? `style="--mc:${c}"` : ""}><i data-mp="${p}"></i></span>`;
const stChip = (s) => `<span class="chip st-${s}">${s === "studied" ? ic("book", 10) : s === "owned" ? ic("check", 10) : ic("lock", 10)} ${ST[s]}</span>`;
export const secH = (eb, h, sub = "") => `<div class="sec-h"><p class="eyebrow">${eb}</p><h2>${h}</h2>${sub ? `<p class="sec-d">${sub}</p>` : ""}</div>`;

/* 1. профиль */
export function heroHTML(fav) {
  const s = ARTIST.stats, pct = Math.round((s.got / ARTIST.available) * 100);
  return `<section class="ahero" id="profile"><figure class="portrait"><img src="${monogram("gen:mono:vg", ARTIST.name, "#b8861a")}" alt="Портрет"><figcaption class="mono">Монограмма</figcaption></figure>
  <div class="ah-t"><p class="eyebrow hero-rise">Персональный музей художника</p><h1 class="hero-slide">${ARTIST.first} <em>${ARTIST.last}</em></h1><p class="meta mono hero-rise" style="animation-delay:120ms">${ARTIST.years} · ${ARTIST.country} · ${ARTIST.styles}</p>
    <div class="ah-chips hero-rise" style="animation-delay:180ms"><span class="chip dark">${ARTIST.inBase} произведений в базе</span><span class="chip">5 периодов</span><span class="chip">7 городов</span></div>
    <p class="lead hero-rise" style="animation-delay:240ms">${ARTIST.lead}</p>
    <div class="ah-act hero-rise" style="animation-delay:300ms"><button class="btn big" id="study" data-go="bio">Изучить художника ${ic("down", 14)}</button><button class="btn ghost big cta" data-go="chal">${ic("medal", 14)} Испытание</button><button class="btn ghost big cta" data-go="coll">${ic("frame", 14)} Коллекция · ${s.got}/${ARTIST.available}</button><button class="btn ghost big fav ${fav ? "on" : ""}" id="fav" aria-pressed="${fav}" aria-label="${fav ? "В избранном" : "Добавить в избранное"}" title="${fav ? "В избранном" : "Добавить в избранное"}">${ic("heart", 14, fav)}</button></div>
    <div class="ah-st hero-rise" style="animation-delay:360ms"><article class="card tl-c"><p class="eyebrow">Собрано картин</p><b class="tv"><span data-cu="${s.got}">0</span><small>/ ${s.of}</small></b>${meter(Math.round((s.got / s.of) * 100))}</article>
      <article class="card tl-c"><p class="eyebrow">Изучено подробно</p><b class="tv"><span data-cu="${s.studied}">0</span></b><small>картины</small></article>
      <article class="card tl-c"><p class="eyebrow">Знание художника</p><b class="tv"><span data-cu="${s.know}">0</span><small>%</small></b>${meter(s.know, "var(--shard)")}</article></div></div>
  <aside class="card comp hero-rise" style="animation-delay:420ms"><p class="eyebrow">Artist Completion</p>${ring(pct, 120, pct + "%", "завершено")}<div class="cp-l"><div><span>Собрано</span><b>${s.got} из ${ARTIST.available}</b>${meter(pct)}<small>в базе ${ARTIST.inBase}, доступно для коллекции ${ARTIST.available}</small></div><div><span>Ключевые произведения изучены</span><b>${s.keyStudied} из ${s.keyOf}</b>${meter((s.keyStudied / s.keyOf) * 100, "var(--shard)")}</div></div>
    <p class="cp-t">${ic("medal", 14)} До титула «Van Gogh Specialist»: ещё 6 картин</p></aside></section>`;
}

/* компактная липкая панель: появляется, когда hero ушёл из вида */
export function abarHTML() {
  const s = ARTIST.stats, pct = Math.round((s.got / ARTIST.available) * 100);
  return `<div class="abar" id="abar" aria-hidden="true"><div class="abar-in"><a class="abar-n" href="#profile" data-go="profile" tabindex="-1"><b>${ARTIST.first} <em>${ARTIST.last}</em></b><small class="mono">${ARTIST.years}</small></a>
  <span class="abar-p" title="Artist Completion: собрано ${s.got} из ${ARTIST.available}"><span class="mono">${pct}%</span>${meter(pct)}</span>
  <div class="abar-a"><button class="btn ghost sm" data-go="chal" tabindex="-1">${ic("medal", 12)} Испытание</button><button class="btn sm" data-go="coll" tabindex="-1">${ic("frame", 12)} Коллекция · ${s.got}/${ARTIST.available}</button></div></div></div>`;
}

/* 2. биография */
export function bioHTML() {
  const wt = [10, 5, 3, 4, 4, 4, 3];
  return `<section class="sec" id="bio">${secH("Краткая биография", "Жизнь по <em>периодам</em>", "Десять лет живописи и тридцать семь лет жизни. Нажмите на отрезок или главу, чтобы открыть её целиком.")}
  <div class="lifeline">${BIO.map((b, i) => `<button data-bio="${i}" style="flex:${wt[i]};--i:${i}" title="${esc(b.n)}"><b class="mono">${b.y}</b></button>`).join("")}</div>
  <div class="bio-c" id="bio-c"><ol class="bio-l">${BIO.map((b, i) => `<li class="bio-r"><b class="mono bio-y">${b.y}</b><div><h3>${b.n}</h3><small>${b.place}</small><ul class="bio-ev">${b.ev.map((e) => `<li>${e}</li>`).join("")}</ul><button class="lnk" data-bio="${i}">Глава целиком${b.w.length ? " · " + b.w.length + " работ" : ""} ${ic("arrow", 11)}</button></div></li>`).join("")}</ol></div>
  <button class="btn ghost sm bio-more" id="bio-more" aria-expanded="false" aria-controls="bio-c">Читать полностью</button></section>`;
}
export function openBio(i, openWork) {
  const b = BIO[i];
  const m = modal(`<p class="eyebrow">Глава ${i + 1} из ${BIO.length} · ${b.y}</p><h3 class="m-h">${b.n}</h3><p class="muted">${b.place}</p>
  <ol class="tl bio-tl">${b.ev.map((e, k) => `<li style="--i:${k}"><span>${e}</span></li>`).join("")}</ol>
  <p class="eyebrow">Места</p><div class="chips-l">${b.pl.map((x) => `<span class="chip">${ic("pin", 10)} ${x}</span>`).join("")}</div>
  <p class="eyebrow">Люди</p><div class="chips-l">${b.pp.map((x) => `<span class="chip">${ic("users", 10)} ${x}</span>`).join("")}</div>
  ${b.w.length ? `<p class="eyebrow">Произведения периода</p><div class="mw">${b.w.map((id) => `<button data-w="${id}" class="${W(id).state === "none" ? "lock" : ""}"><img src="${thumb(W(id))}" alt=""><span>${esc(W(id).t)}</span></button>`).join("")}</div>` : ""}
  <div class="row-c"><button class="btn ghost" data-nx="${i - 1}" ${i ? "" : "disabled"}>${ic("arrow", 12).replace("<svg", "<svg style='transform:scaleX(-1)'")} Назад</button><button class="btn" data-nx="${i + 1}" ${i < BIO.length - 1 ? "" : "disabled"}>Дальше ${ic("arrow", 12)}</button></div>`);
  m.root.onclick = (e) => { if (e.target.closest("[data-close]")) return m.close(); const w = e.target.closest("[data-w]"), nx = e.target.closest("[data-nx]"); if (w) { m.close(); setTimeout(() => openWork(w.dataset.w), 230); } else if (nx && !nx.disabled) { m.close(); setTimeout(() => openBio(+nx.dataset.nx, openWork), 240); } };
}

/* 4. периоды */
export function periodsHTML() {
  return `<section class="sec" id="periods">${secH("Ключевые периоды", "Как менялось <em>творчество</em>")}<div class="pr-g">${PERIODS.map((p, i) => {
    const ws = WORKS.filter((w) => w.per === p.id); return `<article class="card pr" style="--c:${p.col};--i:${i}"><div class="pr-h"><span class="pr-n">0${i + 1}</span><div><h3>${p.n}</h3><small class="mono">${p.y} · ${p.place}</small></div></div><p class="eyebrow">Что изменилось</p><ul class="bul">${p.what.map((x) => `<li>${ic("check", 12)}<span>${x}</span></li>`).join("")}</ul><div class="chips-l">${p.tags.map((t) => `<span class="chip">${t}</span>`).join("")}</div>
    <div class="pr-w">${ws.filter((w) => w.key).concat(ws.filter((w) => !w.key)).slice(0, 3).map((w) => `<button data-w="${w.id}" class="${w.state === "none" ? "lock" : ""}" title="${esc(w.t)}"><img src="${thumb(w)}" alt="" loading="lazy" decoding="async"></button>`).join("")}<span class="mono">${ws.length} работ</span></div><button class="btn ghost sm" data-tree="${p.id}">Показать на древе ${ic("arrow", 12)}</button></article>`; }).join("")}</div></section>`;
}

/* 5. известные произведения */
const FILT = [["all", "Ключевые и другие"], ["rec", "Самые узнаваемые"], ["price", "Самые дорогие (мок)"], ["early", "Ранние"], ["late", "Последние"], ["ev", "Связаны с событиями"]];
export function filterWorks(f) {
  const a = WORKS;
  return f === "rec" ? a.filter((w) => w.rec).sort((x, y) => x.rec - y.rec) : f === "price" ? a.filter((w) => w.price) : f === "early" ? a.filter((w) => w.early).sort((x, y) => x.early - y.early) : f === "late" ? a.filter((w) => w.late).sort((x, y) => x.late - y.late) : f === "ev" ? a.filter((w) => w.ev) : [...a.filter((w) => w.key), ...a.filter((w) => !w.key)].slice(0, 12);
}
export const workCard = (w, f, i) => `<button class="wk ${w.state === "none" ? "lock" : ""}" data-w="${w.id}" style="--i:${i}"><span class="wk-t"><img src="${thumb(w)}" alt="" loading="lazy" decoding="async" width="320" height="240">${w.key ? `<i class="nd-k">${ic("star", 11, true)}</i>` : ""}</span><b>${esc(w.t)}</b><small>${w.y} · ${w.mv}</small><span class="wk-f">${stChip(w.state)}${f === "price" ? `<span class="chip">${w.price}</span>` : f === "ev" ? `<span class="chip">${w.ev}</span>` : f === "rec" ? `<span class="chip">№ ${w.rec}</span>` : ""}</span></button>`;
export function worksHTML() {
  return `<section class="sec" id="works">${secH("Избранные картины", "Главные <em>картины</em>", "Работы Ван Гога из коллекции Метрополитен-музея. Наведите, чтобы рассмотреть, нажмите — подробности.")}<div class="seg wf" id="wf">${FILT.map(([k, n], i) => `<button data-f="${k}" class="${i ? "" : "on"}">${n}</button>`).join("")}</div><div class="wk-g" id="wkg">${filterWorks("all").map((w, i) => workCard(w, "all", i)).join("")}</div><p class="foot-n" id="wkn">Цены — мок-данные для демонстрации.</p></section>`;
}
export function initWorks(root) { $("#wf", root).onclick = (e) => { const b = e.target.closest("[data-f]"); if (!b) return; $$("#wf button", root).forEach((x) => x.classList.toggle("on", x === b)); $("#wkg", root).innerHTML = filterWorks(b.dataset.f).map((w, i) => workCard(w, b.dataset.f, i)).join(""); }; }

/* 6. география */
const LAND = ["M44 6 L66 4 L74 14 L70 30 L56 29 L46 26 L42 14Z", "M30 32 L46 27 L56 30 L70 31 L66 42 L48 46 L32 42Z", "M12 38 L30 33 L34 44 L48 46 L66 44 L74 56 L70 74 L76 88 L56 96 L30 94 L16 84 L8 62Z"];
const route = () => CITIES.map((c, i) => (i ? "L" : "M") + c.x + " " + c.y).join(" ");
const cityBody = (c) => `<div class="cy" id="cy"><p class="eyebrow">${c.c} · ${c.y_}</p><h3 class="h3">${c.n}</h3><div class="chips-l"><span class="chip dark">${c.per}</span><span class="chip">${c.w.length} работ</span></div><p class="muted">${c.ev}</p>
  ${c.w.length ? `<div class="mw">${c.w.slice(0, 4).map((id) => `<button data-w="${id}" class="${W(id).state === "none" ? "lock" : ""}"><img src="${thumb(W(id))}" alt=""><span>${esc(W(id).t)}</span></button>`).join("")}</div>` : `<p class="muted">В базе нет картин, написанных здесь.</p>`}
  <div class="nt-h"><p class="eyebrow">Тогда и сейчас</p><div class="seg" id="ts"><button class="on" data-v="then">Тогда</button><button data-v="now">Сейчас</button></div></div>
  <div class="ntb"><img id="nti" src="${picOf(c.pic[0], c.n)}" alt=""><span class="mono">${c.pic[0] && W(c.pic[0]) ? esc(W(c.pic[0]).t) : "Работы этого периода в коллекции Met нет"}</span></div></div>`;
export function geoHTML() {
  return `<p class="sec-d acc-d">Выберите город на карте: период, события и картины, созданные там.</p>
  <div class="geo"><div class="card0 mapc"><svg viewBox="0 0 100 100" class="gmap" aria-label="Схематическая карта">${LAND.map((d) => `<path class="land" d="${d}"/>`).join("")}<text class="cl" x="58" y="12">НИДЕРЛАНДЫ</text><text class="cl" x="36" y="39">БЕЛЬГИЯ</text><text class="cl" x="20" y="72">ФРАНЦИЯ</text><path class="rt" pathLength="1" d="${route()}"/>
    ${CITIES.map((c, i) => `<g class="cm ${i ? "" : "on"}" data-city="${c.id}" tabindex="0"><circle class="pl" cx="${c.x}" cy="${c.y}" r="3"/><circle class="dot" cx="${c.x}" cy="${c.y}" r="2.6"/><text class="no" x="${c.x}" y="${c.y + 0.9}" text-anchor="middle">${i + 1}</text></g>`).join("")}</svg><p class="mono map-n">Схема · не в масштабе · маршрут по порядку жизни</p></div>
  <div><div class="citys" id="citys">${CITIES.map((c, i) => `<button class="${i ? "" : "on"}" data-city="${c.id}"><b>${i + 1}</b>${c.n}<small>${c.y_}</small></button>`).join("")}</div><div class="card cyc" id="cyc">${cityBody(CITIES[0])}</div></div></div>`;
}
export function initGeo(root, openWork) {
  const pick = (id) => { const c = CITIES.find((x) => x.id === id); $$("#citys button", root).forEach((b) => b.classList.toggle("on", b.dataset.city === id)); $$(".cm", root).forEach((g) => g.classList.toggle("on", g.dataset.city === id)); $("#cyc", root).innerHTML = cityBody(c); $("#ts", root).onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; $$("#ts button", root).forEach((x) => x.classList.toggle("on", x === b)); const pid = b.dataset.v === "then" ? c.pic[0] : (c.pic[1] || c.pic[0]); $("#nti", root).src = picOf(pid, c.n); const cap = $("#nti", root).nextElementSibling; if (cap) cap.textContent = pid && W(pid) ? W(pid).t : "Работы этого периода в коллекции Met нет"; }; };
  root.addEventListener("click", (e) => { const n = e.target.closest("[data-city]"); if (n) pick(n.dataset.city); });
  root.addEventListener("keydown", (e) => { const n = e.target.closest(".cm"); if (n && e.key === "Enter") pick(n.dataset.city); });
  pick("zundert");
}

/* 7. факты */
export function factsHTML() {
  return `<div class="car"><button class="ibtn cb-l" id="fl" aria-label="Назад">${ic("arrow", 14).replace("<svg", "<svg style='transform:scaleX(-1)'")}</button><div class="fct" id="fct">${FACTS.map((f, i) => `<article class="card fc" style="--i:${i}"><span class="chip">${f.k}</span><h3>${f.t}</h3><p>${f.p}</p><span class="fn mono">${String(i + 1).padStart(2, "0")} / ${String(FACTS.length).padStart(2, "0")}</span></article>`).join("")}</div><button class="ibtn cb-r" id="fr" aria-label="Вперёд">${ic("arrow", 14)}</button></div>`;
}
export function initFacts(root) { const t = $("#fct", root); const by = (d) => t.scrollBy && t.scrollBy({ left: d * 340, behavior: "smooth" }); $("#fl", root).onclick = () => by(-1); $("#fr", root).onclick = () => by(1); }

/* связанные художники (тело аккордеона «Связи») и коллекция автора */
export function relatedHTML() {
  return `<p class="sec-d acc-d">Друзья, учителя и наследники. Тип связи указан у каждой карточки.</p><div class="rel-g">${RELATED.map((r, i) => `<article class="card rl" style="--c:${r.c};--i:${i}"><img src="${picOf(r.pic, r.n)}" alt="" loading="lazy" decoding="async"><div><span class="chip rl-t">${r.rel}</span><h3>${r.n}</h3><small class="mono">${r.y}</small><p>${r.t}</p></div></article>`).join("")}</div>`;
}
export function collHTML() {
  const mine = WORKS.filter((w) => w.state !== "none");
  return `${secH("Коллекция автора", "Твои картины <em>Ван Гога</em>", "Собрано " + mine.length + " из " + ARTIST.available + " доступных. Не хватает ключевой работы: «Церковь в Овере».")}<div class="wk-g col">${mine.map((w, i) => workCard(w, "all", i)).join("")}</div>`;
}
