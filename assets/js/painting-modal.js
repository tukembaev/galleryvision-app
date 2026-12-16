// Универсальная модалка картины «Подробнее» (шаг 8). Разметка и стили — 1:1 из модалки магазина (pages/store, #modal .dsheet),
// вынесены сюда, чтобы любая страница открывала одну и ту же модалку: openPainting(id | данные, опции).
// Внутри добавлены: «Глубокое изучение» (замок, если карточки нет), покупка за монеты / осколки, «Скрафтить»,
// ряд аватарок друзей, у которых есть карточка (мок). Данные картины — из единого каталога (+ тексты Store / World / Profile).
import { BY_ID as CAT, ARTIST, MOVEMENT, imageUrl, resolveId, PAINTINGS, metImg, IMG_W } from "./catalog/index.js";
import { PAINTINGS as WORLD } from "./catalog/data.js";
import { museumPainting, isMuseumId } from "./catalog/museum-lib.js";
import PROFILE_SRC from "./catalog/sources/profile.js";
import { get, commit } from "./core/state.js";
import { spend } from "./core/rewards.js";
import { authorHref, pageHref, bindLinks } from "./core/links.js";
import { RARITY_RULES, coinPrice, shardPrice, stylePoints, CRAFT, normalizeRarity, channels } from "./core/economy.js";
import { aspectOf, FAMILIES } from "./core/aspects.js";

import { BY_ID as STORE_BY, RAR as STORE_RAR } from "../../pages/store/assets/data.js";

// Подписи и цвета редкостей — те же, что в магазине (pages/store/assets/data.js → RAR)
const RAR = STORE_RAR;
const PROF_BY = Object.fromEntries(PROFILE_SRC.map((r) => [r.id, r]));
const WORLD_BY = Object.fromEntries(WORLD.map((p) => [p.id, p]));
const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[«»"„“.,:;!?()\-–—]/g, " ").replace(/\s+/g, " ").trim();
const BY_TITLE = new Map(); for (const p of PAINTINGS) { const k = norm(p.title); if (!BY_TITLE.has(k)) BY_TITLE.set(k, p.id); }
/** id каталога по названию картины (для страниц, где есть только название), иначе null */
export function findPaintingId(title) { const k = norm(title); if (BY_TITLE.has(k)) return BY_TITLE.get(k); if (k.length < 5) return null; for (const [t, id] of BY_TITLE) if (t.startsWith(k + " ") || (t.length > 6 && k.startsWith(t + " "))) return id; return null; }

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k > 1 && k < 5 ? b : k === 1 ? a : c; };
const ptsWord = (n) => plural(n, "очко", "очка", "очков");
const ICON = {
  check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--ok)"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  book: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM8 20a3 3 0 0 1-3-3"/></svg>',
  expand: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
  shrink: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/></svg>',
  craft: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 5v8l-8 5-8-5V8z"/><path d="M12 3v18M4 8l16 8M20 8L4 16"/></svg>',
};
const coin = (n, old) => '<span class="price"><i class="ic-coin" aria-hidden="true"></i>' + (old ? "<s>" + fmt(old) + "</s> " : "") + fmt(n) + '<span class="sr">&nbsp;монет</span></span>';
const shard = (n) => '<span class="price"><i class="ic-shard" aria-hidden="true"></i>' + fmt(n) + '<span class="sr">&nbsp;осколков</span></span>';
const rlab = (r) => { const x = RAR[normalizeRarity(r)] || RAR.common; return '<span class="chip" data-r="' + x.key + '" style="--rc:' + x.css + '" title="Редкость отражает значимость работы"><i class="rdot"></i><span class="rlab">' + x.label + '</span><span class="rrank">' + x.rank + "</span></span>"; };
function aspectsHtml(list) {
  const rows = (list || []).map((row) => {
    if (!Array.isArray(row)) return "";
    const a = aspectOf(row[0]); if (!a) return "";
    const face = RAR[normalizeRarity(row[1])] || RAR.common;
    const fam = FAMILIES[a.family];
    return '<span class="chip asp' + (row[2] ? " main" : "") + '" data-r="' + face.key + '" style="--rc:' + face.css + ";--ac:" + (fam ? fam.css : "currentColor") + '" title="' + esc(a.desc) + '">' + a.glyph + '<span class="rlab">' + a.label + '</span><span class="rrank">' + face.rank + "</span></span>";
  }).filter(Boolean);
  return rows.length ? '<div class="pm-as"><p class="eyebrow">Аспекты</p><div class="pm-as-row">' + rows.join("") + "</div></div>" : "";
}

