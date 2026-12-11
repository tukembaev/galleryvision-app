// Общие помощники: DOM, баланс шапки, тосты, конфетти, модалка, иконки, аватары.
import { paint } from "./art.js";
import * as D from "./data.js";
// Общие помощники без изменений берутся из assets/js/core/ui.js; остальное (иконки I/ic, тосты, модалка и т. д.) у arena своё.
import { $, $$, sleep, el, fmt, coin, shard } from "../../../assets/js/core/ui.js";
import { view, subscribe, get, commit } from "../../../assets/js/core/state.js";
import { ENERGY_MAX, levelOf, levelProgress, tickEnergy, setEnergy } from "../../../assets/js/core/economy.js";
import { grant } from "../../../assets/js/core/rewards.js";
export { $, $$, sleep, el, fmt, coin, shard };
export const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const art = (id) => paint(D.BY[id]);
export const pic = (id, cls = "") => `<img class="pic ${cls}" src="${art(id)}" alt="" loading="lazy" draggable="false">`;

// Кошелёк, энергия и XP — из единого состояния (core/state.js); emax и уровень — по правилам core/economy.js.
export const state = view("arena", { coins: "coins", shards: "shards", energy: "energy", xp: "xp" }, { emax: () => ENERGY_MAX, level: (s) => levelOf(s.xp), xpMax: (s) => levelProgress(s.xp).hi });
const I = {
  bolt: "M13 2 4 14h6l-1 8 9-12h-6z", star: "m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z", flame: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
  check: "m5 12.5 4.5 4.5L19 7.5", x: "M6 6l12 12M18 6 6 18", lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z", clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  arrow: "M5 12h14m-6-6 6 6-6 6", copy: "M9 9h10v10H9zM5 15V5h10", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", swords: "M5 4l9 9m-3 3-3 3m-2-2 3-3M19 4l-9 9m3 3 3 3m2-2-3-3",
  tower: "M7 21V9h10v12M5 9V5h2v2h3V5h4v2h3V5h2v4M10 21v-5h4v5", chevron: "m9 6 6 6-6 6", plus: "M12 5v14M5 12h14", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-3.5-3.5", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  book: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM8 20a3 3 0 0 1-3-3", target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4m-4 3h8", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", infinity: "M7 8a4 4 0 1 0 0 8c4 0 6-8 10-8a4 4 0 1 1 0 8c-4 0-6-8-10-8z", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
};
export const ic = (n, s = 14, fill = false) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export const rw = (r) => [r.coins ? `<span class="rwc">${coin}+${r.coins}</span>` : "", r.shards ? `<span class="rwc">${shard}+${r.shards}</span>` : "", r.xp ? `<span class="rwc xp">+${r.xp} XP</span>` : "", r.energy ? `<span class="rwc">${ic("bolt", 12, true)}−${r.energy}</span>` : ""].join("");

