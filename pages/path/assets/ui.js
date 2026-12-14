// Общая шапка, тосты, конфетти, dev-панель.
import { SECTIONS, NODES, TYPES, PROJECTS, ROUTE } from "./data.js";
import { isDev } from "../../../assets/js/core/dev.js";
import { mountNav } from "../../../assets/js/core/nav.js";
import * as st from "./store.js";
import { picUrl } from "./pic.js";
import { placeholder } from "../../../assets/js/placeholder.js";
import { PBY } from "./data.js";
import { subscribe } from "../../../assets/js/core/state.js";
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const LOGO = '<svg viewBox="0 0 512 512" width="18" height="18" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M0 0H512V512H0ZM113 113V399H399V113Z"/><path fill="currentColor" d="M256 372 L150 268 A58 58 0 0 1 256 186 A58 58 0 0 1 362 268 Z"/></svg>';
const S = (d, w = 15) => '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
export const ICON = {
  review: S('<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>'),
  coll: S('<rect x="3" y="3" width="7" height="9" rx="1.2"/><rect x="14" y="3" width="7" height="5" rx="1.2"/><rect x="14" y="12" width="7" height="9" rx="1.2"/><rect x="3" y="16" width="7" height="5" rx="1.2"/>'),
  path: S('<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h6a4 4 0 0 0 0-8H10a4 4 0 0 1 0-8h6"/>'),
  grid: S('<circle cx="5" cy="5" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="19" cy="5" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/><circle cx="5" cy="19" r="1.6"/><circle cx="12" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/>'),
  lock: S('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 14),
  check: S('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 16),
  play: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
  arrow: S('<path d="M5 12h14M13 6l6 6-6 6"/>', 14),
  close: S('<path d="M6 6l12 12M18 6 6 18"/>', 16),
  flame: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/></svg>',
  coin: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v8" /></svg>',
  xp: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
};
export function tbadge(type) { const t = TYPES[type]; return '<span class="tbadge" style="--c:' + t.color + '">' + t.icon + t.short + "</span>"; }
export function img(pid, side = 360, alt) { const p = PBY[pid]; return '<img src="' + picUrl(p, side) + '" alt="' + esc(alt == null ? p.t : alt) + '" loading="lazy" decoding="async" draggable="false" onerror="this.onerror=null;this.src=\'" + placeholder(p ? p.t : "", 360, 450) + "\'">'; }
export const fmtDate = (t) => new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
export const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return n + " " + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); };

export function headerHTML(page) {
  const o = st.overall(); const cur = st.current(); const sec = cur ? SECTIONS[cur.si] : SECTIONS[SECTIONS.length - 1];
  const due = st.due().length; const r = 9, C = 2 * Math.PI * r;
  const cont = page === "map" ? "#current" : "index.html#current";
  return '<a class="skip" href="#main">К содержимому</a><header class="site-header"><div class="in">' +
    '<div class="crumbs"><a class="brand" href="../../index.html" aria-label="Heart Gallery — главная">' + LOGO + "<span>Heart Gallery</span></a>" +
    '<span class="slash" aria-hidden="true">/</span><a class="crumb' + (page === "map" ? " strong" : "") + '" href="index.html">Путь</a>' +
    '<span class="slash hide-sm" aria-hidden="true">/</span><span class="crumb hide-sm">' + ROUTE.title + '</span></div><div data-navmenu="path" data-nav-mode="left"></div>' +
    '<div class="hdr-mid"><a class="route-prog" href="' + cont + '" data-continue title="Прогресс маршрута: ' + o.done + " из " + o.total + '">' +
    '<svg class="ring" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle class="bg" cx="11" cy="11" r="' + r + '"/><circle class="fg" cx="11" cy="11" r="' + r + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-off="' + C * (1 - o.pct) + '"/></svg>' +
    '<span class="rp-txt"><b>Раздел ' + sec.n + '</b><span class="sec-name"> · ' + esc(sec.title) + '</span></span><span class="rp-pct mono">' + Math.round(o.pct * 100) + "%</span></a></div>" +
    '<div class="hdr-right"><nav class="hnav" aria-label="Разделы пути">' +
    '<a class="icon-btn wide" href="review.html"' + (page === "review" ? ' aria-current="page"' : "") + ' aria-label="Повторение' + (due ? ", " + due + " к повторению" : "") + '">' + ICON.review + '<span class="lbl">Повторение</span>' + (due ? '<span class="badge">' + due + "</span>" : "") + "</a>" +
    '<a class="icon-btn wide" href="collection.html"' + (page === "collection" ? ' aria-current="page"' : "") + ' aria-label="Коллекция">' + ICON.coll + '<span class="lbl">Коллекция</span></a></nav>' +
    '<span class="stat-chip xp" title="Опыт" id="h-xp">' + ICON.xp + st.S.xp + "</span>" +
    '<span class="stat-chip coins hide-sm" title="Монеты" id="h-coins">' + ICON.coin + st.S.coins + "</span>" +
    '<div class="proj"><button class="icon-btn" id="proj-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="proj-menu" aria-label="Другие проекты">' + ICON.grid + '</button>' +
    '<div class="proj-menu" id="proj-menu" role="menu"><p class="eyebrow">Heart Gallery</p>' + PROJECTS.map(([n, h], i) => '<a role="menuitem" tabindex="-1" href="' + h + '">' + n + "<span>0" + (i + 1) + "</span></a>").join("") +
    '<a role="menuitem" tabindex="-1" href="index.html">Путь · Постимпрессионизм<span>06</span></a></div></div>' +
    '<a class="btn sm" href="' + cont + '" data-continue id="continue-btn">' + ICON.play + '<span class="lbl-c">' + (cur ? "Продолжить" : "Повторить") + "</span></a>" +
    '</div></div><div class="hdr-bar" aria-hidden="true"><i style="transform:scaleX(0)" data-p="' + o.pct + '"></i></div></header>';
}
export function mountHeader(page, onContinue) {
  const host = document.getElementById("hdr"); host.outerHTML = headerHTML(page); mountNav();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const fg = document.querySelector(".ring .fg"); if (fg) fg.style.strokeDashoffset = fg.dataset.off;
    const bar = document.querySelector(".hdr-bar i"); if (bar) bar.style.transform = "scaleX(" + bar.dataset.p + ")";
  }));
  const btn = document.getElementById("proj-btn"), menu = document.getElementById("proj-menu");
  const setOpen = (o, focus) => { menu.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); menu.querySelectorAll("a").forEach((a) => (a.tabIndex = o ? 0 : -1)); if (o && focus) menu.querySelector("a").focus(); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!menu.classList.contains("open"), e.detail === 0); });
  document.addEventListener("click", (e) => { if (!menu.contains(e.target)) setOpen(false); });
  menu.addEventListener("keydown", (e) => { const as = [...menu.querySelectorAll("a")]; const i = as.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); as[(i + 1) % as.length].focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); as[(i - 1 + as.length) % as.length].focus(); }
    else if (e.key === "Escape") { setOpen(false); btn.focus(); } });
  if (onContinue) document.querySelectorAll("[data-continue]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); onContinue(); }));
}
export function refreshStats() { const x = document.getElementById("h-xp"), c = document.getElementById("h-coins");
  if (x) { x.innerHTML = ICON.xp + st.S.xp; x.classList.remove("bump"); void x.offsetWidth; x.classList.add("bump"); }
  if (c) { c.innerHTML = ICON.coin + st.S.coins; c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); } }