/* ---------- друзья (мок): у кого есть эта карточка ---------- */
const FRIENDS = [["Анна К.", "#a0522d"], ["Тимур Б.", "#2f5fa8"], ["Айгерим Н.", "#7c5cd6"], ["Марат С.", "#2fa36b"], ["Даниил Р.", "#c2412d"], ["Лея М.", "#d38fa0"], ["Олег В.", "#8c7b5a"], ["Мария Л.", "#b8861a"]];
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
export function friendsWith(id) { const h = hash(id), n = h % 5; const out = []; for (let k = 0; k < FRIENDS.length && out.length < n; k++) if ((h >> (k + 3)) & 1) out.push(FRIENDS[k]); return out; }

/* ---------- данные картины ---------- */
const epochOf = (y) => { const n = parseInt(String(y).match(/\d{3,4}/) || 0, 10) || 0; return !n ? "" : n < 1400 ? "Средние века" : n < 1600 ? "Ренессанс" : n < 1800 ? "XVII–XVIII века" : n < 1900 ? "XIX век" : "XX век"; };
/** Собрать всё, что известно о картине: id каталога или объект { title, artistName, year, museum, img, ... } */
export function paintingInfo(ref) {
  let raw = typeof ref === "object" && ref ? ref : null;
  // музейная картина из манифеста (id met-…): данных каталога нет — показываем метаданные музея и его изображение
  const mid = raw ? (isMuseumId(raw.id) ? raw.id : null) : (isMuseumId(ref) ? ref : null);
  const mp = mid ? museumPainting(mid) : null;
  if (mp) raw = { ...(raw || {}), id: mp.id, museumId: true, title: mp.title, artistName: mp.artistName, year: mp.year, museum: mp.museum, movement: mp.movement, text: (raw && raw.text) || mp.desc, img: (raw && raw.img) || mp.img, rarity: mp.rarity, aspects: mp.aspects || [] };
  const id = raw ? (raw.demo ? null : raw.id && CAT.has(raw.id) ? raw.id : findPaintingId(raw.title)) : resolveId(ref) || (CAT.has(ref) ? ref : null);
  const p = id ? CAT.get(id) : null, s = id ? STORE_BY[id] : null, pr = id ? PROF_BY[id] : null, wd = id ? WORLD_BY[id] : null;
  const cat = mp || (id ? museumPainting(id) : null);
  const a = p ? ARTIST[p.artist] : null, mvKey = p ? p.movement : raw && raw.movement || null, mv = mvKey ? MOVEMENT[mvKey] : null;
  const rarity = normalizeRarity((cat && cat.rarity) || (s && s.rarity) || (pr && pr.rarity) || (raw && raw.rarity) || "common");
  const aspects = (cat && cat.aspects) || (s && s.aspects) || [];
  const title = (p && p.title) || (raw && raw.title) || "Картина";
  return {
    id, known: !!p, title, rarity, aspects,
    artist: (p && p.artistName) || (raw && raw.artistName) || (pr && pr.artist) || "Неизвестный автор",
    life: (a && a.life) || (pr && pr.life) || "", artistId: p ? p.artist : null, year: (p && p.year) || (raw && raw.year) || "",
    museum: (p && p.museum) || (raw && raw.museum) || (pr && pr.museum) || "—",
    country: (s && s.country) || (a && a.country) || "—", mov: mv ? mv.name : (raw && raw.movementName) || "—", movKey: mvKey,
    epoch: (s && s.epoch) || epochOf((p && p.year) || (raw && raw.year)), storeMov: s ? s.mov : null, avail: s ? s.avail : null,
    story: (s && (s.story || s.text)) || (pr && pr.text) || (wd && wd.desc) || (raw && raw.text) || "",
    why: (s && s.why) || "", fact: (s && s.fact) || "",
    img: (raw && raw.img) || (id && imageUrl(id)) || (pr && pr.img) || "", real: !!(id && imageUrl(id)) || !!(s && s.real) || !!(raw && raw.museumId),
    deep: p && p.src && p.src.deep ? p.src.deep : null,
  };
}

