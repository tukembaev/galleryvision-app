// Heart Gallery · Автор. Страница-музей художника (демо: Ван Гог).
// Структура без вкладок (см. DECISIONS.md «Author: один скролл»): hero → оглавление + разделы (биография, периоды, древо, картины)
// → «Ещё» в аккордеонах (география, факты, связи) → испытание и коллекция. Тяжёлые блоки строятся лениво, один раз.
import { $, $$, ic, toast, countUp, lsGet, lsSet } from "../../assets/js/core/ui.js";
import { ARTIST, WORKS, ST } from "./assets/data.js";
import { heroHTML, abarHTML, bioHTML, openBio, periodsHTML, worksHTML, initWorks, geoHTML, initGeo, factsHTML, initFacts, relatedHTML, collHTML, secH } from "./assets/sections.js?v=au2";
import { treeHTML, initTree } from "./assets/tree.js";
import { modesBarHTML, initTreeModes } from "./assets/tree-modes.js";
import { thumb } from "./assets/thumbs.js";
import { imageUrl, BY_ID as CATALOG, IMG_W } from "../../assets/js/catalog/index.js";
import { openPainting } from "../../assets/js/painting-modal.js";
import { attachHoverCard } from "../../assets/js/hover-card.js";
import { challengeHTML, initChallenge } from "./assets/challenge.js";
import { bindHeader } from "../../assets/js/core/header.js";

document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js

/* ---------- параметры ---------- */
const q = new URLSearchParams(location.search);
const askedArtist = q.get("artist"), FAV = "hg-author-fav-" + ARTIST.id;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
// оглавление: основной контент и «Ещё» (аккордеоны)
const TOC = [["bio", "Биография"], ["periods", "Периоды"], ["tree", "Древо"], ["works", "Картины"], ["extra", "Ещё"], ["chal", "Испытание"], ["coll", "Коллекция"]];
const ACC = [["map", "География", "Места жизни и работы · 7 городов на карте"], ["facts", "Факты", "Восемь историй о человеке за именем"], ["more", "Связи", "Друзья, учителя и наследники"]];

/* ---------- каркас ---------- */
const app = $("#app");
app.innerHTML = heroHTML(lsGet(FAV, false)) + abarHTML() +
  `<div class="alay"><nav class="toc" id="toc" aria-label="Разделы страницы"><p class="eyebrow toc-h">На странице</p><ol>${TOC.map(([id, n]) => `<li><a href="#${id}" data-toc="${id}">${n}</a>${id === "extra" ? `<ol class="toc-sub">${ACC.map(([a, t]) => `<li><a href="#${a}" data-toc-acc="${a}">${t}</a></li>`).join("")}</ol>` : ""}</li>`).join("")}</ol></nav>
  <div class="acont">` +
  bioHTML() + periodsHTML() +
  `<section class="sec" id="tree">${secH("Chronotree", "Древо <em>творческой жизни</em>", "Ветви — периоды, узлы — картины. Нажмите на картину, чтобы открыть подробности.")}<div class="lz tree-lz" id="tree-lz"></div></section>` +
  worksHTML() +
  `<section class="sec" id="extra">${secH("Ещё", "Углубиться <em>дальше</em>", "Дополнительные главы открываются по нажатию.")}<div class="acc">${ACC.map(([id, t, s]) => `<div class="acc-i" id="${id}"><h3 class="acc-hh"><button type="button" class="acc-h" id="acch-${id}" data-acc="${id}" aria-expanded="false" aria-controls="accp-${id}"><span class="acc-t">${t}</span><span class="acc-s">${s}</span><i class="acc-ic" aria-hidden="true">${ic("plus", 14)}</i></button></h3><div class="acc-p" id="accp-${id}" role="region" aria-labelledby="acch-${id}" hidden><div class="acc-in"></div></div></div>`).join("")}</div></section>` +
  `<section class="sec" id="chal"><div class="lz chal-lz"></div></section><section class="sec" id="coll"><div class="lz coll-lz"></div></section></div></div>`;

/* ---------- прогресс и счётчики ---------- */
requestAnimationFrame(() => { $$("[data-mp]").forEach((i) => i.style.setProperty("--p", i.dataset.mp + "%")); });
$$("[data-cu]").forEach((n) => countUp(n, +n.dataset.cu, 1000));

