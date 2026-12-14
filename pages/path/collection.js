// Коллекция: изученные картины, фильтры, сортировка, история изучения и уровень знания.
import { PAINTINGS, PBY, ARTISTS, PERIODS, NBY } from "./assets/data.js";
import * as st from "./assets/store.js";
import { lesson, challenge } from "./assets/quiz.js";
import { mountHeader, mountDev, esc, ICON, img, plural, fmtDate } from "./assets/ui.js";
import { resolveId } from "../../assets/js/catalog/index.js";
import { openPainting } from "../../assets/js/painting-modal.js";
const $ = (s, r = document) => r.querySelector(s);
const picker = (n) => (n.type === "challenge" ? challenge(n).pids : lesson(n).pids);
mountHeader("collection"); mountDev(picker);
const KEY = "hg-coll-f";
let F = Object.assign({ q: "", artist: "", mv: "", lvl: 0, sort: "new" }, JSON.parse(sessionStorage.getItem(KEY) || "{}"));
const items = () => Object.entries(st.S.seen).map(([pid, s]) => ({ p: PBY[pid], s, b: st.S.boxes[pid] || { box: 1, due: 0 } })).filter((x) => x.p);
const SORTS = { new: ["Сначала новые", (a, b) => b.s.first - a.s.first], title: ["По названию", (a, b) => a.p.t.localeCompare(b.p.t, "ru")], year: ["По году", (a, b) => a.p.y - b.p.y], lvl: ["По уровню", (a, b) => b.b.box - a.b.box || a.p.t.localeCompare(b.p.t, "ru")] };
const dots = (n) => '<span class="dots" aria-label="Уровень ' + n + ' из 5">' + [1, 2, 3, 4, 5].map((i) => "<i" + (i <= n ? ' class="on"' : "") + "></i>").join("") + "</span>";

function stats() { const all = items(); const m = all.filter((x) => x.b.box >= 4).length;
  $("#cl-stats").innerHTML = '<div><b class="mono">' + all.length + '</b><span>картин</span></div><div><b class="mono">' + new Set(all.map((x) => x.p.a)).size + '</b><span>художников</span></div><div><b class="mono">' + m + '</b><span>хорошо знаю</span></div><div><b class="mono">' + st.due().length + "</b><span>к повторению</span></div>"; }

function toolbar() { const all = items(); if (!all.length) { $("#toolbar").hidden = true; return; }
  const artists = [...new Set(all.map((x) => x.p.a))].sort((a, b) => ARTISTS[a].name.localeCompare(ARTISTS[b].name, "ru"));
  const mvs = [...new Set(all.map((x) => x.p.mv))];
  $("#toolbar").innerHTML =
    '<label class="search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="f-q" placeholder="Название или художник" aria-label="Поиск по коллекции" value="' + esc(F.q) + '"></label>' +
    '<div class="seg" role="group" aria-label="Направление"><button class="fbtn" type="button" data-mv="" aria-pressed="' + (F.mv === "") + '">Все</button>' + mvs.map((m) => '<button class="fbtn" type="button" data-mv="' + esc(m) + '" aria-pressed="' + (F.mv === m) + '">' + esc(m) + "</button>").join("") + "</div>" +
    '<select id="f-artist" aria-label="Художник"><option value="">Все художники</option>' + artists.map((a) => '<option value="' + a + '"' + (F.artist === a ? " selected" : "") + ">" + esc(ARTISTS[a].name) + "</option>").join("") + "</select>" +
    '<select id="f-lvl" aria-label="Уровень знания"><option value="0">Любой уровень</option>' + [1, 2, 3, 4, 5].map((l) => '<option value="' + l + '"' + (F.lvl === l ? " selected" : "") + ">Уровень " + l + " · " + st.BOX_NAMES[l] + "</option>").join("") + "</select>" +
    '<select id="f-sort" aria-label="Сортировка">' + Object.entries(SORTS).map(([k, [n]]) => '<option value="' + k + '"' + (F.sort === k ? " selected" : "") + ">" + n + "</option>").join("") + "</select>";
  $("#f-q").addEventListener("input", (e) => { F.q = e.target.value; grid(); });
  $("#f-artist").addEventListener("change", (e) => { F.artist = e.target.value; grid(); });
  $("#f-lvl").addEventListener("change", (e) => { F.lvl = +e.target.value; grid(); });
  $("#f-sort").addEventListener("change", (e) => { F.sort = e.target.value; grid(); });
}
document.getElementById("toolbar").addEventListener("click", (e) => { const b = e.target.closest("[data-mv]"); if (!b) return; F.mv = b.dataset.mv; document.querySelectorAll("#toolbar [data-mv]").forEach((x) => x.setAttribute("aria-pressed", x === b)); grid(); });

