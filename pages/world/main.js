import { PAINTINGS as WORLD_PAINTINGS, ARTISTS, STYLES, GENRES } from "../../assets/js/catalog/data.js";
// Только настоящие работы Метрополитен-музея (catalog/data.js строится из museum.js)
const PAINTINGS = WORLD_PAINTINGS;
import { attachHoverCard } from "../../assets/js/hover-card.js";
import { RAR } from "../store/assets/data.js";
import { rankIndex } from "../../assets/js/core/economy.js";
import { placeholder } from "../../assets/js/placeholder.js";
import { resolveId, imageUrl, IMG_FAILED, IMG_W } from "../../assets/js/catalog/index.js";
import { openPainting } from "../../assets/js/painting-modal.js";
import { get, update } from "../../assets/js/core/state.js";
import { bindHeader } from "../../assets/js/core/header.js";
import { bindLinks } from "../../assets/js/core/links.js";

/* ============ утилиты ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => n.toLocaleString("ru-RU");
const norm = (s) => String(s).toLowerCase().replace(/ё/g, "е");
const app = $("#app"), layer = $("#layer");
const BY_ID = new Map(PAINTINGS.map((p) => [p.id, p]));
const STYLE_NAME = Object.fromEntries(STYLES);
const GENRE = Object.fromEntries(GENRES.map(([s, n, d]) => [s, { name: n, desc: d }]));
const TOTAL = PAINTINGS.length;
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
const cnt = (n) => fmt(n) + " " + plural(n, "картина", "картины", "картин");
const deathYear = (p) => { const m = (p.life.match(/\d{4}/g) || []); return +m[m.length - 1] || 2000; };
const isPD = (p) => deathYear(p) < 1956; // 70 лет после смерти автора
const sizeTxt = (p) => (p.size ? p.size + " см" : "размер не указан");
const techShort = (p) => p.technique.split(",")[0];

/* ============ иконки ============ */
const I = {
  arrow: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  chev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg>',
  chevL: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 6-6 6 6 6"/></svg>',
  back: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  lens: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  heart: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>',
  trend: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 17 6-6 4 4 8-8M15 7h6v6"/></svg>',
  ext: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  dl: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
};

/* ============ «вход» и лайки (мок, localStorage) ============ */
// Лайки — поле likes единого состояния (id каталога вместе с лайками профиля), время лайка — likesAt
function loadLikes() { const st = get(); return st.likes.filter((id) => BY_ID.has(id)).map((id) => ({ id, t: st.likesAt[id] || 0 })); }
function saveLikes() { update((st) => { st.likes = st.likes.filter((id) => !BY_ID.has(id)).concat(likes.map((l) => l.id)); for (const l of likes) st.likesAt[l.id] = l.t; }); }
let likes = loadLikes();
const isLiked = (id) => likes.some((l) => l.id === id);
const likeCount = (p) => p.likes + (isLiked(p.id) ? 1 : 0);
const likedList = () => [...likes].sort((a, b) => b.t - a.t).map((l) => BY_ID.get(l.id)).filter(Boolean);
function toggleLike(id) {
  likes = isLiked(id) ? likes.filter((l) => l.id !== id) : [...likes, { id, t: Date.now() }];
  saveLikes();
  const p = BY_ID.get(id);
  $$('[data-like="' + id + '"]').forEach((b) => { b.classList.toggle("on", isLiked(id)); b.querySelector(".n").textContent = fmt(likeCount(p));
    b.setAttribute("aria-pressed", isLiked(id)); b.classList.remove("pop"); void b.offsetWidth; if (isLiked(id)) b.classList.add("pop"); });
}

/* ============ данные полок ============ */
const byLikes = (a, b) => likeCount(b) - likeCount(a);
const byRecent = (a, b) => (a.added < b.added ? 1 : a.added > b.added ? -1 : 0);
const SPECIAL = {
  popular: { name: "Популярное", desc: "Сердца, поставленные здесь, плюс оценки каждой картины в музейных подборках.", list: () => [...PAINTINGS].sort(byLikes) },
  liked: { name: "Понравилось вам", desc: "Картины, которым вы поставили сердце, — сначала последние.", list: likedList },
  starters: { name: "Хорошо для начала", desc: "Небольшие работы из публичных музеев, с описанием и известным размером, — с них легко начать знакомство.", list: () => PAINTINGS.filter(starter).sort(byLikes) },
  legendary: { name: "Легендарные", desc: "Самые редкие картины каталога — золотая рамка в магазине и в коллекции.", list: () => PAINTINGS.filter((p) => p.rarity === "legendary").sort(byLikes) },
  recent: { name: "Недавно добавленные", desc: "Свежие поступления в Галерею мира.", list: () => [...PAINTINGS].sort(byRecent) },
};
function starter(p) { const m = /^([\d,]+)\s*×\s*([\d,]+)$/.exec(p.size); if (!m) return false; const a = parseFloat(m[1].replace(",", ".")) * parseFloat(m[2].replace(",", "."));
  return a < 100 * 100 && !/Частное|Разные/.test(p.museum); }
