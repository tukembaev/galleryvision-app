import { resolveId, imageUrl, IMG_W } from "../../../assets/js/catalog/index.js";
// Картинки страницы — настоящие работы Met: r.pic — id записи Met
const picUrl = (id, t) => (id && imageUrl(id, IMG_W.thumb)) || placeholder(t || "", 420, 280);
import { findPaintingId } from "../../../assets/js/painting-modal.js";
// Сборка страницы глубокого изучения: hero, 10 глав, дополнительные разделы, связанные истории.
import { CH, BADGE } from "./data.js";
import { el, esc, ic, modal, coin, shard } from "./ui.js";
import { placeholder } from "../../../assets/js/placeholder.js";

const badge = (b) => (b ? `<span class="bdg ${BADGE[b][1]}">${b === "src" ? ic("check", 11) : b === "crit" ? ic("eye", 11) : ic("users", 11)}${BADGE[b][0]}</span>` : "");
const paras = (ps) => ps.map((p) => `<div class="para">${badge(p.b)}<p>${p.t}</p></div>`).join("");
const rel = (items, cls = "") => `<div class="rel ${cls}">${items.map((r) => `<figure class="rel-i"><img data-pic="${r.pic || ""}" data-title="${esc(r.t)}" loading="lazy" decoding="async" alt=""><figcaption><b>${r.t}</b><span>${r.c}</span></figcaption></figure>`).join("")}</div>`;
const fact = (t) => `<aside class="fact"><span class="fact-i">${ic("star", 14, true)}</span><div><b class="mono">Интересный факт</b><p>${t}</p></div></aside>`;

