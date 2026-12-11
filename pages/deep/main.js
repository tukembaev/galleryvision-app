// Heart Gallery · Глубокое изучение: роутер (?art=, ?mode=), шапка, залипающая панель глав, награды за чтение, Community+.
import { $, $$, el, esc, ic, fmt, countUp, toast, confetti, modal, lsGet, lsSet } from "./assets/ui.js";
import { CH, REWARD, BADGE } from "./assets/data.js";
import { chapterHTML, extrasHTML, netHTML, openExtra, fillScenes } from "./assets/render.js";
import { storyHTML, initStory } from "./assets/story.js";
import { baseCanvas } from "../../assets/js/core/scene-art.js";
import * as cm from "./assets/community.js";
import { subscribe, markStudied } from "../../assets/js/core/state.js";
import { resolveId, imageUrl, BY_ID as CATALOG } from "../../assets/js/catalog/index.js";
import { openPainting, findPaintingId } from "../../assets/js/painting-modal.js";
import { levelOf, levelProgress } from "../../assets/js/core/economy.js";
import { grant as grantReward } from "../../assets/js/core/rewards.js";
import { bindHeader } from "../../assets/js/core/header.js";
import { authorHref } from "../../assets/js/core/links.js";

const params = new URLSearchParams(location.search);
// ?art= принимает ключ главы (starry / wave) и id каталога (starry-night / great-wave); pid — канонический id картины
const artId = resolveId(params.get("art"), "deep") === "great-wave" ? "wave" : "starry";
const [P, Q] = (await Promise.all([import("./assets/" + artId + ".js"), import("./assets/" + (artId === "wave" ? "starry" : "wave") + ".js")])).map((m) => m.default);
document.title = P.title + " · Глубокое изучение — Heart Gallery";

/* ---------- меню проектов ---------- */
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js

/* ---------- баланс и прогресс чтения (мок, localStorage) ---------- */
const bal = lsGet("hg-deep-bal", { coins: 1240, shards: 42, xp: 640 });
const readKey = "hg-deep-read-" + artId;
let read = lsGet(readKey, { ch: [], layers: false, done: false });
const level = () => levelOf(bal.xp), xpIn = () => levelProgress(bal.xp).pct;
function paintBal(pulse) {
  [["coins", "#r-coins"], ["shards", "#r-shards"], ["xp", "#r-xp"]].forEach(([k, s]) => { const b = $(s + " b"); const from = Number(b.dataset.v || 0); const to = bal[k]; b.dataset.v = to; countUp(b, to, 700, from); if (pulse && from !== to) { const p = $(s); p.classList.remove("pulse"); void p.offsetWidth; p.classList.add("pulse"); } });
  $("#r-xp .meter i").style.setProperty("--p", xpIn() + "%");
  const n = read.ch.length; $("#r-read b").textContent = n + "/" + CH.length; $("#r-read .meter i").style.setProperty("--p", (n / CH.length) * 100 + "%");
  lsSet("hg-deep-bal", bal);
}
// Начисление — только через core/rewards.js; bal — копия общего кошелька для шапки
function grant(g, msg) { grantReward(g, "Deep: " + (msg || "награда")); Object.assign(bal, lsGet("hg-deep-bal", bal)); paintBal(true); msg && toast(msg); }
const rw = (g) => [g.xp && "+" + g.xp + " XP", g.coins && "+" + g.coins + " монет", g.shards && "+" + g.shards + " осколка"].filter(Boolean).join(" · ");