function similar(p, pool = PAINTINGS) {
  return pool.filter((q) => q.id !== p.id).map((q) => ({ q, s: q.genres.filter((g) => p.genres.includes(g)).length * 2 + (q.style === p.style ? 2 : 0) + (q.artist === p.artist ? 1.5 : 0) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s || byLikes(a.q, b.q)).map((x) => x.q);
}
const STYLE_DESC = {
  renaissance: "Возрождение античных идеалов: перспектива, анатомия и гармония (XIV–XVI вв.).", baroque: "Драма, контраст света и тени, движение (XVII в.).",
  rococo: "Лёгкость, пастельные тона и галантные сцены (XVIII в.).", classicism: "Строгость, ясность и античные образцы (конец XVIII — начало XIX в.).",
  romanticism: "Чувство, стихия и величие природы (конец XVIII — XIX в.).", realism: "Жизнь как она есть — без прикрас (XIX в.).",
  impressionism: "Мгновенные впечатления, свет и воздух, письмо на пленэре (1860–1880-е).", postimpressionism: "Цвет и форма как выражение чувства и структуры (1880–1900-е).",
  symbolism: "Сны, мифы и тайные смыслы (конец XIX в.).", modern: "Модерн и ар-нуво: орнамент, золото и плавные линии (1890–1910-е).",
  expressionism: "Внутренние переживания через искажённые формы и резкий цвет (XX в.).", cubism: "Предмет, разложенный на грани и показанный с разных сторон (1907–1920-е).",
  abstractionism: "Цвет, линия и форма без изображения предметов (XX в.).", surrealism: "Логика сновидений и подсознания (1920–1960-е).",
  popart: "Образы массовой культуры, рекламы и комиксов (1950–1960-е).", ukiyoe: "Японская гравюра «картины плывущего мира» (XVII–XIX вв.).",
};
function shelfInfo(slug) {
  if (SPECIAL[slug]) return { kind: "special", ...SPECIAL[slug], list: SPECIAL[slug].list() };
  if (GENRE[slug]) return { kind: "genre", name: GENRE[slug].name, desc: GENRE[slug].desc, list: PAINTINGS.filter((p) => p.genres.includes(slug)).sort(byLikes) };
  if (STYLE_NAME[slug]) return { kind: "style", name: STYLE_NAME[slug], desc: STYLE_DESC[slug], list: PAINTINGS.filter((p) => p.style === slug).sort(byLikes) };
  if (slug === "because") { const l = likedList()[0]; return { kind: "special", name: l ? "Потому что вам понравилось «" + l.title + "»" : "Похожие", desc: "Картины рядом с той, которой вы последней поставили сердце.", list: l ? similar(l) : [] }; }
  return null;
}
const RAIL = [["liked", "Понравилось вам", true], ...GENRES.map(([s, n]) => [s, n]), ...STYLES.map(([s, n]) => [s, n])];

/* ============ поиск: «по смыслу» + «по словам» ============ */
const SYN = [
  [/^(груст|печал|тоск|депрес|мрач|тяж|одино|смерт|страх|трев|темн|слез|горе|отчая|меланх|sad|dark)/, { g: ["depressive"] }],
  [/^(весел|радос|счаст|праздн|солн|ярк|танц|улыб|смех|летн|позитив|happy|joy)/, { g: ["cheerful"] }],
  [/^(пейзаж|природ|лес|пол[еяи]|гор[аыу]?$|небо|облак|дерев|рек|озер|осен|весн|landscape)/, { g: ["landscape"] }],
  [/^(портрет|лиц|девушк|женщ|мужчин|человек|автопортрет|дам[аы]|красав|portrait)/, { g: ["portrait"] }],
  [/^(натюрморт|цвет[ыо]|цветок|букет|фрукт|ваз|яблок|подсолн|still)/, { g: ["stilllife"] }],
  [/^(мор|волн|шторм|корабл|океан|берег|парус|вод[аы]|бур[яи]|sea|wave)/, { g: ["marine"] }],
  [/^(миф|бог|богин|сказ|легенд|герой|венер|демон|богатыр|myth)/, { g: ["myth"] }],
  [/^(город|улиц|кафе|мост|дом|париж|бар|city)/, { g: ["city"] }],
  [/^(религ|библ|христ|мадон|свят|ангел|церк|молитв)/, { g: ["religious"] }],
  [/^(ноч|звезд|лун|темнот|вечер|фонар|night|star)/, { g: ["night"] }],
  [/^(зим|снег|лед|мороз|холод|winter|snow)/, { g: ["winter"] }],
  [/^(живот|лошад|кон[ья]|кот|собак|тигр|лев|птиц|медвед|слон|рыб|заяц|олен|animal)/, { g: ["animals"] }],
  [/^(абстра|геометр|квадрат|форм|линии|abstract)/, { g: ["abstract"], s: ["abstractionism"] }],
  [/^(истор|войн|битв|сражен|револю|казн|царь|импера|наполеон|history|war)/, { g: ["history"] }],
  [/^(импресс|импрес|эмпрес|эмприс|impress)/, { s: ["impressionism"] }], [/^(постимп)/, { s: ["postimpressionism"] }],
  [/^(барок|борок|baroq)/, { s: ["baroque"] }], [/^(ренес|возрожд|renais)/, { s: ["renaissance"] }], [/^(рокок)/, { s: ["rococo"] }],
  [/^(классиц)/, { s: ["classicism"] }], [/^(романт)/, { s: ["romanticism"] }], [/^(реализ|передвиж)/, { s: ["realism"] }],
  [/^(символ)/, { s: ["symbolism"] }], [/^(модерн|ар-нуво|золот)/, { s: ["modern"] }], [/^(экспресс)/, { s: ["expressionism"] }],
  [/^(кубиз|куб)/, { s: ["cubism"] }], [/^(сюрр|сон|снов|surreal)/, { s: ["surrealism"] }], [/^(поп|комикс|реклам)/, { s: ["popart"] }],
  [/^(укие|япон|гравюр|ксилог|фудзи)/, { s: ["ukiyoe"] }], [/^(русск|россий)/, { r: true }],
];
const RU_MUSEUMS = /Третьяков|Русский музей|Эрмитаж|ГМИИ/;
function tokens(q) { return norm(q).split(/[^a-zа-я0-9-]+/i).filter((t) => t.length > 1); }
function hay(p) { return p._h || (p._h = norm([p.title, p.artistName, p.desc, p.museum, p.city, p.technique, p.year].join(" "))); }
function meaningScore(p, toks) {
  let s = 0;
  for (const t of toks) {
    for (const [re, tg] of SYN) if (re.test(t)) {
      if (tg.g) for (const g of tg.g) if (p.genres.includes(g)) s += p.genres[0] === g ? 3 : 2;
      if (tg.s) for (const st of tg.s) if (p.style === st) s += 3;
      if (tg.r && RU_MUSEUMS.test(p.museum)) s += 2;
    }
    if (t.length >= 3 && norm(p.artistName).split(/\s+/).some((w) => w.startsWith(t))) s += 4;
  }
  return s;
}
const stem = (t) => (t.length > 4 ? t.slice(0, t.length - 2) : t);
const wordHits = (p, q) => { const n = norm(q).trim(); if (!n) return 0; if (hay(p).includes(n)) return 99; return tokens(q).filter((t) => t.length >= 3 && hay(p).includes(stem(t))).length; };
const wordMatch = (p, q) => wordHits(p, q) > 0;
function search(q, mode = "meaning") {
  const toks = tokens(q); if (!toks.length) return { meaning: [], words: [], allWords: [], all: [] };
  const scored = PAINTINGS.map((p) => ({ p, s: meaningScore(p, toks), w: wordHits(p, q) }));
  const meaning = scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s || (b.w - a.w) || byLikes(a.p, b.p));
  const max = meaning[0]?.s || 1; meaning.forEach((x) => (x.rel = Math.max(1, Math.round((x.s / max) * 6))));
  const allWords = scored.filter((x) => x.w > 0).sort((a, b) => b.w - a.w || byLikes(a.p, b.p));
  if (mode === "liked") meaning.sort((a, b) => byLikes(a.p, b.p));
  const top = meaning.slice(0, 6); const ids = new Set(top.map((x) => x.p.id));
  const words = allWords.filter((x) => !ids.has(x.p.id)).slice(0, 6);
  const all = [...new Map([...allWords, ...meaning].map((x) => [x.p.id, x.p])).values()];
  return { meaning: top, words, allWords, all };
}
const TRENDING = ["звёздная ночь", "грустные картины", "море и шторм", "Ван Гог", "зимний пейзаж", "портрет девушки", "импрессионизм", "натюрморт с цветами"];

/* ============ ленивые изображения ============ */
const io = new IntersectionObserver((ents) => { for (const e of ents) if (e.isIntersecting) { const img = e.target; io.unobserve(img); loadImg(img); } }, { rootMargin: "300px 400px" });
function loadImg(img) { const p = BY_ID.get(img.dataset.pid); const px = +img.dataset.px || 300;
  // музейная ссылка не открылась (офлайн / сервер недоступен) — нейтральная заглушка с названием
  img.onerror = () => { img.onerror = null; if (p) IMG_FAILED.add(p.id); img.src = placeholder(p ? p.title : "", px, Math.round(px * 1.25)); };
  img.src = (p && imageUrl(p.id, +img.dataset.w || undefined)) || placeholder(p ? p.title : "", px, Math.round(px * 1.25)); img.decoding = "async"; img.classList.remove("loading"); }
function hydrate(root = document) { $$("img[data-pid]:not([src])", root).forEach((img) => io.observe(img)); }

/* ============ шаблоны ============ */
const heartBtn = (p, extra = "") => '<button type="button" class="heart ' + extra + (isLiked(p.id) ? " on" : "") + '" data-like="' + p.id + '" aria-pressed="' + isLiked(p.id) + '" title="' + (isLiked(p.id) ? "Убрать из понравившегося" : "Поставить сердце") + '">' + I.heart + '<span class="n">' + fmt(likeCount(p)) + "</span></button>";
const href = (params) => { const u = new URLSearchParams(params).toString(); return "index.html" + (u ? "?" + u : ""); };
const pHref = (p) => href({ p: p.id });
function card(p, { status = true, cls = "card" } = {}) {
  return '<article role="listitem" class="' + cls + (p.rarity === "legendary" ? " leg" : "") + '"><a class="hit" href="' + pHref(p) + '" data-pp="' + p.id + '" aria-label="Открыть «' + esc(p.title) + '»"></a>' +
    '<div class="stage"><img class="loading" data-pid="' + p.id + '" alt="" draggable="false">' + (p.rarity === "legendary" ? '<span class="leg-b">Легендарная</span>' : "") + "</div>" +
    '<div class="c-body"><div class="c-title" title="' + esc(p.title) + '">' + esc(p.title) + '</div><div class="c-by">' + esc(p.artistName) + "</div>" +
    (status ? '<div class="c-status" title="Атрибуция подтверждена · ' + esc(p.museum) + '">' + I.check + "<span>Атрибуция ✓ · " + esc(p.museum) + "</span></div>" : "") +
    '<div class="c-foot"><span class="c-meta" title="' + esc(p.technique) + '">' + (p.size ? esc(p.size) + " см" : esc(p.year)) + "</span>" + heartBtn(p) + "</div></div></article>";
}
function bcard(p) {
  const extra = p.genres.length - 2;
  return '<article class="bcard"><a class="hit" style="position:absolute;inset:0;z-index:0" href="' + pHref(p) + '" data-pp="' + p.id + '" aria-label="Открыть «' + esc(p.title) + '»"></a>' +
    '<div class="stage"><img class="loading" data-pid="' + p.id + '" data-px="420" alt="" draggable="false"></div>' +
    '<div class="c-body"><div class="c-title">' + esc(p.title) + '</div><div class="c-by">' + esc(p.artistName) + '<span class="c-date">' + esc(p.year) + "</span></div>" +
    '<div class="c-desc">' + esc(p.desc) + '</div><div class="c-imp">Добавлено ' + new Date(p.added).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) + " · " + esc(p.museum) + "</div>" +
    '<div class="c-status">' + I.check + "<span>Атрибуция ✓ · Провенанс ✓</span></div>" +
    '<div class="tags">' + '<span class="tag">' + esc(STYLE_NAME[p.style]) + "</span>" + p.genres.slice(0, 2).map((g) => '<span class="tag">' + esc(GENRE[g].name) + "</span>").join("") + (extra > 0 ? '<span class="tag">+' + extra + "</span>" : "") + "</div>" +
    '<div class="c-foot"><span class="c-meta">' + esc(sizeTxt(p)) + " · " + (isPD(p) ? "ОБЩ. ДОСТОЯНИЕ" : "© АВТОРСКОЕ ПРАВО") + "</span>" + heartBtn(p) + "</div></div></article>";
}
function shelf(slug, title, desc, list, { seeAll = true, status = true } = {}) {
  if (!list.length) return "";
  return '<section class="shelf" aria-labelledby="shelf-' + slug + '"><div class="shelf-head"><div style="min-width:0"><h2 id="shelf-' + slug + '">' + esc(title) + "</h2><p>" + esc(desc) + "</p></div>" +
    (seeAll ? '<a class="see-all" href="' + href({ shelf: slug }) + '" data-nav>Смотреть все ' + fmt(list.length) + I.arrow + "</a>" : "") + "</div>" +
    '<div class="shelf-track"><div class="shelf-list" role="list" aria-label="' + esc(title) + '">' + list.slice(0, 12).map((p) => card(p, { status })).join("") + "</div>" +
    '<button type="button" class="shelf-btn l" aria-label="Прокрутить «' + esc(title) + '» назад">' + I.chevL + '</button><button type="button" class="shelf-btn r" aria-label="Прокрутить «' + esc(title) + '» вперёд">' + I.chev + "</button></div></section>";
}
function rail(active) {
  return '<div class="rail-wrap max-sm-hidden"><nav class="rail" aria-label="Жанры и стили" data-more-before="false" data-more-after="true">' +
    RAIL.map(([s, n, h]) => '<a class="chip' + (s === active ? " active" : "") + '" href="' + href({ shelf: s }) + '" data-badge="' + s + '"' + (s === active ? ' aria-current="page"' : "") + ">" + (h ? '<svg class="hicon" width="12" height="12" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor"/></svg>' : "") + esc(n) + "</a>").join("") +
    '</nav><button type="button" tabindex="-1" aria-hidden="true" class="rail-btn l">' + I.chevL + '</button><button type="button" tabindex="-1" aria-hidden="true" class="rail-btn r">' + I.chev + "</button></div>";
}
function swatch(s) { const c = { renaissance: ["#8a6a3b", "#c9a46a", "#2c3e50"], baroque: ["#120d09", "#7a4a22", "#e8c890"], rococo: ["#f3d9d2", "#9fb7c9", "#e8d3a0"], classicism: ["#7b6650", "#8a1e1e", "#d8ccb4"], romanticism: ["#1b2330", "#a98b5c", "#c9d2d8"], realism: ["#5f5a44", "#b9ac80", "#4a5a3a"], impressionism: ["#7fa8d1", "#f2d36b", "#e88a6a"], postimpressionism: ["#1f3f8a", "#f2c12e", "#e8622c"], symbolism: ["#3d3a5c", "#c9b26a", "#2e4a4a"], modern: ["#c9a24a", "#2a2a2a", "#a83a2a"], expressionism: ["#d6332a", "#1d3a8a", "#f2b632"], cubism: ["#6b5a44", "#a8946a", "#7a8a8a"], abstractionism: ["#e63027", "#1d4ed8", "#f5c400"], surrealism: ["#d9b26a", "#5a8ac9", "#2a2a3a"], popart: ["#ff3b6b", "#ffd400", "#00a3e0"], ukiyoe: ["#1f3b6b", "#e9dfc6", "#c23b22"] }[s];
  return c.map((x) => '<i style="background:' + x + '"></i>').join(""); }

