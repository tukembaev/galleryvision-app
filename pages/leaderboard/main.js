// Heart Gallery · Лидерборд (шаг 8): две вкладки — «Рейтинг» и «Друзья». Компактная раскладка, мок-данные из assets/data.js.
import { $, $$, esc, ic, ava, fmt, toast, countUp } from "../../assets/js/core/ui.js";
import { CATS, COLS, MY, UPDATED, top, neighbors, FRIENDS, FRIEND_METRICS } from "./assets/data.js";
import { get } from "../../assets/js/core/state.js";
import { plural } from "../../assets/js/core/format.js";
import { bindHeader } from "../../assets/js/core/header.js";

const TABS = [["rating", "Рейтинг"], ["friends", "Друзья"]];
const q = new URLSearchParams(location.search);
const S = { tab: TABS.some((t) => t[0] === q.get("tab")) ? q.get("tab") : "rating", cat: CATS.some((c) => c[0] === q.get("cat")) ? q.get("cat") : "collection", fm: "pts" };

document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#modal").classList.contains("open") && $("#modal [data-close]").click(); } }); // меню разделов — core/nav.js

$("#head").innerHTML = '<h1 class="hero-slide"><em>Лидерборд.</em></h1><p class="hero-rise sub" style="animation-delay:120ms">Коллекционеры и знатоки · обновлено ' + UPDATED + "</p>";
$("#tabs").innerHTML = TABS.map(([id, n]) => '<button class="tab" role="tab" data-tab="' + id + '">' + n + "</button>").join("") + '<span class="tab-ind" aria-hidden="true"></span>';

/* ---------- части ---------- */
const chg = (n) => (n > 0 ? '<span class="chg up">' + ic("up", 10) + fmt(n) + "</span>" : n < 0 ? '<span class="chg dn">' + ic("down", 10) + fmt(-n) + "</span>" : '<span class="chg">' + ic("minus", 10) + "</span>");
const rk = (n) => '<span class="rk' + (n <= 3 ? " m" + n : "") + '">' + fmt(n) + "</span>";
const cell = (t, v) => '<span class="v' + (t === "pts" ? " pts" : "") + '">' + (t === "%" ? v + "%" : fmt(v)) + "</span>";
const row = (r, cat) => '<div class="lr' + (r.me ? " me" : "") + '">' + rk(r.rank) + '<span class="pl">' + ava(r.nick, r.c, "sm") + "<b>" + esc(r.nick) + (r.me ? ' <i class="me-t">вы</i>' : "") + "</b><small>ур. " + r.lv + "</small></span>" + chg(r.chg) + COLS[cat].map((c, k) => cell(c[1], r.vals[k])).join("") + "</div>";
const headRow = (cat) => '<div class="lr lh"><span>№</span><span>Игрок</span><span>Δ</span>' + COLS[cat].map((c) => "<span>" + c[0] + "</span>").join("") + "</div>";
const seg = (items, cur, attr) => '<div class="seg" role="radiogroup">' + items.map(([id, n]) => '<button type="button" role="radio" aria-checked="' + (id === cur) + '" class="' + (id === cur ? "on" : "") + '" data-' + attr + '="' + id + '">' + n + "</button>").join("") + "</div>";

function viewRating() {
  const cat = S.cat, my = MY[cat], pct = ((my.rank / my.total) * 100).toFixed(1).replace(".", ",");
  return '<div class="rt-top">' + seg(CATS, cat, "cat") + "</div>" +
    '<div class="rt"><section class="card0 tbl">' + headRow(cat) + top(cat).map((r) => row(r, cat)).join("") +
    '<div class="lr-gap"><span>…</span></div>' + neighbors(cat).map((r) => row(r, cat)).join("") + "</section>" +
    '<aside class="rt-side"><article class="card0 me-c"><p class="eyebrow">Моя позиция</p><div class="me-n"><b data-cu="' + my.rank + '">0</b>' + chg(my.d) + '</div><small class="muted">из ' + fmt(my.total) + " · топ " + pct + " %</small>" +
    '<div class="me-v"><span><b>' + fmt(my.vals[0]) + "</b>очков</span><span><b>" + fmt(my.vals[1]) + (COLS[cat][1][1] === "%" ? "%" : "") + "</b>" + COLS[cat][1][0].toLowerCase() + "</span></div>" +
    '<p class="me-next">' + ic("up", 11) + " до " + fmt(my.rank - 100) + "-го места — " + my.next + " очков</p></article>" +
    '<article class="card0 tip"><p class="eyebrow">Как начисляются очки</p><ul><li>Коллекция — ценность карточек по редкости.</li><li>Знания — уроки, повторения и испытания.</li><li>Неделя — очки за последние 7 дней.</li></ul></article></aside></div>';
}
function viewFriends() {
  const m = S.fm, rows = [...FRIENDS].sort((a, b) => b[m] - a[m]), mx = rows[0][m] || 1;
  return '<div class="rt-top">' + seg(FRIEND_METRICS, m, "fm") + '<span class="muted">' + FRIENDS.length + " " + plural(FRIENDS.length, "участник", "участника", "участников") + "</span></div>" +
    '<section class="card0 fr">' + rows.map((f, i) => '<div class="fl' + (f.me ? " me" : "") + '">' + rk(i + 1) + '<span class="pl">' + ava(f.n, f.c, "sm") + "<b>" + esc(f.name) + (f.me ? ' <i class="me-t">вы</i>' : "") + "</b><small>@" + esc(f.n) + " · ур. " + f.lv + "</small></span>" +
      '<span class="fl-bar"><i style="--p:' + Math.round((f[m] / mx) * 100) + '%"></i></span><span class="v pts">' + fmt(f[m]) + "</span></div>").join("") + "</section>";
}
const VIEWS = { rating: viewRating, friends: viewFriends };

/* ---------- вкладки-пилюли ---------- */
const tabsEl = $("#tabs"), ind = $(".tab-ind");
const move = () => { const b = $("[aria-selected=true]", tabsEl); if (!b) return; ind.style.width = b.offsetWidth + "px"; ind.style.transform = "translateX(" + b.offsetLeft + "px)"; };
function show(first) {
  $$("[data-tab]", tabsEl).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === S.tab)); move();
  const u = new URLSearchParams({ tab: S.tab }); if (S.tab === "rating" && S.cat !== "collection") u.set("cat", S.cat); try { history.replaceState(null, "", "?" + u); } catch (e) {}
  document.title = TABS.find((t) => t[0] === S.tab)[1] + " — Лидерборд · Heart Gallery";
  const v = $("#view"), draw = () => { v.innerHTML = VIEWS[S.tab](); v.className = "view enter"; $$("[data-cu]", v).forEach((n) => countUp(n, +n.dataset.cu, 900)); };
  if (first) return draw(); v.className = "view leave"; setTimeout(draw, 150);
}
tabsEl.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b && b.dataset.tab !== S.tab) { S.tab = b.dataset.tab; show(); } });
$("#view").addEventListener("click", (e) => {
  const c = e.target.closest("[data-cat]"); if (c && c.dataset.cat !== S.cat) { S.cat = c.dataset.cat; return show(); }
  const f = e.target.closest("[data-fm]"); if (f && f.dataset.fm !== S.fm) { S.fm = f.dataset.fm; return show(); }
});
window.addEventListener("resize", move);
$("#streak-chip").onclick = () => { const n = get().streak; toast("Серия: " + n + " " + plural(n, "день", "дня", "дней") + " подряд"); };
bindHeader();
requestAnimationFrame(() => show(true));
document.fonts && document.fonts.ready.then(move);
