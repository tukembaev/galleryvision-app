// Heart Gallery · Лидерборд: роутер (?tab=, ?mode=, ?cat=), шапка, переключатель идентичностей, пилюльные вкладки.
import { $, $$, el, esc, ic, fmt, toast, modal } from "../../assets/js/core/ui.js";
import { MODES, CATS, UPDATED } from "./assets/data.js";
import { reveal } from "./assets/parts.js";
import { viewMy, viewTop, viewWorld, viewFriends } from "./assets/views.js";
import { viewLeague, viewKnow, viewBattles, viewMoves, viewArtists, viewStats, viewAch, stopTimers } from "./assets/more.js";
import { openRules } from "./assets/rules.js";
import { get } from "../../assets/js/core/state.js";
import { plural } from "../../assets/js/core/format.js";
import { bindHeader } from "../../assets/js/core/header.js";

const TABS = [["my", "Моя позиция", viewMy], ["top", "Топ-3", viewTop], ["world", "Мир", viewWorld], ["friends", "Друзья", viewFriends], ["league", "Лига", viewLeague], ["knowledge", "Знатоки", viewKnow], ["battles", "Битвы", viewBattles], ["movements", "Направления", viewMoves], ["artists", "Художники", viewArtists], ["stats", "Статистика", viewStats], ["achievements", "Достижения", viewAch]];
const VIEWS = Object.fromEntries(TABS.map((t) => [t[0], t[2]]));
const q = new URLSearchParams(location.search);
const S = { mode: MODES[q.get("mode")] ? q.get("mode") : "collectors", tab: VIEWS[q.get("tab")] ? q.get("tab") : "my", cat: CATS.some((c) => c[0] === q.get("cat")) ? q.get("cat") : null, time: "all", mv: "imp", go: (t, o) => show(t, o) };
S.cat = S.cat || MODES[S.mode].cat;

/* ---------- меню проектов ---------- */
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js

/* ---------- каркас ---------- */
const head = $("#head");
head.innerHTML = `<h1 class="hero-slide"><em>Лидерборд.</em></h1><p class="hero-rise sub" style="animation-delay:120ms">Коллекционеры · Знатоки · Чемпионы</p>
<div class="ident hero-rise" id="ident" role="radiogroup" aria-label="Идентичность" style="animation-delay:200ms">${Object.values(MODES).map((m) => `<button class="id-c" role="radio" data-mode="${m.id}"><span class="id-i">${ic(m.icon, 22)}</span><span class="id-t"><b>${m.n}</b><small>${m.metric}</small></span><span class="id-r mono">№ ${fmt(m.my.rank)}</span><span class="id-d">${m.desc}</span></button>`).join("")}</div>
<div class="head-n hero-rise" style="animation-delay:260ms"><span class="mono">Обновлено ${UPDATED}</span><button class="txt-btn" data-rules>${ic("shield", 12)} Правила начисления</button></div>`;
$("#tabs").innerHTML = TABS.map(([id, n]) => `<button class="tab" role="tab" data-tab="${id}">${n}</button>`).join("") + `<span class="tab-ind" aria-hidden="true"></span>`;

/* ---------- вкладки-пилюли ---------- */
const ind = $(".tab-ind"), tabsEl = $("#tabs");
const move = () => { const b = $("[aria-selected=true]", tabsEl); if (!b) return; ind.style.width = b.offsetWidth + "px"; ind.style.transform = "translateX(" + b.offsetLeft + "px)"; tabsEl.scrollTo && tabsEl.scrollTo({ left: b.offsetLeft - 60, behavior: "smooth" }); };
function pick(id) { $$("[data-tab]", tabsEl).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === id)); move(); }
tabsEl.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab); });
window.addEventListener("resize", move);

function url() { const u = new URLSearchParams({ tab: S.tab, mode: S.mode }); if (S.tab === "world") u.set("cat", S.cat); try { history.replaceState(null, "", "?" + u); } catch (e) {} }
function paintIdent() { $$(".id-c").forEach((b) => { const on = b.dataset.mode === S.mode; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }); }

function show(tab, o = {}, first = false) {
  Object.assign(S, o); S.tab = tab; stopTimers(); pick(tab); url(); paintIdent();
  document.title = TABS.find((t) => t[0] === tab)[1] + " — Лидерборд · Heart Gallery";
  const v = $("#view"), draw = () => { const r = VIEWS[tab](S); v.innerHTML = r.html; v.className = "view enter"; r.after && r.after(v); reveal(v); };
  if (first) return draw();
  v.className = "view leave"; setTimeout(draw, 170);
}
$("#ident").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (!b || b.dataset.mode === S.mode) return; S.mode = b.dataset.mode; S.cat = MODES[S.mode].cat; toast("Режим: " + MODES[S.mode].n + " · " + MODES[S.mode].metric); show(S.tab, {}); });
document.addEventListener("click", (e) => { const r = e.target.closest("[data-rules]"), t = e.target.closest("#view [data-tab]"); if (r) openRules(); else if (t) show(t.dataset.tab, { cat: MODES[S.mode].cat }); });
$("#streak-chip").onclick = () => { const n = get().streak; toast("Серия: " + n + " " + plural(n, "день", "дня", "дней") + " подряд"); };
bindHeader();

requestAnimationFrame(() => show(S.tab, {}, true));
document.fonts && document.fonts.ready.then(move);