/* ============ главная: экран «открытий» (DECISIONS.md, W1–W8) ============ */
const EXPLORE = "../explore/index.html";
// «Недавно смотрели» — общий для World и Explore ключ (не часть hg:v3, общие модули не менялись)
const SEEN_KEY = "hg-seen-v1";
function seenList() { try { const a = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); return Array.isArray(a) ? a.filter((x) => x && BY_ID.has(x.id)) : []; } catch (e) { return []; } }
function pushSeen(id) { if (!BY_ID.has(id)) return; const a = seenList().filter((x) => x.id !== id); a.unshift({ id, t: Date.now() }); try { localStorage.setItem(SEEN_KEY, JSON.stringify(a.slice(0, 40))); } catch (e) {} }
const ownedIds = () => Object.keys(get().owned || {}).filter((id) => BY_ID.has(id));
const DAY = Math.floor(Date.now() / 864e5);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rarOf = (p) => RAR[p.rarity] || RAR.common;
// вкус пользователя: что у него есть (owned), что понравилось (likes) и что он смотрел (hg-seen-v1)
function taste() {
  const st = {}, gn = {}, ar = {};
  const add = (p, w) => { if (!p) return; st[p.style] = (st[p.style] || 0) + w; for (const g of p.genres) gn[g] = (gn[g] || 0) + w * 0.6; ar[p.artist] = (ar[p.artist] || 0) + w; };
  for (const id of ownedIds()) add(BY_ID.get(id), 1);
  for (const l of likes) add(BY_ID.get(l.id), 1.5);
  seenList().slice(0, 20).forEach((x, i) => add(BY_ID.get(x.id), 1.2 - i * 0.04));
  return { st, gn, ar };
}
const topOf = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
function forYou() {
  const t = taste(), own = new Set(ownedIds());
  const list = PAINTINGS.filter((p) => !own.has(p.id) && !isLiked(p.id))
    .map((p) => ({ p, s: (t.st[p.style] || 0) + p.genres.reduce((a, g) => a + (t.gn[g] || 0), 0) + (t.ar[p.artist] || 0) * 1.5 + Math.log1p(p.likes) * 0.3 + (hash(p.id + DAY) % 100) / 60 }))
    .sort((a, b) => b.s - a.s).slice(0, 16).map((x) => x.p);
  const s1 = topOf(t.st)[0], g1 = topOf(t.gn)[0];
  const why = s1 ? "Потому что в вашей коллекции и просмотрах больше всего — «" + STYLE_NAME[s1[0]] + "»" + (g1 && GENRE[g1[0]] ? " и «" + GENRE[g1[0]].name + "»" : "") + ". Обновляется каждый день." : "Соберите или отметьте сердцем пару картин — подборка подстроится под вас.";
  return { list, why };
}
const CURATED = [
  { slug: "marine", t: "Море и шторм", s: "Волны, паруса и берег — от голландских марин до японской гравюры" },
  { slug: "night", t: "После заката", s: "Луна, фонари и сумерки: живопись ночи" },
  { slug: "ukiyoe", t: "Плывущий мир", s: "Укиё-э: актёры, Фудзи и волны" },
  { slug: "winter", t: "Тихая зима", s: "Снег, лёд и холодный свет" },
  { slug: "myth", t: "Мифы и боги", s: "Античные сюжеты глазами мастеров" },
  { slug: "city", t: "Город и люди", s: "Улицы, мосты и площади" },
];
function curCard(c, i) {
  const info = shelfInfo(c.slug); if (!info || !info.list.length) return "";
  return '<a class="cur" href="' + href({ shelf: c.slug }) + '" data-nav style="--i:' + i + '"><span class="cur-art">' +
    info.list.slice(0, 3).map((p, k) => '<span class="cur-p p' + k + '"><img class="loading" data-pid="' + p.id + '" alt="" draggable="false"></span>').join("") +
    '</span><span class="cur-b"><span class="eyebrow">Подборка · ' + cnt(info.list.length) + '</span><span class="cur-t">' + esc(c.t) + '</span><span class="cur-s">' + esc(c.s) + '</span><span class="cur-go">Открыть ' + I.arrow + "</span></span></a>";
}
function trackHTML(label, list) {
  return '<div class="shelf-track"><div class="shelf-list" role="list" aria-label="' + esc(label) + '">' + list.map((p) => card(p, { status: false })).join("") +
    '</div><button type="button" class="shelf-btn l" aria-label="Прокрутить назад">' + I.chevL + '</button><button type="button" class="shelf-btn r" aria-label="Прокрутить вперёд">' + I.chev + "</button></div>";
}
function continueHTML() {
  const seen = seenList().map((x) => BY_ID.get(x.id)).slice(0, 12);
  const t = taste(), own = new Set(ownedIds());
  const styles = topOf(t.st).slice(0, 3).map(([s]) => { const all = PAINTINGS.filter((p) => p.style === s); return { s, all: all.length, got: all.filter((p) => own.has(p.id)).length, next: all.filter((p) => !own.has(p.id)).sort(byLikes)[0] }; });
  if (!seen.length && !styles.length) return "";
  return '<section class="shelf cont" aria-labelledby="w-cont"><div class="shelf-head"><div style="min-width:0"><h2 id="w-cont">Продолжить изучение</h2><p>' +
    (seen.length ? "Направления, которые вы начали собирать, и картины, которые вы недавно открывали." : "Направления, которые вы начали собирать. Следующая картина — самая любимая из тех, что у вас ещё нет.") + "</p></div></div>" +
    '<div class="cont-g">' + styles.map((x, i) => { const pct = Math.round((x.got / x.all) * 100);
      return '<a class="cst" href="' + href({ shelf: x.s }) + '" data-nav style="--i:' + i + '"><span class="cst-sw">' + swatch(x.s) + '</span><span class="cst-b"><span class="cst-n">' + esc(STYLE_NAME[x.s]) + '</span><span class="cst-c mono">' + x.got + " из " + x.all + " · " + pct + '%</span><span class="cst-m"><i style="width:' + Math.max(2, pct) + '%"></i></span>' +
        (x.next ? '<span class="cst-x">Дальше: «' + esc(x.next.title) + "»</span>" : "") + "</span>" + (x.next ? '<span class="cst-th"><img class="loading" data-pid="' + x.next.id + '" alt=""></span>' : "") + "</a>"; }).join("") + "</div>" +
    (seen.length ? '<div class="cont-l eyebrow">Недавно смотрели</div>' + trackHTML("Недавно смотрели", seen) : "") + "</section>";
}
function dayPick() { const pool = PAINTINGS.filter((p) => rankIndex(p.rarity) >= rankIndex("epic")); return pool.length ? pool[hash("d" + DAY) % pool.length] : PAINTINGS[0]; }

