// Карта пути: разделы, узлы-«тропа», поповеры, навигатор разделов, анимации открытия.
import { SECTIONS, NODES, NBY, TYPES } from "./assets/data.js";
import * as st from "./assets/store.js";
import { lesson, challenge, nodeDesc } from "./assets/quiz.js";
import { mountHeader, mountDev, esc, tbadge, ICON, toast, confetti, plural, img } from "./assets/ui.js";

const picker = (n) => (n.type === "challenge" ? challenge(n).pids : lesson(n).pids);
const $ = (s, r = document) => r.querySelector(s);
const STATUS = { done: "Пройден", current: "Текущий", available: "Доступен", locked: "Закрыт" };
const SECST = { done: "Пройден", active: "Сейчас", open: "Открыт", locked: "Закрыт" };
const OFF = [0, 1, 1.5, 1, 0, -1, -1.5, -1];
let just = null; try { just = JSON.parse(sessionStorage.getItem("hg-just")); } catch (e) {}
sessionStorage.removeItem("hg-just");

mountHeader("map", () => goCurrent(true));
mountDev(picker);

function heroRender() {
  const o = st.overall(); const cur = st.current(); const due = st.due().length; const seen = Object.keys(st.S.seen).length;
  $("#h-count").textContent = SECTIONS.length + " разделов · " + NODES.length + " узлов";
  $("#hero-links").innerHTML =
    '<a class="hl" href="review.html">' + ICON.review + "<span>Повторение</span><b class=mono>" + (due || "—") + "</b></a>" +
    '<a class="hl" href="collection.html">' + ICON.coll + "<span>Коллекция</span><b class=mono>" + seen + "</b></a>";
  const nc = $("#next-card");
  if (!cur) { nc.innerHTML = '<p class="eyebrow">Маршрут пройден</p><h2 class="serif nc-title">Вы прошли весь путь</h2><p class="muted">Повторяйте картины, чтобы не забыть.</p><a class="btn lg" href="review.html">' + ICON.review + "Повторение</a>"; return; }
  const sec = SECTIONS[cur.si]; const t = TYPES[cur.type];
  nc.innerHTML =
    '<div class="nc-top"><p class="eyebrow">Следующий шаг</p>' + tbadge(cur.type) + "</div>" +
    '<h2 class="serif nc-title">' + esc(cur.title) + "</h2>" +
    '<p class="nc-sec mono">' + sec.n + " · " + esc(sec.title) + " · ~" + t.min + " мин</p>" +
    '<div class="nc-prog"><div class="bar"><i style="--p:0" data-p="' + o.pct + '"></i></div><span class="mono">' + o.done + "/" + o.total + "</span></div>" +
    '<div class="nc-stats"><div><b class="mono">' + st.S.xp + '</b><span>опыт</span></div><div><b class="mono">' + st.S.coins + '</b><span>монеты</span></div><div><b class="mono">' + st.streak() + '</b><span>серия, дн.</span></div></div>' +
    '<div class="nc-act"><a class="btn lg" href="node.html?id=' + cur.id + '" id="nc-start">' + ICON.play + (o.done ? "Продолжить" : "Начать путь") + '</a><button class="btn lg ghost" type="button" id="nc-show">Показать на карте</button></div>';
  $("#nc-show").addEventListener("click", () => goCurrent(true));
}

function railRender() {
  $("#rail").innerHTML = '<p class="eyebrow rail-h">Разделы</p><ol>' + SECTIONS.map((s) => { const ss = st.secStatus(s), p = st.secProgress(s);
    return '<li><a class="rail-i st-' + ss + '" href="#' + s.id + '" data-sec="' + s.id + '" title="' + esc(s.title) + " — " + SECST[ss] + '"><span class="rn mono">' + s.n + '</span><span class="rt">' + esc(s.title) + '</span><span class="rs">' + (ss === "done" ? ICON.check : ss === "locked" && !st.S.unlockAll ? ICON.lock : '<i class="rp" style="--p:' + p.pct + '"></i>') + "</span></a></li>"; }).join("") + "</ol>";
}

