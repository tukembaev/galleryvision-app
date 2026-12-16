// Heart Gallery — магазин: вкладки «Картины / Паки / Пути», общая экономика (монеты, осколки, очки стиля).
import { buildCard, getStill, releaseTiles, openPackFlow, makePackFrontCanvas, loadImg, fontsReady, titleFontOf, poster, RARITY } from "../../assets/js/cards.js";
import { attachHoverCard, hideHoverCard } from "../../assets/js/hover-card.js";
import { openPainting, closePainting, isPaintingOpen } from "../../assets/js/painting-modal.js";
import { CRAFT, channels, pityText, PRICE_BADGE } from "../../assets/js/core/economy.js";
import * as D from "./assets/data.js";
import { S, save, reset, owns, ptsOf, pathOpen, pathReady, pathSoon, pathSince, ownedIn, totalIn, buyWork, buyPack, unlockPath, effOdds, guaranteeOk, stats, checkAch, dev } from "./assets/state.js";
import { genArt, monogram } from "../../assets/js/core/gen.js";
import { get, subscribe, pathSummary } from "../../assets/js/core/state.js";
import { spend } from "../../assets/js/core/rewards.js";
import { isDev, exposeDev } from "../../assets/js/core/dev.js";
import { NODES as PATH_NODES } from "../path/assets/data.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const QS = new URLSearchParams(location.search);
const DEV = isDev(); // ?dev=1, запоминается в sessionStorage "hg-dev" (core/dev.js)
const DAY = 864e5;
const fmt = (n) => Math.round(n).toLocaleString("ru-RU");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k > 1 && k < 5 ? b : k === 1 ? a : c; };
const imgOf = (w) => (w.img.startsWith("gen:") ? genArt(w.img) : w.img);
const porOf = (w) => (w.portrait.startsWith("gen:") ? monogram(w.portrait, w.artist, D.MOVE[w.mov].color) : w.portrait);
const cardOf = (w) => Object.assign({}, w, { img: imgOf(w), portrait: porOf(w) });
const rc = (r) => D.RAR[r].color;
const coin = (n, old) => '<span class="price"><i class="ic-coin" aria-hidden="true"></i>' + (old ? "<s>" + fmt(old) + "</s> " : "") + fmt(n) + '<span class="sr">&nbsp;монет</span></span>';
const shard = (n) => '<span class="price"><i class="ic-shard" aria-hidden="true"></i>' + fmt(n) + '<span class="sr">&nbsp;осколков</span></span>';
const rlab = (r) => { const x = D.RAR[r]; return '<span class="chip" style="--rc:' + rc(r) + '" title="Редкость отражает значимость работы"><i class="rdot"></i><span class="rlab">' + x.label + '</span><span class="rrank">' + x.rank + "</span></span>"; };
const meter = (v, max, color) => '<span class="meter" style="--p:' + Math.min(100, (v / max) * 100).toFixed(1) + "%;" + (color ? "--mc:" + color : "") + '"><i></i></span>';
const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

/* ---------- Ротация «Избранного» и особые предложения ---------- */
const localDay = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60e3) / DAY);
const FEAT_SETS = [["pearl-earring", "scream", "starry-night", "mona-lisa"], ["kiss-klimt", "great-wave", "cafe-terrace", "birth-venus"], ["persistence", "sunflowers", "night-watch", "dance-matisse"], ["last-supper", "ear", "luncheon-boating", "whaam"], ["school-athens", "guernica", "waterlilies", "isle-dead"]];
const ROT0 = localDay(new Date(2026, 11, 11, 12).getTime()); // 11.12.2026 — первая подборка
const rotIdx = () => (((localDay() - ROT0) % FEAT_SETS.length) + FEAT_SETS.length) % FEAT_SETS.length;
// Рерол подборки (docs: DECISIONS.md, S1): цена растёт ×2 с каждой покупкой, счётчик и подборка живут до локальной полуночи.
// Хранение — state.store.reroll в общем hg:v3 (через S из assets/state.js), списание — core/rewards.spend.
const REROLL = { coins: 50, shards: 20, mult: 2 };
const rerollState = () => { const r = S.reroll; return r && r.day === localDay() ? r : { day: localDay(), n: 0, set: null }; };
const rerollPrice = (cur) => REROLL[cur] * Math.pow(REROLL.mult, rerollState().n);
// id подборки → канонические id каталога (старые id идут через D.LEGACY), без пропусков и дублей; недостающие — из D.FAMOUS по дню
function canonFeat(ids) {
  const out = []; for (const id of ids) { const w = D.BY_ID[id]; if (w && !out.includes(w.id)) out.push(w.id); }
  const fam = (D.FAMOUS || []).filter((id) => D.BY_ID[id]); let k = Math.abs(localDay()) % Math.max(1, fam.length);
  for (let n = 0; out.length < 4 && n < fam.length; n++, k = (k + 1) % fam.length) if (!out.includes(D.BY_ID[fam[k]].id)) out.push(D.BY_ID[fam[k]].id);
  for (const w of D.WORKS) { if (out.length >= 4) break; if (!out.includes(w.id)) out.push(w.id); }
  return out.slice(0, 4);
}
const featIds = () => { const r = rerollState(); return canonFeat(r.set && r.set.length === 4 && r.set.every((id) => D.BY_ID[id]) ? r.set : FEAT_SETS[rotIdx()]); };
const featured = () => featIds().map((id) => D.BY_ID[id]);
const nextMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); };
const WEEKLY = ["kiss-klimt", "meninas", "school-athens", "bar-folies"];
const weekNo = () => Math.floor((localDay() + 3) / 7);
const weekly = () => D.BY_ID[WEEKLY[weekNo() % WEEKLY.length]];
const weekEnd = () => (Math.floor((localDay() + 3) / 7) + 1) * 7 - 3;
const SPOT = { artist: "Клод Моне", short: "Моне" };
const DUTCH = ["pearl-earring", "milkmaid", "night-watch"];
const RETURNING = "isle-dead";
const isFeatured = (w) => featured().includes(w);
function availOf(w) { if (w.avail === "soon" || w.avail === "chest" || !channels(w.rarity).buy) return w.avail; if (isFeatured(w) || w.id === weekly().id || DUTCH.includes(w.id) || w.id === RETURNING) return "store"; return w.avail; }
function offerOf(w) {
  if (w.price == null) return { coins: null, old: 0, label: "" };
  if (w.id === weekly().id) return { coins: Math.round((w.price * 0.8) / 10) * 10, old: w.price, label: "Картина недели · −20%" };
  if (w.artist === SPOT.artist) return { coins: Math.round((w.price * 0.9) / 10) * 10, old: w.price, label: "Художник недели · −10%" };
  return { coins: w.price, old: 0, label: "" };
}
const packsFor = (w) => D.PACKS.filter((p) => p.pool(w) && D.seasonOn(p)).sort((a, b) => (a.cat === "standard") - (b.cat === "standard"));

/* ---------- Баланс в шапке ---------- */
const shown = { coins: S.coins, shards: S.shards };
function renderWallet(animate = true) {
  for (const k of ["coins", "shards"]) {
    const el = $("#bal-" + k); const b = el.querySelector("b"); const from = shown[k], to = S[k];
    if (!animate || from === to) { b.textContent = fmt(to); shown[k] = to; continue; }
    el.classList.remove("pulse", "minus"); void el.offsetWidth; el.classList.add(to > from ? "pulse" : "minus");
    const t0 = performance.now(); shown[k] = to;
    const step = (now) => { const u = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - u, 3); b.textContent = fmt(from + (to - from) * e); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  $("#bal-coins").setAttribute("aria-label", fmt(S.coins) + " монет"); $("#bal-shards").setAttribute("aria-label", fmt(S.shards) + " осколков");
}

/* ---------- Тосты ---------- */
function toast(html, ms = 2600) {
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html; $("#toasts").appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, ms);
}
function achToasts(list) { (list || []).forEach((a, i) => setTimeout(() => toast('<span style="color:#f5c542">' + ICON.star.replace("<svg", '<svg width="16" height="16"') + "</span> Достижение: <b>" + esc(a.name) + "</b>", 3200), 400 + i * 700)); }

/* ---------- Пояснение о редкости (один раз) и поповер ---------- */
function rarityTable() {
  const cell = (n) => n == null ? "—" : fmt(n);
  return "<table><thead><tr><th>Редкость</th><th>Цена</th><th>Крафт</th><th>Повтор</th></tr></thead><tbody>" + D.RORDER.map((r) => {
    const x = D.RAR[r];
    const price = x.coins == null ? (PRICE_BADGE[r] || "—") : fmt(x.coins);
    return "<tr><td>" + rlab(r) + "</td><td>" + price + "</td><td>" + cell(x.shards) + "</td><td>" + (x.dup == null ? "—" : "+" + fmt(x.dup)) + "</td></tr>";
  }).join("") + "</tbody></table>";
}
function initInfo() {
  const pop = $("#rar-pop"), btn = $("#rar-info");
  pop.innerHTML = "<h4>Редкость и очки стиля</h4><p>Редкость отражает значимость работы: от неё зависят шанс в паке, цена, крафт и очки стиля.</p>" + rarityTable() +
    "<p>Повтор не даёт очков — он автоматически превращается в осколки. 100 очков в направлении + " + D.PATH_PRICE + " монет открывают учебный путь; очки при этом не тратятся.</p>" +
    '<p>Божественные картины не выпадают в паках — их дают только <a href="../workshop/index.html?tab=chests">Сундуки Откровения</a> в Мастерской.</p>';
  const set = (open) => { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); set(pop.hidden); });
  document.addEventListener("click", (e) => { if (!pop.hidden && !pop.contains(e.target)) set(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { set(false); btn.focus(); } });
  if (!S.noteSeen) {
    const n = $("#rnote"); n.hidden = false; S.noteSeen = true; save(); // показываем один раз
    n.innerHTML = '<p><b>Редкость отражает значимость работы.</b> От неё зависят шанс выпадения, цена, крафт и очки стиля.</p><button class="btn ghost sm" type="button">Понятно</button>';
    n.querySelector("button").addEventListener("click", () => { S.noteSeen = true; save(); n.style.transition = "opacity .3s"; n.style.opacity = "0"; setTimeout(() => (n.hidden = true), 300); });
  }
}