/* ленивые секции: строятся при подходе к экрану, место зарезервировано, после создания не удаляются */
const LZ = new Map(); let lzId = 0;
const lzIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) buildLz(e.target); }), { rootMargin: "900px 0px" });
function lz(fn, h = 380) { const k = "z" + (++lzId); LZ.set(k, fn); return '<div class="lzs" data-lz="' + k + '" style="min-height:' + h + 'px" aria-hidden="true"></div>'; }
function buildLz(ph) {
  lzIO.unobserve(ph); const fn = LZ.get(ph.dataset.lz); if (!fn || !ph.isConnected) return; LZ.delete(ph.dataset.lz);
  const t = document.createElement("div"); t.innerHTML = fn(); const nodes = [...t.children]; ph.replaceWith(...nodes);
  nodes.forEach((n) => { n.classList.add("lz-in"); hydrate(n); wireScrollers(n); });
}

function renderHome() {
  document.title = "Галерея мира — открытия · Heart Gallery";
  LZ.clear(); lzIO.disconnect();
  const G = (slug) => shelfInfo(slug).list;
  const fy = forYou(), pick = dayPick(), pr = rarOf(pick), because = shelfInfo("because");
  const styleCounts = STYLES.map(([s, n]) => [s, n, PAINTINGS.filter((p) => p.style === s).length]);
  const gshelf = (slug) => () => shelf(slug, GENRE[slug].name, GENRE[slug].desc, G(slug));
  app.innerHTML =
    '<section class="dhero"><div class="dh-l" style="min-width:0">' +
    '<div class="eyebrow max-sm-hidden rise">Heart Gallery · Галерея мира · Открытия</div>' +
    '<h1 class="display rise" style="animation-delay:.05s">Откройте <em>новое</em> сегодня</h1>' +
    '<p class="lede rise" style="animation-delay:.1s">Кураторские подборки, полки по настроению и картины, подобранные под вашу коллекцию, — ' + cnt(TOTAL) + " Метрополитен-музея.</p>" +
    '<form class="search-wrap rise" style="animation-delay:.15s" role="search" id="hero-search"><span class="lens">' + I.lens + '</span><input class="input" id="hero-input" readonly autocomplete="off" placeholder="Опишите картину или найдите среди ' + fmt(TOTAL) + ' по названию" aria-label="Поиск картин"><kbd>/</kbd></form>' +
    '<p class="dh-note rise" style="animation-delay:.18s">Все картины на одной карте, где точки складываются в знаки стилей, — в <a href="' + EXPLORE + '">Обзоре</a>.</p>' +
    '<div class="trending rise max-sm-hidden" style="animation-delay:.22s"><span class="eyebrow">Часто ищут</span>' + TRENDING.slice(0, 5).map((t) => '<a class="tchip" href="' + href({ q: t }) + '" data-nav>' + esc(t) + "</a>").join("") + "</div>" +
    rail(null) + "</div>" +
    '<a class="dpick rise' + (pick.rarity === "legendary" ? " leg" : "") + '" style="animation-delay:.12s;--rc:' + pr.color + '" href="' + pHref(pick) + '" data-pp="' + pick.id + '" aria-label="Картина дня: «' + esc(pick.title) + '»"><span class="dp-art"><img class="loading" data-pid="' + pick.id + '" data-w="' + IMG_W.card + '" data-px="600" alt="" draggable="false"></span>' +
    '<span class="dp-cap"><span class="eyebrow">Картина дня · <b style="color:var(--rc)">' + esc(pr.label) + '</b></span><span class="dp-t">' + esc(pick.title) + '</span><span class="dp-by">' + esc(pick.artistName) + " · " + esc(pick.year) + "</span></span></a></section>" +
    shelf("foryou", "Для вас", fy.why, fy.list, { seeAll: false, status: false }) +
    continueHTML() +
    '<section class="shelf" aria-labelledby="w-cur"><div class="shelf-head"><div style="min-width:0"><h2 id="w-cur">Кураторские подборки</h2><p>Небольшие выставки по одной теме — начните с любой.</p></div></div><div class="cur-g">' + CURATED.map(curCard).join("") + "</div></section>" +
    lz(() => shelf("popular", "Популярное", SPECIAL.popular.desc, G("popular"))) +
    lz(() => shelf("legendary", "Легендарные", SPECIAL.legendary.desc, G("legendary"), { status: false })) +
    lz(() => shelf("liked", "Понравилось вам", SPECIAL.liked.desc, likedList(), { seeAll: false })) +
    (because.list.length ? lz(() => shelf("because", because.name, because.desc, because.list)) : "") +
    lz(() => '<section class="shelf max-sm-hidden" aria-labelledby="world-styles"><div class="shelf-head"><div><h2 id="world-styles">Полки по стилям</h2><p>Картины, сгруппированные по художественному направлению.</p></div></div><ul class="tiles">' +
      styleCounts.map(([s, n, c]) => '<li><a class="tile" href="' + href({ shelf: s }) + '" data-badge="' + s + '"><span class="mark" title="Палитра стиля «' + esc(n) + '»">' + swatch(s) + '</span><span style="min-width:0"><span class="nm">' + esc(n) + '</span><span class="ct">' + cnt(c) + "</span></span></a></li>").join("") +
      '</ul><p class="fineprint">Названия стилей условны: многие художники работали в нескольких направлениях, здесь картина отнесена к одному — тому, что лучше всего описывает именно эту работу.</p></section>', 260) +
    ["landscape", "portrait", "cheerful", "stilllife", "depressive"].filter((g) => GENRE[g]).map((g) => lz(gshelf(g))).join("") +
    lz(() => shelf("starters", "Хорошо для начала", SPECIAL.starters.desc, G("starters"))) +
    lz(() => shelf("recent", "Недавно добавленные", SPECIAL.recent.desc, G("recent"), { status: false })) +
    '<section class="ex-cta"><div style="min-width:0"><span class="eyebrow">Обзор · Карта стилей</span><h2>Вся галерея — <em>на одной карте</em></h2><p>' + cnt(TOTAL) + ' точками: каждая стилевая группа складывается в свой знак. Фильтр по редкости, приближение до самих картин.</p></div><a class="btn-ex" href="' + EXPLORE + '">Открыть карту ' + I.arrow + "</a></section>";
  armLz();
}
function armLz() { $$(".lzs", app).forEach((n) => lzIO.observe(n)); }