let toastsEl;
export function toast(msg, ms = 2600) {
  if (!toastsEl) { toastsEl = document.createElement("div"); toastsEl.className = "toasts"; toastsEl.setAttribute("role", "status"); toastsEl.setAttribute("aria-live", "polite"); document.body.append(toastsEl); }
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = msg; toastsEl.append(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, ms);
}
export function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 110) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.className = "confetti"; c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; document.body.append(c);
  const g = c.getContext("2d"); g.scale(devicePixelRatio, devicePixelRatio);
  const cols = ["#09090b", "#d4342a", "#c9a24a", "#1d3a6b", "#6b5a44", "#e0d4b0", "#5f7a4a"];
  const ps = Array.from({ length: n }, () => ({ x, y, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 12 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[Math.floor(Math.random() * cols.length)], tri: Math.random() < 0.5 }));
  const t0 = performance.now();
  (function f(t) { const k = (t - t0) / 1600; g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) { p.vy += 0.38; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.globalAlpha = Math.max(0, 1 - k * k); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
      if (p.tri) { g.beginPath(); g.moveTo(0, -p.s); g.lineTo(p.s, p.s); g.lineTo(-p.s, p.s); g.fill(); } else g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); g.restore(); }
    if (k < 1) requestAnimationFrame(f); else c.remove(); })(t0);
}
export { isDev }; // режим разработчика — core/dev.js (?dev=1, sessionStorage "hg-dev")
export function mountDev(picker) {
  if (!isDev()) return;
  const d = document.createElement("details"); d.className = "dev"; d.id = "dev"; d.open = sessionStorage.getItem("hg-dev-open") !== "0";
  d.innerHTML = '<summary>Dev-панель <span class="dim">?dev=1</span></summary><div class="body">' +
    '<button type="button" data-a="unlock">' + (st.S.unlockAll ? "Закрыть" : "Открыть") + " все узлы</button>" +
    '<button type="button" data-a="cur">Пройти текущий узел</button>' +
    '<div class="row"><select aria-label="Раздел" id="dev-sec">' + SECTIONS.map((s, i) => '<option value="' + i + '">до ' + s.n + "</option>").join("") + '</select><button type="button" data-a="thru">Пройти</button></div>' +
    '<button type="button" data-a="age">Повторение: +1 день</button>' +
    '<button type="button" data-a="reset">Сбросить прогресс</button></div>';
  d.addEventListener("toggle", () => sessionStorage.setItem("hg-dev-open", d.open ? "1" : "0"));
  d.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const a = b.dataset.a;
    if (a === "unlock") st.devUnlock(!st.S.unlockAll);
    if (a === "cur") { const c = st.current(); if (c) st.complete(c.id, { score: 3, total: 3, pids: picker ? picker(c) : [] }); }
    if (a === "thru") st.devCompleteThrough(+d.querySelector("#dev-sec").value, picker);
    if (a === "age") st.devAgeReviews(1);
    if (a === "reset") { st.reset(); sessionStorage.removeItem("hg-just"); }
    location.reload(); });
  document.body.append(d);
}

// Изменение кошелька с другой вкладки — обновить опыт и монеты в шапке
subscribe((s, m) => { if (m && m.remote) refreshStats(); });