function grid() {
  sessionStorage.setItem(KEY, JSON.stringify(F));
  const all = items(); const wrap = $("#grid-wrap");
  if (!all.length) { wrap.innerHTML = '<div class="empty rise"><div class="ic">' + ICON.coll + '</div><h2>Коллекция пока пуста</h2><p>Картины появятся здесь после первого пройденного урока.</p><a class="btn" href="index.html#current">' + ICON.path + "Начать путь</a></div>" + lockedRow(5); return; }
  const q = F.q.trim().toLowerCase();
  const list = all.filter((x) => (!q || (x.p.t + " " + ARTISTS[x.p.a].name).toLowerCase().includes(q)) && (!F.artist || x.p.a === F.artist) && (!F.mv || x.p.mv === F.mv) && (!F.lvl || x.b.box === F.lvl)).sort(SORTS[F.sort][1]);
  const info = '<p class="cl-count mono" aria-live="polite">' + (list.length === all.length ? plural(all.length, "картина", "картины", "картин") : list.length + " из " + all.length) + "</p>";
  if (!list.length) { wrap.innerHTML = info + '<div class="empty small"><div class="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></div><h2>Ничего не найдено</h2><p>Попробуйте изменить фильтры.</p><button class="btn ghost" type="button" id="f-reset">Сбросить фильтры</button></div>'; $("#f-reset").addEventListener("click", resetF); return; }
  wrap.innerHTML = info + '<ul class="cgrid">' + list.map((x, i) => { const p = x.p;
    return '<li class="cc" style="animation-delay:' + Math.min(i, 12) * 35 + 'ms"><button type="button" class="ccard" data-pid="' + p.id + '" aria-label="' + esc(p.t) + ", " + esc(ARTISTS[p.a].name) + ", уровень " + x.b.box + '"><span class="pic">' + img(p.id, 420, "") + '<span class="lv-tag mono">' + dots(x.b.box) + '</span></span><span class="cc-body"><b>' + esc(p.t) + '</b><span class="cc-a">' + esc(ARTISTS[p.a].name) + " · " + p.y + '</span><span class="cc-meta"><span class="mvchip">' + esc(p.mv) + '</span><span class="mono dim">' + fmtDate(x.s.first) + " · " + plural(x.s.hist.length, "раз", "раза", "раз") + "</span></span></span></button></li>"; }).join("") + "</ul>" +
    (all.length < PAINTINGS.length && !q && !F.artist && !F.mv && !F.lvl ? lockedRow(Math.min(4, PAINTINGS.length - all.length), PAINTINGS.length - all.length) : "");
  bindTilt();
}
function lockedRow(n, rest) { return '<div class="locked-row"><p class="eyebrow">' + (rest ? "Ещё " + plural(rest, "картина откроется", "картины откроются", "картин откроются") + " на пути" : "Откроются на пути") + '</p><ul class="cgrid">' + Array.from({ length: n }, (_, i) => '<li class="cc lockd" aria-hidden="true"><span class="ccard"><span class="pic">' + ICON.lock + '</span><span class="cc-body"><b class="skel"></b><span class="skel s2"></span></span></span></li>').join("") + "</ul></div>"; }
function resetF() { F = { q: "", artist: "", mv: "", lvl: 0, sort: F.sort }; toolbar(); grid(); }
function bindTilt() { if (matchMedia("(hover: none)").matches) return;
  document.querySelectorAll(".ccard[data-pid]").forEach((c) => { const pic = c.querySelector(".pic");
    c.addEventListener("pointermove", (e) => { const r = pic.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; pic.style.transform = "perspective(700px) rotateY(" + x * 10 + "deg) rotateX(" + -y * 10 + "deg) translateY(-3px)"; pic.style.setProperty("--gx", (x + 0.5) * 100 + "%"); pic.style.setProperty("--gy", (y + 0.5) * 100 + "%"); });
    c.addEventListener("pointerleave", () => { pic.style.transform = ""; }); }); }