/* ============ обзор (?q) и категория (?shelf) ============ */
let view = null;
function renderList(params) {
  const q = params.get("q"), slug = params.get("shelf");
  const info = slug ? shelfInfo(slug) : null;
  if (slug && !info) { app.innerHTML = '<a class="crumb" href="index.html" data-nav>' + I.back + ' Галерея мира</a><div class="empty">Такой полки нет.</div>'; return; }
  const isQ = !slug;
  view = { q: q || "", slug, info, sort: params.get("sort") || "liked", sub: params.get("f") || "all", tog: params.get("t") || "", shown: 24 };
  document.title = (isQ ? (q ? "«" + q + "» · " : "") + "Обзор" : info.name) + " · Галерея мира";
  const activeRail = slug && (GENRE[slug] || STYLE_NAME[slug] || slug === "liked") ? slug : null;
  app.innerHTML = '<a class="crumb" href="index.html" data-nav>' + I.back + " Галерея мира</a>" +
    '<div class="browse-h"><div class="eyebrow">Heart Gallery · Галерея мира · ' + (isQ ? "Обзор" : info.kind === "style" ? "Стиль" : info.kind === "genre" ? "Категория" : "Подборка") + "</div>" +
    (isQ ? "" : "<h1>" + esc(info.name) + "</h1><p>" + esc(info.desc) + "</p>") + "</div>" +
    rail(activeRail) +
    '<p class="explainer">' + (isQ ? "Поиск понимает смысл: «грустное море», «зима в деревне», «ночной город» — и обычные совпадения по словам в названии, авторе и описании." : "Полка собирает картины по их сюжету, настроению и стилю. Выберите другой жанр выше или уточните поиск ниже.") + "</p>" +
    '<form class="search-wrap" id="list-search" role="search" style="margin-top:14px"><span class="lens">' + I.lens + '</span><input class="input" id="list-input" autocomplete="off" value="' + esc(view.q) + '" placeholder="' + (isQ ? "Опишите картину или найдите по названию" : "Искать в «" + esc(info.name) + "»") + '" aria-label="Поиск">' + (view.q ? '<button type="button" class="clear" id="list-clear" aria-label="Очистить">' + I.x + "</button>" : "<kbd>/</kbd>") + "</form>" +
    '<div class="toolbar"><div class="tabs" role="tablist">' + [["recent", "Новые"], ["liked", "Самые любимые"], ["forks", "Чаще сохраняют"]].map(([k, n]) => '<button type="button" role="tab" class="tab' + (view.sort === k ? " on" : "") + '" data-sort="' + k + '" aria-selected="' + (view.sort === k) + '">' + n + "</button>").join("") + "</div>" +
    '<div class="toggles">' + [["picks", "Выбор кураторов"], ["mine", "Понравилось мне"], ["added", "Добавлено мной"]].map(([k, n]) => '<button type="button" class="toggle' + (view.tog === k ? " on" : "") + '" data-tog="' + k + '">' + n + "</button>").join("") + "</div></div>" +
    '<div id="subfilter"></div><div class="showing" id="showing">&nbsp;</div><div class="grid" id="grid">' + skeletons(8) + '</div><div id="more"></div>';
  setTimeout(fillList, 420); // имитация загрузки, как скелетоны в оригинале
}
function skeletons(n) { return Array.from({ length: n }, () => '<div><div class="skel" style="aspect-ratio:4/3;border-radius:10px"></div><div class="skel" style="height:12px;margin-top:10px;width:70%"></div><div class="skel" style="height:10px;margin-top:6px;width:45%"></div><div class="skel" style="height:10px;margin-top:10px;width:90%"></div></div>').join(""); }
function baseList() {
  let list;
  if (view.slug) { list = view.info.list; if (view.q.trim()) { const ids = new Set(search(view.q).all.map((p) => p.id)); list = list.filter((p) => ids.has(p.id)); } }
  else list = view.q.trim() ? search(view.q).all : [...PAINTINGS];
  if (view.tog === "picks") { const top = new Set([...PAINTINGS].sort(byLikes).slice(0, 40).map((p) => p.id)); list = list.filter((p) => top.has(p.id)); }
  if (view.tog === "mine") list = list.filter((p) => isLiked(p.id));
  if (view.tog === "added") list = [];
  return list;
}
function fillList() {
  if (!view || !$("#grid")) return;
  let list = baseList();
  const byGenre = view.info?.kind === "style"; // в стиле — фильтр по жанрам, иначе по стилям
  const groups = byGenre ? GENRES.map(([s, n]) => [s, n, list.filter((p) => p.genres.includes(s)).length]) : STYLES.map(([s, n]) => [s, n, list.filter((p) => p.style === s).length]);
  $("#subfilter").innerHTML = '<div class="subfilter"><button type="button" class="sf' + (view.sub === "all" ? " on" : "") + '" data-sub="all">' + (byGenre ? "Все жанры" : "Все стили") + ' <span class="n">' + fmt(list.length) + "</span></button>" +
    groups.filter((g) => g[2] > 0).sort((a, b) => b[2] - a[2]).map(([s, n, c]) => '<button type="button" class="sf' + (view.sub === s ? " on" : "") + '" data-sub="' + s + '">' + esc(n) + ' <span class="n">' + c + "</span></button>").join("") + "</div>";
  if (view.sub !== "all") list = list.filter((p) => (byGenre ? p.genres.includes(view.sub) : p.style === view.sub));
  list = [...list].sort(view.sort === "recent" ? byRecent : view.sort === "forks" ? (a, b) => b.forks - a.forks : byLikes);
  const shown = Math.min(view.shown, list.length);
  $("#showing").textContent = "Показано " + fmt(shown) + " из " + fmt(list.length);
  $("#grid").innerHTML = list.slice(0, shown).map(bcard).join("");
  $("#more").innerHTML = !list.length ? '<div class="empty">' + (view.tog === "added" ? "Вы пока не добавили ни одной картины." : view.q ? "Ничего не найдено по «" + esc(view.q) + "». Попробуйте описать настроение или сюжет." : "Здесь пока пусто.") + "</div>"
    : shown < list.length ? '<button type="button" class="load-more" id="load-more">Показать ещё</button>' : "";
  hydrate(app);
}
function setParam(k, v, def) { const u = new URL(location.href); if (v === def || v === "") u.searchParams.delete(k); else u.searchParams.set(k, v); history.replaceState(history.state, "", u); }

