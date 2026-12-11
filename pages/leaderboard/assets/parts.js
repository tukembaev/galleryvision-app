// Общие куски интерфейса: дельты, игроки, строки таблиц, анимация появления.
import { $, $$, el, esc, ic, ava, fmt, countUp } from "../../../assets/js/core/ui.js";
import { COLS } from "./data.js";
import { leagueBadge, LEAGUES } from "./badges.js";

export const chg = (n, big = false) => n > 0 ? `<span class="chg up ${big ? "big" : ""}">${ic("up", big ? 14 : 11)}${fmt(n)}</span>` : n < 0 ? `<span class="chg dn ${big ? "big" : ""}">${ic("down", big ? 14 : 11)}${fmt(-n)}</span>` : `<span class="chg">${ic("minus", 11)}</span>`;
export const person = (r) => `<div class="pl">${ava(r.nick, r.c)}<div><b>${esc(r.nick)}${r.me ? `<i class="me-t">это ты</i>` : ""}</b><small>ур. ${r.lv}${r.title ? " · " + esc(r.title) : ""}</small></div></div>`;
const medalRk = (n) => (n <= 3 ? `<span class="rk m${n}">${n}</span>` : `<span class="rk">${fmt(n)}</span>`);
const cell = (type, v) => type === "pts" ? `<span class="v pts">${fmt(v)}</span>` : type === "%" ? `<span class="v">${v}%</span>` : type === "lg" ? `<span class="v lgc">${leagueBadge(Math.max(0, Math.min(5, v - 1)), 18, false)}${LEAGUES[Math.max(0, Math.min(5, v - 1))].s}</span>` : `<span class="v">${fmt(v)}</span>`;
export function lbRow(r, cat, i = 0) {
  return `<div class="lbr ${r.me ? "me" : ""}" style="--i:${i}" ${r.me ? 'data-me="1"' : ""}>${medalRk(r.rank)}${chg(r.chg)}${person(r)}${COLS[cat].map((c, k) => cell(c[1], r.vals[k])).join("")}</div>`;
}
export const lbHead = (cat) => `<div class="lbr lbh"><span>№</span><span>Δ</span><span>Игрок</span>${COLS[cat].map((c) => `<span>${c[0]}</span>`).join("")}</div>`;
export const gapRow = (n) => `<div class="lb-gap"><span></span><b class="mono">${fmt(n)} ${n % 10 === 1 && n % 100 !== 11 ? "место" : "мест"}</b><span></span></div>`;
export const tile = (k, v, sub = "", cls = "") => `<article class="card tl-c ${cls}"><p class="eyebrow">${k}</p><b class="tv">${v}</b>${sub ? `<small>${sub}</small>` : ""}</article>`;
export const meter = (p, color = "") => `<span class="meter"${color ? `style="--mc:${color}"` : ""}><i data-w="${p}"></i></span>`;
export const secH = (eb, h, sub = "") => `<div class="sec-h"><p class="eyebrow">${eb}</p><h2>${h}</h2>${sub ? `<p class="sec-d">${sub}</p>` : ""}</div>`;

/* count-up, заполнение полос, каскад строк */
export function reveal(root) {
  $$("[data-cu]", root).forEach((n) => countUp(n, Number(n.dataset.cu), 950));
  requestAnimationFrame(() => requestAnimationFrame(() => $$("[data-w]", root).forEach((n) => n.style.setProperty("--p", n.dataset.w + "%"))));
}