function nodeHTML(n, k) {
  const s = st.status(n); const t = TYPES[n.type]; const off = OFF[k % OFF.length];
  const side = off > 0 ? "l" : "r";
  return '<div class="nrow" style="--o:' + off + '" data-row="' + n.id + '">' +
    '<button type="button" class="node st-' + s + (n.type === "challenge" ? " is-ch" : "") + '" id="n-' + n.id + '" data-id="' + n.id + '" style="--c:' + t.color + '" aria-label="' + esc(n.title) + ". " + t.label + ". " + STATUS[s] + '" aria-haspopup="dialog"' + (s === "locked" ? ' aria-disabled="true"' : "") + ">" +
    '<span class="ni">' + t.icon + "</span>" + (s === "done" ? '<span class="nb ok">' + ICON.check + "</span>" : s === "locked" ? '<span class="nb lk">' + ICON.lock + "</span>" : "") +
    (s === "current" ? '<span class="bubble mono" aria-hidden="true">' + (n.type === "challenge" ? "Испытание" : "Начать") + "</span>" : "") + "</button>" +
    '<div class="nlabel ' + side + '" aria-hidden="true"><b>' + esc(n.title) + '</b><span class="mono">' + t.short + " · ~" + t.min + " мин</span></div></div>";
}

function sectionsRender() {
  $("#sections").innerHTML = SECTIONS.map((s, si) => { const ss = st.secStatus(s), p = st.secProgress(s); const ch = s.nodes[s.nodes.length - 1];
    return '<section class="sec st-' + ss + '" id="' + s.id + '" aria-labelledby="' + s.id + '-t">' +
      '<header class="sec-card scard"><div class="sc-num serif" aria-hidden="true">' + s.n + "</div>" +
      '<div class="sc-body"><div class="sc-meta"><span class="lvl' + (s.lvl === "f" ? " f" : "") + '">' + s.level + '</span><span class="spill st-' + ss + '">' + (ss === "locked" ? ICON.lock : ss === "done" ? ICON.check : '<i class="dot"></i>') + SECST[ss] + "</span></div>" +
      '<h2 class="serif" id="' + s.id + '-t">' + esc(s.title) + "</h2>" + '<p class="sc-desc">' + esc(s.desc) + '</p><p class="sc-goal"><span class="eyebrow">Цель</span>' + esc(s.goal) + "</p>" +
      '<div class="sc-prog"><div class="bar"><i style="--p:0" data-p="' + p.pct + '"></i></div><span class="mono">' + p.done + "/" + p.total + '</span></div><p class="sc-count mono">' + plural(s.nodes.length, "узел", "узла", "узлов") + " · пройдено " + p.done + "</p></div></header>" +
      '<div class="trail" data-sec="' + s.id + '"><svg class="links" aria-hidden="true"><path class="l-base"/><path class="l-done"/></svg>' + s.nodes.map((n, k) => nodeHTML(n, k)).join("") +
      '<div class="ch-note mono" aria-hidden="true">' + (si === SECTIONS.length - 1 ? "12 заданий · проход 9" : "8 заданий · проход 6") + "</div></div></section>"; }).join("");
}

function drawLinks() {
  document.querySelectorAll(".trail").forEach((tr) => {
    const svg = tr.querySelector("svg"); const r0 = tr.getBoundingClientRect(); const nodes = [...tr.querySelectorAll(".node")];
    const pts = nodes.map((b) => { const r = b.getBoundingClientRect(); return [r.left - r0.left + r.width / 2, r.top - r0.top + r.height / 2, b]; });
    svg.setAttribute("width", r0.width); svg.setAttribute("height", r0.height); svg.setAttribute("viewBox", "0 0 " + r0.width + " " + r0.height);
    const path = (arr) => arr.map((p, i) => i ? "C" + arr[i - 1][0] + " " + (arr[i - 1][1] + (p[1] - arr[i - 1][1]) * 0.55) + " " + p[0] + " " + (p[1] - (p[1] - arr[i - 1][1]) * 0.55) + " " + p[0] + " " + p[1] : "M" + p[0] + " " + p[1]).join(" ");
    let lastDone = -1; pts.forEach((p, i) => { if (p[2].classList.contains("st-done")) lastDone = i; });
    const reach = lastDone + (pts[lastDone + 1] && pts[lastDone + 1][2].classList.contains("st-current") ? 1 : 0);
    svg.querySelector(".l-base").setAttribute("d", path(pts));
    const dp = svg.querySelector(".l-done"); dp.setAttribute("d", reach > 0 ? path(pts.slice(0, reach + 1)) : "");
    dp.dataset.reach = reach;
  });
}