/* ============ картина (?p=): общая модалка «Подробнее» (шаг 8: отдельная страница картины убрана) ============ */
// Клик по любой картине открывает модалку из assets/js/painting-modal.js; ?p=<id> в адресе — ссылка на открытую модалку.
function openP(id, { push = true } = {}) {
  const p = BY_ID.get(id); if (!p) { toast("Картина не найдена"); return; }
  if (push) setParam("p", id, "");
  pushSeen(id);
  openPainting(id, { img: imageUrl(id, IMG_W.large) || placeholder(p.title, 640, 800), onClose: () => setParam("p", "", "") });
}

/* ============ роутер ============ */
function render() {
  closeModal();
  const params = new URLSearchParams(location.search);
  view = null;
  if (params.has("q") || params.get("shelf")) renderList(params); // поиск по каталогу снова живёт в Галерее мира (W9)
  else renderHome();
  hydrate(app); wireScrollers();
  if (params.get("p")) openP(resolveId(params.get("p")) || params.get("p"), { push: false }); // старые id (starry, pearl…) тоже открываются
}
function navigate(url, { replace = false } = {}) {
  const u = new URL(url, location.href);
  if (u.href === location.href && !replace) { window.scrollTo(0, 0); return; }
  history[replace ? "replaceState" : "pushState"]({}, "", u); render(); window.scrollTo(0, 0);
}
window.addEventListener("popstate", render);