const X = {
  history: (c) => `<div class="chap-grid"><div class="chap-main">${paras(c.paras)}</div><aside class="chap-side"><p class="eyebrow">Хронология</p><ol class="tl">${c.tl.map((e, i) => `<li style="--i:${i}"><b class="mono">${e.d}</b><span>${e.t}</span></li>`).join("")}</ol></aside></div>${rel(c.rel)}`,
  geo: (c, P) => `<div class="chap-grid"><div class="chap-main">${paras(c.paras)}<p class="eyebrow">Что можно увидеть сегодня</p><ul class="bul">${c.places.map((p) => `<li>${ic("pin", 13)}<span>${p}</span></li>`).join("")}</ul></div>
    <div class="map" data-map><svg viewBox="0 0 100 100" aria-label="Схематическая карта"><path class="land" d="${P.id === "wave" ? "M72 10 L86 22 L82 42 L70 56 L54 66 L36 74 L22 82 L26 70 L40 58 L54 46 L60 30 Z" : "M30 18 L58 12 L72 28 L66 50 L60 74 L40 84 L22 70 L18 44 Z"}"/>${P.id === "wave" ? `<path class="arc" d="M66 46 Q82 8 90 20"/>` : `<path class="arc" d="M43 69 Q70 8 90 30"/>`}${c.markers.map((m, i) => `<g class="mk" data-m="${m.id}" style="--i:${i}"><circle cx="${m.x}" cy="${m.y}" r="3.2"/><circle class="pul" cx="${m.x}" cy="${m.y}" r="3.2"/></g>`).join("")}</svg><p class="map-n mono">Схема, не в масштабе · мок-карта</p>
    <ul class="mk-l">${c.markers.map((m) => `<li data-m="${m.id}"><i></i><div><b>${m.n}</b><span>${m.s}</span></div></li>`).join("")}</ul></div></div>
    <div class="nowthen"><div class="nt-h"><p class="eyebrow">Тогда и сейчас</p><div class="seg" data-nt><button class="on" data-v="then">Тогда</button><button data-v="now">Сейчас</button></div></div><div class="nt-b" data-ntb><figure class="nt on" data-v="then"><img data-pic="${c.then.pic || ""}" loading="lazy" decoding="async" alt=""><figcaption>${c.then.c}</figcaption></figure><figure class="nt" data-v="now"><img data-pic="${c.now.pic || ""}" loading="lazy" decoding="async" alt=""><figcaption>${c.now.c}</figcaption></figure></div></div>`,
  depicted: () => `<div id="story-slot"></div>`,
  details: (c) => `<div class="dcards">${c.cards.map((d, i) => `<article class="dcard" style="--i:${i}"><div class="dc-h"><span class="chip">${d.tag}</span>${badge(d.b)}</div><h4>${d.t}</h4><p>${d.p}</p><div class="dc-more"><p>${d.more}</p></div><button class="txt-btn" data-more>Подробнее ${ic("arrow", 12)}</button></article>`).join("")}</div><p class="note">${c.note}</p>`,
  context: (c) => `<div class="facts">${c.facts.map((f) => `<div><b>${f.k}</b><span>${f.v}</span></div>`).join("")}</div><div class="chap-grid"><div class="chap-main">${paras(c.paras)}</div><aside class="chap-side"><p class="eyebrow">Ход событий</p><ol class="tl">${c.events.map((e, i) => `<li style="--i:${i}"><b class="mono">${e.y}</b><span>${e.t}</span></li>`).join("")}</ol></aside></div>${rel(c.rel)}`,
  artist: (c) => `<div class="chap-grid"><div class="chap-main">${paras(c.paras)}</div><aside class="chap-side">${c.letters.map((l) => `<blockquote class="quote"><p>${l.q}</p><cite class="mono">${l.s}</cite></blockquote>`).join("")}</aside></div><p class="eyebrow works-h">Связанные работы этого периода</p><div class="works">${c.works.map((w, i) => `<figure class="work is-link" role="button" tabindex="0" data-work="${esc(w.t)}" data-wy="${esc(w.y)}" data-wm="${esc(w.m)}" aria-label="${esc(w.t)} — подробнее" style="--i:${i}"><img data-pic="${w.pic || ""}" data-title="${esc(w.t)}" loading="lazy" decoding="async" alt=""><figcaption><b>${w.t}</b><span>${w.y} · ${w.m}</span></figcaption></figure>`).join("")}</div>${rel(c.rel, "one")}`,
  meaning: (c) => `<div class="seg flt" data-flt><button class="on" data-f="all">Все</button><button data-f="src">${BADGE.src[0]}</button><button data-f="crit">${BADGE.crit[0]}</button><button data-f="pop">${BADGE.pop[0]}</button></div><div class="mcols">${["src", "crit", "pop"].map((k) => `<div class="mcol" data-k="${k}"><div class="mcol-h">${badge(k)}<span class="mono">${c.cols[k].length}</span></div>${c.cols[k].map((x, i) => `<article class="mi" style="--i:${i}"><h4>${x.t}</h4><p>${x.p}</p></article>`).join("")}</div>`).join("")}</div>`,
  fate: (c) => `<ol class="prov">${c.prov.map((p, i) => `<li style="--i:${i}"><span class="pv-d mono">${p.d}</span><i></i><div><h4>${p.t}</h4><span class="pv-w">${p.who}</span>${badge(p.k)}</div></li>`).join("")}</ol>${rel(c.rel)}`,
  arthist: (c) => `<div class="chap-grid"><div class="chap-main">${paras(c.paras)}</div><aside class="chap-side"><p class="eyebrow">Влияние</p><div class="leg">${c.legacy.map((l, i) => `<div class="leg-i" style="--i:${i}"><img src="${picUrl(l.pic, l.n)}" alt="" loading="lazy"><div><b>${l.n}</b><span>${l.t}</span></div></div>`).join("")}</div></aside></div>`,
  today: (c) => `<div class="chap-grid"><div class="chap-main">${paras(c.paras)}<p class="eyebrow">Известные отсылки</p><ul class="refs">${c.refs.map((r) => `<li><b>${r.t}</b><span class="mono">${r.c}</span></li>`).join("")}</ul></div><aside class="chap-side"><p class="eyebrow">Мифы и факты · нажмите на карточку</p><div class="myths">${c.myths.map((m, i) => `<button class="myth" data-myth style="--i:${i}"><span class="my-f my-a"><em class="mono">Миф</em>${m.m}</span><span class="my-f my-b"><em class="mono">Факт</em>${m.f}</span></button>`).join("")}</div></aside></div>`,
};

