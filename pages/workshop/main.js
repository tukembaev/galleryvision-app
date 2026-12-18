import { get, subscribe } from "../../assets/js/core/state.js";
import { bindHeader } from "../../assets/js/core/header.js";
import { fmt } from "../../assets/js/core/ui.js";
import "../../assets/js/painting-modal.js";
import { renderTransmuteTab, preselectArt as preselectTransmute } from "./transmute.js";
import { renderTreeTab } from "./tree.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const TABS = ["tree", "transmute"];
const TAB_ALIAS = { tree: "tree", transmute: "transmute", distill: "transmute", chests: "tree" };
const COPY = {
  infoTitle: "Как устроена Мастерская",
  infoLead: "Два режима: Древо Эха — созвездие сундуков, и трансмутация — соединение карт в работу следующей редкости.",
  tree: "Каждый узел — сундук. Купите его за монеты, заполните слоты картами с нужными аспектами и выберите исход. Пройденный узел зажигает путь дальше, четыре вершины открывают Сердце.",
  transmute: "Несколько карт одной редкости дают карту следующей. Аспект результата складывается из вложенных карт, плата — осколки.",
};

let curTab = null;

function resolveTab(raw) {
  return TAB_ALIAS[raw] || "tree";
}
function snap() {
  const s = get();
  return { coins: s.coins || 0, shards: s.shards || 0 };
}

const shown = { coins: 0, shards: 0 };
function renderWallet(animate = true) {
  const st = snap();
  const anim = animate && !reducedMotion();
  for (const k of ["coins", "shards"]) {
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
}

function toast(html, ms = 2600) {
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html;
  $("#toasts").appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, ms);
}

function initInfo() {
  const pop = $("#ws-pop"), btn = $("#ws-info");
  pop.innerHTML =
    "<h4>" + COPY.infoTitle + "</h4><p>" + COPY.infoLead + "</p><dl>" +
    "<div><dt>Древо</dt><dd>" + COPY.tree + "</dd></div>" +
    "<div><dt>Трансмутация</dt><dd>" + COPY.transmute + "</dd></div>" +
    "</dl>";
  const set = (open) => { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); set(pop.hidden); });
  document.addEventListener("click", (e) => { if (!pop.hidden && !pop.contains(e.target)) set(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { set(false); btn.focus(); } });
}

function render(tab) {
  if (tab === "tree") renderTreeTab($("#tab-tree"), { toast });
  if (tab === "transmute") renderTransmuteTab($("#tab-transmute"), { toast });
}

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
  tab = resolveTab(tab);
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
    if (dir && !reducedMotion()) next.classList.add("enter");
    if (focus) next.focus({ preventScroll: true });
  };
  if (prev && dir && !reducedMotion()) {
    const old = $("#tab-" + prev);
    old.style.setProperty("--dx", dir * 24 + "px");
    old.classList.add("leave");
    setTimeout(swap, 170);
  } else swap();
  if (push) setURL(tab);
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

function boot() {
  bindHeader();
  initInfo();
  initTabs();
  renderWallet(false);
  const q = new URLSearchParams(location.search);
  const art = q.get("art");
  const tab = resolveTab(q.get("tab") || "tree");
  if (art && tab === "transmute") preselectTransmute(art, { toast });
  showTab(tab, { push: false });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  subscribe(() => { renderWallet(true); if (curTab) render(curTab); });
}
boot();