function wireScrollers(root = document) {
  $$(".shelf-track", root).forEach((t) => {
    const list = $(".shelf-list", t), l = $(".shelf-btn.l", t), r = $(".shelf-btn.r", t);
    const upd = () => { l.classList.toggle("show", list.scrollLeft > 4); r.classList.toggle("show", list.scrollLeft + list.clientWidth < list.scrollWidth - 4); };
    list.addEventListener("scroll", upd, { passive: true }); upd();
    r.onclick = () => list.scrollBy({ left: list.clientWidth * 0.8 }); l.onclick = () => list.scrollBy({ left: -list.clientWidth * 0.8 });
  });
  $$(".rail-wrap", root).forEach((w) => {
    const rl = $(".rail", w), l = $(".rail-btn.l", w), r = $(".rail-btn.r", w);
    const upd = () => { const b = rl.scrollLeft > 4, a = rl.scrollLeft + rl.clientWidth < rl.scrollWidth - 4; rl.dataset.moreBefore = b; rl.dataset.moreAfter = a; l.classList.toggle("show", b); r.classList.toggle("show", a); };
    rl.addEventListener("scroll", upd, { passive: true });
    r.onclick = () => rl.scrollBy({ left: rl.clientWidth * 0.6, behavior: "smooth" }); l.onclick = () => rl.scrollBy({ left: -rl.clientWidth * 0.6, behavior: "smooth" });
    const act = $(".chip.active", rl); if (act) rl.scrollLeft = act.offsetLeft - rl.clientWidth / 2 + act.offsetWidth / 2;
    upd();
  });
}

/* ============ модалка поиска «по смыслу» ============ */
let modal = null;
function openSearch(initial = "") {
  closeModal();
  modal = { kind: "search", mode: "meaning", sel: -1, items: [] };
  layer.innerHTML = '<div class="scrim" data-close></div><div class="modal" role="dialog" aria-modal="true" aria-label="Поиск картин">' +
    '<div class="m-top"><div class="m-row"><span class="eyebrow">Галерея мира · Поиск по смыслу</span><span class="eyebrow">' + cnt(TOTAL) + "</span></div>" +
    '<div class="m-row" style="margin-top:10px"><div class="seg" role="tablist"><button type="button" class="on" data-mode="meaning">Ближе по смыслу</button><button type="button" data-mode="liked">Самые любимые</button></div></div>' +
    '<div class="m-input"><input id="m-q" autocomplete="off" spellcheck="false" placeholder="Например: грустное море на закате" aria-label="Запрос"><kbd>esc</kbd></div></div>' +
    '<div class="m-body" id="m-body"></div><div class="m-foot" id="m-foot"></div></div>';
  document.body.style.overflow = "hidden";
  const inp = $("#m-q"); inp.value = initial; inp.focus(); inp.addEventListener("input", () => { modal.sel = -1; drawSearch(); });
  drawSearch();
}
function hl(s, q) { let out = esc(s); for (const t of tokens(q)) { if (!/^[a-zа-я0-9-]+$/i.test(t)) continue; out = out.replace(new RegExp("(" + t + ")", "ig"), "<mark>$1</mark>"); } return out; }
function drawSearch() {
  const q = $("#m-q").value; const body = $("#m-body"), foot = $("#m-foot");
  if (!q.trim()) {
    modal.items = TRENDING.map((t) => ({ type: "q", q: t }));
    body.innerHTML = '<div class="m-label">В тренде в Галерее мира</div>' + TRENDING.map((t, i) => '<div class="tr-item' + (i === TRENDING.length - 1 ? " faded" : "") + (modal.sel === i ? " sel" : "") + '" data-i="' + i + '">' + I.trend + esc(t) + "</div>").join("");
    foot.innerHTML = "<span>↑↓ — выбрать · ↵ — искать</span><span>esc — закрыть</span>"; return;
  }
  const r = search(q, modal.mode); modal.items = [...r.meaning.map((x) => ({ type: "p", p: x.p })), ...r.words.map((x) => ({ type: "p", p: x.p }))];
  const row = (x, i, rel) => { const p = x.p; return '<div class="res' + (modal.sel === i ? " sel" : "") + '" data-i="' + i + '"><div class="th"><img loading="lazy" decoding="async" src="' + (imageUrl(p.id) || placeholder(p.title, 160, 200)) + '" alt=""></div><div style="min-width:0"><div class="t1"><span class="nm">' + hl(p.title, q) + '</span><span class="by">' + esc(p.artistName) + "</span>" + (rel && x.w ? '<span class="wm">СОВПАДАЮТ СЛОВА</span>' : "") + '</div><div class="d">' + hl(p.desc, q) + '</div><div class="m">' + esc(techShort(p)) + " · " + esc(sizeTxt(p)) + "</div></div>" +
    (rel ? '<div class="meter" title="Близость к запросу"><div class="bars">' + [1, 2, 3, 4, 5, 6].map((k) => '<i class="' + (k <= x.rel ? "on" : "") + '" style="height:' + (4 + k * 1.7) + 'px"></i>').join("") + "</div><span>БЛИЗОСТЬ</span></div>" : '<span class="likes-r">' + I.heart + fmt(likeCount(p)) + "</span>") + "</div>"; };
  const n1 = r.meaning.length, n2 = r.words.length;
  body.innerHTML = (n1 + n2 ? '<div class="m-sum">' + n1 + " по смыслу" + (n2 ? ", ещё " + n2 + " по словам" : "") + "</div>" : '<div class="m-sum">Ничего не нашлось. Попробуйте описать настроение, сюжет или стиль.</div>') +
    (n1 ? '<div class="m-label">По смыслу</div>' + r.meaning.map((x, i) => row(x, i, true)).join("") : "") +
    (n2 ? '<div class="m-label">Также совпадают слова</div>' + r.words.map((x, i) => row(x, n1 + i, false)).join("") : "");
  foot.innerHTML = '<span>↑↓ — выбрать · ↵ — открыть</span><button type="button" data-all>Все совпадения по словам (' + fmt(r.allWords.length) + ") ↵</button>";
}
function submitSearch() {
  const q = $("#m-q").value.trim(); const it = modal.items[modal.sel];
  if (it && it.type === "p") { closeModal(); openP(it.p.id); return; }
  const query = it && it.type === "q" ? it.q : q; if (!query) return;
  closeModal(); setTimeout(() => navigate(href({ q: query })), 140);
}
/* мини-поиск по своей коллекции (⌘K) */
function openMini() {
  closeModal();
  modal = { kind: "mini", sel: -1, items: [] };
  layer.innerHTML = '<div class="scrim" data-close></div><div class="modal mini" role="dialog" aria-modal="true" aria-label="Поиск в моей коллекции"><div class="m-input">' + I.lens + '<input id="mini-q" autocomplete="off" placeholder="Поиск в моей коллекции" aria-label="Поиск в моей коллекции"><kbd>esc</kbd></div><div class="m-body" id="mini-body"><div class="msg">Загружаем вашу коллекцию…</div></div><div class="m-foot"><span>Ищет по названиям и описаниям</span><span>↵ — открыть</span></div></div>';
  document.body.style.overflow = "hidden";
  const inp = $("#mini-q"); inp.focus(); inp.addEventListener("input", () => { modal.sel = 0; drawMini(); });
  setTimeout(() => modal && modal.kind === "mini" && drawMini(), 350);
}
function drawMini() {
  const q = $("#mini-q").value.trim(); const mine = likedList(); const list = q ? mine.filter((p) => norm(p.title + " " + p.desc + " " + p.artistName).includes(norm(q))) : mine;
  modal.items = list.map((p) => ({ type: "p", p }));
  $("#mini-body").innerHTML = !mine.length ? '<div class="msg">В вашей коллекции пока нет картин — поставьте сердце любой из них.</div>' : !list.length ? '<div class="msg">Ничего не найдено по «' + esc(q) + "».</div>" :
    list.map((p, i) => '<div class="row' + (modal.sel === i ? " sel" : "") + '" data-i="' + i + '"><span class="th"><img loading="lazy" decoding="async" src="' + (imageUrl(p.id) || placeholder(p.title, 100, 125)) + '" alt=""></span><span>' + esc(p.title) + ' <span style="color:var(--text-dim)">· ' + esc(p.artistName) + "</span></span><small>" + esc(p.year) + "</small></div>").join("");
}
function closeModal() { if (!modal && !layer.innerHTML) return; modal = null; layer.innerHTML = ""; document.body.style.overflow = ""; }
function moveSel(d) { if (!modal || !modal.items.length) return; const n = modal.items.length; modal.sel = modal.sel < 0 ? (d > 0 ? 0 : n - 1) : (modal.sel + d + n) % n;
  if (modal.kind === "search") drawSearch(); else drawMini(); const s = $(".sel", layer); if (s) s.scrollIntoView({ block: "nearest" }); }

