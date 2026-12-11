// Общие помощники (как в Арене): DOM, тосты, конфетти, модалка, иконки, count-up.
// lsGet/lsSet: ключи hg-deep-* и hg-author-* хранятся в едином состоянии (core/state.js), остальные — как раньше.
import { isKv, kvGet, kvSet } from "./state.js";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const fmt = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, " ");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const I = {
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a2 2 0 0 0 2 4M16 6h3a2 2 0 0 1-2 4M12 13v4m-3 3h6m-5-3h4", crown: "M3 8l4 4 5-7 5 7 4-4-2 11H5z", swords: "M5 4l9 9M4 5l3-1 9 9-1 3M19 4l-9 9M20 5l-3-1-9 9 1 3M7 17l-3 3M17 17l3 3",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3", down: "M12 5v13m-6-6 6 6 6-6", gem: "M6 4h12l4 5-10 11L2 9zM2 9h20M9 4l3 5 3-5M12 9v11", target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", bolt: "M13 2 4 14h6l-1 8 9-12h-6z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18", medal: "M8 3l4 6 4-6M12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10z", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-3-4-6-2-4 0M12 7c3-4 6-2 4 0",
  swap: "M7 7h13l-3-3m3 3-3 3M17 17H4l3-3m-3 3 3 3", frame: "M4 4h16v16H4zM8 8h8v8H8z", chart: "M4 20V4m0 16h16M8 15l4-5 3 3 5-7", minus: "M5 12h14", compass: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z", brush: "M18 3l3 3-9 9-3-3zM9 12c-3 0-4 2-4 4s-1 3-2 4c3 1 8 0 8-4",
  check: "m5 12.5 4.5 4.5L19 7.5", x: "M6 6l12 12M18 6 6 18", arrow: "M5 12h14m-6-6 6 6-6 6", plus: "M12 5v14M5 12h14", pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zm0-8.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z", up: "M12 19V6m-6 6 6-6 6 6", book: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM8 20a3 3 0 0 1-3-3", shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z",
  users: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M17 11a3 3 0 1 0-1-5.8M21 20a5 5 0 0 0-4-4.9", clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  star: "m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", flame: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4",
};
export const ic = (n, s = 14, fill = false) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export const coin = `<i class="ic-coin" aria-hidden="true"></i>`, shard = `<i class="ic-shard" aria-hidden="true"></i>`;
export function countUp(node, to, ms = 800, from = 0) { const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
export function toast(msg, ms = 2800) { const t = el(`<div class="toast">${msg}</div>`); $("#toasts").append(t); setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, ms); }
export function confetti(n = 60) {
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
/* Монограмма-аватар (в CSS, без картинок) */
export const ava = (name, color = "#57534e", cls = "") => `<span class="ava ${cls}" style="--c:${color}">${name.replace(/^@/, "").replace(/[^A-Za-zА-Яа-яЁё]/g, "").slice(0, 2).toUpperCase()}</span>`;
export const lsGet = (k, d) => { if (isKv(k)) return kvGet(k, d); try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
export const lsSet = (k, v) => { if (isKv(k)) return kvSet(k, v); try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