const drawer = $("#drawer"), card = $("#dr-card"); let opener = null;
function open(pid) {
  const p = PBY[pid], s = st.S.seen[pid], b = st.S.boxes[pid] || { box: 1, due: Date.now() }; opener = document.activeElement;
  const hist = s.hist.slice().reverse().map((h) => '<li><span class="hd mono">' + new Date(h.t).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) + '</span><span class="hk ' + (h.ok === false ? "bad" : h.ok ? "ok" : "") + '"></span><span>' + (h.node && NBY[h.node] ? (NBY[h.node].type === "challenge" ? "" : "Урок: ") + esc(NBY[h.node].title) + (h.ok === false ? " · не пройдено" : "") : h.k && h.k.startsWith("review") ? "Повторение" + (h.ok ? " · верно" : " · ошибка") : "Изучение") + "</span></li>").join("");
  const dueTxt = b.due <= Date.now() ? "сегодня" : new Date(b.due).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  card.innerHTML = '<button class="dr-x" type="button" id="dr-x" aria-label="Закрыть">' + ICON.close + '</button><div class="dr-pic pic">' + img(pid, 720) + '</div><div class="dr-body"><p class="eyebrow">' + esc(p.mv) + (p.per ? " · " + esc(PERIODS[p.per]) : "") + '</p><h2 class="serif" id="dr-t">' + esc(p.t) + '</h2><p class="muted">' + esc(ARTISTS[p.a].name) + " · " + p.y + " · " + p.size + '</p><p class="dr-story">' + esc(p.story) + "</p>" + '<button type="button" class="dr-more" data-pm-open="' + esc(pid) + '">Подробнее о картине →</button>' +
    '<div class="dr-lvl"><div><span class="eyebrow">Уровень знания</span><div class="lvl-row">' + dots(b.box) + "<b>" + st.BOX_NAMES[b.box] + '</b></div></div><div><span class="eyebrow">Повторение</span><b>' + dueTxt + '</b></div><div><span class="eyebrow">Впервые</span><b>' + fmtDate(s.first) + "</b></div></div>" +
    '<p class="eyebrow">История изучения</p><ol class="hist">' + hist + "</ol></div>";
  drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add("open")); $("#dr-x").focus();
}
function close() { drawer.classList.remove("open"); setTimeout(() => { drawer.hidden = true; }, 250); if (opener) opener.focus(); }
drawer.addEventListener("click", (e) => { if (e.target === drawer || e.target.closest("#dr-x")) close();
  const m = e.target.closest("[data-pm-open]"); if (m) { const cid = (PBY[m.dataset.pmOpen] && PBY[m.dataset.pmOpen].met) || resolveId(m.dataset.pmOpen, "path"); const p = PBY[m.dataset.pmOpen]; close(); openPainting(cid || { title: p.t, year: String(p.y), artistName: ARTISTS[p.a].name, text: p.story }); } });
document.addEventListener("keydown", (e) => { if (drawer.hidden || !drawer.classList.contains("open")) return; if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); $("#dr-x").focus(); } });
$("#grid-wrap").addEventListener("click", (e) => { const c = e.target.closest(".ccard[data-pid]"); if (c) open(c.dataset.pid); });
stats(); toolbar(); grid(); window.__ready = true;