/* ---------- стандартные действия (страницы без своей логики покупок) ---------- */
function own(id) { const o = id && get().owned ? get().owned[id] : null; return o && o.n > 0 ? o : null; }
function addOwned(info, how) {
  const s = get(); s.owned = s.owned || {};
  s.owned[info.id] = { n: 1, vis: "private", t: Date.now() };
  if (s.store && s.store.pts && info.storeMov) s.store.pts[info.storeMov] = (s.store.pts[info.storeMov] || 0) + stylePoints(info.rarity);
  if (s.profile && Array.isArray(s.profile.pulls) && how === "craft") s.profile.pulls.unshift({ id: info.id, t: Date.now(), src: "Крафт", dup: 0 });
}
function defaultBuy(info, cur) {
  const price = cur === "coins" ? coinPrice(info.rarity) : shardPrice(info.rarity);
  if (price == null) return toast(cur === "coins" ? "Эту редкость нельзя купить за монеты" : "Эту редкость нельзя купить за осколки");
  if (!spend(cur === "coins" ? { coins: price } : { shards: price }, "«" + info.title + "»", { save: false })) {
    const have = cur === "coins" ? get().coins || 0 : get().shards || 0;
    return toast("Не хватает " + fmt(price - have) + (cur === "coins" ? " монет" : " осколков"));
  }
  addOwned(info, "buy"); commit();
  toast(ICON.check + " «" + esc(info.title) + "» в коллекции · +" + stylePoints(info.rarity) + " " + ptsWord(stylePoints(info.rarity)) + " стиля");
  return true;
}
function defaultCraft(info) {
  const cost = CRAFT[info.rarity];
  if (cost == null || !channels(info.rarity).craft) return toast("Эту редкость нельзя скрафтить");
  if (!spend({ shards: cost }, "Крафт «" + info.title + "»", { save: false })) return toast("Не хватает " + fmt(cost - (get().shards || 0)) + " осколков для крафта");
  addOwned(info, "craft"); commit(); toast(ICON.check + " Скрафчено: «" + esc(info.title) + "»");
  return true;
}

/* ---------- тост: контейнер страницы #toasts или свой ---------- */
export function toast(html, ms = 2800) {
  let box = document.getElementById("toasts");
  if (!box) { box = document.getElementById("pm-toasts") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "pm-toasts", className: "pm-toasts" })); }
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html; box.append(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, ms);
  return false;
}

