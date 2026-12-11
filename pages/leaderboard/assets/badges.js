// Код-рисованные значки: лиги, кубки подиума, рамки профиля, медали достижений, графики. Без картинок.
import { ic } from "../../../assets/js/core/ui.js";
export const LEAGUES = [
  { id: "bronze", n: "Бронзовая лига", s: "Бронза", c1: "#efb27a", c2: "#8c5524" },
  { id: "silver", n: "Серебряная лига", s: "Серебро", c1: "#f2f4f7", c2: "#8f96a1" },
  { id: "gold", n: "Золотая лига", s: "Золото", c1: "#ffe38f", c2: "#b9861a" },
  { id: "diamond", n: "Алмазная лига", s: "Алмаз", c1: "#d3f4ff", c2: "#2f9bd0" },
  { id: "master", n: "Лига мастеров", s: "Мастера", c1: "#d4c4ff", c2: "#5f3dbd" },
  { id: "grand", n: "Высшая лига", s: "Высшая", c1: "#ffab9c", c2: "#a3200f" },
];
let uid = 0;
const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2, k = i % 2 ? r : R; return (cx + Math.cos(a) * k).toFixed(1) + "," + (cy + Math.sin(a) * k).toFixed(1); }).join(" ");
export function leagueBadge(i, size = 64, locked = false) {
  const L = LEAGUES[i], id = "lg" + uid++;
  const glyph = i < 3 ? Array.from({ length: i + 1 }, (_, k) => `<path d="M21 ${(i === 0 ? 33 : i === 1 ? 29 : 26) + k * 9} l11 7 11-7" />`).join("") + "" : i === 3 ? `<path d="M23 31 32 22l9 9-9 20z M23 31h18M28 26.5 32 31l4-4.5" />` : i === 4 ? `<polygon points="${star(32, 36, 15, 6.5)}" />` : `<path d="M20 45 18 27l8 7 6-12 6 12 8-7-2 18zM20 49h24" />`;
  return `<svg class="lgb ${locked ? "lock" : ""}" width="${size}" height="${Math.round(size * 1.12)}" viewBox="0 0 64 72" aria-label="${L.n}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.c1}"/><stop offset="1" stop-color="${L.c2}"/></linearGradient></defs>
  <path d="M32 3 58 12v22c0 17-11 30-26 35C17 64 6 51 6 34V12z" fill="url(#${id})" stroke="${L.c2}" stroke-width="2"/><path d="M32 8 53 15v19c0 14-9 25-21 30C20 59 11 48 11 34V15z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>
  <g fill="#fff" fill-opacity="${i > 2 ? 0.95 : 0}" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 1px 0 ${L.c2})">${glyph}</g><ellipse cx="22" cy="17" rx="13" ry="6" fill="#fff" fill-opacity=".22" transform="rotate(-24 22 17)"/></svg>`;
}
const CUP = [["#ffe38f", "#b9861a"], ["#f2f4f7", "#8f96a1"], ["#efb27a", "#8c5524"]];
export function cup(place, size = 72) {
  const [a, b] = CUP[place - 1], id = "cp" + uid++;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
  <path d="M18 8h28v14c0 9-6 16-14 16s-14-7-14-16z" fill="url(#${id})" stroke="${b}" stroke-width="1.6"/><path d="M18 12H9c0 8 3 13 10 14M46 12h9c0 8-3 13-10 14" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/>
  <path d="M29 38h6v8h-6z" fill="url(#${id})" stroke="${b}" stroke-width="1.4"/><path d="M21 56h22l-2-10H23z" fill="url(#${id})" stroke="${b}" stroke-width="1.6"/><text x="32" y="29" text-anchor="middle" font-family="Instrument Serif, serif" font-style="italic" font-size="18" fill="#fff" fill-opacity=".92">${place}</text><path d="M22 12v9c0 5 2 9 6 11" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></svg>`;
}
export function frame(c1, c2, size = 64) {
  const id = "fr" + uid++;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x="6" y="6" width="52" height="52" rx="12" fill="none" stroke="url(#${id})" stroke-width="5"/><rect x="14" y="14" width="36" height="36" rx="6" fill="var(--bg-soft)" stroke="${c2}" stroke-opacity=".5"/><g fill="url(#${id})"><circle cx="6" cy="6" r="4"/><circle cx="58" cy="6" r="4"/><circle cx="6" cy="58" r="4"/><circle cx="58" cy="58" r="4"/></g></svg>`;
}
export const medal = (icon, color, size = 22) => `<span class="medal" style="--t:${color}">${ic(icon, size)}</span>`;

/* ---------- графики ---------- */
export function lineChart(vals, { w = 560, h = 190, invert = true, fmtY = (v) => v } = {}) {
  const pad = { l: 46, r: 14, t: 14, b: 24 }, iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const mn = Math.min(...vals), mx = Math.max(...vals), span = mx - mn || 1;
  const X = (i) => pad.l + (iw * i) / (vals.length - 1), Y = (v) => pad.t + ih * (invert ? (v - mn) / span : 1 - (v - mn) / span);
  const pts = vals.map((v, i) => [X(i), Y(v)]), d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const best = vals.indexOf(invert ? mn : mx), gid = "ar" + uid++;
  const grid = [0, 1, 2, 3].map((k) => { const v = mn + (span * k) / 3, y = Y(v); return `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}"/><text x="${pad.l - 8}" y="${y + 3}" text-anchor="end">${fmtY(Math.round(v))}</text>`; }).join("");
  return `<svg class="lchart" viewBox="0 0 ${w} ${h}" role="img" aria-label="История позиции"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#09090b" stop-opacity=".12"/><stop offset="1" stop-color="#09090b" stop-opacity="0"/></linearGradient></defs>
  <g class="grid">${grid}</g><path class="area" d="${d} L${X(vals.length - 1)} ${pad.t + ih} L${pad.l} ${pad.t + ih}Z" fill="url(#${gid})"/><path class="line" pathLength="1" d="${d}"/>
  ${pts.map((p, i) => `<g class="pt ${i === best ? "best" : ""}"><rect x="${p[0] - iw / vals.length / 2}" y="0" width="${iw / vals.length}" height="${h}" fill="transparent"><title>Неделя ${i + 1}: № ${vals[i].toLocaleString("ru-RU")}</title></rect><circle cx="${p[0]}" cy="${p[1]}" r="${i === best ? 4.5 : 3}"/></g>`).join("")}
  <circle class="now" cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="4.5"/><circle class="ping" cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="4.5"/>
  <text class="bl" x="${pts[best][0]}" y="${pts[best][1] - 10}" text-anchor="middle">лучшее</text></svg>`;
}
export function ring(pct, size = 84, label = "", sub = "") {
  const r = 34, c = 2 * Math.PI * r;
  return `<div class="ringw" style="width:${size}px;height:${size}px"><svg viewBox="0 0 84 84" width="${size}" height="${size}"><circle cx="42" cy="42" r="${r}" class="rg-bg"/><circle cx="42" cy="42" r="${r}" class="rg" stroke-dasharray="${c}" style="--len:${c};--to:${c * (1 - pct / 100)}" transform="rotate(-90 42 42)"/></svg><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</div></div>`;
}
export function spark(vals, w = 64, h = 22) {
  const mn = Math.min(...vals), mx = Math.max(...vals), s = mx - mn || 1;
  const d = vals.map((v, i) => (i ? "L" : "M") + ((w * i) / (vals.length - 1)).toFixed(1) + " " + (h - 2 - ((v - mn) / s) * (h - 4)).toFixed(1)).join(" ");
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/></svg>`;
}