/* ---------- Вкладки (?tab=paintings|packs|paths) ---------- */
const TABS = ["paintings", "packs", "paths"];
let curTab = null;
const rendered = {};
function setURL(tab) { const u = new URL(location.href); u.searchParams.set("tab", tab); history.replaceState(null, "", u); }
function moveInd() {
  const on = $('.tab[aria-selected="true"]'); const ind = $(".tab-ind"); if (!on) return;
  ind.style.width = on.offsetWidth + "px"; ind.style.transform = "translateX(" + on.offsetLeft + "px)";
}
function showTab(tab, { push = true, focus = false } = {}) {
  if (!TABS.includes(tab)) tab = "paintings";
  const prev = curTab; if (prev === tab) return; curTab = tab;
  const dir = prev ? (TABS.indexOf(tab) > TABS.indexOf(prev) ? 1 : -1) : 0;
  $$(".tab").forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
  moveInd();
  const next = $("#tab-" + tab);
  const swap = () => {
    $$(".panel").forEach((p) => { if (p !== next) { p.hidden = true; p.classList.remove("enter", "leave"); releaseTiles(p); } });
    render(tab); next.hidden = false; next.style.setProperty("--dx", (dir || 1) * 24 + "px");
    next.classList.remove("enter"); void next.offsetWidth; if (dir) next.classList.add("enter");
    if (focus) next.focus({ preventScroll: true });
  };
  if (prev && dir) { const old = $("#tab-" + prev); old.style.setProperty("--dx", dir * 24 + "px"); old.classList.add("leave"); setTimeout(swap, 170); } else swap();
  if (push) setURL(tab);
  const bar = $("#bar"); if (prev && bar.getBoundingClientRect().top <= 1) scrollTo({ top: $(".head").offsetHeight, behavior: "smooth" });
}
function render(tab) { if (tab === "paintings") renderPaintings(); if (tab === "packs") renderPacks(); if (tab === "paths") renderPaths(); }
function rerender() { renderWallet(); if (curTab) render(curTab); }
function initTabs() {
  $$(".tab").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  $(".tabs").addEventListener("keydown", (e) => {
    const i = TABS.indexOf(curTab); let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % 3; if (e.key === "ArrowLeft") j = (i + 2) % 3; if (e.key === "Home") j = 0; if (e.key === "End") j = 2;
    if (j !== null) { e.preventDefault(); showTab(TABS[j]); $("#t-" + TABS[j]).focus(); }
  });
  $$(".panel").forEach((p) => (p.tabIndex = -1));
  addEventListener("resize", moveInd);
  const bar = $("#bar"); const io = new IntersectionObserver(([e]) => bar.classList.toggle("stuck", e.intersectionRatio < 1), { threshold: [1], rootMargin: "-1px 0px 0px 0px" }); io.observe(bar);
}

/* ---------- Модалки ---------- */
let lastFocus = null;
function openSheet(id) { lastFocus = document.activeElement; const m = $("#" + id); m.hidden = false; document.body.style.overflow = "hidden"; const sh = m.querySelector(".sheet"); sh.scrollTop = 0; m.querySelector(".x").focus({ preventScroll: true }); }
function closeSheet(id) { const m = $("#" + id); if (m.hidden) return; m.hidden = true; if ($$(".modal").every((x) => x.hidden)) document.body.style.overflow = ""; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
function trapFocus(e) {
  if (e.key !== "Tab" || isPaintingOpen()) return; const m = $$(".modal").find((x) => !x.hidden); if (!m) return;
  const f = $$("button,a[href],select,input,[tabindex='0']", m).filter((x) => !x.disabled && x.offsetParent !== null); if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
}
addEventListener("keydown", trapFocus);
$("#psheet").addEventListener("click", (e) => { if (e.target.closest("[data-pclose]")) closeSheet("psheet"); });
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("#celebrate").hidden) { closeCelebrate(); return; }
  if (!$("#psheet").hidden) { const kp = $("#kp"); if (kp && kp.dataset.mode === "all") { setPackMode("cover"); return; } closeSheet("psheet"); }
});

/* ---------- Карточка работы и подробности ---------- */
const GENITIVE = { medieval: "средневекового искусства", renaissance: "Возрождения", baroque: "барокко", rococo: "рококо", neoclassicism: "неоклассицизма", romanticism: "романтизма", realism: "реализма",
  impressionism: "импрессионизма", postimp: "постимпрессионизма", symbolism: "символизма", fauvism: "фовизма", expressionism: "экспрессионизма", cubism: "кубизма", futurism: "футуризма",
  surrealism: "сюрреализма", abstract: "абстракционизма", popart: "поп-арта", ukiyoe: "укиё-э" };
const ptsWord = (n) => plural(n, "очко", "очка", "очков");
function artistProg(name) { const a = D.WORKS.filter((w) => w.artist === name); return [a.filter((w) => owns(w.id)).length, a.length]; }

function wcard(w, opt = {}) {
  const own = S.owned[w.id], av = availOf(w), of = offerOf(w), mv = D.MOVE[w.mov];
  const tag = own ? '<span class="wtag own">' + ICON.check.replace("<svg", '<svg width="11" height="11"') + "В коллекции</span>"
    : av === "soon" ? '<span class="wtag off">Пока недоступна</span>' : av === "chest" ? '<span class="wtag off">Только Древо Эха</span>' : av === "pack" ? '<span class="wtag off">Паки и Мастерская</span>' : of.old ? '<span class="wtag">' + esc(of.label) + "</span>" : "";
  let row;
  if (own) row = '<span class="ok-badge">× ' + own.n + '</span><span class="muted mono" style="font-size:10.5px">' + esc(mv.short) + "</span>";
  else if (av === "soon") row = '<span class="how">Вернётся в магазин в одной из ротаций</span>';
  else if (av === "chest") row = '<span class="how">Только Древо Эха</span>';
  else if (av === "pack") { const p = packsFor(w)[0]; row = '<span class="how">Пак «' + esc(p ? p.name : "Шедевры") + "»" + (w.shardPrice != null ? " или " + shard(w.shardPrice) : "") + "</span>"; }
  else row = coin(of.coins, of.old) + '<span class="pts">+' + w.pts + " <em>" + esc(mv.short) + "</em></span>";
  return '<button type="button" class="wcard" data-open="' + w.id + '" data-r="' + w.rarity + '" style="--rc:' + rc(w.rarity) + ";animation-delay:" + Math.min(opt.i || 0, 12) * 40 + 'ms" aria-label="' + esc(w.title + ", " + w.artist + ", " + D.RAR[w.rarity].label) + '">' +
    '<div class="wframe"><img loading="lazy" decoding="async" src="' + imgOf(w) + '" alt="">' + tag + (w.real ? "" : '<span class="wgen">Заглушка</span>') + "</div>" +
    '<div class="wb"><h4>' + esc(w.title) + '</h4><p class="by">' + esc(w.artist) + " · " + esc(w.year) + "</p>" + (opt.why ? '<p class="why">' + opt.why + "</p>" : "") + '<div class="row">' + row + "</div></div></button>";
}

function buyButtons(w, compact) {
  const av = availOf(w), of = offerOf(w);
  let h = "";
  if (av === "store" && of.coins != null) {
    const lack = of.coins - S.coins;
    h += '<button type="button" class="btn' + (compact ? " sm" : "") + '" data-buy="coins" data-id="' + w.id + '"' + (lack > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lack) + ' монет"' : "") + ">" + (compact ? "" : "Купить за ") + coin(of.coins, compact ? 0 : of.old) + "</button>";
  }
  if (av !== "soon" && av !== "chest" && w.shardPrice != null) {
    const lack = w.shardPrice - S.shards;
    h += '<button type="button" class="btn ghost' + (compact ? " sm" : "") + '" data-buy="shards" data-id="' + w.id + '"' + (lack > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lack) + ' осколков"' : "") + ">" + (compact ? "" : "За ") + shard(w.shardPrice) + "</button>";
  }
  return h;
}

// Модалка «Подробнее» — общий модуль assets/js/painting-modal.js (разметка и стили 1:1 из прежней модалки магазина).
// Магазин передаёт свои цены (скидки ротации), доступность, паки и свою логику покупки.
function openDetail(id) {
  const w = D.BY_ID[id]; if (!w) { openPainting(id); return; }
  const of = offerOf(w);
  openPainting(id, {
    img: imgOf(w), still: FRONT.has(w.id) ? FRONT.get(w.id) : getStill(cardOf(w)), price: { coins: of.coins, old: of.old, label: of.label }, shardPrice: w.shardPrice, avail: availOf(w), packs: packsFor(w),
    onBuy: (pid, cur) => { doBuy(pid, cur); return false; },
    onCraft: (pid) => { doCraft(pid); return false; },
    onPack: (pid) => openPackSheet(pid),
    // модалка «Подробнее» поверх модалки пака: после закрытия вернуть блокировку прокрутки и обновить «собрано»
    onClose: () => setTimeout(() => { if (!$("#psheet").hidden) { document.body.style.overflow = "hidden"; refreshPackOwned(); } }),
  });
}

function doCraft(id) {
  const w = D.BY_ID[id]; const cost = CRAFT[w.rarity];
  if (cost == null) { toast("Эту редкость нельзя скрафтить"); return; }
  if (S.shards < cost) { toast("Не хватает " + fmt(cost - S.shards) + " осколков для крафта · осколки дают повторы из паков"); return; }
  const r = buyWork(id, "shards", cost); if (!r.ok) { toast(esc(r.err)); return; }
  toast(ICON.check.replace("<svg", '<svg width="16" height="16" style="color:#86efac"') + " Скрафчено: «" + esc(w.title) + "» · +" + w.pts + " " + ptsWord(w.pts));
  achToasts(checkAch());
  renderWallet(); if (isPaintingOpen()) openDetail(id); render(curTab);
}

function doBuy(id, cur) {
  const w = D.BY_ID[id]; const price = cur === "coins" ? offerOf(w).coins : w.shardPrice;
  const have = cur === "coins" ? S.coins : S.shards;
  if (have < price) { toast("Не хватает " + fmt(price - have) + (cur === "coins" ? " монет" : " осколков") + (cur === "coins" ? " · попробуйте осколки или пак" : " · осколки дают повторы из паков")); return; }
  const before = pathReady(w.mov);
  const r = buyWork(id, cur, price); if (!r.ok) { toast(esc(r.err)); return; }
  toast(ICON.check.replace("<svg", '<svg width="16" height="16" style="color:#86efac"') + " «" + esc(w.title) + "» в коллекции · +" + w.pts + " " + ptsWord(w.pts) + " · " + esc(D.MOVE[w.mov].short));
  if (!before && pathReady(w.mov)) setTimeout(() => toast("Требование выполнено: можно открыть путь «" + esc(D.MOVE[w.mov].name) + "»", 3600), 700);
  achToasts(checkAch());
  renderWallet(); if (isPaintingOpen()) openDetail(id); render(curTab);
}

