import { get, subscribe } from "../../assets/js/core/state.js";
import { bindHeader } from "../../assets/js/core/header.js";
import { FAMILIES, ASPECTS, ASPECT_KEYS } from "../../assets/js/core/aspects.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { pageHref } from "../../assets/js/core/links.js";
import "../../assets/js/painting-modal.js";
import { renderDistillTab, preselectArt } from "./distill.js";
import { renderTransmuteTab, setCatalyst, getCatalystState, preselectArt as preselectTransmute } from "./transmute.js";
import { renderTreeTab } from "./tree.js";
import { renderChestsTab } from "./chests.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const TABS = ["distill", "transmute", "tree", "chests"];
const FAMILY_ORDER = ["elements", "world", "human", "spirit"];
let curTab = null;

/* ---------- Состояние (схема 5: state.workshop.ess, state.workshop.chests[]) ---------- */
function snap() {
  const s = get();
  const ws = s.workshop || {};
  const ess = ws.ess || {};
  const chestArr = Array.isArray(ws.chests) ? ws.chests : [];
  let echoChests = 0, revChests = 0;
  for (const c of chestArr) {
    if (!c) continue;
    if (c.kind === "echo") echoChests++;
    else if (c.kind === "revelation") revChests++;
  }
  return {
    coins: s.coins || 0,
    shards: s.shards || 0,
    echo: ws.echo || 0,
    essences: ess,
    chests: { echo: echoChests, revelation: revChests },
    copies: Object.values(s.owned || {}).reduce((acc, o) => acc + Math.max(0, (o && o.n ? o.n : 0) - 1), 0),
    ownedCount: Object.keys(s.owned || {}).length,
  };
}

/* ---------- Кошелёк в .bar ---------- */
const shown = { coins: 0, shards: 0, echo: 0 };
function renderWallet(animate = true) {
  const st = snap();
  const anim = animate && !reducedMotion();
  for (const k of ["coins", "shards", "echo"]) {
    const el = $("#bal-" + k); if (!el) continue;
    const b = el.querySelector("b"), from = shown[k], to = st[k];
    if (!anim || from === to) { b.textContent = fmt(to); shown[k] = to; continue; }
    el.classList.remove("pulse", "minus"); void el.offsetWidth; el.classList.add(to > from ? "pulse" : "minus");
    const t0 = performance.now(); shown[k] = to;
    const step = (now) => {
      const u = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - u, 3);
      b.textContent = fmt(from + (to - from) * e);
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  $("#bal-coins").setAttribute("aria-label", fmt(st.coins) + " монет");
  $("#bal-shards").setAttribute("aria-label", fmt(st.shards) + " осколков");
  $("#bal-echo").setAttribute("aria-label", fmt(st.echo) + " эха");
  const totalChests = st.chests.echo + st.chests.revelation;
  const badge = $("#t-chests-badge");
  if (badge) {
    const wasHidden = badge.hidden;
    const prevTxt = badge.textContent;
    badge.hidden = totalChests <= 0;
    badge.textContent = String(totalChests);
    if (wasHidden !== badge.hidden || prevTxt !== badge.textContent) requestAnimationFrame(moveInd);
  }
}

/* ---------- Тосты ---------- */
function toast(html, ms = 2600) {
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html;
  $("#toasts").appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, ms);
}

/* ---------- Поповер правил «i» ---------- */
function initInfo() {
  const pop = $("#ws-pop"), btn = $("#ws-info");
  pop.innerHTML =
    "<h4>Как устроена Мастерская</h4>" +
    "<p>Здесь копии картин превращаются в ресурсы алхимии, а аспекты — в новые работы и ветви Древа Эха.</p>" +
    "<dl>" +
      "<div><dt>Перегонка</dt><dd>Растворяет копию картины в эссенции её аспектов (16 видов) и Эхо.</dd></div>" +
      "<div><dt>Трансмутация</dt><dd>Соединяет несколько карт одной редкости с эссенцией-катализатором в карту следующей редкости с нужным главным аспектом.</dd></div>" +
      "<div><dt>Древо Эха</dt><dd>4 ветви по семействам аспектов. Узлы открываются за Эхо и эссенции, дают пассивные бонусы и сундуки.</dd></div>" +
      "<div><dt>Сундуки</dt><dd>Сундуки Эха и Сундуки Откровения — единственный источник Божественных картин.</dd></div>" +
    "</dl>" +
    '<div class="fams">' + FAMILY_ORDER.map((fk) => {
      const f = FAMILIES[fk];
      return '<span class="fam-pill"><i class="fdot" style="--fc:' + f.css + '"></i>' + esc(f.label) + "</span>";
    }).join("") + "</div>";
  const set = (open) => { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); set(pop.hidden); });
  document.addEventListener("click", (e) => { if (!pop.hidden && !pop.contains(e.target)) set(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { set(false); btn.focus(); } });
}