/* ---------- избранное ---------- */
const fav = $("#fav");
fav.onclick = () => { const on = !lsGet(FAV, false); lsSet(FAV, on); fav.classList.toggle("on", on); fav.setAttribute("aria-pressed", on); const t = on ? "В избранном" : "Добавить в избранное"; fav.title = t; fav.setAttribute("aria-label", t); fav.innerHTML = ic("heart", 14, on); toast(on ? "Ван Гог добавлен в избранное" : "Удалён из избранного"); };

/* ---------- общая модалка «Подробнее» ---------- */
function openPanel(id) {
  const w = WORKS.find((x) => x.id === id); if (!w) return;
  if (tree && tree.select) tree.select(id);
  const img = imageUrl(id, IMG_W.large) || thumb(w);
  openPainting(CATALOG.has(id) ? id : { title: w.t, year: String(w.y), artistName: ARTIST.name, text: w.note, img }, { img });
}

/* ---------- ленивые блоки: строятся при приближении к экрану, один раз, место зарезервировано ---------- */
const lazyJobs = new Map();
const lazyIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) build(e.target); }), { rootMargin: "700px 0px" });
function lazy(el, fn) { lazyJobs.set(el, fn); lazyIO.observe(el); }
function build(el) { const fn = lazyJobs.get(el); if (!fn) return; lazyJobs.delete(el); lazyIO.unobserve(el); fn(el); el.classList.add("built"); el.style.minHeight = ""; }

let tree = null, treeModes = null;
const treeLz = $("#tree-lz");
lazy(treeLz, (box) => {
  box.innerHTML = modesBarHTML() + `<div class="card0 treec" id="treeroot">${treeHTML()}</div><div class="card0 vtc" id="vtree" hidden></div><div class="card0 tlc" id="ttl" hidden></div>`;
  tree = initTree($("#treeroot"), { open: (id) => openPanel(id) });
  treeModes = initTreeModes($("#tree"), { open: (id) => openPanel(id) });
});
const ensureTree = () => build(treeLz);
lazy($(".chal-lz"), (box) => { box.innerHTML = challengeHTML(); initChallenge(box); });
lazy($(".coll-lz"), (box) => { box.innerHTML = collHTML(); });
initWorks(app);

/* ---------- биография: свёрнута, «Читать полностью» плавно раскрывает ---------- */
const bioC = $("#bio-c"), bioMore = $("#bio-more");
function setBio(open) {
  const from = bioC.offsetHeight; bioC.classList.toggle("open", open);
  bioMore.setAttribute("aria-expanded", open); bioMore.textContent = open ? "Свернуть" : "Читать полностью";
  if (RM) { bioC.style.height = ""; return; }
  bioC.style.height = "auto"; const to = open ? bioC.scrollHeight : parseFloat(getComputedStyle(bioC).getPropertyValue("--bio-h")) || 240;
  bioC.style.height = from + "px"; void bioC.offsetHeight; bioC.style.height = to + "px";
  const done = () => { bioC.removeEventListener("transitionend", done); if (open) bioC.style.height = "auto"; else bioC.style.height = ""; };
  bioC.addEventListener("transitionend", done);
  if (!open) $("#bio").scrollIntoView({ behavior: "smooth", block: "start" });
}
bioMore.onclick = () => setBio(!bioC.classList.contains("open"));

/* ---------- аккордеоны «Ещё»: содержимое строится при первом раскрытии ---------- */
const ACC_BUILD = {
  map: (box) => { box.innerHTML = geoHTML(); initGeo(box, openPanel); },
  facts: (box) => { box.innerHTML = factsHTML(); initFacts(box); },
  more: (box) => { box.innerHTML = relatedHTML(); },
};
function setAcc(id, open) {
  const item = $("#" + id), btn = $(".acc-h", item), p = $(".acc-p", item), inn = $(".acc-in", p);
  if ((btn.getAttribute("aria-expanded") === "true") === open) return;
  if (open && !inn.dataset.built) { ACC_BUILD[id](inn); inn.dataset.built = "1"; }
  btn.setAttribute("aria-expanded", open); item.classList.toggle("open", open);
  if (RM) { p.hidden = !open; return; }
  if (open) { p.hidden = false; const h = p.scrollHeight; p.style.height = "0px"; void p.offsetHeight; p.style.height = h + "px"; }
  else { p.style.height = p.scrollHeight + "px"; void p.offsetHeight; p.style.height = "0px"; }
  const done = (e) => { if (e.target !== p) return; p.removeEventListener("transitionend", done); p.style.height = ""; if (!open) p.hidden = true; };
  p.addEventListener("transitionend", done);
}
$("#extra").addEventListener("click", (e) => { const b = e.target.closest("[data-acc]"); if (b) setAcc(b.dataset.acc, b.getAttribute("aria-expanded") !== "true"); });

