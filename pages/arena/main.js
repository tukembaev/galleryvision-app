// Heart Gallery · Арена — роутер вкладок (?tab=), баланс в шапке, меню проектов.
import { $, $$, renderBal, pillTabs, modal, ic } from "./assets/ui.js";
import * as home from "./assets/home.js";
import * as friends from "./assets/friends.js";
import * as battles from "./assets/battles.js";
import * as trials from "./assets/trials.js";
import * as train from "./assets/train.js";
import { bindHeader } from "../../assets/js/core/header.js";

const TABS = { home, friends, battles, trials, train }; const ORDER = Object.keys(TABS);
const view = $("#view"); let cur = null;
const params = () => Object.fromEntries(new URLSearchParams(location.search));
const tabOf = () => (ORDER.includes(params().tab) ? params().tab : "home");

async function show(tab, p = {}, push = true) {
  const dir = cur === null ? 0 : Math.sign(ORDER.indexOf(tab) - ORDER.indexOf(cur)) || 0;
  if (push) { const q = new URLSearchParams({ tab, ...p }); history.pushState(null, "", "?" + q); }
  tabs.pick(tab, true); document.title = $("[data-tab=" + tab + "]").textContent + " — Арена · Heart Gallery";
  if (cur !== null) { view.style.setProperty("--dx", -dir * 24 + "px"); view.classList.add("leave"); await new Promise((r) => setTimeout(r, 170)); view.classList.remove("leave"); }
  cur = tab; view.style.setProperty("--dx", dir * 24 + "px"); view.classList.remove("enter"); view.innerHTML = ""; window.scrollTo({ top: Math.min(scrollY, 160) });
  TABS[tab].render(view, { params: p, go });
  void view.offsetWidth; view.classList.add("enter");
}
const go = (tab, p) => show(tab, p || {});
const tabs = pillTabs($("#tabs"), (id) => show(id, {}));
window.addEventListener("popstate", () => show(tabOf(), params(), false));
window.addEventListener("resize", () => tabs.move());

/* Меню проектов */
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js
$("#econ-btn").onclick = () => home.econModal();
$("#streak-chip").onclick = () => go("trials", {});

renderBal(true);
bindHeader();
const p0 = params(); show(tabOf(), p0, false);
requestAnimationFrame(() => tabs.move());
document.fonts && document.fonts.ready.then(() => tabs.move());