/* ----- Баланс в шапке ----- */
export function countUp(node, to, ms = 900, from = 0) { const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
export function renderBal(first) {
  const set = (id, v, f) => { const n = $("#" + id + " b"); if (!n) return; const from = first ? 0 : +n.dataset.v || 0; n.dataset.v = v; countUp(n, v, first ? 1100 : 700, from); };
  set("r-coins", state.coins); set("r-shards", state.shards); set("r-xp", state.xp);
  const e = $("#r-energy b"); if (e) e.textContent = state.energy + "/" + state.emax;
  const bar = $("#r-xp .meter"); if (bar) bar.style.setProperty("--p", levelProgress(state.xp).pct + "%");
  const lv = $("#r-xp small"); if (lv) lv.textContent = "ур. " + state.level;
}
const pulse = (id, minus) => { const n = $("#" + id); if (!n) return; n.classList.remove("pulse", "minus"); void n.offsetWidth; n.classList.add(minus ? "minus" : "pulse"); };
// Монеты, осколки и XP — только через core/rewards.js; энергия — по правилам core/economy.js
export function gain(d, reason = "Arena") {
  const L0 = state.level; const s = get();
  if (d.energy) { tickEnergy(s); setEnergy(s, Math.max(0, Math.min(ENERGY_MAX, s.energy + d.energy))); }
  grant({ coins: d.coins, shards: d.shards, xp: d.xp }, reason, { save: false }); commit();
  for (const k of ["coins", "shards", "xp", "energy"]) if (d[k]) pulse("r-" + k, d[k] < 0);
  if (state.level > L0) { toast("Новый уровень: " + state.level); confetti(40); }
  renderBal();
}
/* ----- Тосты, конфетти, модалка ----- */
export function toast(msg, ms = 2600) {
  const box = $("#toasts"); const t = el(`<div class="toast">${msg}</div>`); box.append(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, ms);
}
export function confetti(n = 70) {
  const box = el(`<div class="confetti" aria-hidden="true"></div>`); const cols = ["#e6b437", "#7c5cd6", "#d4342a", "#2fa36b", "#09090b", "#4f8fbf"];
  for (let i = 0; i < n; i++) { const p = document.createElement("i"); p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};--x:${(Math.random() - 0.5) * 240}px;--r:${Math.random() * 900}deg;--t:${2 + Math.random() * 1.4}s;--d:${Math.random() * 0.4}s`; box.append(p); }
  document.body.append(box); setTimeout(() => box.remove(), 4200);
}
export function modal(html, cls = "") {
  const m = $("#modal"); m.className = "modal " + cls; $(".sheet-in", m).innerHTML = html; m.hidden = false; requestAnimationFrame(() => m.classList.add("open"));
  const close = () => { m.classList.remove("open"); setTimeout(() => (m.hidden = true), 220); };
  m.onclick = (e) => { if (e.target.closest("[data-close]")) close(); };
  return { close, root: m };
}
/* ----- Аватары, кольцо таймера, уровни знаний ----- */
export const ava = (f, size = "") => `<span class="ava ${size}" style="--c:${f.color || "#57534e"}">${f.name.replace(/[^А-ЯЁA-Za-z. ]/g, "").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}${f.online ? "<i class=\"dot\"></i>" : ""}</span>`;
export const artistAva = (name) => { const a = D.ARTISTS[name] || {}; return `<span class="ava lg sq" style="--c:${a.color || "#555"}">${name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>`; };
export const ring = (id, size = 64) => `<svg class="ring" id="${id}" width="${size}" height="${size}" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="rg-bg"/><circle cx="18" cy="18" r="15.5" class="rg-fg" pathLength="100"/><text x="18" y="21.5" text-anchor="middle">0</text></svg>`;
export function setRing(id, frac, label) { const r = $("#" + id); if (!r) return; $(".rg-fg", r).style.strokeDashoffset = (1 - frac) * 100; $("text", r).textContent = label; r.classList.toggle("low", frac < 0.25); }
export const meter = (p, c = "") => `<span class="meter"><i style="--p:${p}%;${c ? "--mc:" + c : ""}"></i></span>`;
export function levelLadder(cur, compact) {
  return `<ol class="lad ${compact ? "compact" : ""}">${D.LEVELS.map((l) => `<li class="${l.n < cur ? "done" : l.n === cur ? "cur" : ""}"><b>${l.n}</b><span><strong>${l.name}</strong>${compact ? "" : `<em>${l.desc}</em>`}</span></li>`).join("")}</ol>`;
}
export const kBadge = (id) => { const n = D.KNOW[id] || 1; return `<span class="kb" title="Уровень знания ${n} из 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`; };
/* Вкладки-пилюли с бегунком (как в магазине) */
export function pillTabs(root, onPick) {
  const ind = $(".tab-ind", root); const move = (b) => { if (!b || !ind) return; ind.style.width = b.offsetWidth + "px"; ind.style.transform = `translateX(${b.offsetLeft}px)`; };
  const pick = (id, silent) => { $$("[data-tab]", root).forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", on); if (on) move(b); }); if (!silent) onPick(id); };
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) pick(b.dataset.tab); });
  return { pick, move: () => move($("[aria-selected=true]", root)) };
}
/* Лёгкие вкладки-подчёркивания внутри разделов */
export function subTabs(root, items, cur, onPick) {
  root.innerHTML = items.map(([id, n]) => `<button class="stab ${id === cur ? "on" : ""}" data-s="${id}">${n}</button>`).join("");
  root.onclick = (e) => { const b = e.target.closest("[data-s]"); if (!b) return; $$(".stab", root).forEach((x) => x.classList.toggle("on", x === b)); onPick(b.dataset.s); };
}
export const secH = (eyebrow, h, sub = "") => `<div class="sec-h"><p class="eyebrow">${eyebrow}</p><h2>${h}</h2>${sub ? `<p class="sec-d">${sub}</p>` : ""}</div>`;

// Изменение с другой вкладки — перерисовать баланс в шапке
subscribe((s, m) => { if (m && m.remote) renderBal(); });