/* ---------- Полка эссенций (16 колб в 4 семействах, плавный уровень жидкости) ---------- */
const prevEss = {};
let shelfReady = false;

function buildShelfDom() {
  const groups = FAMILY_ORDER.map((fk) => {
    const fam = FAMILIES[fk];
    const items = ASPECT_KEYS.filter((k) => ASPECTS[k].family === fk);
    const vials = items.map((k) => {
      const a = ASPECTS[k];
      return '<div class="vial is-empty" data-vial="' + k + '" style="--fc:' + fam.css + '" title="' + esc(a.label + " — " + a.desc) + '">' +
        '<span class="vial-fill" aria-hidden="true"></span>' +
        '<span class="vial-g" aria-hidden="true">' + a.glyph + "</span>" +
        '<span class="vial-l">' + esc(a.label) + "</span>" +
        '<span class="vial-n">0</span>' +
      "</div>";
    }).join("");
    return '<div class="fam-group" data-fam="' + fk + '" style="--fc:' + fam.css + '">' +
      '<div class="fam-h"><i class="fdot" aria-hidden="true"></i><span class="eyebrow">' + esc(fam.label) + '</span><span class="fam-n">0</span></div>' +
      '<div class="vials">' + vials + "</div>" +
    "</div>";
  }).join("");
  $("#shelf").innerHTML =
    '<div class="shelf-h"><span class="eyebrow">Полка эссенций<span class="shelf-hint" id="shelf-hint" hidden> · клик по колбе — катализатор</span></span><span class="shelf-sum" id="shelf-sum"><b>0</b> / 16 видов · <b>0</b> эссенций</span></div>' +
    '<div class="shelf-groups">' + groups + "</div>";
  $("#shelf").addEventListener("click", (e) => {
    if (curTab !== "transmute") return;
    const vial = e.target.closest("[data-vial]");
    if (vial) setCatalyst(vial.dataset.vial);
  });
  $("#shelf").addEventListener("keydown", (e) => {
    if (curTab !== "transmute" || (e.key !== "Enter" && e.key !== " ")) return;
    const vial = e.target.closest("[data-vial]");
    if (vial) { e.preventDefault(); setCatalyst(vial.dataset.vial); }
  });
  shelfReady = true;
}

function syncShelfCatalyst() {
  const shelf = $("#shelf");
  if (!shelf || !shelfReady) return;
  const on = curTab === "transmute";
  shelf.classList.toggle("is-catalyst-mode", on);
  const hint = $("#shelf-hint");
  if (hint) hint.hidden = !on;
  const { catalyst, cost } = on ? getCatalystState() : { catalyst: null, cost: 0 };
  const ess = snap().essences;
  shelf.querySelectorAll("[data-vial]").forEach((el) => {
    const k = el.dataset.vial;
    const active = on && catalyst === k;
    el.classList.toggle("is-cat-active", active);
    el.classList.toggle("is-cat-short", active && (ess[k] || 0) < cost);
    if (on) {
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-pressed", String(active));
    } else {
      el.removeAttribute("role");
      el.removeAttribute("tabindex");
      el.removeAttribute("aria-pressed");
    }
  });
}

function vialLevel(n, scaleMax) {
  if (!(n > 0)) return 0;
  return Math.min(100, Math.round(14 + 86 * (Math.log1p(n) / Math.log1p(Math.max(1200, scaleMax)))));
}