/* ============ события ============ */
document.addEventListener("click", (e) => {
  const like = e.target.closest("[data-like]"); if (like) { e.preventDefault(); e.stopPropagation(); toggleLike(like.dataset.like); return; }
  const badge = e.target.closest("[data-badge]");
  if (badge && !e.metaKey && !e.ctrlKey) { e.preventDefault(); if (badge.classList.contains("active")) return; // повторный клик по активному не снимает выбор
    badge.classList.add("pressing"); setTimeout(() => navigate(badge.getAttribute("href")), 160); return; }
  const pp = e.target.closest("a[data-pp]"); if (pp && !e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); openP(pp.dataset.pp); return; }
  const nav = e.target.closest("a[data-nav]"); if (nav && !e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); navigate(nav.getAttribute("href")); return; }
  if (e.target.closest("#hero-input")) { openSearch(); return; }
  if (e.target.closest("#cmdk")) { openMini(); return; }
  if (e.target.closest("[data-close]")) { closeModal(); return; }
  const mode = e.target.closest("[data-mode]"); if (mode && modal) { modal.mode = mode.dataset.mode; $$("[data-mode]").forEach((b) => b.classList.toggle("on", b === mode)); drawSearch(); $("#m-q").focus(); return; }
  if (e.target.closest("[data-all]")) { modal.sel = -1; submitSearch(); return; }
  const it = e.target.closest("[data-i]"); if (it && modal) { modal.sel = +it.dataset.i; if (modal.kind === "search") { const x = modal.items[modal.sel]; if (x.type === "q") { $("#m-q").value = x.q; modal.sel = -1; drawSearch(); $("#m-q").focus(); } else submitSearch(); } else { const p = modal.items[modal.sel].p; closeModal(); openP(p.id); } return; }
  const sort = e.target.closest("[data-sort]"); if (sort && view) { view.sort = sort.dataset.sort; view.shown = 24; $$("[data-sort]").forEach((b) => { b.classList.toggle("on", b === sort); b.setAttribute("aria-selected", b === sort); }); setParam("sort", view.sort, "liked"); fillList(); return; }
  const tog = e.target.closest("[data-tog]"); if (tog && view) { view.tog = view.tog === tog.dataset.tog ? "" : tog.dataset.tog; view.shown = 24; $$("[data-tog]").forEach((b) => b.classList.toggle("on", b.dataset.tog === view.tog)); setParam("t", view.tog, ""); fillList(); return; }
  const sub = e.target.closest("[data-sub]"); if (sub && view) { view.sub = sub.dataset.sub; view.shown = 24; setParam("f", view.sub, "all"); fillList(); return; }
  if (e.target.closest("#load-more")) { view.shown += 24; fillList(); return; }
  if (e.target.closest("#list-clear")) { const u = new URL(location.href); if (u.searchParams.get("shelf")) u.searchParams.delete("q"); else u.searchParams.set("q", ""); navigate(u.href); setTimeout(() => $("#list-input")?.focus(), 0); return; }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "hero-search") { e.preventDefault(); openSearch(); }
  if (e.target.id === "list-search") { e.preventDefault(); const v = $("#list-input").value.trim(); const u = new URL(location.href); if (v) u.searchParams.set("q", v); else if (u.searchParams.get("shelf")) u.searchParams.delete("q"); else u.searchParams.set("q", ""); navigate(u.href); }
});
document.addEventListener("keydown", (e) => {
  const ae = document.activeElement; const typing = ae && /INPUT|TEXTAREA/.test(ae.tagName) && !ae.readOnly;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); modal?.kind === "mini" ? closeModal() : openMini(); return; }
  if (modal) {
    if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); moveSel(1); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); moveSel(-1); return; }
    if (e.key === "Enter") { e.preventDefault(); if (modal.kind === "search") submitSearch(); else { const it = modal.items[Math.max(0, modal.sel)]; if (it) { closeModal(); openP(it.p.id); } } return; }
    return;
  }
  if (e.key === "/" && !typing) { e.preventDefault(); const li = $("#list-input"); if (li) { li.focus(); li.select(); } else openSearch(); }
});
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }

render();
// hover card на любой картине страницы; клик — общая модалка «Подробнее» (openP)
attachHoverCard(app, { selector: "a[data-pp]", getPainting: (el) => { const p = BY_ID.get(el.dataset.pp); if (!p) return null; const r = rarOf(p);
  return { img: imageUrl(p.id, IMG_W.hover), title: p.title, artist: p.artistName, year: p.year, movement: STYLE_NAME[p.style] || "", rarity: { key: p.rarity, label: r.label, rank: r.rank, color: r.color }, owned: !!(get().owned || {})[p.id], extra: p.genres.slice(0, 2).map((g) => (GENRE[g] ? GENRE[g].name : g)).join(" · ") }; } });

bindHeader();
bindLinks(toast); // Сообщество / X / LinkedIn — адреса из core/links.js, пустые → «Скоро»