/* ---------- навигация: якоря, оглавление, CTA ---------- */
const ACC_IDS = ACC.map(([id]) => id);
const goTo = (id, smooth = true) => {
  if (id === "profile") { scrollTo({ top: 0, behavior: smooth && !RM ? "smooth" : "auto" }); return; }
  if (id === "tree" || id === "works" || id === "extra" || ACC_IDS.includes(id)) ensureTree(); // всё, что выше цели, уже на своём месте
  if (id === "chal") build($(".chal-lz")); if (id === "coll") build($(".coll-lz"));
  if (ACC_IDS.includes(id)) setAcc(id, true);
  const n = $("#" + id); if (!n) return;
  requestAnimationFrame(() => n.scrollIntoView({ behavior: smooth && !RM ? "smooth" : "auto", block: "start" }));
  try { history.replaceState(null, "", location.pathname + location.search + "#" + id); } catch (x) {}
};
app.addEventListener("click", (e) => {
  const g = e.target.closest("[data-go],[data-toc],[data-toc-acc]");
  if (g) { e.preventDefault(); goTo(g.dataset.go || g.dataset.toc || g.dataset.tocAcc); return; }
  const t = e.target, w = t.closest(".wk,.pr-w button,.mw button"), b = t.closest("[data-bio]"), tr = t.closest("[data-tree]");
  if (w) openPanel(w.dataset.w); else if (b) openBio(+b.dataset.bio, openPanel);
  else if (tr) { goTo("tree"); treeModes.set("chrono"); setTimeout(() => $("#tf-per [data-p=" + tr.dataset.tree + "]").click(), 500); }
});
// подсветка текущего раздела
const tocLinks = $$("[data-toc]"), seen = new Map();
const tocIO = new IntersectionObserver((es) => {
  es.forEach((e) => seen.set(e.target.id, e.isIntersecting));
  const cur = TOC.map(([id]) => id).find((id) => seen.get(id));
  if (!cur) return;
  tocLinks.forEach((a) => { const on = a.dataset.toc === cur; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
  const a = tocLinks.find((x) => x.dataset.toc === cur), toc = $("#toc");
  if (a && toc.scrollWidth > toc.clientWidth + 4) toc.scrollTo({ left: a.offsetLeft - 24, behavior: RM ? "auto" : "smooth" });
}, { rootMargin: "-30% 0px -60% 0px" });
TOC.forEach(([id]) => tocIO.observe($("#" + id)));
// липкая панель с CTA, когда hero ушёл
const abar = $("#abar");
new IntersectionObserver(([e]) => {
  const on = !e.isIntersecting && e.boundingClientRect.top < 0;
  document.body.classList.toggle("abar-on", on); abar.setAttribute("aria-hidden", String(!on));
  $$("[tabindex]", abar).forEach((x) => (x.tabIndex = on ? 0 : -1));
}).observe($("#profile"));

/* ---------- hover card на картинах ---------- */
const HC_SEL = ".wk[data-w],.pr-w [data-w],.mw [data-w],.nd[data-open],.vt-leaf[data-open],.tl-w[data-open]";
attachHoverCard(app, {
  selector: HC_SEL,
  getPainting: (el) => { const id = el.dataset.w || el.dataset.open, w = WORKS.find((x) => x.id === id); if (!w) return null;
    return { img: imageUrl(id, IMG_W.large) || thumb(w), title: w.t, artist: ARTIST.name, year: w.y, movement: w.mv, owned: w.state !== "none", extra: ST[w.state] + (w.key ? " · ключевая работа" : "") }; },
});

/* ---------- старт: старые ссылки ?tab= и #хеш ведут к разделу или аккордеону ---------- */
const t0 = q.get("tab") || (location.hash || "").slice(1);
if (t0 && $("#" + t0)) setTimeout(() => goTo(t0, false), 60);
if (askedArtist && askedArtist !== ARTIST.id) setTimeout(() => toast("Для этого художника демо-данных пока нет — показан Ван Гог"), 700);
document.title = ARTIST.name + " — Музей художника · Heart Gallery";
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h && $("#" + h)) goTo(h); });

bindHeader();