function renderShelf(animate = true) {
  if (!shelfReady) buildShelfDom();
  const st = snap();
  const anim = animate && !reducedMotion();
  let kinds = 0, total = 0, maxEss = 0;
  for (const k of ASPECT_KEYS) {
    const n = st.essences[k] || 0;
    if (n > 0) kinds++;
    if (n > maxEss) maxEss = n;
    total += n;
  }
  const sumEl = $("#shelf-sum");
  if (sumEl) sumEl.innerHTML = "<b>" + kinds + "</b> / 16 видов · <b>" + fmt(total) + "</b> эссенций";

  for (const fk of FAMILY_ORDER) {
    const items = ASPECT_KEYS.filter((k) => ASPECTS[k].family === fk);
    const famSum = items.reduce((acc, k) => acc + (st.essences[k] || 0), 0);
    const famEl = $('[data-fam="' + fk + '"] .fam-n', $("#shelf"));
    if (famEl) famEl.textContent = fmt(famSum);
    for (const k of items) {
      const n = st.essences[k] || 0;
      const old = prevEss[k] ?? n;
      prevEss[k] = n;
      const el = $('[data-vial="' + k + '"]', $("#shelf"));
      if (!el) continue;
      el.classList.toggle("is-empty", n <= 0);
      const fill = el.querySelector(".vial-fill");
      if (fill) fill.style.setProperty("--lvl", vialLevel(n, maxEss) + "%");
      const numEl = el.querySelector(".vial-n");
      if (numEl) numEl.textContent = fmt(n);
      if (anim && n > old) {
        el.classList.remove("is-rising");
        void el.offsetWidth;
        el.classList.add("is-rising");
        const oldDelta = el.querySelector(".vial-delta");
        if (oldDelta) oldDelta.remove();
        const d = document.createElement("span");
        d.className = "vial-delta";
        d.textContent = "+" + fmt(n - old);
        el.appendChild(d);
        setTimeout(() => d.remove(), 1150);
      }
    }
  }
  syncShelfCatalyst();
}

/* ---------- Чертёжные SVG-схемы («лаборатория в музее») ---------- */
function svgDistill() {
  return '<svg viewBox="0 0 200 200" fill="none" aria-hidden="true">' +
    '<circle cx="100" cy="100" r="82" stroke="var(--border)" stroke-width="1"/>' +
    '<path d="M84 36h32M90 36v36l-30 56a26 26 0 0 0 23 38h34a26 26 0 0 0 23-38l-30-56V36" stroke="var(--text-dim)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M68 134h64" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="3 3"/>' +
    '<line x1="128" y1="88" x2="140" y2="88" stroke="var(--border-strong)" stroke-width="1"/>' +
    '<line x1="132" y1="104" x2="144" y2="104" stroke="var(--border-strong)" stroke-width="1"/>' +
    '<line x1="136" y1="120" x2="148" y2="120" stroke="var(--border-strong)" stroke-width="1"/>' +
    '<circle cx="94" cy="148" r="2.2" fill="var(--asp-elements)" opacity=".75"/>' +
    '<circle cx="106" cy="144" r="1.8" fill="var(--asp-spirit)" opacity=".75"/>' +
    '<circle cx="100" cy="154" r="1.5" fill="var(--asp-world)" opacity=".75"/>' +
  "</svg>";
}