/* ---------- каркас страницы ---------- */
const app = $("#app");
const mode0 = cm.getMode();
app.innerHTML = `
<section class="dhero">
  <p class="eyebrow hero-rise">Глубокое изучение · <a class="alink" href="${authorHref(P.artistId)}">${esc(P.artist)}</a></p>
  <h1 class="hero-slide"><span>${P.titleHtml}</span></h1>
  <p class="meta mono hero-rise" style="animation-delay:120ms">${P.year} · ${P.place} · ${P.style} · ${P.museum}</p>
  <figure class="d-art unveil" style="--r:${P.ratio}"><img id="hero-img" alt="${esc(P.title)}" ${P.img ? `src="${P.img}"` : ""}><figcaption class="mono">${P.size}</figcaption></figure>
  <p class="lead hero-rise" style="animation-delay:260ms">${P.lead}</p>
  <div class="hero-act hero-rise" style="animation-delay:320ms"><a class="btn big" href="#ch-history" data-go="history">Начать чтение ${ic("arrow", 14)}</a>
    <div class="seg pick" aria-label="Выбор картины"><a class="${artId === "starry" ? "on" : ""}" href="index.html?art=starry">Звёздная ночь</a><a class="${artId === "wave" ? "on" : ""}" href="index.html?art=wave">Большая волна</a></div></div>
  <div class="hero-st hero-rise" style="animation-delay:380ms"><span class="chip">10 глав</span><span class="chip dark">${CH.filter((c) => c.core).length} ядро</span><span class="chip">${CH.filter((c) => !c.core).length} дополнительно</span><span class="chip">${P.read}</span>${P.hot.map((h) => `<span class="chip hot">${esc(h)}</span>`).join("")}</div>
  <p class="mode-note" id="mode-note"></p>
</section>
<div class="bar cbar" id="bar">
  <div class="tabs" id="tabs" role="tablist" aria-label="Главы">${CH.map((c) => `<button class="tab" role="tab" data-ch="${c.k}" title="${c.n} · ${c.eb}"><i class="rd"></i><span class="no">${c.n}</span><span class="tt">${c.short}</span></button>`).join("")}<span class="tab-ind" aria-hidden="true"></span></div>
  <div class="wallet">
    <span class="bal prog" id="r-read" title="Прочитано глав"><b>0/10</b><small>изучено</small><span class="meter"><i style="--p:0%"></i></span></span>
    <span class="bal" id="r-coins"><i class="ic-coin"></i><b>0</b></span>
    <span class="bal" id="r-shards"><i class="ic-shard"></i><b>0</b></span>
    <span class="bal xp" id="r-xp"><b>0</b><small>XP</small><span class="meter"><i style="--p:0%"></i></span></span>
    <button class="info-btn" id="econ-btn" type="button" aria-label="Награды за чтение">i</button>
  </div>
</div>
<div class="chaps">${CH.map((d) => chapterHTML(P, d)).join("")}</div>
${extrasHTML(P)}
${netHTML(P, Q)}
<p class="foot-n">Heart Gallery · Глубокое изучение. Материалы редакции — мок-данные для демонстрации интерфейса; факты упрощены.</p>`;
$("#story-slot").innerHTML = storyHTML(P);

/* hero-картина: для волны рисуем в canvas, для Starry — webp из assets/img */
if (!P.img) baseCanvas(P.id, 1280).then((c) => { $("#hero-img").src = c.toDataURL("image/webp", 0.82); });
fillScenes(app);

/* ---------- награды и состояние глав ---------- */
const tabs = $$("#tabs .tab"), ind = $(".tab-ind");
function markRead(k, silent) {
  if (!read.ch.includes(k)) {
    read.ch.push(k); lsSet(readKey, read);
    if (!silent) grant({ xp: REWARD.xp, coins: REWARD.coins }, "Глава прочитана · " + rw({ xp: REWARD.xp, coins: REWARD.coins }));
    if (read.ch.length === CH.length && !read.done) { read.done = true; lsSet(readKey, read); markStudied(P.pid); setTimeout(() => { grant(REWARD.bonus, "Исследователь: " + P.title + " · " + rw(REWARD.bonus)); confetti(70); }, 900); }
  }
  syncRead();
}
function syncRead() {
  tabs.forEach((t) => t.classList.toggle("read", read.ch.includes(t.dataset.ch)));
  $$(".ch-end").forEach((e) => { const k = e.dataset.end, r = read.ch.includes(k); e.className = "ch-end" + (r ? " done" : ""); e.innerHTML = r ? `${ic("check", 13)} Глава прочитана<span class="mono">награда получена</span>` : `<span>${ic("book", 13)} Дочитайте до конца главы</span><span class="rwc xp">+${REWARD.xp} XP</span><span class="rwc"><i class="ic-coin"></i>+${REWARD.coins}</span>`; });
  $("#r-read b").textContent = read.ch.length + "/" + CH.length; $("#r-read .meter i").style.setProperty("--p", (read.ch.length / CH.length) * 100 + "%");
}
const endIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { markRead(e.target.dataset.end); endIO.unobserve(e.target); } }), { threshold: 1, rootMargin: "0px 0px -8% 0px" });
$$(".ch-end").forEach((n) => { if (!read.ch.includes(n.dataset.end)) endIO.observe(n); });
syncRead(); paintBal(false);