function animateIn() {
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll(".bar i[data-p]").forEach((i) => i.style.setProperty("--p", i.dataset.p))));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".sec").forEach((s) => io.observe(s));
  const rio = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { document.querySelectorAll(".rail-i").forEach((a) => a.classList.toggle("on", a.dataset.sec === e.target.id)); const on = document.querySelector('.rail-i[data-sec="' + e.target.id + '"]'); if (on && matchMedia("(max-width:1099px)").matches) on.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll(".sec").forEach((s) => rio.observe(s));
}

// ---- поповер ----
const pop = $("#pop"); let popFor = null, pinned = false, hoverT = 0;
function popHTML(n) {
  const s = st.status(n); const t = TYPES[n.type]; const d = st.S.done[n.id];
  const cta = s === "locked" ? '<p class="pop-lock">' + ICON.lock + "<span>" + esc(st.lockReason(n)) + "</span></p>"
    : '<a class="btn' + (n.type === "challenge" ? " ch" : "") + '" href="node.html?id=' + n.id + '">' + (s === "done" ? ICON.review + "Повторить" : ICON.play + (n.type === "challenge" ? "Начать испытание" : "Начать")) + "</a>";
  return '<div class="pop-top">' + tbadge(n.type) + '<span class="mono dim">~' + t.min + " мин</span></div>" +
    '<h3 class="serif">' + esc(n.title) + "</h3><p class=\"muted\">" + esc(nodeDesc(n)) + "</p>" +
    (d ? '<p class="pop-done mono">' + ICON.check + "Пройдено" + (d.total ? " · " + d.score + "/" + d.total : "") + (d.count > 1 ? " · ×" + d.count : "") + "</p>" : "") + cta;
}
function openPop(btn, pin, focusCta) {
  const n = NBY[btn.dataset.id]; popFor = btn; pinned = pin; pop.innerHTML = popHTML(n); pop.hidden = false; pop.className = "pop" + (st.status(n) === "locked" ? " locked" : "");
  pop.setAttribute("aria-label", n.title);
  const r = btn.getBoundingClientRect(); const pw = pop.offsetWidth, ph = pop.offsetHeight;
  let x = r.left + r.width / 2 - pw / 2; x = Math.max(12, Math.min(innerWidth - pw - 12, x));
  let below = r.bottom + 12 + ph < innerHeight - 8; const y = below ? r.bottom + 12 : r.top - ph - 12;
  pop.style.left = x + scrollX + "px"; pop.style.top = y + scrollY + "px"; pop.style.setProperty("--ax", r.left + r.width / 2 - x + "px"); pop.dataset.dir = below ? "down" : "up";
  pop.classList.remove("show"); void pop.offsetWidth; pop.classList.add("show");
  document.querySelectorAll(".node.sel").forEach((b) => b.classList.remove("sel")); btn.classList.add("sel"); btn.setAttribute("aria-expanded", "true");
  if (st.status(n) === "locked" && pin) { btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake"); }
  if (focusCta) { const a = pop.querySelector("a"); if (a) a.focus(); }
}
function closePop(refocus) { if (!popFor) return; const b = popFor; pop.hidden = true; popFor = null; pinned = false; b.classList.remove("sel"); b.setAttribute("aria-expanded", "false"); if (refocus) b.focus(); }
function bindNodes() {
  const secs = $("#sections");
  secs.addEventListener("click", (e) => { const b = e.target.closest(".node"); if (!b) return; e.stopPropagation(); if (popFor === b && pinned) closePop(); else openPop(b, true, e.detail === 0); });
  secs.addEventListener("pointerover", (e) => { const b = e.target.closest(".node"); if (!b || e.pointerType !== "mouse" || pinned) return; clearTimeout(hoverT); hoverT = setTimeout(() => openPop(b, false), 120); });
  secs.addEventListener("pointerout", (e) => { const b = e.target.closest(".node"); if (!b || e.pointerType !== "mouse" || pinned) return; clearTimeout(hoverT); hoverT = setTimeout(() => { if (!pinned && !pop.matches(":hover")) closePop(); }, 160); });
  pop.addEventListener("pointerleave", () => { if (!pinned) closePop(); });
  document.addEventListener("click", (e) => { if (popFor && !pop.contains(e.target)) closePop(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && popFor) { closePop(true); return; }
    const b = document.activeElement; if (!b || !b.classList || !b.classList.contains("node")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const all = [...document.querySelectorAll(".node")]; const i = all.indexOf(b); const t = all[i + (e.key === "ArrowDown" ? 1 : -1)]; if (t) { closePop(); t.focus(); t.scrollIntoView({ block: "center", behavior: "smooth" }); } }
  });
  pop.addEventListener("keydown", (e) => { if (e.key === "Tab" && popFor) { e.preventDefault(); const b = popFor; closePop(); const all = [...document.querySelectorAll(".node")]; const t = all[all.indexOf(b) + (e.shiftKey ? 0 : 1)] || b; t.focus(); } });
  addEventListener("resize", () => { drawLinks(); if (popFor) closePop(); });
  addEventListener("scroll", () => { if (popFor && !pinned) closePop(); }, { passive: true });
}
function goCurrent(open) {
  const cur = st.current(); const b = cur ? document.getElementById("n-" + cur.id) : null; if (!b) return;
  b.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  b.classList.remove("flash"); void b.offsetWidth; b.classList.add("flash");
  if (open) setTimeout(() => { b.focus({ preventScroll: true }); openPop(b, true, false); }, 650);
}

function playJust() {
  if (!just || !NBY[just.node]) return false;
  const b = document.getElementById("n-" + just.node); if (!b) return false;
  b.scrollIntoView({ block: "center" });
  const all = [...document.querySelectorAll(".node")]; const next = all[all.indexOf(b) + 1];
  b.classList.add("just-done");
  const tr = b.closest(".trail"); const dp = tr.querySelector(".l-done"); const len = dp.getTotalLength ? dp.getTotalLength() : 0;
  if (len) { dp.style.strokeDasharray = len; dp.style.strokeDashoffset = Math.min(len, 160); requestAnimationFrame(() => requestAnimationFrame(() => { dp.style.transition = "stroke-dashoffset 1s cubic-bezier(.16,1,.3,1) .35s"; dp.style.strokeDashoffset = 0; })); }
  if (next && next.classList.contains("st-current")) next.classList.add("just-unlocked");
  if (just.sectionDone) {
    const sec = b.closest(".sec"); sec.classList.add("just-complete");
    setTimeout(() => { const r = b.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2); }, 300);
    if (just.next) { const ns = document.getElementById(just.next); if (ns) { ns.classList.add("just-open"); setTimeout(() => toast(ICON.check + "Раздел " + ns.id.slice(1) + " открыт"), 900); } }
    else setTimeout(() => toast("Маршрут пройден целиком!"), 900);
  } else if (just.xp) setTimeout(() => toast("+" + just.xp + " опыта · +" + just.coins + " монет"), 500);
  return true;
}

heroRender(); railRender(); sectionsRender(); bindNodes();
requestAnimationFrame(() => { drawLinks(); const played = playJust(); animateIn();
  if (!played && location.hash === "#current") setTimeout(() => goCurrent(true), 200);
  window.__ready = true; });
if (document.fonts) document.fonts.ready.then(drawLinks);