function svgTransmute() {
  let ticks = "";
  for (let i = 0; i < 36; i++) {
    const a = (i * 10) * Math.PI / 180;
    const major = i % 9 === 0;
    const r1 = major ? 76 : 80, r2 = 86;
    const x1 = (100 + Math.cos(a) * r1).toFixed(1), y1 = (100 + Math.sin(a) * r1).toFixed(1);
    const x2 = (100 + Math.cos(a) * r2).toFixed(1), y2 = (100 + Math.sin(a) * r2).toFixed(1);
    ticks += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (major ? "var(--text-dim)" : "var(--border-strong)") + '" stroke-width="' + (major ? "1.2" : "1") + '"/>';
  }
  return '<svg viewBox="0 0 200 200" fill="none" aria-hidden="true">' +
    '<circle cx="100" cy="100" r="86" stroke="var(--border-strong)" stroke-width="1"/>' +
    '<circle cx="100" cy="100" r="64" stroke="var(--border)" stroke-width="1" stroke-dasharray="2 4"/>' +
    '<circle cx="100" cy="100" r="26" stroke="var(--text-dim)" stroke-width="1.1"/>' +
    '<line x1="100" y1="22" x2="100" y2="74" stroke="var(--border)" stroke-width="1"/>' +
    '<line x1="100" y1="126" x2="100" y2="178" stroke="var(--border)" stroke-width="1"/>' +
    '<line x1="22" y1="100" x2="74" y2="100" stroke="var(--border)" stroke-width="1"/>' +
    '<line x1="126" y1="100" x2="178" y2="100" stroke="var(--border)" stroke-width="1"/>' +
    ticks +
    '<circle cx="100" cy="36" r="3.2" fill="var(--asp-elements)"/>' +
    '<circle cx="164" cy="100" r="3.2" fill="var(--asp-world)"/>' +
    '<circle cx="100" cy="164" r="3.2" fill="var(--asp-human)"/>' +
    '<circle cx="36" cy="100" r="3.2" fill="var(--asp-spirit)"/>' +
    '<circle cx="100" cy="100" r="3" stroke="var(--text-dim)" stroke-width="1.1"/>' +
  "</svg>";
}

function svgTree() {
  return '<svg viewBox="0 0 200 200" fill="none" aria-hidden="true">' +
    '<line x1="100" y1="176" x2="100" y2="34" stroke="var(--border-strong)" stroke-width="1.2"/>' +
    '<path d="M100 148 C74 140 54 122 44 92 C40 78 58 58 100 34" stroke="var(--asp-elements)" stroke-width="1.15" opacity=".75"/>' +
    '<path d="M100 148 C82 130 72 108 70 84 C70 68 82 52 100 34" stroke="var(--asp-world)" stroke-width="1.15" opacity=".75"/>' +
    '<path d="M100 148 C118 130 128 108 130 84 C130 68 118 52 100 34" stroke="var(--asp-human)" stroke-width="1.15" opacity=".75"/>' +
    '<path d="M100 148 C126 140 146 122 156 92 C160 78 142 58 100 34" stroke="var(--asp-spirit)" stroke-width="1.15" opacity=".75"/>' +
    '<circle cx="44" cy="92" r="3.5" fill="var(--bg)" stroke="var(--asp-elements)" stroke-width="1.3"/>' +
    '<circle cx="70" cy="84" r="3.5" fill="var(--bg)" stroke="var(--asp-world)" stroke-width="1.3"/>' +
    '<circle cx="130" cy="84" r="3.5" fill="var(--bg)" stroke="var(--asp-human)" stroke-width="1.3"/>' +
    '<circle cx="156" cy="92" r="3.5" fill="var(--bg)" stroke="var(--asp-spirit)" stroke-width="1.3"/>' +
    '<circle cx="100" cy="176" r="4" fill="var(--bg)" stroke="var(--text-dim)" stroke-width="1.2"/>' +
    '<circle cx="100" cy="34" r="7" fill="var(--bg)" stroke="var(--text)" stroke-width="1.25"/>' +
    '<circle cx="100" cy="34" r="2.2" fill="var(--text)"/>' +
  "</svg>";
}

function svgChest(kind) {
  const accent = kind === "revelation" ? "var(--rar-legendary)" : "var(--asp-spirit)";
  return '<svg viewBox="0 0 80 80" fill="none" aria-hidden="true">' +
    '<rect x="14" y="26" width="52" height="36" rx="4" stroke="var(--text-dim)" stroke-width="1.2"/>' +
    '<path d="M14 38h52" stroke="var(--border-strong)" stroke-width="1"/>' +
    '<path d="M22 26v-5a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v5" stroke="var(--border-strong)" stroke-width="1.1"/>' +
    '<circle cx="40" cy="38" r="4.5" fill="var(--bg)" stroke="' + accent + '" stroke-width="1.3"/>' +
    (kind === "revelation" ? '<circle cx="40" cy="38" r="1.5" fill="' + accent + '"/>' : "") +
  "</svg>";
}