export function chapterHTML(P, d) {
  const c = P.chapters[d.k]; const title = d.k === "fate" && P.id === "wave" ? c.title : c.title;
  return `<section class="chap ${d.core ? "core" : "opt"}" id="ch-${d.k}" data-k="${d.k}">
  <header class="chap-h"><span class="chap-n">${d.n}</span><div><p class="eyebrow">${d.eb} <span class="chip ${d.core ? "dark" : ""}">${d.core ? "Ядро" : "Дополнительно"}</span><span class="chip staff">${ic("heart", 10, true)} Heart Gallery · редакция</span></p><h2>${title}</h2><p class="chap-intro">${c.intro}</p></div></header>
  ${X[d.k](c, P)}
  ${c.fact ? fact(c.fact) : ""}
  <div class="cm-wrap" data-cm="${d.k}"></div><div class="ch-end" data-end="${d.k}"></div></section>`;
}
export function extrasHTML(P) {
  return `<section class="extras" id="extras"><header class="sec-h"><p class="eyebrow">Дополнительные разделы</p><h2>Что есть <em>именно у этой картины</em></h2><p class="sec-d">Эти разделы появляются только там, где для них есть материал.</p></header>
  <div class="ex-grid">${P.extras.map((x, i) => `<button class="ex ${x.on ? "" : "off"}" ${x.on ? "" : "disabled"} data-ex="${x.id}" style="--i:${i}"><span class="ex-i">${x.id === "people" ? ic("users", 18) : x.id === "faith" ? ic("star", 18) : ic("shield", 18)}</span><b>${x.n}</b><span>${x.on ? x.items.length + " материала" : "Нет в этой картине"}</span></button>`).join("")}</div></section>`;
}
export function openExtra(P, id) {
  const x = P.extras.find((e) => e.id === id);
  modal(`<p class="eyebrow">Дополнительный раздел</p><h3 class="m-h">${x.n}</h3><div class="ex-list">${x.items.map((i) => `<article><h4>${i.t}</h4><p>${i.p}</p></article>`).join("")}</div><div class="row-c"><button class="btn" data-close>Закрыть</button></div>`);
}
export function netHTML(P, other) {
  const n = P.net, R = 38;
  return `<section class="netw" id="net"><header class="sec-h"><p class="eyebrow">Связанные истории</p><h2>Сеть <em>знаний</em></h2><p class="sec-d">Каждая сущность из этой истории ведёт к другим картинам и материалам платформы.</p></header>
  <div class="net"><svg class="net-l" viewBox="0 0 100 100" preserveAspectRatio="none">${n.map((x, i) => { const a = (i / n.length) * Math.PI * 2 - Math.PI / 2; return `<line x1="50" y1="50" x2="${50 + Math.cos(a) * R * 1.15}" y2="${50 + Math.sin(a) * R}" data-l="${x.id}"/>`; }).join("")}</svg>
  <div class="net-c"><span class="mono">Эта история</span><b>${P.title}</b></div>
  ${n.map((x, i) => { const a = (i / n.length) * Math.PI * 2 - Math.PI / 2; return `<a class="net-n" data-n="${x.id}" href="${x.to}" style="left:${50 + Math.cos(a) * R * 1.15}%;top:${50 + Math.sin(a) * R}%;--i:${i}"><span class="mono">${x.k}</span><b>${x.n}</b><em>${x.t}</em></a>`; }).join("")}</div>
  <a class="next" href="index.html?art=${other.id}"><div><span class="eyebrow">Следующее глубокое изучение</span><b>${other.title}</b><span>${other.artist} · ${other.year}</span></div>${ic("arrow", 20)}</a></section>`;
}
/* Ленивое заполнение изображений: настоящие работы Met (data-pic), при ошибке — нейтральная заглушка */
export function fillScenes(root) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const im = e.target;
    const fig = im.closest("[data-work]"), rid = im.dataset.pic || (fig ? findPaintingId(fig.dataset.work) : null);
    const real = rid ? imageUrl(rid) : null;
    im.onerror = () => { im.onerror = null; im.src = placeholder(im.dataset.title || "", 420, 280); };
    im.src = real || placeholder(im.dataset.title || "", 420, 280);
    io.unobserve(im); }), { rootMargin: "500px" });
  root.querySelectorAll("img[data-pic]").forEach((i) => io.observe(i));
}