/* ---------- активная глава, индикатор, прогресс-линия ---------- */
let cur = null;
function moveInd(t) { ind.style.width = t.offsetWidth + "px"; ind.style.transform = "translateX(" + t.offsetLeft + "px)"; const w = $("#tabs"); const l = t.offsetLeft - (w.clientWidth - t.offsetWidth) / 2; w.scrollTo && w.scrollTo({ left: l, behavior: "smooth" }); }
function setCur(k) { if (k === cur) return; cur = k; tabs.forEach((t) => { const on = t.dataset.ch === k; t.setAttribute("aria-selected", on); on && (moveInd(t), setTimeout(() => moveInd(t), 500)); }); }
const chaps = $$(".chap");
function onScroll() {
  let k = chaps[0].dataset.k; const line = innerHeight * 0.34;
  chaps.forEach((c) => { if (c.getBoundingClientRect().top <= line) k = c.dataset.k; });
  if (scrollY < 300) k = chaps[0].dataset.k; setCur(k);
  const h = document.documentElement.scrollHeight - innerHeight; target = h > 0 ? scrollY / h : 0;
}
let target = 0, px = 0, pv = 0, last = performance.now; last = performance.now();
const pbar = $("#progress");
(function tick(now) { const dt = Math.min(0.032, (now - last) / 1000); last = now; const k = 140, c = 30, m = 0.4; pv += ((-k * (px - target) - c * pv) / m) * dt; px += pv * dt; pbar.style.transform = "scaleX(" + Math.max(0, Math.min(1, px)) + ")"; requestAnimationFrame(tick); })(last);
addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", () => { cur = null; onScroll(); }); onScroll();
tabs.forEach((t) => (t.onclick = () => $("#ch-" + t.dataset.ch).scrollIntoView({ behavior: "smooth", block: "start" })));
document.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"); if (g && g.dataset.go && g.tagName === "A") { e.preventDefault(); $("#ch-" + g.dataset.go).scrollIntoView({ behavior: "smooth", block: "start" }); } });

/* ---------- разбор на слои ---------- */
initStory(P, { onDone: () => { if (!read.layers) { read.layers = true; lsSet(readKey, read); grant({ xp: 10, shards: 1 }, "Разбор слоёв завершён · " + rw({ xp: 10, shards: 1 })); } } });

/* ---------- Основа / Community+ ---------- */
let mode = mode0;
function drawCm() { $$(".cm-wrap").forEach((w) => cm.drawSection(w, artId, w.dataset.cm, mode)); }
function applyMode(m, persist = true) {
  mode = m; document.body.dataset.mode = m; persist && cm.setMode(m);
  $$("#mode-seg button").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
  $("#mode-note").innerHTML = m === "community" ? `${ic("users", 13)} <b>Community+</b>: к материалам редакции добавлены инсайты участников (${cm.total(artId)}). Они помечены именем автора и не проходят редакторскую проверку.` : `${ic("shield", 13)} <b>Основа</b>: только проверенные материалы редакции Heart Gallery. Включите Community+ в шапке, чтобы увидеть инсайты участников.`;
  drawCm();
}
$$("#mode-seg button").forEach((b) => (b.onclick = () => applyMode(b.dataset.m)));
applyMode(mode, false);