/* ---------- Рендер 4 вкладок ---------- */
function renderDistill() {
  renderDistillTab($("#tab-distill"), { toast, svgDistill });
}

function renderTransmute() {
  renderTransmuteTab($("#tab-transmute"), { toast, syncShelf: syncShelfCatalyst });
}

function renderTree() {
  renderTreeTab($("#tab-tree"), { toast });
}

function renderChests() {
  renderChestsTab($("#tab-chests"), { toast, svgChest });
}

function render(tab) {
  if (tab === "distill") renderDistill();
  if (tab === "transmute") renderTransmute();
  if (tab === "tree") renderTree();
  if (tab === "chests") renderChests();
  syncShelfCatalyst();
}

/* ---------- Вкладки (?tab=distill|transmute|tree|chests) ---------- */
function setURL(tab) {
  const u = new URL(location.href);
  u.searchParams.set("tab", tab);
  history.replaceState(null, "", u);
}

function moveInd() {
  const on = $('.tab[aria-selected="true"]'); const ind = $(".tab-ind");
  if (!on || !ind) return;
  ind.style.width = on.offsetWidth + "px";
  ind.style.transform = "translateX(" + on.offsetLeft + "px)";
}

function showTab(tab, { push = true, focus = false } = {}) {
  if (!TABS.includes(tab)) tab = "distill";
  const prev = curTab; if (prev === tab) return; curTab = tab;
  const dir = prev ? (TABS.indexOf(tab) > TABS.indexOf(prev) ? 1 : -1) : 0;
  $$(".tab").forEach((b) => {
    const on = b.dataset.tab === tab;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  });
  moveInd();
  const next = $("#tab-" + tab);
  const swap = () => {
    $$(".panel").forEach((p) => { if (p !== next) { p.hidden = true; p.classList.remove("enter", "leave"); } });
    render(tab);
    next.hidden = false;
    next.style.setProperty("--dx", (dir || 1) * 24 + "px");
    next.classList.remove("enter"); void next.offsetWidth;
    if (dir) next.classList.add("enter");
    if (focus) next.focus({ preventScroll: true });
  };
  if (prev && dir) {
    const old = $("#tab-" + prev);
    old.style.setProperty("--dx", dir * 24 + "px");
    old.classList.add("leave");
    setTimeout(swap, 170);
  } else swap();
  if (push) setURL(tab);
  const bar = $("#bar");
  if (prev && bar.getBoundingClientRect().top <= 1) scrollTo({ top: $(".head").offsetHeight, behavior: "smooth" });
}

function initTabs() {
  $$(".tab").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  $(".tabs").addEventListener("keydown", (e) => {
    const i = TABS.indexOf(curTab); let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % TABS.length;
    if (e.key === "ArrowLeft") j = (i + TABS.length - 1) % TABS.length;
    if (e.key === "Home") j = 0;
    if (e.key === "End") j = TABS.length - 1;
    if (j !== null) { e.preventDefault(); showTab(TABS[j]); $("#t-" + TABS[j]).focus(); }
  });
  $$(".panel").forEach((p) => (p.tabIndex = -1));
  addEventListener("resize", moveInd);
  const bar = $("#bar");
  const io = new IntersectionObserver(([e]) => bar.classList.toggle("stuck", e.intersectionRatio < 1), { threshold: [1], rootMargin: "-1px 0px 0px 0px" });
  io.observe(bar);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go-tab]");
    if (b) showTab(b.dataset.goTab);
  });
}

/* ---------- Старт ---------- */
function boot() {
  bindHeader();
  initInfo();
  initTabs();
  renderWallet(false);
  renderShelf(false);
  const q = new URLSearchParams(location.search);
  const art = q.get("art");
  const tab = q.get("tab") || "distill";
  if (art && tab === "transmute") preselectTransmute(art, { toast });
  else if (art) preselectArt(art, { toast });
  showTab(tab, { push: false });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  subscribe(() => {
    renderWallet(true);
    renderShelf(true);
    if (curTab) render(curTab);
  });
}

boot();