/* ---------- Вкладка «Картины» ---------- */
const F = { q: "", mov: "", artist: "", epoch: "", rarity: "", theme: "", country: "", price: "", sort: "pop", have: "", limit: 24, open: false };
const PRICES = { "": "Любая цена", a: "до 300", b: "300–700", c: "700–1 500", d: "от 1 500" };
const inPrice = (w, k) => { const p = offerOf(w).coins; if (!k) return true; if (p == null) return false; return k === "a" ? p < 300 : k === "b" ? p >= 300 && p <= 700 : k === "c" ? p > 700 && p <= 1500 : p > 1500; };
const SORTS = { pop: "Сначала популярные", cheap: "Сначала дешевле", dear: "Сначала дороже", old: "Сначала старые", rare: "Сначала редкие" };
function sel(key, label, opts) {
  return '<label class="fld' + (key === "sort" ? " keep" : "") + '"><span class="sr">' + label + '</span><select data-f="' + key + '" class="' + (F[key] && key !== "sort" ? "set" : "") + '">' +
    opts.map(([v, t]) => '<option value="' + esc(v) + '"' + (F[key] === v ? " selected" : "") + ">" + esc(t) + "</option>").join("") + "</select></label>";
}
function recommend() {
  const out = []; const perMov = {};
  for (const w of D.WORKS) {
    if (owns(w.id) || availOf(w) === "soon") continue;
    const m = D.MOVE[w.mov]; let score = 0, why = "";
    const p = ptsOf(w.mov), need = D.PATH_POINTS - p;
    if (!m.noPath && !pathOpen(w.mov) && p > 0 && need > 0) {
      if (w.pts >= need) { score = 200 + w.pts; why = "<b>Закроет требование</b> пути «" + esc(m.short) + "»: не хватает " + need + " " + ptsWord(need); }
      else { score = 100 + p / 2 + w.pts; why = "До открытия " + GENITIVE[w.mov] + " осталось <b>" + need + " " + ptsWord(need) + "</b> · эта даст +" + w.pts; }
    } else {
      const [o, t] = artistProg(w.artist);
      if (o > 0 && t >= 3) { score = 60 + o * 5; why = "Дополнит набор: " + esc(w.artist) + " (" + o + "/" + t + ")"; }
      else if (!m.noPath && p === 0) { score = 30 + w.pts / 5; why = "Новое направление для вас: " + esc(m.short); }
    }
    if (!why) continue; if (availOf(w) === "store") score += 8;
    out.push({ w, score, why });
  }
  out.sort((a, b) => b.score - a.score);
  return out.filter((r) => { perMov[r.w.mov] = (perMov[r.w.mov] || 0) + 1; return perMov[r.w.mov] <= 2; }).slice(0, 10);
}
function filtered() {
  const q = F.q.trim().toLowerCase();
  let list = D.WORKS.filter((w) => (!F.mov || w.mov === F.mov) && (!F.artist || w.artist === F.artist) && (!F.epoch || w.epoch === F.epoch) && (!F.rarity || w.rarity === F.rarity) &&
    (!F.theme || w.themes.includes(F.theme)) && (!F.country || w.country === F.country) && inPrice(w, F.price) &&
    (!F.have || (F.have === "own" ? owns(w.id) : F.have === "new" ? !owns(w.id) : availOf(w) === "store" && !owns(w.id))) &&
    (!q || (w.title + " " + w.artist + " " + w.museum).toLowerCase().includes(q)));
  const ri = (w) => D.RORDER.indexOf(w.rarity), fam = (w) => { const i = D.FAMOUS.indexOf(w.id); return i < 0 ? 99 : i; };
  const coinKey = (w) => { const c = offerOf(w).coins; return c == null ? 1e12 : c; };
  const S2 = { pop: (a, b) => fam(a) - fam(b), cheap: (a, b) => coinKey(a) - coinKey(b), dear: (a, b) => coinKey(b) - coinKey(a), old: (a, b) => a.yearN - b.yearN, rare: (a, b) => ri(b) - ri(a) };
  return list.sort(S2[F.sort] || S2.pop);
}
const FLABEL = { mov: (v) => D.MOVE[v].name, artist: (v) => v, epoch: (v) => v, rarity: (v) => D.RAR[v].label, theme: (v) => D.THEME[v].name, country: (v) => v, price: (v) => PRICES[v], have: (v) => ({ own: "В коллекции", new: "Ещё нет", buy: "Можно купить" }[v]), q: (v) => "«" + v + "»" };
function renderCatalog() {
  const box = $("#cat"); if (!box) return;
  const list = filtered(); const active = Object.keys(FLABEL).filter((k) => F[k]);
  const fl = $("#filters"); fl.classList.toggle("open", F.open);
  $$("select", fl).forEach((s) => s.classList.toggle("set", !!F[s.dataset.f] && s.dataset.f !== "sort"));
  $("#fbar").innerHTML = "<span>Найдено <b>" + list.length + "</b> из " + D.WORKS.length + '</span><span class="act">' +
    active.map((k) => '<button type="button" class="fchip" data-unf="' + k + '">' + esc(FLABEL[k](F[k])) + ' <span aria-hidden="true">×</span><span class="sr">убрать фильтр</span></button>').join("") +
    (active.length ? '<button type="button" class="btn ghost sm" data-unf="*">Сбросить</button>' : "") +
    '<button type="button" class="btn ghost sm ftoggle" data-ftoggle aria-expanded="' + F.open + '">Фильтры' + (active.length ? " · " + active.length : "") + "</button></span>";
  box.innerHTML = list.length ? list.slice(0, F.limit).map((w, i) => wcard(w, { i })).join("") :
    '<div class="empty"><h4>Ничего не нашлось</h4><p>Попробуйте убрать часть фильтров.</p><p style="margin-top:.8rem"><button type="button" class="btn ghost sm" data-unf="*">Сбросить фильтры</button></p></div>';
  $("#cat-more").innerHTML = list.length > F.limit ? '<button type="button" class="btn ghost" data-more>Показать ещё · ' + Math.min(24, list.length - F.limit) + "</button>" : "";
}
function fmetaHTML(w) {
  const own = S.owned[w.id], mv = D.MOVE[w.mov];
  return '<div class="r1">' + rlab(w.rarity) + '<span class="pts">+' + w.pts + " <em>" + ptsWord(w.pts) + '</em></span></div><p class="mv">' + esc(mv.short) + " · " + esc(w.year) + "</p>" +
    (own ? '<span class="ok-badge">' + ICON.check.replace("<svg", '<svg width="12" height="12"') + "В коллекции · ×" + own.n + "</span>" : '<div class="buy">' + buyButtons(w, true) + "</div>");
}
function offersHTML() {
  const wk = weekly(), of = offerOf(wk); const dutchMissing = DUTCH.filter((id) => !owns(id)); const dutchSum = Math.round(dutchMissing.reduce((s, id) => s + D.BY_ID[id].price, 0) * 0.85 / 10) * 10;
  const ret = D.BY_ID[RETURNING]; const days = weekEnd() - localDay();
  const card = (img, lab, title, text, foot) => '<article class="offer"><div class="oimg"><img src="' + img + '" alt=""><span class="olab">' + lab + '</span></div><div class="ob"><h4>' + title + "</h4><p>" + text + '</p><div class="ofoot">' + foot + "</div></div></article>";
  return card(imgOf(wk), "Картина недели", esc(wk.title), esc(wk.artist) + ". Скидка 20% ещё " + days + " " + plural(days, "день", "дня", "дней") + ".", coin(of.coins, of.old) + '<button type="button" class="btn sm" data-open="' + wk.id + '">' + (owns(wk.id) ? "В коллекции" : "Подробнее") + "</button>") +
    card(imgOf(D.BY_ID["pearl-earring"]), "Лимитированная коллекция", "Голландский золотой век", "Вермеер и Рембрандт: три работы. Недостающие — набором со скидкой 15%. Собрано " + (3 - dutchMissing.length) + "/3.",
      dutchMissing.length ? coin(dutchSum) + '<button type="button" class="btn sm" data-set="dutch"' + (S.coins < dutchSum ? ' aria-disabled="true"' : "") + ">Купить набор</button>" : '<span class="ok-badge">' + ICON.check.replace("<svg", '<svg width="12" height="12"') + "Набор собран</span>") +
    card(imgOf(ret), "Возвращение", esc(ret.title), esc(ret.artist) + " · " + esc(ret.year) + ". Снова в магазине после перерыва.", coin(offerOf(ret).coins) + '<button type="button" class="btn sm" data-open="' + ret.id + '">Подробнее</button>') +
    card(imgOf(D.BY_ID["impression-sunrise"] || D.WORKS[0]), "Художник недели", "Клод Моне", "Все работы Моне со скидкой 10%. Каждая — очки в импрессионизм.", '<span class="muted mono" style="font-size:11px">' + artistProg(SPOT.artist)[0] + "/" + artistProg(SPOT.artist)[1] + ' в коллекции</span><button type="button" class="btn sm" data-artist="' + SPOT.artist + '">Смотреть работы</button>');
}
function renderPaintings() {
  const P = $("#tab-paintings");
  if (!rendered.paintings || rendered.featDay !== localDay()) {
    // секция «Избранное» переживает перестройку панели (фильтры/темы): её узлы не пересоздаются в тот же день
    const keepFeat = rendered.featDay === localDay() ? $("#s-feat", P) : null; if (keepFeat) keepFeat.remove();
    releaseTiles(P); rendered.paintings = true; rendered.featDay = localDay();
    const opt = (arr) => arr.map((x) => (Array.isArray(x) ? x : [x, x]));
    P.innerHTML =
      '<div class="sec" id="s-feat"><div class="sec-h"><p class="eyebrow">01 · Избранное сегодня</p><h2>Избранное <em>сегодня</em></h2><p class="sec-d">Четыре работы дня. Сегодня их можно купить напрямую, даже если обычно они выпадают только в паках.</p><div class="sec-side">Новая подборка через<b id="cd">—</b></div></div><div class="reroll" id="reroll"></div><div class="feat" id="feat"></div></div>' +
      '<div class="sec" id="s-rec"><div class="sec-h"><p class="eyebrow">02 · Для вас</p><h2>Рекомендуем для <em>вашей коллекции</em></h2><p class="sec-d">Подобрано по вашим очкам стиля: что быстрее приблизит открытие учебных путей.</p></div><div class="strip" id="rec"></div></div>' +
      '<div class="sec" id="s-themes"><div class="sec-h"><p class="eyebrow">03 · Подборки</p><h2>Тематические <em>коллекции</em></h2><p class="sec-d">Нажмите на подборку — каталог ниже отфильтруется по теме.</p></div><div class="themes" id="themes"></div></div>' +
      '<div class="sec" id="s-cat"><div class="sec-h"><p class="eyebrow">04 · Каталог</p><h2>Все <em>картины</em></h2><p class="sec-d">Реальные работы: название, автор, год и музей. Цена, редкость и очки — игровые.</p></div>' +
      '<div class="filters" id="filters"><label class="fld s"><span class="sr">Поиск</span><input type="search" data-f="q" placeholder="Название, художник, музей" value="' + esc(F.q) + '"></label>' +
      sel("mov", "Направление", [["", "Все направления"]].concat([...D.MOVES, D.MOVE.ukiyoe].map((m) => [m.key, m.name]))) +
      sel("artist", "Художник", [["", "Все художники"]].concat(opt(D.ARTISTS))) +
      sel("rarity", "Редкость", [["", "Любая редкость"]].concat(D.RORDER.map((r) => [r, D.RAR[r].label + " · " + D.RAR[r].rank]))) +
      sel("sort", "Сортировка", Object.entries(SORTS)) +
      sel("epoch", "Эпоха", [["", "Все эпохи"]].concat(opt(D.EPOCHS))) +
      sel("theme", "Тема", [["", "Все темы"]].concat(D.THEMES.map((t) => [t.key, t.name]))) +
      sel("country", "Страна", [["", "Все страны"]].concat(opt(D.COUNTRIES))) +
      sel("price", "Цена", Object.entries(PRICES)) +
      sel("have", "Наличие", [["", "Все картины"], ["new", "Ещё нет у меня"], ["buy", "Можно купить сейчас"], ["own", "В коллекции"]]) +
      '</div><div class="fbar" id="fbar"></div><div class="grid" id="cat"></div><div class="more-wrap" id="cat-more"></div></div>' +
      '<div class="sec" id="s-offers"><div class="sec-h"><p class="eyebrow">05 · Предложения</p><h2>Особые <em>предложения</em></h2></div><div class="offers" id="offers"></div>' +
      '<p class="calm"><span aria-hidden="true">↺</span><span>Не спешите: всё из предложений вернётся в ротацию позже, а любую доступную работу можно получить за осколки от повторов.</span></p></div>';
    if (keepFeat) $("#s-feat", P).replaceWith(keepFeat); else buildFeat();
    $("#filters").addEventListener("change", (e) => { const s = e.target.closest("select[data-f]"); if (!s || F[s.dataset.f] === s.value) return; F[s.dataset.f] = s.value; F.limit = 24; renderCatalog(); });
    let qt = 0; $("#filters").addEventListener("input", (e) => { if (e.target.dataset.f !== "q") return; clearTimeout(qt); qt = setTimeout(() => { F.q = e.target.value; F.limit = 24; renderCatalog(); }, 160); });
  }
  featured().forEach((w) => { const m = $("#fm-" + w.id); if (m) m.innerHTML = fmetaHTML(w); });
  renderReroll();
  $("#rec").innerHTML = recommend().map((r, i) => wcard(r.w, { why: r.why, i })).join("") || '<div class="empty"><h4>Коллекция собрана</h4><p>Рекомендовать пока нечего.</p></div>';
  $("#themes").innerHTML = D.THEMES.map((t) => {
    const ws = D.WORKS.filter((w) => w.themes.includes(t.key)); const o = ws.filter((w) => owns(w.id)).length; const pics = ws.filter((w) => w.real).slice(0, 3);
    return '<button type="button" class="theme" data-theme="' + t.key + '"><div class="collage">' + pics.map((w) => '<img loading="lazy" src="' + imgOf(w) + '" alt="">').join("") + "</div><h4>" + esc(t.name) + "</h4><p>" + esc(t.desc) + '</p><div class="cnt">' + meter(o, ws.length) + "<span>" + o + "/" + ws.length + "</span></div></button>";
  }).join("");
  $("#offers").innerHTML = offersHTML();
  renderCatalog();
}
/* «Избранное сегодня»: статичные карточки (только лицевая сторона), созданные один раз.
   Раньше здесь были makeTile-вертушки: пул cards.js при выходе плитки из viewport вызывает detach → dispose()
   (renderer.dispose + forceContextLoss, canvas удаляется), а при входе — attach → buildCard заново (лицо + оборот)
   и новый WebGL-контекст. Отсюда повторная прорисовка при каждом возвращении секции.
   Теперь: без WebGL и без оборота. Лицо карточки рисуется тем же poster() из cards.js с теми же параметрами, что
   в buildCard, один раз на картину (кэш FRONT), уменьшается до 2× ширины плитки и отдаётся как blob-URL.
   Узлы карточек создаются один раз и остаются в DOM; пересоздаются только при смене подборки (рерол / полночь). */
