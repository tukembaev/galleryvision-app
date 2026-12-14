// Heart Gallery · Арена — главный экран с тремя режимами и роутер по адресу: #trials[/сегмент], #training[/игра], #friends[/сегмент].
// Старые ссылки ?tab=home|friends|trials|train (+ go= / mode= / card= / cmp=) распознаются и переписываются в новый адрес.
import { $, renderBal, ic } from "./assets/ui.js";
import * as home from "./assets/home.js";
import * as trials from "./assets/trials.js";
import * as train from "./assets/train.js";
import * as friends from "./assets/friends.js";
import { bindHeader } from "../../assets/js/core/header.js";

const MODES = { trials: { name: "Испытания", mod: trials }, training: { name: "Тренировка", mod: train }, friends: { name: "С друзьями", mod: friends } };
const ALIAS = { trials: "trials", trial: "trials", train: "training", training: "training", practice: "training", friends: "friends", friend: "friends" }; // home, main и всё неизвестное → главный экран
const view = $("#view"), main = $(".arena"), crumb = $("#crumb");
let cur = null, seq = 0;

function parse() {
  const q = Object.fromEntries(new URLSearchParams(location.search));
  let h = location.hash.replace(/^#\/?/, ""), hq = ""; const qi = h.indexOf("?"); if (qi >= 0) { hq = h.slice(qi + 1); h = h.slice(0, qi); }
  const params = { ...q, ...Object.fromEntries(new URLSearchParams(hq)) };
  let [m, sub] = h.split("/"); let legacy = false;
  if (!m && q.tab) { m = q.tab; legacy = true; }
  const mode = Object.hasOwn(ALIAS, m || "") ? ALIAS[m] : "";
  if (legacy) { if (mode === "trials" && params.go === "trial") sub = "tower"; if (mode === "training" && params.mode) sub = params.mode; }
  delete params.tab; delete params.go; if (mode === "training") delete params.mode;
  return { mode, sub: mode ? sub || "" : "", params, legacy };
}
const urlOf = (mode, sub, p) => location.pathname + (mode ? "#" + [mode, sub].filter(Boolean).join("/") + (p && Object.keys(p).length ? "?" + new URLSearchParams(p) : "") : "");

function setCrumb(mode) {
  main.classList.toggle("in-mode", !!mode);
  crumb.innerHTML = mode ? `<button class="back-btn" id="back" type="button">${ic("arrow", 13)} Арена</button><span class="crumb-sep">/</span><b class="crumb-t">${MODES[mode].name}</b>` : `<span class="eyebrow">Выберите режим</span>`;
  document.title = (mode ? MODES[mode].name + " — " : "") + "Арена · Heart Gallery";
}

async function show(r, animate = true) {
  const prev = cur, my = ++seq, prevSub = prev ? prev.sub : ""; cur = { mode: r.mode, sub: r.sub };
  const changed = !prev || prev.mode !== r.mode;
  const dir = !prev ? 0 : changed ? (r.mode ? 1 : -1) : 0;
  setCrumb(r.mode);
  if (animate && prev && changed) { view.style.setProperty("--dx", -dir * 24 + "px"); view.classList.add("leave"); await new Promise((res) => setTimeout(res, 150)); view.classList.remove("leave"); }
  if (my !== seq) return; // за время анимации пользователь ушёл дальше
  view.style.setProperty("--dx", dir * 24 + "px"); view.classList.remove("enter"); view.onclick = null; view.onkeydown = null; view.innerHTML = "";
  if (changed || prevSub !== r.sub) window.scrollTo({ top: 0 });
  const ctx = {
    params: r.params, sub: r.sub, nav,
    setSub: (s) => { cur.sub = s; history.replaceState(null, "", urlOf(r.mode, s, r.params)); }, // смена сегмента внутри режима: без новой записи и без перерисовки
  };
  (r.mode ? MODES[r.mode].mod : home).render(view, ctx);
  void view.offsetWidth; view.classList.add("enter");
}
/** Перейти в режим (mode = "" — главный экран) и добавить запись в историю: «Назад» вернёт на предыдущий экран. */
function nav(mode, sub = "", params = {}) {
  mode = Object.hasOwn(MODES, mode) ? mode : "";
  history.pushState(null, "", urlOf(mode, sub, params));
  return show({ mode, sub: mode ? sub : "", params }, true);
}
window.addEventListener("popstate", () => show(parse(), true));

crumb.addEventListener("click", (e) => { if (e.target.closest("#back")) nav(""); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js
$("#econ-btn").onclick = () => home.econModal();
$("#streak-chip").onclick = () => nav("trials", "daily");

renderBal(true);
bindHeader();
const r0 = parse();
if (r0.legacy) history.replaceState(null, "", urlOf(r0.mode, r0.sub, r0.params)); // ?tab=… → #…
show(r0, false);