/* ---------- делегированные действия ---------- */
app.addEventListener("click", (e) => {
  const t = (s) => e.target.closest(s);
  let n;
  if ((n = t("[data-work]"))) openWork(n); // до [data-mode]: он стоит на общем контейнере
  else if ((n = t("[data-more]"))) { const c = n.closest(".dcard"); const o = c.classList.toggle("open"); n.firstChild.textContent = o ? "Свернуть " : "Подробнее "; }
  else if ((n = t("[data-myth]"))) n.classList.toggle("flip");
  else if ((n = t("[data-flt] button"))) { $$("[data-flt] button").forEach((b) => b.classList.toggle("on", b === n)); const f = n.dataset.f; $$(".mcol").forEach((c) => c.classList.toggle("dim", f !== "all" && c.dataset.k !== f)); }
  else if ((n = t("[data-nt] button"))) { $$("[data-nt] button").forEach((b) => b.classList.toggle("on", b === n)); $$("[data-ntb] .nt").forEach((f) => f.classList.toggle("on", f.dataset.v === n.dataset.v)); }
  else if ((n = t("[data-ex]"))) openExtra(P, n.dataset.ex);
  else if ((n = t("[data-vote]"))) { cm.toggleVote(artId, n.dataset.vote); const w = n.closest(".cm-wrap"); cm.drawSection(w, artId, w.dataset.cm, mode); }
  else if ((n = t("[data-addin]"))) cm.openForm(artId, n.dataset.addin, (it) => { if (mode !== "community") applyMode("community"); else drawCm(); const c = $("#ch-" + it.ch + " .cm-sec"); c && c.scrollIntoView({ behavior: "smooth", block: "center" }); });
  else if ((n = t("[data-mode]"))) applyMode(n.dataset.mode);
});
// шаг 8: «Связанные работы этого периода» открывают общую модалку «Подробнее»; работа из каталога — с покупкой и крафтом
function openWork(n) {
  const id = findPaintingId(n.dataset.work), im = n.querySelector("img"), mock = im && im.src && !im.src.startsWith("data:,") ? im.src : "";
  const author = CATALOG.get(P.pid || (artId === "wave" ? "great-wave" : "starry-night"));
  if (id) openPainting(id, { img: imageUrl(id) || mock || undefined });
  else openPainting({ title: n.dataset.work, year: n.dataset.wy, museum: n.dataset.wm, artistName: author ? author.artistName : "", movement: author ? author.movement : null, img: mock }, { img: mock });
}
app.addEventListener("keydown", (e) => { const n = e.target.closest && e.target.closest("[data-work]"); if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openWork(n); } });
app.addEventListener("mouseover", (e) => {
  const li = e.target.closest(".mk-l li"), mk = e.target.closest(".mk"), nn = e.target.closest(".net-n");
  const id = (li && li.dataset.m) || (mk && mk.dataset.m); $$("[data-map] [data-m]").forEach((n) => n.classList.toggle("hl", !!id && n.dataset.m === id));
  $$(".net-l line").forEach((l) => l.classList.toggle("hl", !!nn && l.dataset.l === nn.dataset.n));
});
$("#econ-btn").onclick = () => modal(`<p class="eyebrow">Экономика платформы</p><h3 class="m-h">Награды за <em>изучение</em></h3>
  <ul class="eco"><li><b>Глава прочитана</b><span class="rwc xp">+${REWARD.xp} XP</span><span class="rwc"><i class="ic-coin"></i>+${REWARD.coins}</span></li><li><b>Разбор слоёв до конца</b><span class="rwc xp">+10 XP</span><span class="rwc"><i class="ic-shard"></i>+1</span></li><li><b>Все 10 глав</b><span class="rwc xp">+${REWARD.bonus.xp} XP</span><span class="rwc"><i class="ic-coin"></i>+${REWARD.bonus.coins}</span><span class="rwc"><i class="ic-shard"></i>+${REWARD.bonus.shards}</span></li><li><b>Инсайт одобрен модератором</b><span class="rwc xp">+10 XP</span></li></ul>
  <p class="muted">Баланс и прогресс хранятся только в вашем браузере (мок-данные).</p><div class="row-c"><button class="btn" data-close>Понятно</button></div>`);

// Единое состояние: шапка (серия) и баланс обновляются при изменениях, в т. ч. с другой вкладки
bindHeader();
subscribe((s, m) => { if (m && m.remote) { Object.assign(bal, lsGet("hg-deep-bal", bal)); paintBal(); } });