const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Картинка для canvas (постер карточки, обложка пака). Внешние картины Met часто уже загружены обычными <img> без CORS
// (каталог, рекомендации, предложения); Chrome отдаёт такую запись кэша CORS-запросу с ошибкой MissingAllowOriginHeader,
// и loadImg возвращает заглушку. Поэтому для canvas берём отдельный ключ кэша (?cors=1, сервер Met отдаёт
// Access-Control-Allow-Origin: *), при сбое — ещё одна попытка (?cors=2), затем исходный адрес.
const withQ = (src, q) => src + (src.includes("?") ? "&" : "?") + q;
async function loadCors(src) {
  if (!/^https?:/.test(src)) return loadImg(src);
  for (const u of [withQ(src, "cors=1"), withQ(src, "cors=2"), src]) { const i = await loadImg(u); if (!i._placeholder) return i; }
  return loadImg(src);
}
const FRONT = new Map(); // id → Promise<url> лицевой стороны
const fontJobs = new Map();
const loadFont = (f) => { const spec = (f.w || 400) + " 40px '" + f.fam + "'"; if (!fontJobs.has(spec)) fontJobs.set(spec, Promise.race([document.fonts.load(spec, "АБВабв ABCabc"), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})); return fontJobs.get(spec); };
function frontOf(w) {
  if (!FRONT.has(w.id)) FRONT.set(w.id, (async () => {
    const c = cardOf(w), hf = titleFontOf(c);
    await Promise.all([fontsReady, loadFont(hf)]);
    const img = await loadCors(c.img);
    const big = poster({ heading: hf.upper ? c.title.toUpperCase() : c.title, headFont: hf, img, focusY: 0.5, vertical: c.id === "great-wave" ? "富嶽三十六景" : "",
      redSmall: c.native, red: c.year, lines: [c.artistUp, String(c.technique || "").toUpperCase()], rarityColor: RARITY[c.rarity] });
    const W = 504, cv = document.createElement("canvas"); cv.width = W; cv.height = Math.round(W * big.height / big.width);
    const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(big, 0, 0, cv.width, cv.height);
    big.width = big.height = 0; // освобождаем большой канвас сразу
    try { const b = await new Promise((r) => cv.toBlob(r, "image/webp", 0.88)); if (b) return URL.createObjectURL(b); } catch (e) {}
    return cv.toDataURL("image/webp", 0.88);
  })());
  return FRONT.get(w.id);
}
function featTile(w, i) {
  const c = cardOf(w), rar = RARITY[w.rarity];
  const a = document.createElement("a"); a.className = "tile is-static ftile"; a.href = "#" + w.id; a.draggable = false; a.dataset.storeTile = w.id; a.dataset.rarity = w.rarity;
  if (rar.color) a.style.setProperty("--rarity", rar.color);
  a.style.setProperty("--cap-color", rar.capColor);
  a.setAttribute("aria-label", w.title + ", " + w.artist + ", " + D.RAR[w.rarity].label);
  a.innerHTML = '<div class="hero-slide" style="animation-delay:' + (120 + 75 * i) + 'ms"><div class="turn" data-state="still"><img class="still" alt="" draggable="false" decoding="async"></div></div>' +
    '<div class="hero-rise cap" style="animation-delay:' + (220 + 75 * i) + 'ms"><h2><span>' + c.titleHtml + "</span></h2><p>" + c.short + "</p></div>";
  a.addEventListener("click", (e) => { e.preventDefault(); openDetail(w.id); });
  const im = a.querySelector(".still");
  im.addEventListener("load", () => im.classList.add("ld"), { once: true });
  frontOf(w).then((u) => { im.src = u; });
  return a;
}
function buildFeat() {
  const feat = $("#feat"); if (!feat) return;
  const ids = featIds().join(",");
  if (feat.dataset.ids === ids && feat.children.length) return; // та же подборка — узлы уже в DOM
  feat.dataset.ids = ids; feat.textContent = "";
  featured().forEach((w, i) => {
    const cell = document.createElement("div"); cell.className = "fcell";
    cell.appendChild(featTile(w, i));
    const m = document.createElement("div"); m.className = "fmeta hero-rise"; m.style.animationDelay = 300 + i * 75 + "ms"; m.id = "fm-" + w.id; m.innerHTML = fmetaHTML(w); cell.appendChild(m); feat.appendChild(cell);
  });
}
function renderReroll() {
  const el = $("#reroll"); if (!el) return; const n = rerollState().n;
  const btn = (cur) => { const p = rerollPrice(cur), have = S[cur], lack = p - have, word = cur === "coins" ? " монет" : " осколков";
    return '<button type="button" class="btn ghost sm" data-reroll="' + cur + '"' + (lack > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lack) + word + '"' : ' title="Новая подборка за ' + fmt(p) + word + '"') + ">" + (cur === "coins" ? coin(p) : shard(p)) + "</button>"; };
  el.innerHTML = '<span class="rr-l"><span aria-hidden="true">↻</span> Другая подборка</span>' + btn("coins") + '<span class="rr-or">или</span>' + btn("shards") +
    '<span class="rr-n">' + (n ? "Сегодня: " + n + " · следующая ×" + REROLL.mult : "Каждая следующая ×" + REROLL.mult) + ' · сброс в 00:00</span>';
}
function pickFeatured(exclude) {
  const base = D.WORKS.filter((w) => w.real && w.avail !== "soon" && !exclude.includes(w.id));
  const fresh = base.filter((w) => !owns(w.id)); const pool = (fresh.length >= 12 ? fresh : base).slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = [], movs = new Set(); let leg = 0;
  for (const w of pool) { if (out.length === 4) break; if (movs.has(w.mov) || (w.rarity === "legendary" && leg)) continue; out.push(w.id); movs.add(w.mov); if (w.rarity === "legendary") leg++; }
  for (const w of pool) { if (out.length === 4) break; if (!out.includes(w.id)) out.push(w.id); }
  return out;
}
let rerolling = false;
function doReroll(cur) {
  if (rerolling) return;
  const price = rerollPrice(cur), word = cur === "coins" ? " монет" : " осколков";
  if (S[cur] < price) { toast("Не хватает " + fmt(price - S[cur]) + word + " на новую подборку"); return; }
  if (!spend({ [cur]: price }, "Store: новая подборка «Избранное сегодня»", { save: false })) { toast("Не хватает" + word); return; }
  const r = rerollState(); const prev = featIds();
  S.reroll = { day: localDay(), n: r.n + 1, set: pickFeatured(prev), t: Date.now() }; save();
  renderWallet(); renderReroll();
  const feat = $("#feat"); rerolling = true;
  const swap = () => { buildFeat(); feat.classList.remove("swap"); rerolling = false; renderPaintings(); };
  if (RM()) swap(); else { feat.classList.add("swap"); setTimeout(swap, 220); }
  toast("Новая подборка · −" + (cur === "coins" ? coin(price) : shard(price)) + " · следующая ×" + REROLL.mult);
}
function buyDutch() {
  const miss = DUTCH.filter((id) => !owns(id)); const sum = Math.round(miss.reduce((s, id) => s + D.BY_ID[id].price, 0) * 0.85 / 10) * 10;
  if (!miss.length) return; if (S.coins < sum) { toast("Не хватает " + fmt(sum - S.coins) + " монет"); return; }
  spend({ coins: sum }, "Store: набор «Голландский золотой век»", { save: false }); miss.forEach((id) => buyWork(id, "coins", 0)); save();
  toast(ICON.check.replace("<svg", '<svg width="16" height="16" style="color:#86efac"') + " Набор «Голландский золотой век» собран · +" + miss.reduce((s, id) => s + D.BY_ID[id].pts, 0) + " очков · Барокко");
  achToasts(checkAch()); rerender();
}
function tickCountdown() {
  const el = $("#cd"); const ms = nextMidnight() - Date.now();
  if (el) { const s = Math.max(0, Math.floor(ms / 1000)); el.textContent = [s / 3600, (s % 3600) / 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, "0")).join(":"); }
  if (curTab === "paintings" && rendered.featDay !== localDay()) renderPaintings();
}