/* ---------- разметка модалки ---------- */
let root = null, cur = null, lastFocus = null, full = false, szT = 0;
const NARROW = matchMedia("(max-width: 48rem)");
// ширина левой колонки подстраивается под пропорции картины (portrait — уже, landscape — шире), чтобы не было пустоты
function fitStage() {
  const im = root && root.querySelector("img#pm-img"), sh = root && root.querySelector(".pmod-sheet");
  if (!im || !sh || !im.naturalWidth) return;
  const r = im.naturalWidth / im.naturalHeight;
  sh.style.setProperty("--r", r.toFixed(4));
  if (NARROW.matches || root.hidden) { if (!root.hidden) sh.style.removeProperty("--st"); return; }
  const W = sh.clientWidth, H = sh.clientHeight; if (!W || !H) return;
  const pad = 56, pct = Math.max(38, Math.min(56, ((H - pad) * r + pad) / W * 100));
  sh.classList.add("pm-sz"); sh.style.setProperty("--st", pct.toFixed(1) + "%");
  clearTimeout(szT); szT = setTimeout(() => sh.classList.remove("pm-sz"), 60);
}
// «развернуть картину»: правая колонка исчезает, левая плавно занимает всё окно; рамка окна — цвета редкости
function setFull(v, focusBtn) {
  if (!root || !cur || full === v) return; full = v;
  const sh = root.querySelector(".pmod-sheet"), b = root.querySelector("[data-pm-full]"), info = root.querySelector(".pm-info");
  sh.classList.toggle("is-full", v);
  if (info) info.toggleAttribute("inert", v);
  if (b) { b.setAttribute("aria-pressed", String(v)); b.setAttribute("aria-label", v ? "Свернуть картину" : "Развернуть картину на всё окно"); b.innerHTML = (v ? ICON.shrink : ICON.expand) + "<span>" + (v ? "Свернуть" : "Во всё окно") + "</span>"; if (focusBtn) b.focus({ preventScroll: true }); }
  if (v) { // в развёрнутом виде подгружаем версию покрупнее (тот же прокси wsrv); при сбое остаётся 960 px
    const im = root.querySelector("img#pm-img"), raw = cur.o.img || cur.info.img;
    if (im && raw && !im.dataset.big) { const big = metImg(raw, 1600); if (big && big !== im.src && /^https?:/.test(big)) { const pre = new Image(); pre.onload = () => { const now = root && root.querySelector("img#pm-img"); if (now === im && full) { im.dataset.big = "1"; im.src = big; } }; pre.src = big; } }
  }
}
function ensure() {
  if (root) return root;
  root = document.createElement("div"); root.className = "pmod"; root.id = "hg-pmodal"; root.hidden = true;
  root.innerHTML = '<div class="pmod-scrim" data-pm-close></div><article class="pmod-sheet dsheet" role="dialog" aria-modal="true" aria-labelledby="pm-title"><button class="pmod-x" type="button" data-pm-close aria-label="Закрыть">×</button><div class="pmod-body"></div></article>';
  document.body.appendChild(root);
  bindLinks(toast, root);
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !root.hidden) { e.stopPropagation(); if (full) setFull(false, true); else closePainting(); } }, true);
  addEventListener("resize", () => { if (!root.hidden) fitStage(); }, { passive: true });
  return root;
}
function render() {
  const { info, o } = cur; const owned = own(info.id), mvName = info.mov;
  const price = o.price || { coins: coinPrice(info.rarity) }, sh = o.shardPrice != null ? o.shardPrice : shardPrice(info.rarity), craft = CRAFT[info.rarity], pts = stylePoints(info.rarity);
  const avail = o.avail || info.avail || "store", s = get();
  const ptsLine = owned ? "Уже получены" : "+" + pts + " " + ptsWord(pts) + (mvName !== "—" ? " · " + mvName : "");
  const fr = friendsWith(info.id || info.title);
  const deepHref = "../deep/index.html?art=" + encodeURIComponent(info.deep || info.id || "");
  // Глава «Глубокого изучения» есть только у части картин (catalog src.deep): у остальных купленных — «скоро»
  const deepBtn = owned && info.known && info.deep
    ? '<a class="btn ghost" href="' + deepHref + '">' + ICON.book + "Глубокое изучение</a>"
    : owned && info.known
      ? '<button type="button" class="btn ghost" disabled title="Глава об этой картине появится позже">' + ICON.book + "Глубокое изучение · скоро</button>"
      : '<button type="button" class="btn ghost" disabled title="' + (info.known ? "Откроется, когда карточка будет в коллекции" : "Этой картины пока нет среди карточек") + '">' + ICON.lock + "Глубокое изучение</button>";
  let act = "";
  const dupN = RARITY_RULES[info.rarity] && RARITY_RULES[info.rarity].dup;
  const artQ = "art=" + encodeURIComponent(info.id || "");
  if (owned && info.rarity === "divine") act = '<div class="owned-box">' + ICON.check + "<span><b>Получена в Мастерской</b> · экземпляров: " + owned.n + "</span></div>" + deepBtn +
    '<a class="btn ghost" href="' + pageHref("workshop") + '?tab=chests">Сундуки Откровения</a>' +
    '<p class="note">Божественные картины не перегоняются и не выпадают повторно из Сундуков Откровения.</p>';
  else if (owned) act = '<div class="owned-box">' + ICON.check + "<span><b>В вашей коллекции</b> · экземпляров: " + owned.n + "</span></div>" + deepBtn +
    '<a class="btn ghost" href="' + pageHref("workshop") + "?tab=distill&" + artQ + '">Растворить</a>' +
    '<a class="btn ghost" href="' + pageHref("workshop") + "?tab=transmute&" + artQ + '">В трансмутацию</a>' +
    '<p class="note">' + (dupN == null ? "Повтор этой редкости не даёт осколков." : "Если картина выпадет снова, повтор автоматически превратится в " + dupN + " осколков.") + "</p>";
  else if (!info.known) act = deepBtn + '<p class="note">Этой работы пока нет среди карточек Heart Gallery — купить или скрафтить её нельзя.</p>';
  else if (avail === "chest" || info.rarity === "divine") act = deepBtn + '<p class="note">Только Сундуки Откровения</p><a class="btn ghost" href="' + pageHref("workshop") + '?tab=chests">Сундуки Откровения</a>';
  else {
    const lackC = (price.coins || 0) - (s.coins || 0), lackS = (sh || 0) - (s.shards || 0), lackK = (craft || 0) - (s.shards || 0);
    if (avail === "store" && price.coins != null) act += '<button type="button" class="btn" data-pm-buy="coins"' + (lackC > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lackC) + ' монет"' : "") + ">Купить за " + coin(price.coins, price.old) + "</button>";
    if (avail !== "soon" && sh != null) act += '<button type="button" class="btn ghost" data-pm-buy="shards"' + (lackS > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lackS) + ' осколков"' : "") + ">За " + shard(sh) + "</button>";
    if (craft != null && channels(info.rarity).craft) act += '<button type="button" class="btn ghost" data-pm-craft' + (lackK > 0 ? ' aria-disabled="true" title="Не хватает ' + fmt(lackK) + ' осколков"' : "") + ">" + ICON.craft + "Скрафтить · " + shard(craft) + "</button>";
    act += deepBtn;
    if (avail === "soon") act += '<p class="note">Пока недоступна в магазине — работа вернётся в одной из ближайших ротаций. Скрафтить можно уже сейчас.</p>';
    if (avail === "pack" && o.packs && o.packs.length) act += '<p class="note">За монеты — только в паках:</p>' + o.packs.slice(0, 3).map((p) => '<button type="button" class="btn ghost sm" data-pm-pack="' + esc(p.id) + '">Пак «' + esc(p.name) + "»</button>").join("");
    act += '<p class="note">' + (price.label ? esc(price.label) + ". " : "") + "Новая картина даст +" + pts + " " + ptsWord(pts) + " стиля" + (mvName !== "—" ? " в направление «" + esc(mvName) + "»." : ".") + "</p>";
  }
  const rows = [["Художник", (info.artistId ? '<a class="pm-alink" href="' + authorHref(info.artistId) + '">' + esc(info.artist) + "</a>" : esc(info.artist)) + (info.life ? ' <span class="muted">(' + esc(info.life) + ")</span>" : "")], ["Год", esc(info.year || "—")], ["Где хранится", esc(info.museum)], ["Направление", esc(mvName)], ["Страна", esc(info.country)], ["Редкость", rlab(info.rarity)], ["Очки стиля", ptsLine]];
  const txt = [["Короткая история", info.story], ["Почему знаменита", info.why], ["Интересный факт", info.fact]].filter((t) => t[1]);
  const img0 = o.img || info.img;
  const img = img0 ? metImg(img0, IMG_W.large) : img0; // модалка: wsrv.nl, 960 px
  const rc = (RAR[info.rarity] || RAR.common).color || "#8a7a66";
  const sheet = root.querySelector(".pmod-sheet");
  sheet.style.setProperty("--rc", rc); sheet.dataset.rarity = info.rarity; sheet.classList.toggle("is-full", full);
  root.querySelector(".pmod-body").innerHTML = '<div class="pm-stage">' + (img ? '<img class="pm-amb" src="' + esc(img) + '" alt="" aria-hidden="true" decoding="async">' : "") +
    '<div class="pm-frame"><div class="pm-pic">' + (img ? '<img id="pm-img" src="' + esc(img) + '" alt="' + esc(info.title) + '" decoding="async">' : '<div class="pm-noimg" id="pm-img-box"><span>' + esc(info.title) + "</span></div>") + "</div></div>" +
    (info.real || !img ? "" : '<p class="pm-gen">Иллюстрация-заглушка: оригинал защищён авторским правом</p>') +
    '<button type="button" class="pm-tog" data-pm-full aria-pressed="' + full + '" aria-label="' + (full ? "Свернуть картину" : "Развернуть картину на всё окно") + '">' + (full ? ICON.shrink : ICON.expand) + "<span>" + (full ? "Свернуть" : "Во всё окно") + "</span></button></div>" +
    '<div class="pm-info"' + (full ? " inert" : "") + '><p class="eyebrow">' + esc(mvName) + (info.epoch ? " · " + esc(info.epoch) : "") + '</p><h2 id="pm-title">' + esc(info.title) + "</h2><dl>" +
    rows.map(([a, b]) => "<div><dt>" + a + "</dt><dd>" + b + "</dd></div>").join("") + "</dl>" + aspectsHtml(info.aspects) +
    '<div class="pm-friends"><span class="pm-fl">' + (fr.length ? "Есть у друзей" : "У друзей пока нет") + '</span><span class="pm-avas">' + fr.map(([n, c]) => '<span class="pm-ava" style="--c:' + c + '" title="' + esc(n) + '">' + esc(n.charAt(0)) + "</span>").join("") + "</span></div>" +
    (txt.length ? '<div class="dtx">' + txt.map(([h, t]) => "<div><h5>" + h + "</h5><p>" + esc(t) + "</p></div>").join("") + "</div>" : "") +
    '<div class="dact">' + act + "</div></div>";
  // внешняя музейная картинка не загрузилась (офлайн) — показываем запасное изображение страницы или подпись вместо битой картинки
  { const im = root.querySelector("img#pm-img"), amb = root.querySelector(".pm-amb");
    if (im) {
      im.onerror = () => { im.onerror = null; const fb = o.fallbackImg; if (fb && im.src !== fb) { im.src = fb; if (amb) amb.src = fb; } else { const d = document.createElement("div"); d.className = "pm-noimg"; d.innerHTML = "<span>" + esc(info.title) + "</span>"; im.replaceWith(d); if (amb) amb.remove(); } };
      im.onload = () => { fitStage(); if (amb && amb.src !== im.currentSrc && !im.dataset.big) amb.src = im.currentSrc; };
      if (im.complete && im.naturalWidth) fitStage();
    }
    if (amb) amb.onerror = () => amb.remove(); }
  if (o.still) Promise.resolve(o.still).then((src) => { const im = root.querySelector("#pm-img"); if (im && src && cur && cur.info.title === info.title) im.src = src; }).catch(() => {});
}
function onClick(e) {
  if (e.target.closest("[data-pm-close]")) return closePainting();
  if (e.target.closest("[data-pm-full]") || e.target.closest("img#pm-img")) { if (cur) setFull(!full, !!e.target.closest("[data-pm-full]")); return; }
  if (!cur) return; const { info, o } = cur;
  const b = e.target.closest("[data-pm-buy]"); if (b) { const r = o.onBuy ? o.onBuy(info.id, b.dataset.pmBuy) : defaultBuy(info, b.dataset.pmBuy); if (r !== false && root && !root.hidden) render(); if (o.onChange) o.onChange(info.id); return; }
  if (e.target.closest("[data-pm-craft]")) { const r = o.onCraft ? o.onCraft(info.id) : defaultCraft(info); if (r !== false && root && !root.hidden) render(); if (o.onChange) o.onChange(info.id); return; }
  const p = e.target.closest("[data-pm-pack]"); if (p && o.onPack) { closePainting(); o.onPack(p.dataset.pmPack); }
}
/**
 * Открыть модалку картины. ref — id каталога (или старый id) либо объект { title, artistName, year, museum, img }.
 * o: { img, still (Promise<url>), price {coins, old, label}, shardPrice, avail: store|pack|soon, packs, onBuy(id, cur), onCraft(id), onPack(id), onChange(id), onClose() }
 * Объект без id каталога ({ demo: true, ... }) показывается без покупки и крафта.
 */
export function openPainting(ref, o = {}) {
  ensure(); if (cur && cur.o.onClose && cur.o !== o) cur.o.onClose(); const info = paintingInfo(ref); cur = { info, o, ref }; full = false;
  render();
  if (root.hidden) { lastFocus = document.activeElement; root.hidden = false; document.body.style.overflow = "hidden"; const inf = root.querySelector(".pm-info"); if (inf) inf.scrollTop = 0; root.querySelector(".pmod-x").focus({ preventScroll: true }); }
  fitStage();
  return info;
}
/** Перерисовать открытую модалку (после покупки на странице) */
export function refreshPainting() { if (root && !root.hidden && cur) render(); }
export function closePainting() { if (!root || root.hidden) return; const done = cur && cur.o.onClose; root.hidden = true; cur = null; full = false; root.querySelector(".pmod-sheet").classList.remove("is-full"); if (done) done(); document.body.style.overflow = ""; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
export const isPaintingOpen = () => !!root && !root.hidden;
