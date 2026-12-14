// Heart Gallery · Автор. Страница-музей художника (демо: Ван Гог).
import { $, $$, ic, toast, countUp, lsGet, lsSet } from "../../assets/js/core/ui.js";
import { ARTIST } from "./assets/data.js";
import { heroHTML, bioHTML, openBio, periodsHTML, worksHTML, initWorks, geoHTML, initGeo, factsHTML, initFacts, extrasHTML, secH } from "./assets/sections.js";
import { treeHTML, initTree, ORDER } from "./assets/tree.js";
import { modesBarHTML, initTreeModes } from "./assets/tree-modes.js";
import { WORKS } from "./assets/data.js";
import { thumb } from "./assets/thumbs.js";
import { imageUrl, BY_ID as CATALOG, IMG_W } from "../../assets/js/catalog/index.js";
import { openPainting } from "../../assets/js/painting-modal.js";
import { challengeHTML, initChallenge } from "./assets/challenge.js";
import { bindHeader } from "../../assets/js/core/header.js";

/* ---------- меню проектов ---------- */
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js

/* ---------- параметры ---------- */
const q = new URLSearchParams(location.search);
const askedArtist = q.get("artist"), FAV = "hg-author-fav-" + ARTIST.id;
const TABS = [["bio", "Биография"], ["tree", "Древо"], ["periods", "Периоды"], ["works", "Картины"], ["map", "География"], ["facts", "Факты"], ["more", "Связи"], ["chal", "Испытание"], ["coll", "Коллекция"]];

/* ---------- каркас ---------- */
const app = $("#app");
app.innerHTML = heroHTML(lsGet(FAV, false)) +
  `<div class="bar" id="bar"><div class="tabs" id="tabs" role="tablist" aria-label="Разделы страницы автора">${TABS.map(([id, n]) => `<button class="tab" role="tab" data-tab="${id}" aria-selected="false">${n}</button>`).join("")}<span class="tab-ind" aria-hidden="true"></span></div></div>` +
  bioHTML() +
  `<section class="sec" id="tree">${secH("Chronotree", "Древо <em>творческой жизни</em>", "Ветви — периоды, узлы — картины. Нажмите на картину, чтобы открыть подробности.")}${modesBarHTML()}<div class="card0 treec" id="treeroot">${treeHTML()}</div><div class="card0 vtc" id="vtree" hidden></div><div class="card0 tlc" id="ttl" hidden></div></section>` +
  periodsHTML() + worksHTML() + geoHTML() + factsHTML() + extrasHTML();
$("#chal").innerHTML = challengeHTML();

/* ---------- прогресс и счётчики ---------- */
requestAnimationFrame(() => { $$("[data-mp]").forEach((i) => i.style.setProperty("--p", i.dataset.mp + "%")); });
$$("[data-cu]").forEach((n) => countUp(n, +n.dataset.cu, 1000));

/* ---------- избранное ---------- */
const fav = $("#fav");
fav.onclick = () => { const on = !lsGet(FAV, false); lsSet(FAV, on); fav.classList.toggle("on", on); fav.setAttribute("aria-pressed", on); fav.innerHTML = ic("heart", 14, on) + " <span>" + (on ? "В избранном" : "Добавить в избранное") + "</span>"; toast(on ? "Ван Гог добавлен в избранное" : "Удалён из избранного"); };

/* ---------- древо и общая модалка «Подробнее» (шаг 8: боковая панель произведения убрана) ---------- */
// Любой клик по картине на странице открывает модалку из assets/js/painting-modal.js (как в магазине)
function openPanel(id) {
  const w = WORKS.find((x) => x.id === id); if (!w) return;
  if (tree && tree.select) tree.select(id);
  const img = imageUrl(id, IMG_W.large) || thumb(w);
  openPainting(CATALOG.has(id) ? id : { title: w.t, year: String(w.y), artistName: ARTIST.name, text: w.note, img }, { img });
}
const tree = initTree($("#treeroot"), { open: (id) => openPanel(id) });
const treeModes = initTreeModes($("#tree"), { open: (id) => openPanel(id) });
const go = (id, smooth = true) => { const n = $("#" + id); if (n && n.scrollIntoView) n.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" }); };
$("#study").onclick = () => { go("tree"); treeModes.set("chrono"); setTimeout(() => { tree.focus(ORDER[0].id); openPanel(ORDER[0].id); }, 700); };

initWorks(app); initGeo(app, openPanel); initFacts(app); initChallenge(app);

app.addEventListener("click", (e) => {
  const t = e.target, w = t.closest(".wk,.pr-w button,.mw button"), b = t.closest("[data-bio]"), tr = t.closest("[data-tree]");
  if (w) openPanel(w.dataset.w); else if (b) openBio(+b.dataset.bio, openPanel);
  else if (tr) { go("tree"); treeModes.set("chrono"); setTimeout(() => $("#tf-per [data-p=" + tr.dataset.tree + "]").click(), 500); }
});

/* ---------- вкладки-пилюли и отслеживание раздела ---------- */
const tabsEl = $("#tabs"), ind = $(".tab-ind");
const move = () => { const b = $("[aria-selected=true]", tabsEl); if (!b) { ind.style.width = "0px"; return; } ind.style.width = b.offsetWidth + "px"; ind.style.transform = "translateX(" + b.offsetLeft + "px)"; tabsEl.scrollTo && tabsEl.scrollTo({ left: b.offsetLeft - 60, behavior: "smooth" }); };
const pick = (id) => { $$("[data-tab]", tabsEl).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === id)); move(); };
tabsEl.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; go(b.dataset.tab); try { history.replaceState(null, "", "?tab=" + b.dataset.tab + (askedArtist ? "&artist=" + encodeURIComponent(askedArtist) : "")); } catch (x) {} });
addEventListener("resize", move);
let tick = 0;
addEventListener("scroll", () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; let cur = null; TABS.forEach(([id]) => { const n = $("#" + id); if (n && n.getBoundingClientRect().top < innerHeight * 0.35) cur = id; }); pick(cur); }); }, { passive: true });

/* ---------- старт ---------- */
const t0 = q.get("tab") || (location.hash || "").slice(1);
if (t0 && $("#" + t0)) setTimeout(() => { go(t0, false); t0 !== "profile" && pick(t0); }, 60);
if (askedArtist && askedArtist !== ARTIST.id) setTimeout(() => toast("Для этого художника демо-данных пока нет — показан Ван Гог"), 700);
document.title = ARTIST.name + " — Музей художника · Heart Gallery";

bindHeader();