/* ---------- Вкладка «Паки» ---------- */
const packArtCache = new Map();
function packLine(p) { const g = guaranteeOk(p); return g ? "ГАРАНТИЯ: " + D.RAR[g].label.toUpperCase() + " ИЛИ ВЫШЕ" : "У КАЖДОЙ СВОЯ РЕДКОСТЬ"; }
function packSample(p) { const pool = D.packPool(p); const real = pool.filter((w) => w.real); return (real.length >= 3 ? real : pool).slice(0, 5); }
function packArt(p) {
  if (!packArtCache.has(p.id)) packArtCache.set(p.id, (async () => {
    await fontsReady; const imgs = await Promise.all(packSample(p).map((w) => loadCors(imgOf(w))));
    const big = makePackFrontCanvas(imgs, { title: p.name, count: p.count, sub: p.sub, line: packLine(p) });
    const c = document.createElement("canvas"); c.width = 378; c.height = Math.round(378 * big.height / big.width); c.getContext("2d").drawImage(big, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.86);
  })());
  return packArtCache.get(p.id);
}
const artIO = new IntersectionObserver((ents) => ents.forEach((e) => { if (!e.isIntersecting) return; artIO.unobserve(e.target); packArt(D.PACK[e.target.dataset.pk]).then((u) => (e.target.src = u)); }), { rootMargin: "200px" });
function pkCard(p, i) {
  const on = DEV || D.seasonOn(p); const g = guaranteeOk(p);
  return '<button type="button" class="pk' + (on ? "" : " off") + '" data-psheet="' + p.id + '" style="animation-delay:' + i * 45 + 'ms"><div class="pkart"><img data-pk="' + p.id + '" alt=""></div>' +
    (p.season ? '<span class="season">' + (D.seasonOn(p) ? "Сейчас в сезоне" : "Вернётся: " + esc(p.season.toLowerCase())) + "</span>" : "") +
    "<h4>" + esc(p.name) + '</h4><p class="pm">' + p.count + " " + plural(p.count, "картина", "картины", "картин") + " · " + esc(p.theme) + "</p>" +
    '<p class="pg">' + (g ? "Гарантия: " + D.RAR[g].label + " или выше" : "Без гарантии · самый дешёвый") + '</p><div class="pf">' + coin(p.price) + '<span class="chip">Подробнее</span></div></button>';
}
function renderPacks() {
  const L = $("#packs-list");
  if (!rendered.packs) {
    rendered.packs = true;
    L.innerHTML = D.PACK_CATS.map((c, ci) => '<div class="sec" id="pc-' + c.key + '"><div class="sec-h"><p class="eyebrow">' + String(ci + 1).padStart(2, "0") + " · " + esc(c.desc) + "</p><h2>" + esc(c.name) + '</h2></div><div class="packs">' +
      D.PACKS.filter((p) => p.cat === c.key).map(pkCard).join("") + "</div>" + (c.key === "seasonal" ? '<p class="calm"><span aria-hidden="true">↺</span><span>Сезонные паки возвращаются каждый год — пропустить их навсегда нельзя. Все картины из них можно получить и из других паков или за осколки.</span></p>' : "") + "</div>").join("");
    $$("img[data-pk]", L).forEach((im) => artIO.observe(im));
  }
  if (!flow) idleStage(stageId);
}
let flow = null, stageId = "masters", lastRun = null;
function freshBtn() { const old = $("#pack-btn"); const b = old.cloneNode(false); old.replaceWith(b); return b; }
function clearStage() {
  if (flow) { flow.dispose(); flow = null; }
  $("#pack-holder").innerHTML = ""; $("#pack-holder").className = "pack-holder"; $("#pack-cards").innerHTML = ""; $("#pack-cards").className = "pack-cards";
}
function idleStage(id) {
  stageId = id; clearStage(); const p = D.PACK[id]; const btn = freshBtn();
  $("#pack-sub").textContent = "Пак «" + p.name + "» · " + p.count + " " + plural(p.count, "картина", "картины", "картин") + " · " + fmt(p.price) + " монет";
  $("#stage-d").textContent = "Выберите пак ниже — он появится здесь. Нажмите на пак, чтобы посмотреть шансы и купить.";
  Promise.all(packSample(p).map((w) => loadCors(imgOf(w)))).then((imgs) => {
    if (stageId !== id || flow) return;
    flow = openPackFlow(imgs.map((img) => ({ img })), { packName: p.name, subtitle: "Нажмите, чтобы посмотреть шансы", sub: p.sub, line: packLine(p), beforeOpen: () => { openPackSheet(id); return false; } });
    btn.textContent = "Шансы и покупка";
  });
}
/* ---------- Модалка пака: компактные шансы, акцент на картинах, режим «Все картины» ---------- */
const pctTxt = (v) => (v < 1 ? v.toFixed(1) : v.toFixed(v % 1 ? 1 : 0)) + "%";
const byRarDesc = (a, b) => D.RORDER.indexOf(b.rarity) - D.RORDER.indexOf(a.rarity) || (owns(a.id) - owns(b.id));
function oddsHTML(eff) {
  const seg = (r) => { const v = eff[r] || 0; return v ? '<i style="--rc:' + rc(r) + ";flex:" + v + ' 1 0" title="' + D.RAR[r].label + " · " + pctTxt(v) + '"></i>' : '<i class="zero" style="--rc:' + rc(r) + '" title="' + D.RAR[r].label + ' · 0%"></i>'; };
  return '<div class="kodds"><div class="kbar" role="img" aria-label="Шансы редкостей: ' + D.RORDER.map((r) => D.RAR[r].label + " " + pctTxt(eff[r] || 0)).join(", ") + '">' +
    D.RORDER.map(seg).join("") + "</div>" +
    '<ul class="klegend">' + D.RORDER.map((r) => { const v = eff[r] || 0, x = D.RAR[r];
      return '<li class="' + (v ? "" : "none") + '" style="--rc:' + rc(r) + '"><span class="kl1"><i class="rdot"></i><span class="rlab">' + x.label + '</span><span class="rrank">' + x.rank + '</span></span><span class="kl2"><b>' + (v ? pctTxt(v) : "—") + "</b></span></li>"; }).join("") +
    '</ul><p class="kpity">' + esc(pityText(get().pity)) + '</p><p class="kcap">Шанс выпадения редкости</p></div>';
}
function kpItem(w, i, big) {
  const o = owns(w.id);
  return '<button type="button" class="kpi' + (o ? " own" : "") + '" data-open="' + w.id + '" data-hc="' + w.id + '" data-r="' + w.rarity + '" style="--rc:' + rc(w.rarity) + (big ? ";--i:" + Math.min(i, 18) : "") + '" aria-label="' + esc(w.title + ", " + w.artist + ", " + D.RAR[w.rarity].label + (o ? ", в коллекции" : ", ещё нет")) + '">' +
    '<span class="kpi-f"><img loading="lazy" decoding="async" width="160" height="200" src="' + imgOf(w) + '" alt=""><span class="kpi-ok" aria-hidden="true">' + ICON.check.replace("<svg", '<svg width="11" height="11"') + "</span></span>" +
    (big ? '<span class="kpi-t">' + esc(w.title) + '</span><span class="kpi-a">' + esc(w.artist) + "</span>" : "") + "</button>";
}
let kpState = null; // { id, f: "all"|"new"|"own", r: "" | rarity, built }
function openPackSheet(id) {
  const p = D.PACK[id]; const eff = effOdds(p); const g = guaranteeOk(p); const pool = D.packPool(p).slice().sort(byRarDesc); const own = pool.filter((w) => owns(w.id)).length;
  const on = DEV || D.seasonOn(p); const lack = p.price - S.coins;
  const differs = D.RORDER.some((r) => Math.abs((eff[r] || 0) - p.odds[r]) > 0.01);
  const cat = D.PACK_CATS.find((c) => c.key === p.cat);
  const PREV = 11, rest = pool.length - PREV;
  const buyBtn = (sm) => on ? '<button type="button" class="btn' + (sm ? " sm" : "") + '" data-buypack="' + p.id + '"' + (lack > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lack) + ' монет"' : "") + ">" + (sm ? "Купить · " : "Купить и открыть · ") + coin(p.price) + "</button>" : '<button type="button" class="btn' + (sm ? " sm" : "") + '" aria-disabled="true">Не в сезоне</button>';
  const prog = '<span class="kprog">у вас <b data-kown>' + own + "</b> из " + pool.length + "</span>" + meter(own, pool.length, "var(--ok)").replace('class="meter"', 'class="meter" data-kmeter');
  const rcount = (r) => pool.filter((w) => w.rarity === r).length;
  kpState = { id, f: "all", r: "", built: false, pool };
  $("#psheet .sheet").classList.add("kpack");
  $("#k-body").innerHTML = '<div class="kp" id="kp" data-mode="cover">' +
    '<div class="kp-pane kp-cover"><div class="kgrid"><div class="kart"><img id="k-art" alt="Пак «' + esc(p.name) + '»"></div><div class="kinfo">' +
      '<p class="eyebrow">Пак · ' + esc(cat.name) + '</p><h2 id="k-title">' + esc(p.name) + '</h2><p class="m-text">' + esc(p.desc) + "</p>" +
      '<div class="kfacts"><span class="chip">' + p.count + " " + plural(p.count, "картина", "картины", "картин") + '</span><span class="chip">Тема: ' + esc(p.theme) + "</span>" + (p.season ? '<span class="chip">' + esc(p.season) + "</span>" : "") +
      (g ? '<span class="chip kg">' + ICON.check.replace("<svg", '<svg width="11" height="11"') + "Гарантия: " + D.RAR[g].label + " · " + D.RAR[g].rank + " и выше</span>" : "") + "</div>" +
      oddsHTML(eff) + (differs ? '<p class="note muted kdiff">В этом паке нет некоторых редкостей — их шанс перенесён на ближайшую доступную.</p>' : "") +
      '<div class="kprev-h"><p class="eyebrow">Картины в паке</p>' + prog + "</div>" +
      (own === pool.length ? '<p class="kall-own">Все картины этого пака уже у вас — выпадут только повторы (станут осколками).</p>' : "") +
      '<div class="kprev">' + pool.slice(0, rest > 0 ? PREV : pool.length).map((w, i) => kpItem(w, i, false)).join("") +
        (rest > 0 ? '<button type="button" class="kmore" data-kx aria-label="Показать все ' + pool.length + ' картин"><b>+' + rest + "</b><span>все</span></button>" : "") + "</div>" +
      '<div class="dact">' + buyBtn(false) + '<button type="button" class="btn ghost" data-kx>Показать все картины · ' + pool.length + " " + ICON.arrow + "</button>" +
        (on ? (lack > 0 ? '<p class="note">Не хватает ' + fmt(lack) + " монет.</p>" : '<p class="note">После покупки останется ' + fmt(S.coins - p.price) + " монет. Повторы сразу превратятся в осколки.</p>") : '<p class="note">Пак вернётся: ' + esc(p.season.toLowerCase()) + ". Его картины доступны и в других паках.</p>") + "</div>" +
    "</div></div></div>" +
    '<div class="kp-pane kp-all" inert><div class="ka-head"><button type="button" class="btn ghost sm ka-back" data-kback aria-label="Назад к паку">' + ICON.arrow.replace("<svg", '<svg style="transform:scaleX(-1)"') + 'Назад</button><span class="ka-slot"></span>' + buyBtn(true) + "</div>" +
      '<div class="ka-f" role="group" aria-label="Фильтр картин"><span class="ka-prog">' + prog + "</span>" +
        [["all", "Все", pool.length], ["new", "Нет у меня", pool.length - own], ["own", "Собраны", own]].map(([k, t, n]) => '<button type="button" class="kf" data-kf="' + k + '" aria-pressed="' + (k === "all") + '">' + t + ' <span data-kfn="' + k + '">' + n + "</span></button>").join("") +
        '<span class="ka-sep" aria-hidden="true"></span>' + D.RORDER.filter((r) => rcount(r)).map((r) => '<button type="button" class="kf kr" data-kr="' + r + '" aria-pressed="false" style="--rc:' + rc(r) + '" title="' + D.RAR[r].label + '"><i class="rdot"></i>' + D.RAR[r].label + " <span>" + rcount(r) + "</span></button>").join("") + "</div>" +
      '<div class="ka-grid" id="ka-grid" tabindex="-1"></div></div>' +
    '<h3 class="ka-title" id="ka-title" aria-hidden="true">' + esc(p.name) + "</h3></div>";
  packArt(p).then((u) => { const im = $("#k-art"); if (im) im.src = u; });
  if ($("#psheet").hidden) openSheet("psheet");
}
function buildAllGrid() {
  if (!kpState || kpState.built) return; kpState.built = true;
  $("#ka-grid").innerHTML = kpState.pool.map((w, i) => kpItem(w, i, true)).join("") + '<div class="ka-empty" hidden>Под фильтр ничего не попало.</div>';
}
function applyKpFilter() {
  if (!kpState) return; const { f, r } = kpState; let n = 0;
  $$("#ka-grid .kpi").forEach((el) => { const o = el.classList.contains("own"); const ok = (f === "all" || (f === "own") === o) && (!r || el.dataset.r === r); el.hidden = !ok; if (ok) n++; });
  const e = $("#ka-grid .ka-empty"); if (e) e.hidden = n > 0;
  $$("#kp [data-kf]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kf === f)));
  $$("#kp [data-kr]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kr === r)));
  const g = $("#ka-grid"); if (g) g.scrollTop = 0;
}
// Переключение «пак» ↔ «все картины»: панели меняются opacity/transform, название пака летит в левый верхний угол (FLIP).
let kpAnim = null;
function setPackMode(mode) {
  const kp = $("#kp"); if (!kp || kp.dataset.mode === mode) return;
  hideHoverCard();
  const cover = $(".kp-cover", kp), all = $(".kp-all", kp), tt = $("#ka-title"), ct = $("#k-title"), slot = $(".ka-slot", kp);
  if (mode === "all") buildAllGrid();
  if (kpAnim) { kpAnim.cancel(); kpAnim = null; }
  // место для названия в шапке режима «все картины»
  tt.style.left = slot.offsetLeft + "px"; tt.style.width = slot.offsetWidth + "px"; tt.style.top = slot.offsetTop + (slot.offsetHeight - tt.offsetHeight) / 2 + "px";
  const rA = tt.getBoundingClientRect(), rC = ct.getBoundingClientRect();
  const k = parseFloat(getComputedStyle(ct).fontSize) / parseFloat(getComputedStyle(tt).fontSize);
  const at = "translate(" + (rC.left - rA.left) + "px," + (rC.top - rA.top) + "px) scale(" + k + ")";
  kp.dataset.mode = mode; kp.classList.add("fly");
  cover.inert = mode === "all"; all.inert = mode !== "all";
  const done = () => { kp.classList.remove("fly"); kpAnim = null; };
  if (RM()) done();
  else {
    kpAnim = tt.animate(mode === "all" ? [{ transform: at }, { transform: "none" }] : [{ transform: "none" }, { transform: at }], { duration: 520, easing: "cubic-bezier(.16,1,.3,1)" });
    kpAnim.onfinish = done;
  }
  const f = mode === "all" ? $(".ka-back", kp) : $("[data-kx].btn", kp);
  if (f) f.focus({ preventScroll: true });
}
function refreshPackOwned() {
  if (!kpState || !$("#kp")) return; const pool = kpState.pool; const own = pool.filter((w) => owns(w.id)).length;
  $$("#kp [data-hc]").forEach((el) => el.classList.toggle("own", owns(el.dataset.hc)));
  $$("#kp [data-kown]").forEach((el) => (el.textContent = own));
  $$("#kp [data-kmeter]").forEach((el) => el.style.setProperty("--p", ((own / pool.length) * 100).toFixed(1) + "%"));
  const n = { all: pool.length, new: pool.length - own, own }; $$("#kp [data-kfn]").forEach((el) => (el.textContent = n[el.dataset.kfn]));
  if (kpState.f !== "all") applyKpFilter();
}
$("#k-body").addEventListener("click", (e) => {
  const t = e.target.closest("[data-kx],[data-kback],[data-kf],[data-kr]"); if (!t) return;
  if (t.dataset.kx !== undefined) { setPackMode("all"); return; }
  if (t.dataset.kback !== undefined) { setPackMode("cover"); return; }
  if (t.dataset.kf) { kpState.f = t.dataset.kf; applyKpFilter(); return; }
  if (t.dataset.kr) { kpState.r = kpState.r === t.dataset.kr ? "" : t.dataset.kr; applyKpFilter(); }
});
// миниатюры: проявляем только картинку, когда она загрузилась (рамка уже на месте)
$("#k-body").addEventListener("load", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("ld"); }, true);
$("#k-body").addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("ld"); }, true);
// Hover card (общий модуль) — на картинах в модалке пака
attachHoverCard($("#psheet"), {
  selector: "[data-hc]",
  getPainting: (el) => { const w = D.BY_ID[el.dataset.hc]; if (!w) return null; const mv = D.MOVE[w.mov];
    return { img: imgOf(w), title: w.title, artist: w.artist, year: w.year, movement: mv.name, movementColor: mv.color, rarity: { key: w.rarity, label: D.RAR[w.rarity].label, rank: D.RAR[w.rarity].rank, color: rc(w.rarity) },
      owned: S.owned[w.id] ? S.owned[w.id].n || 1 : false, font: titleFontOf(w), extra: "Новая +" + w.pts + " " + ptsWord(w.pts) + " · повтор +" + D.RAR[w.rarity].dup + " оск." }; },
});
async function startPack(id) {
  const p = D.PACK[id];
  if (!DEV && !D.seasonOn(p)) { toast("Этот пак вернётся: " + esc(p.season.toLowerCase())); return; }
  if (S.coins < p.price) { toast("Не хватает " + fmt(p.price - S.coins) + " монет для пака «" + esc(p.name) + "»"); return; }
  const r = buyPack(id); if (!r.ok) { toast(esc(r.err)); return; }
  closeSheet("psheet"); closePainting(); renderWallet();
  if (curTab !== "packs") showTab("packs");
  stageId = id; lastRun = { id, results: r.results, ach: r.ach };
  $("#psum").hidden = true; clearStage(); const btn = freshBtn(); btn.textContent = "Готовим пак…"; btn.disabled = true;
  // пак анимируется только в видимой области — перед открытием возвращаем сцену в кадр
  btn.addEventListener("click", () => { const rr = $("#pack-stage").getBoundingClientRect(); if (rr.bottom < 120 || rr.top > innerHeight - 120) $("#pack-stage").scrollIntoView({ behavior: "smooth", block: "center" }); });
  $("#pack-sub").textContent = "Пак «" + p.name + "» куплен · нажмите на пак, чтобы открыть";
  $("#stage-d").textContent = "Нажмите на пак или кнопку «Открыть». Затем переворачивайте карточки по одной — или все сразу.";
  setTimeout(() => $("#stage-sec").scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  const built = await Promise.all(r.results.map((x) => buildCard(cardOf(x.w))));
  built.forEach((b, i) => (b.res = r.results[i]));
  flow = openPackFlow(built, { packName: p.name, subtitle: p.count + " " + plural(p.count, "картина", "картины", "картин") + " · нажмите, чтобы открыть", sub: p.sub, line: packLine(p), doneLabel: "Итоги", onDone: showSummary });
  btn.disabled = false; btn.textContent = "Открыть";
  if (DEV) window.__lastPack = r.results.map((x) => ({ id: x.w.id, isNew: x.isNew, pts: x.pts || 0, shards: x.shards || 0, mov: x.w.mov }));
}
function showSummary() {
  if (!lastRun) return; const { id, results } = lastRun; const p = D.PACK[id];
  const fresh = results.filter((x) => x.isNew), dups = results.filter((x) => !x.isNew); const sh = dups.reduce((s, x) => s + x.shards, 0);
  const byMov = {}; fresh.forEach((x) => (byMov[x.movKey] = (byMov[x.movKey] || 0) + x.pts));
  const ready = Object.keys(byMov).filter((m) => pathReady(m));
  const el = $("#psum"); el.hidden = false;
  el.innerHTML = '<p class="eyebrow">Итоги</p><h3>Пак «' + esc(p.name) + "» открыт</h3>" +
    '<div class="kpis"><div class="kpi"><b>' + fresh.length + "</b><span>" + plural(fresh.length, "новая", "новые", "новых") + '</span></div><div class="kpi"><b>' + dups.length + "</b><span>" + plural(dups.length, "повтор", "повтора", "повторов") + '</span></div><div class="kpi"><b>+' + sh + "</b><span>осколков</span></div></div>" +
    (Object.keys(byMov).length ? '<div class="mvrows">' + Object.entries(byMov).map(([m, v]) => { const mv = D.MOVE[m]; const t = ptsOf(m);
      return '<div class="mvrow"><span>' + esc(mv.short) + "</span>" + (mv.noPath ? '<span class="muted" style="font-size:12px">вне учебных путей</span>' : meter(t, D.PATH_POINTS, mv.color)) + '<span class="v">+' + v + (mv.noPath ? "" : " → " + t + "/" + D.PATH_POINTS) + (pathReady(m) ? ' <span class="ready">' + ICON.check.replace("<svg", '<svg width="11" height="11"') + "путь</span>" : pathOpen(m) ? ' <span class="muted">открыт</span>' : "") + "</span></div>"; }).join("") + "</div>"
      : '<p class="m-text">Новых картин нет — зато все повторы стали осколками. Осколками можно купить конкретную картину в каталоге.</p>') +
    (dups.length && fresh.length ? '<p class="m-text" style="font-size:13px">Повторы автоматически превратились в осколки — ими можно купить нужную картину.</p>' : "") +
    '<div class="cta">' + (dups.length ? '<a class="btn ghost" href="../workshop/index.html?tab=distill">Повторы можно растворить в Мастерской</a>' : "") +
    (ready.length ? '<button type="button" class="btn" data-path="' + ready[0] + '">Открыть путь «' + esc(D.MOVE[ready[0]].short) + "» " + ICON.arrow + "</button>" : '<button type="button" class="btn" data-tab-go="paths">К учебным путям ' + ICON.arrow + "</button>") +
    '<button type="button" class="btn ghost" data-psheet="' + id + '">Ещё пак · ' + coin(p.price) + '</button><button type="button" class="btn ghost" data-scroll="packs-list">Другие паки</button></div>';
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  achToasts(lastRun.ach); lastRun.ach = [];
}

/* ---------- Вкладка «Пути» ---------- */
// Прогресс учебного пути по кубизму — реальный state.pathProgress и реальное число узлов (без заглушек)
function pathInfo(m) {
  if (m === "cubism") return Object.assign({ link: "../path/index.html" }, pathSummary(PATH_NODES, get()));
  return { done: 0, total: 24, next: "Введение: " + D.MOVE[m].name.toLowerCase(), seen: 0, link: null };
}
const sigImg = (m) => imgOf(D.BY_ID[D.MOVE[m].sig]);
function statusChip(m) {
  if (pathOpen(m)) return '<span class="st open">Открыт</span>';
  if (pathSoon(m)) return '<span class="st">Скоро</span>';
  if (pathReady(m)) return '<span class="st ready">Можно открыть</span>';
  const need = D.PATH_POINTS - ptsOf(m); return '<span class="st">Нужно ещё ' + need + "</span>";
}
function mcard(mv, i) {
  const m = mv.key, p = ptsOf(m);
  return '<button type="button" class="mcard' + (pathOpen(m) ? " is-open" : pathReady(m) ? " is-ready" : "") + '" data-path="' + m + '" style="animation-delay:' + i * 35 + 'ms"><div class="mimg"><img loading="lazy" src="' + sigImg(m) + '" alt="">' + statusChip(m) + "</div>" +
    '<div class="mb"><p class="per">' + esc(mv.period) + "</p><h4>" + esc(mv.name) + "</h4><p>" + esc(mv.desc) + '</p><div class="mf">' + meter(p, D.PATH_POINTS, mv.color) +
    '<div class="l"><span>Картин: <b>' + ownedIn(m) + "/" + totalIn(m) + "</b></span><span>Очки: <b>" + p + "/" + D.PATH_POINTS + "</b></span></div></div></div></button>";
}
function renderPaths() {
  const P = $("#tab-paths"); const st = stats();
  const mine = D.MOVES.filter((m) => ptsOf(m.key) > 0 || pathOpen(m.key)).sort((a, b) => ptsOf(b.key) - ptsOf(a.key));
  const opened = D.MOVES.map((x) => x.key).filter(pathOpen).sort((a, b) => (pathSince(a) || 0) - (pathSince(b) || 0));
  const nexts = []; for (const m of opened) { const n = D.NEXT[m]; if (n && !pathOpen(n[0]) && !nexts.some((x) => x.to === n[0])) nexts.push({ from: m, to: n[0], why: n[1] }); }
  if (!nexts.length) mine.slice(0, 2).forEach((m) => { const n = D.NEXT[m.key]; if (n && !pathOpen(m.key)) nexts.push({ from: null, to: m.key, why: "Вы ближе всего к этому пути" }); });
  const date = (t) => new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
  P.innerHTML =
    '<div class="sec"><div class="sec-h"><p class="eyebrow">01 · Прогресс</p><h2>Ваши <em>направления</em></h2><p class="sec-d">Очки стиля начисляются за новые уникальные картины. ' + D.PATH_POINTS + " очков + " + D.PATH_PRICE + ' монет открывают учебный путь. Очки не тратятся.</p></div><div class="mine">' +
    (mine.length ? mine.map((mv) => { const m = mv.key, p = ptsOf(m);
      return '<button type="button" class="mrow" data-path="' + m + '"><img src="' + sigImg(m) + '" alt=""><span class="n">' + esc(mv.name) + "</span>" + meter(p, D.PATH_POINTS, mv.color) + '<span class="v">' + p + "/" + D.PATH_POINTS + (p >= D.PATH_POINTS ? " ✓" : "") + "</span>" + statusChip(m) + "</button>"; }).join("")
      : '<div class="empty"><h4>Пока пусто</h4><p>Купите картину или откройте пак — очки стиля появятся здесь.</p></div>') + "</div></div>" +
    '<div class="sec"><div class="sec-h"><p class="eyebrow">02 · Каталог путей</p><h2>Все <em>направления</em></h2></div>' +
    '<div class="sub-h"><h3>Исторические</h3><span>до XIX века</span></div><div class="mgrid">' + D.MOVES.filter((m) => m.group === "hist").map(mcard).join("") + "</div>" +
    '<div class="sub-h"><h3>Модернизм</h3><span>XIX–XX века</span></div><div class="mgrid">' + D.MOVES.filter((m) => m.group === "modern").map(mcard).join("") + "</div></div>" +
    '<div class="sec"><div class="sec-h"><p class="eyebrow">03 · Обучение</p><h2>Открытые <em>пути</em></h2><p class="sec-d">Открытый путь остаётся с вами навсегда.</p></div><div class="opened">' +
    (opened.length ? opened.map((m) => { const mv = D.MOVE[m], pi = pathInfo(m), pct = Math.round((pi.done / pi.total) * 100);
      return '<article class="ocard"><img src="' + sigImg(m) + '" alt=""><div><p class="eyebrow">Учебный путь · ' + esc(mv.period) + "</p><h4>" + esc(mv.name) + '</h4><div class="pct">' + meter(pi.done, pi.total, mv.color) + "<span>" + pct + "%</span></div>" +
        "<dl><dt>Уроков</dt><dd>" + pi.done + " из " + pi.total + (pi.started === false ? " · путь не начат" : "") + "</dd><dt>Следующий</dt><dd title=\"" + esc(pi.next) + "\">" + esc(pi.next) + "</dd><dt>Картин изучено</dt><dd>" + pi.seen + "</dd><dt>Начало</dt><dd>" + (pathSince(m) ? date(pathSince(m)) : "—") + "</dd></dl>" +
        (pi.link ? '<a class="btn sm" href="' + pi.link + '">' + (pi.done ? "Продолжить" : "Начать") + " " + ICON.arrow + "</a>" : '<p class="soon-note">Уроки готовятся — путь и очки уже сохранены за вами.</p>') + "</div></article>"; }).join("")
      : '<div class="empty"><h4>Ни одного пути</h4><p>Наберите ' + D.PATH_POINTS + " очков стиля в любом направлении.</p></div>") + "</div></div>" +
    '<div class="sec"><div class="sec-h"><p class="eyebrow">04 · Что дальше</p><h2>Рекомендуемые <em>направления</em></h2><p class="sec-d">История искусства — цепочка: каждое направление отвечает на предыдущее.</p></div><div class="nexts">' +
    nexts.map((n) => { const to = D.MOVE[n.to], p = ptsOf(n.to);
      return '<button type="button" class="nx" data-path="' + n.to + '"><span class="ln">' + (n.from ? esc(D.MOVE[n.from].short) + " <i>→</i> " : "") + "<b>" + esc(to.short) + "</b></span><p>" + esc(n.why) + "</p>" + meter(p, D.PATH_POINTS, to.color) + '<span class="muted mono" style="font-size:11px">' + p + "/" + D.PATH_POINTS + " очков · " + statusChip(n.to).replace(/<[^>]+>/g, "") + "</span></button>"; }).join("") + "</div></div>" +
    '<div class="sec"><div class="sec-h"><p class="eyebrow">05 · Награды</p><h2>Достижения <em>коллекционера</em></h2><p class="sec-d">Открыто ' + D.ACH.filter((a) => S.ach[a.id]).length + " из " + D.ACH.length + '.</p></div><div class="achs">' +
    D.ACH.map((a) => { const on = !!S.ach[a.id]; const [v, t] = a.prog(S, st);
      return '<div class="ach ' + (on ? "on" : "lock") + '" id="ach-' + a.id + '"><span class="ai">' + (on ? ICON.star : ICON.lock) + "</span><div><h5>" + esc(a.name) + "</h5><p>" + esc(a.desc) + "</p>" + (on ? '<p class="mono" style="font-size:10.5px;color:#8a6a10">Получено ' + new Date(S.ach[a.id]).toLocaleDateString("ru-RU") + "</p>" : meter(Math.min(v, t), t) + '<p class="mono" style="font-size:10.5px">' + Math.min(v, t) + "/" + t + "</p>") + "</div></div>"; }).join("") + "</div></div>";
}
function openPath(m, confirmStep = false) {
  const mv = D.MOVE[m]; const p = ptsOf(m); const need = Math.max(0, D.PATH_POINTS - p); const open = pathOpen(m), ready = pathReady(m);
  let body = "";
  if (open) { const pi = pathInfo(m);
    body = '<div class="req"><div><span>Путь открыт' + (pathSince(m) ? " " + new Date(pathSince(m)).toLocaleDateString("ru-RU") : "") + '</span><span class="ok">' + ICON.check.replace("<svg", '<svg width="14" height="14"') + "навсегда</span></div><div><span>Очки стиля сохранены</span><b class=\"mono\">" + p + "</b></div><div><span>Пройдено уроков</span><b class=\"mono\">" + pi.done + "/" + pi.total + "</b></div></div>" +
      '<div class="dact">' + (pi.link ? '<a class="btn" href="' + pi.link + '">' + (pi.done ? "Продолжить обучение" : "Начать обучение") + " " + ICON.arrow + "</a>" : '<span class="chip">Уроки готовятся — прогресс сохранится</span>') + "</div>";
  } else if (ready) {
    const lack = D.PATH_PRICE - S.coins;
    body = '<div class="req"><div><span>' + D.PATH_POINTS + ' очков стиля</span><span class="ok">' + ICON.check.replace("<svg", '<svg width="14" height="14"') + "Требование выполнено · " + p + "/" + D.PATH_POINTS + "</span></div><div><span>Цена открытия</span>" + coin(D.PATH_PRICE) + "</div><div><span>У вас</span>" + coin(S.coins) + "</div></div>" +
      (confirmStep ? '<div class="confirm" id="confirm"><p>Списать <b>' + D.PATH_PRICE + " монет</b> и открыть путь «" + esc(mv.name) + "»? Очки стиля (" + p + ') останутся с вами, а путь — навсегда.</p><div class="dact" style="margin:0;padding:0;border:0"><button type="button" class="btn" data-confirm="' + m + '">Подтвердить и открыть</button><button type="button" class="btn ghost" data-cancel="' + m + '">Отмена</button></div></div>'
        : '<div class="dact"><button type="button" class="btn" data-unlock="' + m + '"' + (lack > 0 ? ' aria-disabled="true"' : "") + ">Открыть учебный путь</button>" + (lack > 0 ? '<p class="note">Не хватает ' + fmt(lack) + " монет. Монеты есть в паках-наградах и через dev-режим.</p>" : '<p class="note">Очки стиля не тратятся.</p>') + "</div>");
  } else {
    const pk = D.PACKS.find((x) => x.mov === m) || D.PACK.masters;
    const recs = D.WORKS.filter((w) => w.mov === m && !owns(w.id) && availOf(w) !== "soon").sort((a, b) => b.pts - a.pts).slice(0, 4);
    body = '<div class="req"><div><span>Не хватает очков стиля</span><b class="mono">' + need + " " + ptsWord(need) + "</b></div>" + (pathSoon(m) ? '<div><span>Учебный путь</span><span class="st">Скоро</span></div>' : "<div><span>Затем — цена открытия</span>" + coin(D.PATH_PRICE) + "</div>") + "</div>" +
      '<div class="dact"><button type="button" class="btn" data-psheet="' + pk.id + '">Пак «' + esc(pk.name) + "» " + ICON.arrow + '</button><button type="button" class="btn ghost" data-movcat="' + m + '">Все картины направления</button></div>' +
      (recs.length ? '<p class="eyebrow" style="margin-top:1rem">Рекомендуемые картины</p><div class="recs">' + recs.map((w) => '<button type="button" class="rec" data-open="' + w.id + '"><img src="' + imgOf(w) + '" alt=""><span><b>' + esc(w.title) + "</b><span>" + esc(w.artist) + " · " + D.RAR[w.rarity].label + "</span></span><span class=\"pts\">+" + w.pts + "</span></button>").join("") + "</div>" : "");
  }
  $("#psheet .sheet").classList.remove("kpack"); kpState = null;
  $("#k-body").innerHTML = '<div class="pgrid"><div class="pimg"><img src="' + sigImg(m) + '" alt="' + esc(D.BY_ID[mv.sig].title) + '"><p class="gennote eyebrow" style="margin-top:.5rem">' + esc(D.BY_ID[mv.sig].title) + " · " + esc(D.BY_ID[mv.sig].artist) + "</p></div><div>" +
    '<p class="eyebrow">Учебный путь · ' + esc(mv.period) + '</p><h2 id="k-title">' + esc(mv.name) + '</h2><p class="m-text">' + esc(mv.desc) + ". Картин у вас: " + ownedIn(m) + " из " + totalIn(m) + ".</p>" +
    '<div class="big-meter">' + meter(p, D.PATH_POINTS, mv.color) + '<div class="l"><span>' + p + "/" + D.PATH_POINTS + " очков стиля</span><span>" + (p >= D.PATH_POINTS ? "Требование выполнено" : "ещё " + need) + "</span></div></div>" + body + "</div></div>";
  if ($("#psheet").hidden) openSheet("psheet");
  if (confirmStep) { const c = $("[data-confirm]"); if (c) c.focus(); }
}
function doUnlock(m) {
  const r = unlockPath(m); if (!r.ok) { toast(esc(r.err)); openPath(m); return; }
  closeSheet("psheet"); renderWallet(); celebrate(m); achToasts(r.ach); render(curTab);
}
function celebrate(m) {
  const mv = D.MOVE[m]; const pi = pathInfo(m); const el = $("#celebrate");
  el.innerHTML = '<div class="cbox" role="dialog" aria-modal="true" aria-labelledby="cel-t"><div class="seal">' + ICON.check.replace("<svg", '<svg width="34" height="34"') + '</div><p class="eyebrow">Учебный путь открыт</p><h3 id="cel-t">' + esc(mv.name) + "</h3><p>Путь ваш навсегда. Очки стиля сохранены: " + ptsOf(m) + ". Списано " + D.PATH_PRICE + " монет.</p>" +
    '<div class="cta">' + (pi.link ? '<a class="btn" href="' + pi.link + '">Начать обучение ' + ICON.arrow + "</a>" : "") + '<button type="button" class="btn ' + (pi.link ? "ghost" : "") + '" data-cel-close>К открытым путям</button></div></div>';
  el.hidden = false; el.querySelector("[data-cel-close]").focus();
  const pf = $("#page-flash"); pf.classList.remove("active"); void pf.offsetWidth; pf.classList.add("active"); setTimeout(() => pf.classList.remove("active"), 600);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const cf = document.createElement("div"); cf.className = "confetti"; const cols = [mv.color, "#e0a91b", "#09090b", "#2fa36b", "#a855f7", "#3b82f6"];
    for (let i = 0; i < 90; i++) { const s = document.createElement("i"); s.style.left = Math.random() * 100 + "%"; s.style.background = cols[i % cols.length];
      s.style.setProperty("--x", (Math.random() - 0.5) * 240 + "px"); s.style.setProperty("--r", (Math.random() * 900 - 450) + "deg"); s.style.setProperty("--t", 1.8 + Math.random() * 1.6 + "s"); s.style.setProperty("--d", Math.random() * 0.5 + "s"); cf.appendChild(s); }
    document.body.appendChild(cf); setTimeout(() => cf.remove(), 4200);
  }
}
function closeCelebrate() { const el = $("#celebrate"); el.hidden = true; el.innerHTML = ""; if (curTab !== "paths") showTab("paths"); setTimeout(() => { const o = $("#tab-paths .opened"); if (o) o.scrollIntoView({ behavior: "smooth", block: "center" }); }, 250); }

/* ---------- Dev-режим (?dev=1) ---------- */
function initDev() {
  if (!DEV) return; const d = $("#devp"); d.hidden = false;
  d.innerHTML = '<p class="eyebrow">Dev-режим</p><button type="button" class="btn sm" data-dev="coins">+1 000 монет</button><button type="button" class="btn ghost sm" data-dev="shards">+300 осколков</button>' +
    '<select id="dev-mov" aria-label="Направление">' + D.MOVES.map((m) => '<option value="' + m.key + '">' + esc(m.name) + "</option>").join("") + '</select><button type="button" class="btn ghost sm" data-dev="pts">+25 очков стиля</button><button type="button" class="btn ghost sm" data-dev="reset">Сбросить всё</button>';
}

/* ---------- Делегирование кликов ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-open],[data-buy],[data-pack],[data-psheet],[data-buypack],[data-theme],[data-artist],[data-unf],[data-ftoggle],[data-more],[data-set],[data-tab-go],[data-path],[data-unlock],[data-confirm],[data-cancel],[data-cel-close],[data-scroll],[data-movcat],[data-dev],[data-reroll]");
  if (!t) return; const ds = t.dataset;
  if (t.closest(".tile") && !ds.open) return;
  if (ds.buy) { e.preventDefault(); doBuy(ds.id, ds.buy); return; }
  if (ds.open) { e.preventDefault(); if (!$("#psheet").hidden && !t.closest("#kp")) closeSheet("psheet"); openDetail(ds.open); return; }
  if (ds.reroll) { doReroll(ds.reroll); return; }
  if (ds.pack) { closePainting(); openPackSheet(ds.pack); return; }
  if (ds.psheet) { closePainting(); openPackSheet(ds.psheet); return; }
  if (ds.buypack) { startPack(ds.buypack); return; }
  if (ds.theme || ds.artist || ds.movcat) {
    Object.assign(F, { q: "", mov: "", artist: "", epoch: "", rarity: "", theme: "", country: "", price: "", have: "", limit: 24 });
    if (ds.theme) F.theme = ds.theme; if (ds.artist) F.artist = ds.artist; if (ds.movcat) F.mov = ds.movcat;
    closeSheet("psheet"); rendered.paintings = false;
    if (curTab !== "paintings") showTab("paintings"); else renderPaintings();
    setTimeout(() => { const c = $("#s-cat"); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }, 260); return;
  }
  if (ds.unf) { if (ds.unf === "*") Object.assign(F, { q: "", mov: "", artist: "", epoch: "", rarity: "", theme: "", country: "", price: "", have: "" }); else F[ds.unf] = ""; F.limit = 24; rendered.paintings = false; renderPaintings(); return; }
  if (ds.ftoggle !== undefined) { F.open = !F.open; renderCatalog(); return; }
  if (ds.more !== undefined) { F.limit += 24; renderCatalog(); return; }
  if (ds.set) { buyDutch(); return; }
  if (ds.tabGo) { showTab(ds.tabGo); return; }
  if (ds.path) { openPath(ds.path); return; }
  if (ds.unlock) { if (S.coins < D.PATH_PRICE) { toast("Не хватает " + fmt(D.PATH_PRICE - S.coins) + " монет"); return; } openPath(ds.unlock, true); return; }
  if (ds.confirm) { doUnlock(ds.confirm); return; }
  if (ds.cancel) { openPath(ds.cancel); return; }
  if (ds.celClose !== undefined) { closeCelebrate(); return; }
  if (ds.scroll) { const el = $("#" + ds.scroll); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.dev) {
    if (ds.dev === "reset") { if (!confirm("Сбросить монеты, коллекцию, очки и пути?")) return; reset(); location.reload(); return; }
    dev(ds.dev, $("#dev-mov").value); if (ds.dev === "pts") toast("+25 очков · " + esc(D.MOVE[$("#dev-mov").value].short)); rerender();
  }
});
$("#celebrate").addEventListener("click", (e) => { if (e.target.id === "celebrate") closeCelebrate(); });

/* ---------- Старт ---------- */
initInfo(); initTabs(); initDev(); renderWallet(false);
showTab(QS.get("tab") || "paintings", { push: !!QS.get("tab") });
setInterval(tickCountdown, 1000); tickCountdown();
addEventListener("popstate", () => showTab(new URLSearchParams(location.search).get("tab") || "paintings", { push: false }));
exposeDev("__store", { S, D, stats });
window.__ready = true;

// Изменение кошелька с другой вкладки — обновить баланс в шапке
subscribe((s, m) => { if (m && m.remote) renderWallet(false); });
