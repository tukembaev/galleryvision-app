// Обзор: карта, где точки складываются в знаки стилей и жанров (DECISIONS.md E9–E14: фильтр редкости, автомасштаб, предпросмотр).
// Heart Gallery · Обзор — клон heypcb.ai/explore: все картины на одной карте (кластеры по стилям / жанрам) и в сетке.
// 180 настоящих картин (тексты из heart-gallery-world) + демо-работы для плотности кластеров. Изображения — процедурные (art.js).
import { PAINTINGS as WORLD_PAINTINGS, STYLES, GENRES } from "../../assets/js/catalog/data.js";
// 180 картин «Галереи мира» + музейные картины из манифеста: музейные занимают места демо-работ своего стиля, размер карты не растёт
// Только настоящие работы Метрополитен-музея (catalog/data.js строится из museum.js); демо-точек больше нет
const PAINTINGS = WORLD_PAINTINGS;
import { placeholderCanvas } from "../../assets/js/placeholder.js";
import { resolveId, imageUrl, metRawUrl, IMG_W } from "../../assets/js/catalog/index.js";
import { get, update } from "../../assets/js/core/state.js";
import { bindHeader } from "../../assets/js/core/header.js";
import { bindLinks } from "../../assets/js/core/links.js";
import { exposeDev } from "../../assets/js/core/dev.js";
import { openPainting, closePainting, isPaintingOpen } from "../../assets/js/painting-modal.js";
import { BY_ID as STORE_BY, RAR as STORE_RAR } from "../store/assets/data.js";
import { symbolCells, depthOrder, symbolFor, symbolName } from "./assets/symbols.js?v=wx2";

const $ = (s, r = document) => r.querySelector(s);
const fmt = (n) => Math.round(n).toLocaleString("ru-RU");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
const kartin = (n) => fmt(n) + " " + plural(n, "картина", "картины", "картин");

// Геометрия, как у heypcb: шаг решётки 300 × 420 мировых единиц, плитка 256 × 160, подпись под плиткой
const PX = 300, PY = 420, GPY = 270, TW = 256, TH = 160, TY = -110; // в сетке ряды плотнее (GPY)
const Z = { tiles: 0.045, tilesIn: 0.085, titles: 0.28, regionEnd: 0.26, max: 2.4 };

/* ================= данные ================= */
const STYLE_NAME = Object.fromEntries(STYLES);
const GENRE_NAME = Object.fromEntries(GENRES.map((g) => [g[0], g[1]]));
// Сколько работ в кластере (настоящие + демо). Порядок величин — как у heypcb.
const TONE = {
  renaissance: ["#3b2a1a", "#8a6a3b", "#c9a46a", "#5a6b4a", "#2c3e50", "#d9c3a0"], baroque: ["#120d09", "#3a2414", "#7a4a22", "#c08a4a", "#5a1e14", "#2a1a10"],
  rococo: ["#f3d9d2", "#c9a7b8", "#9fb7c9", "#e8d3a0", "#86a07a", "#e9d8c8"], classicism: ["#2a2622", "#7b6650", "#b8a07c", "#8a1e1e", "#d8ccb4", "#3c4a5a"],
  romanticism: ["#1b2330", "#4a5a6a", "#a98b5c", "#e0c48a", "#6b3a22", "#c9d2d8"], realism: ["#2e2b22", "#5f5a44", "#8c8460", "#b9ac80", "#4a5a3a", "#d6cfb4"],
  impressionism: ["#7fa8d1", "#f2d36b", "#e88a6a", "#9cc58a", "#c6a3d9", "#e6dcc4"], postimpressionism: ["#1f3f8a", "#f2c12e", "#2e7d5b", "#e8622c", "#7fb3e0", "#f0d890"],
  symbolism: ["#1a1d2e", "#3d3a5c", "#7a6a9a", "#c9b26a", "#2e4a4a", "#b8b0c8"], modern: ["#c9a24a", "#2a2a2a", "#8a5a2a", "#e8d9a8", "#4a6a5a", "#a83a2a"],
  expressionism: ["#d6332a", "#1d3a8a", "#f2b632", "#2a8a5a", "#111111", "#f07a2a"], cubism: ["#6b5a44", "#a8946a", "#3a3a3a", "#c9b48a", "#7a8a8a", "#e0d4b0"],
  abstractionism: ["#e63027", "#1d4ed8", "#f5c400", "#111111", "#e8e4da", "#2f9e6a"], surrealism: ["#d9b26a", "#5a8ac9", "#2a2a3a", "#e8d6a8", "#9a5a2a", "#a8c9e0"],
  popart: ["#ff3b6b", "#ffd400", "#00a3e0", "#111111", "#ff7a00", "#f0f0f0"], ukiyoe: ["#1f3b6b", "#e9dfc6", "#6d8fb3", "#c23b22", "#2a2a2a", "#d9c08a"],
};

const ITEMS = [];
(function buildItems() {
  for (const [sid] of STYLES) {
    const real = PAINTINGS.filter((p) => p.style === sid);
    const gw = {}; for (const [g] of GENRES) gw[g] = 0.15;
    real.forEach((p) => p.genres.forEach((g, j) => { gw[g] += j ? 0.6 : 1; }));
    const top = Object.entries(gw).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topSet = new Set(top.map((t) => t[0]));
    real.forEach((p) => {
      const g = p.genres.find((x) => topSet.has(x)) || top[0][0];
      ITEMS.push({ real: p, style: sid, genre: g, seed: p.seed, title: p.title, by: p.artistName, year: p.year, size: p.size, likes: p.likes });
    });
  }
  ITEMS.forEach((it, i) => { it.i = i; const pal = TONE[it.style] || TONE.realism; it.tone = pal[it.seed % pal.length]; });
})();
// Редкость точки — та же, что показывает общая модалка: редкость работы в магазине, иначе «обычная».
// 0 обычная, 1 необычная, 2 редкая, 3 эпическая, 4 легендарная.
const RAR_KEYS = ["common", "rare", "superrare", "mythic", "legendary"];
const RAR_COLOR = ["#8a7a66", "#2fa36b", "#3b82f6", "#a855f7", "#f5c542"]; // цвета редкостей карточек (cards.js / магазин)
RAR_KEYS.forEach((k, j) => { if (STORE_RAR && STORE_RAR[k] && STORE_RAR[k].color) RAR_COLOR[j] = STORE_RAR[k].color; }); // те же цвета, что у рамок карточек
const RAR_LABEL = RAR_KEYS.map((k) => (STORE_RAR && STORE_RAR[k] && STORE_RAR[k].label) || k);
const RAR_OF = new Uint8Array(ITEMS.length);
const ALL_VIS = new Uint8Array(ITEMS.length).fill(1);
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
ITEMS.forEach((it) => { const r = it.real && STORE_BY[it.real.id] ? STORE_BY[it.real.id].rarity : it.real && it.real.rarity ? it.real.rarity : "common"; RAR_OF[it.i] = Math.max(0, RAR_KEYS.indexOf(r)); });
const REAL_COUNT = ITEMS.filter((x) => x.real).length;

const WORLDS = {
  styles: { key: "styles", label: "Мир стилей", heading: "Картины по <em>стилям.</em>", region: (it) => it.style, district: (it) => it.genre, rname: STYLE_NAME, dname: GENRE_NAME, other: "Другие жанры" },
  genres: { key: "genres", label: "Мир жанров", heading: "Картины по <em>жанрам.</em>", region: (it) => it.genre, district: (it) => it.style, rname: GENRE_NAME, dname: STYLE_NAME, other: "Другие стили" },
};
function groupsOf(W, rf = -1) {
  const reg = new Map();
  for (const it of ITEMS) { if (rf >= 0 && RAR_OF[it.i] !== rf) continue; const r = W.region(it), d = W.district(it); if (!reg.has(r)) reg.set(r, new Map()); const dm = reg.get(r); if (!dm.has(d)) dm.set(d, []); dm.get(d).push(it); }
  return [...reg].map(([id, dm]) => {
    let ds = [...dm].map(([did, list]) => ({ id: did, name: W.dname[did], items: list })).sort((a, b) => b.items.length - a.items.length);
    if (ds.length > 5) { const rest = ds.slice(5); ds = ds.slice(0, 5); ds.push({ id: "other", name: W.other, items: rest.flatMap((d) => d.items) }); }
    ds.forEach((d) => d.items.sort((a, b) => (b.real ? 1 : 0) - (a.real ? 1 : 0) || b.likes - a.likes || a.i - b.i));
    return { id, name: W.rname[id], districts: ds, count: ds.reduce((a, d) => a + d.items.length, 0) };
  }).sort((a, b) => b.count - a.count);
}

/* ================= раскладки ================= */
// Плотная упаковка кругов (как в бандле heypcb): каждый новый круг — в ближайшую к центру касательную позицию
function pack(rs, gap, sx = 1) {
  const out = [];
  for (const r of rs) {
    if (!out.length) { out.push({ x: 0, y: 0, r }); continue; }
    let best = null, bd = Infinity;
    const tryP = (x, y) => { const d = Math.hypot(x / sx, y); if (d >= bd) return; for (const c of out) if (Math.hypot(c.x - x, c.y - y) < c.r + r + gap - 1e-6) return; best = { x, y }; bd = d; };
    for (const c of out) { const a = c.r + r + gap; for (let t = 0; t < 24; t++) { const an = (t / 24) * Math.PI * 2; tryP(c.x + a * Math.cos(an), c.y + a * Math.sin(an)); } }
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const A = out[i], B = out[j], ra = A.r + r + gap, rb = B.r + r + gap, dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy);
      if (!l || l > ra + rb || l < Math.abs(ra - rb)) continue;
      const d = (ra * ra - rb * rb + l * l) / (2 * l), u = Math.sqrt(Math.max(0, ra * ra - d * d)), cx = A.x + (d * dx) / l, cy = A.y + (d * dy) / l;
      tryP(cx + (u * dy) / l, cy - (u * dx) / l); tryP(cx - (u * dy) / l, cy + (u * dx) / l);
    }
    if (!best) best = { x: Math.max(...out.map((c) => c.x + c.r)) + r + gap, y: 0 };
    out.push({ x: best.x, y: best.y, r });
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of out) { x0 = Math.min(x0, c.x - c.r); y0 = Math.min(y0, c.y - c.r); x1 = Math.max(x1, c.x + c.r); y1 = Math.max(y1, c.y + c.r); }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return out.map((c) => ({ x: c.x - mx, y: c.y - my, r: c.r }));
}
const radOf = (n) => Math.sqrt((PX * PY * Math.max(1, n)) / Math.PI);
function latticeFill(cx, cy, n, occ) {
  for (let f = 1.3; ; f += 0.4) {
    const r = radOf(n) * f + PX * 2, gx0 = Math.round(cx / PX), gy0 = Math.round(cy / PY), hx = Math.ceil(r / PX), hy = Math.ceil(r / PY);
    const cand = [];
    for (let gy = gy0 - hy; gy <= gy0 + hy; gy++) for (let gx = gx0 - hx; gx <= gx0 + hx; gx++) {
      const d = Math.hypot(gx * PX - cx, gy * PY - cy); if (d <= r && !occ.has(gx * 65536 + gy)) cand.push({ gx, gy, d });
    }
    if (cand.length < n) continue;
    cand.sort((a, b) => a.d - b.d); const out = cand.slice(0, n); out.forEach((c) => occ.add(c.gx * 65536 + c.gy)); return out;
  }
}
function finish(L) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const hash = new Map();
  L.vis = CUR_VIS || ALL_VIS;
  for (let i = 0; i < ITEMS.length; i++) {
    if (!L.vis[i]) continue;
    const x = L.xs[i], y = L.ys[i];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    hash.set(Math.round(x / PX) * 65536 + Math.round((y - L.oy) / L.py), i);
  }
  if (x0 === Infinity) { x0 = y0 = -PX; x1 = y1 = PX; }
  L.bounds = { x0: x0 - PX, y0: y0 - L.py * 1.6, x1: x1 + PX, y1: y1 + L.py * 1.4 };
  L.hash = hash;
  // миникарта: фон один раз на раскладку
  const mc = document.createElement("canvas"); const dpr = Math.min(2, devicePixelRatio || 1); mc.width = 176 * dpr; mc.height = 110 * dpr;
  const g = mc.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bw = L.bounds.x1 - L.bounds.x0, bh = L.bounds.y1 - L.bounds.y0, s = Math.min(164 / bw, 98 / bh);
  L.mini = { s, ox: (176 - bw * s) / 2 - L.bounds.x0 * s, oy: (110 - bh * s) / 2 - L.bounds.y0 * s, canvas: mc };
  g.fillStyle = "#09090b";
  for (let i = 0; i < ITEMS.length; i += 1) { if (!L.vis[i]) continue; g.globalAlpha = 0.22; g.fillRect(L.xs[i] * s + L.mini.ox - 0.45, L.ys[i] * s + L.mini.oy - 0.45, 0.9, 0.9); }
  g.globalAlpha = 1;
  return L;
}
// Карта: каждый кластер (стиль в «Мире стилей», жанр в «Мире жанров») — символ из точек на той же решётке 300 × 420.
// Размер символа ~ √n при постоянном шаге точек (минимум — чтобы символ оставался узнаваемым); кластеры упакованы
// по радиусам описанных окружностей символов, поэтому не перекрываются. Внутри символа: самые редкие картины — в самых
// глубоких точках (дальше всего от границы символа), обычные — по краю.
const LAYOUT_MS = {};
function layoutMap(G, worldKey) {
  const N = ITEMS.length, xs = new Float32Array(N), ys = new Float32Array(N), ts = new Float32Array(N), R = rng(99);
  const syms = G.map((g) => { const key = symbolFor(worldKey, g.id); const r = symbolCells(key, g.count); return { key, cells: r.cells, R: r.R + PX * 0.5 }; });
  const rpos = pack(syms.map((s) => s.R), 2600, 1.5);
  const regions = [], districts = [];
  G.forEach((g, ri) => {
    const sym = syms[ri], gx0 = Math.round(rpos[ri].x / PX), gy0 = Math.round(rpos[ri].y / PY);
    const cx = gx0 * PX, cy = gy0 * PY;
    const items = g.districts.flatMap((d) => d.items);
    items.sort((a, b) => RAR_OF[b.i] - RAR_OF[a.i] || (b.real ? 1 : 0) - (a.real ? 1 : 0) || b.likes - a.likes || a.i - b.i);
    const order = depthOrder(sym.cells);
    let dmax = 1; for (const c of order) dmax = Math.max(dmax, c.d);
    const byDistrict = new Map(g.districts.map((d) => [d.id, { sx: 0, sy: 0, n: 0, pts: [] }]));
    const dOf = new Map(); for (const d of g.districts) for (const it of d.items) dOf.set(it.i, d.id);
    items.forEach((it, j) => {
      const c = order[j], x = (gx0 + c.u) * PX, y = (gy0 + c.v) * PY;
      xs[it.i] = x; ys[it.i] = y;
      const q = 1 - Math.min(1, c.d / dmax); ts[it.i] = clamp(1 - 0.5 * q * q + (R() - 0.5) * 0.2, 0.25, 1);
      const dd = byDistrict.get(dOf.get(it.i)); dd.sx += x; dd.sy += y; dd.n++; dd.pts.push(x, y);
    });
    const reg = { id: g.id, name: g.name, count: g.count, cx, cy, r: sym.R, symbol: sym.key, districts: [] };
    g.districts.forEach((d) => {
      const dd = byDistrict.get(d.id); if (!dd.n) return;
      const dx = dd.sx / dd.n, dy = dd.sy / dd.n; let dr = 0;
      for (let k = 0; k < dd.pts.length; k += 2) dr = Math.max(dr, Math.hypot(dd.pts[k] - dx, dd.pts[k + 1] - dy));
      const dist = { id: d.id, name: d.name, count: d.items.length, cx: dx, cy: dy, r: dr, region: reg };
      districts.push(dist); reg.districts.push(dist);
    });
    regions.push(reg);
  });
  return finish({ mode: "map", py: PY, oy: 0, xs, ys, ts, regions, districts });
}
function layoutGrid(G) {
  const N = ITEMS.length, xs = new Float32Array(N), ys = new Float32Array(N), ts = new Float32Array(N), R = rng(5);
  const C = 220, H = 14, GAPC = 6, GAPR = 5; let sx = 0, sy = 0, sh = 0; const regions = [];
  G.forEach((g) => {
    const n = g.count; let cols, rows;
    if (n >= C * H) { cols = C; rows = Math.ceil(n / C); } else { rows = H; cols = Math.max(8, Math.ceil(n / H)); rows = Math.ceil(n / cols); }
    if (sx > 0 && sx + cols > C) { sy += sh + GAPR; sx = 0; sh = 0; }
    const bx = sx, by = sy; let j = 0;
    for (const d of g.districts) for (const it of d.items) { xs[it.i] = (bx + (j % cols)) * PX; ys[it.i] = (by + Math.floor(j / cols)) * GPY; ts[it.i] = 0.9 + (R() - 0.5) * 0.12; j++; }
    regions.push({ id: g.id, name: g.name, count: n, cx: (bx + cols / 2 - 0.5) * PX, cy: (by + rows / 2 - 0.5) * GPY, r: (Math.max(cols * PX, rows * GPY)) / 2,
      box: { x0: bx * PX - PX / 2, y0: by * GPY - GPY / 2 - 60, x1: (bx + cols) * PX - PX / 2, y1: (by + rows) * GPY - GPY / 2 }, districts: [] });
    sx += cols + GAPC; sh = Math.max(sh, rows);
    if (cols >= C) { sy += sh + GAPR; sx = 0; sh = 0; }
  });
  return finish({ mode: "grid", py: GPY, oy: 0, xs, ys, ts, regions, districts: [] });
}
const LAYOUTS = {};
let CUR_VIS = null; // маска видимых точек для строящейся раскладки (фильтр редкости)
// rf = -1 — все картины; 0…4 — только одна редкость: те же знаки, собранные только из её точек (меньше точек — меньше знак).
// Скрытые точки остаются на своих местах из полной раскладки и гаснут.
function getLayout(world, mode, rf = -1) {
  const key = world + ":" + mode + ":" + rf;
  if (!LAYOUTS[key]) {
    const base = rf >= 0 ? getLayout(world, mode, -1) : null;
    const t0 = performance.now();
    CUR_VIS = rf >= 0 ? Uint8Array.from(RAR_OF, (r) => (r === rf ? 1 : 0)) : null;
    const G = groupsOf(WORLDS[world], rf);
    const Lx = mode === "map" ? layoutMap(G, world) : layoutGrid(G);
    CUR_VIS = null;
    if (base) for (let i = 0; i < ITEMS.length; i++) if (!Lx.vis[i]) { Lx.xs[i] = base.xs[i]; Lx.ys[i] = base.ys[i]; Lx.ts[i] = base.ts[i]; }
    LAYOUTS[key] = Lx; LAYOUT_MS[key] = +(performance.now() - t0).toFixed(1);
  }
  return LAYOUTS[key];
}

/* ================= состояние ================= */
const stage = $("#stage"), cv = $("#map"), ctx = cv.getContext("2d"), labelsEl = $("#labels");
const miniWrap = $("#mini"), miniC = $("#mini-c"), miniG = miniC.getContext("2d");
let W = 0, H = 0, DPR = 1;
const view = { x: 0, y: 0, k: 0.01 };
let world = "styles", mode = "map";
let L = null, fitK = 0.01;
let trans = null; // { fx, fy, t0, dur }
let fly = null;   // { from:{cx,cy,k}, to:{cx,cy,k}, t0, dur }
let hover = -1, selected = -1;
let hl = new Set(), hlList = [], hlPos = -1;
let rarF = -1; // фильтр редкости: -1 — все (точки нейтральные), 0…4 — одна редкость в её цвете
{ const q = new URLSearchParams(location.search).get("rar"); const j = RAR_KEYS.indexOf(q); if (j >= 0) rarF = j; }
let raf = 0;
const posX = new Float32Array(ITEMS.length), posY = new Float32Array(ITEMS.length);

function resize() {
  const r = stage.getBoundingClientRect();
  const cx = (W / 2 - view.x) / view.k, cy = (H / 2 - view.y) / view.k;
  const first = W === 0;
  W = Math.max(1, r.width); H = Math.max(1, r.height); DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (!first) { view.x = W / 2 - cx * view.k; view.y = H / 2 - cy * view.k; }
  if (L) fitK = fitL().k;
  miniC.width = 176 * DPR; miniC.height = 110 * DPR;
  dirty();
}
function fitOf(b, pad = { t: 150, b: 130, l: 40, r: 40 }) {
  const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
  const k = Math.min((W - pad.l - pad.r) / bw, (H - pad.t - pad.b) / bh);
  return { k, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 - (pad.b - pad.t) / 2 / k };
}
// Автомасштаб: вся карта в кадре по самому большому знаку; если знаки маленькие (фильтр редкости) — приближаем,
// но не дальше порога плиток, чтобы точки оставались точками и знаки читались крупнее.
const FIT_MAX = Z.tiles * 0.85;
function fitL() { const f = fitOf(L.bounds); f.k = Math.min(f.k, FIT_MAX); return f; }
const center = () => ({ cx: (W / 2 - view.x) / view.k, cy: (H / 2 - view.y) / view.k, k: view.k });
function setCenter(cx, cy, k) { view.k = k; view.x = W / 2 - cx * k; view.y = H / 2 - cy * k; }
const minK = () => fitK * 0.5;
function flyTo(cx, cy, k, dur = 750) { k = clamp(k, minK(), Z.max); if (RM) dur = 1; fly = { from: center(), to: { cx, cy, k }, t0: performance.now(), dur }; dirty(); }
function flyBounds(b, maxK = 0.6, dur = 800) { const f = fitOf(b, { t: 120, b: 140, l: 60, r: 60 }); flyTo(f.cx, f.cy, Math.min(f.k, maxK), dur); }
function zoomAt(px, py, f) {
  fly = null; const k = clamp(view.k * f, minK(), Z.max); const wx = (px - view.x) / view.k, wy = (py - view.y) / view.k;
  view.k = k; view.x = px - wx * k; view.y = py - wy * k; dirty();
}
function zoomBy(f) { const c = center(); flyTo(c.cx, c.cy, view.k * f, 380); }
function fit(dur = 800) { const f = fitL(); fitK = f.k; flyTo(f.cx, f.cy, f.k, dur); }
function dirty() { if (!raf) raf = requestAnimationFrame(frame); }

/* ================= миниатюры ================= */
const thumbs = new Map(); const queue = new Map();
const bucketOf = (tw) => (tw < 70 ? 72 : tw < 170 ? 180 : 360);
function thumb(i, tw) {
  const b = bucketOf(tw * DPR);
  const c = thumbs.get(i * 4 + (b === 72 ? 0 : b === 180 ? 1 : 2));
  if (c) return c;
  queue.set(i * 4 + (b === 72 ? 0 : b === 180 ? 1 : 2), [i, b]);
  return thumbs.get(i * 4) || thumbs.get(i * 4 + 1) || thumbs.get(i * 4 + 2) || null;
}
function pumpThumbs(budgetMs) {
  const t0 = performance.now(); let n = 0;
  for (const [key, [i, b]] of queue) {
    queue.delete(key); if (thumbs.has(key)) continue;
    thumbs.set(key, placeholderCanvas(ITEMS[i].title, b, Math.round(b * 1.25))); n++;
    if (thumbs.size > 2600) { const first = thumbs.keys().next().value; thumbs.delete(first); }
    if (performance.now() - t0 > budgetMs) break;
  }
  return n;
}

/* ================= настоящие изображения музейных картин (только видимые плитки) ================= */
// Ссылки ведут на images.metmuseum.org (CORS *). Грузим не больше IMG_PAR одновременно, кэш — LRU на IMG_MAX картинок.
// Пока картинка не загрузилась или если загрузка не удалась (офлайн), плитка показывает прежнюю нейтральную заглушку.
const IMG_PAR = 6, IMG_MAX = 700;
const realImgs = new Map();   // i -> HTMLImageElement (готово) | "loading" | "fail"
const imgQueue = []; let imgActive = 0, imgTick = 0;
const TILE_W = Math.min(400, Math.round(IMG_W.tile * Math.min(2, (typeof devicePixelRatio === "number" && devicePixelRatio) || 1)));
const realUrlOf = (it) => (it.real ? imageUrl(it.real.id, TILE_W) : null);
function pumpImgs() {
  while (imgActive < IMG_PAR && imgQueue.length) {
    // берём последнюю заявку: это плитки текущего кадра
    const i = imgQueue.pop();
    if (realImgs.get(i) !== "queued") continue;
    const url = realUrlOf(ITEMS[i]); if (!url) { realImgs.delete(i); continue; }
    realImgs.set(i, "loading"); imgActive++;
    const im = new Image(); im.decoding = "async";
    im.onload = () => { imgActive--; realImgs.delete(i); realImgs.set(i, im); trimImgs(); dirty(); pumpImgs(); };
    im.onerror = () => { const raw = metRawUrl(url); if (raw && im.src !== raw) { im.src = raw; return; } imgActive--; realImgs.set(i, "fail"); pumpImgs(); }; // wsrv не ответил — один раз исходный адрес Met
    im.src = url;
  }
}
function trimImgs() {
  if (realImgs.size <= IMG_MAX) return;
  for (const [k, v] of realImgs) { if (v instanceof Image) { realImgs.delete(k); if (realImgs.size <= IMG_MAX * 0.85) break; } }
}
function realImg(i) {
  const st = realImgs.get(i);
  if (st instanceof Image) { realImgs.delete(i); realImgs.set(i, st); return st; } // LRU: недавно нарисованные — в конец
  if (st === undefined) {
    if (!realUrlOf(ITEMS[i])) { realImgs.set(i, "fail"); return null; }
    realImgs.set(i, "queued"); imgQueue.push(i);
    if (imgQueue.length > 400) { const old = imgQueue.shift(); if (realImgs.get(old) === "queued") realImgs.delete(old); }
    if (!imgTick) imgTick = setTimeout(() => { imgTick = 0; pumpImgs(); }, 0);
  } else if (st === "queued") { const k = imgQueue.indexOf(i); if (k >= 0 && k !== imgQueue.length - 1) { imgQueue.splice(k, 1); imgQueue.push(i); } }
  return null;
}

/* ================= подписи кластеров (DOM) ================= */
let labelEls = [];
function buildLabels() {
  labelsEl.innerHTML = ""; labelEls = [];
  const mk = (kind, obj, html) => { const b = document.createElement("button"); b.type = "button"; b.className = "lb " + kind + " off"; b.innerHTML = html; b.title = obj.name + " — " + kartin(obj.count);
    b.setAttribute("aria-label", obj.name + ", " + kartin(obj.count)); b.dataset.mapPress = kind; labelsEl.appendChild(b); const e = { el: b, kind, obj, w: 0, h: 0 }; b.__lb = e; labelEls.push(e); return e; };
  for (const r of L.regions) mk("r", r, esc(r.name) + "<span>" + fmt(r.count) + "</span>");
  for (const d of L.districts) if (d.count >= 12) mk("d", d, esc(d.name) + "<span>" + fmt(d.count) + "</span>");
  for (const e of labelEls) { e.el.classList.remove("off"); e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; e.el.classList.add("off"); }
}
function placeLabels(hidden) {
  const k = view.k, placed = [];
  const fits = (x, y, w, h) => { if (x + w < 0 || y + h < 0 || x > W || y > H) return false; for (const p of placed) if (x < p.x + p.w + 6 && x + w + 6 > p.x && y < p.y + p.h + 4 && y + h + 4 > p.y) return false; return true; };
  for (const e of labelEls) {
    let show = false, x = 0, y = 0;
    if (!hidden) {
      if (L.mode === "grid") { if (e.kind === "r") { x = e.obj.box.x0 * k + view.x; y = e.obj.box.y0 * k + view.y - e.h - 6; show = true; } }
      else if (e.kind === "r") { show = k < Z.regionEnd; x = e.obj.cx * k + view.x - e.w / 2; y = (e.obj.cy + e.obj.r * 0.9) * k + view.y - e.h / 2; }
      else { show = k >= 0.022 && k < 1.05 && e.obj.r * k > 46; x = e.obj.cx * k + view.x - e.w / 2; y = (e.obj.cy - e.obj.r - PY * 0.3) * k + view.y - e.h; }
    }
    if (show && fits(x, y, e.w, e.h)) { placed.push({ x, y, w: e.w, h: e.h }); e.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)"; e.el.classList.remove("off"); }
    else e.el.classList.add("off");
  }
}
labelsEl.addEventListener("click", (e) => {
  const b = e.target.closest(".lb"); if (!b) return; const o = b.__lb.obj;
  if (L.mode === "grid") flyBounds(o.box, 0.5);
  else flyBounds({ x0: o.cx - o.r, y0: o.cy - o.r, x1: o.cx + o.r, y1: o.cy + o.r }, b.__lb.kind === "d" ? 0.4 : 0.25);
});

/* ================= кадр ================= */
let lastCard = "";
function frame(now) {
  raf = 0; let again = false;
  if (fly) {
    const t = clamp((now - fly.t0) / fly.dur, 0, 1), e = easeInOut(t);
    const k = Math.exp(lerp(Math.log(fly.from.k), Math.log(fly.to.k), e));
    setCenter(lerp(fly.from.cx, fly.to.cx, e), lerp(fly.from.cy, fly.to.cy, e), k);
    if (t >= 1) fly = null; else again = true;
  }
  let tr = 0;
  if (trans) {
    const t = clamp((now - trans.t0) / trans.dur, 0, 1); tr = t; trans.u = easeOut(t);
    for (let i = 0; i < ITEMS.length; i++) {
      const d = trans.delay[i], u = easeInOut(clamp((t - d) / (1 - 0.35), 0, 1));
      posX[i] = lerp(trans.fx[i], L.xs[i], u); posY[i] = lerp(trans.fy[i], L.ys[i], u);
    }
    if (t >= 1) { trans = null; posX.set(L.xs); posY.set(L.ys); } else again = true;
  }
  draw();
  placeLabels(!!trans);
  drawMini();
  updateCard();
  $("#zoom-pct").textContent = (view.k * 100 < 1 ? (view.k * 100).toFixed(1) : view.k * 100 < 10 ? (view.k * 100).toFixed(1).replace(/\.0$/, "") : Math.round(view.k * 100)) + "%";
  if (queue.size) { if (pumpThumbs(9)) again = true; if (queue.size) again = true; }
  if (again) dirty();
}

// категория точки: -1 скрыта, 0 видна, 2 проявляется, 3 гаснет (во время смены редкости)
function vc(i) { const v = L.vis[i]; if (!trans || !trans.fv) return v ? 0 : -1; const f = trans.fv[i]; return v ? (f ? 0 : 2) : (f ? 3 : -1); }
const dotColor = () => (rarF >= 0 ? RAR_COLOR[rarF] : "#09090b");
function draw() {
  const k = view.k, vx = view.x, vy = view.y;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  // фоновая точечная сетка — видна только вблизи
  const bgA = smooth(0.22, 0.45, k);
  if (bgA > 0.01) {
    let step = 40; while (step * k < 16) step *= 2;
    const x0 = Math.floor((-vx / k) / step) * step, y0 = Math.floor((-vy / k) / step) * step;
    ctx.fillStyle = "#6b6b74"; ctx.globalAlpha = bgA * 0.32;
    for (let y = y0; y * k + vy < H; y += step) for (let x = x0; x * k + vx < W; x += step) ctx.fillRect(x * k + vx - 0.6, y * k + vy - 0.6, 1.2, 1.2);
  }
  const wx0 = -vx / k - PX, wx1 = (W - vx) / k + PX, wy0 = -vy / k - PY, wy1 = (H - vy) / k + PY;
  const tileA = smooth(Z.tiles, Z.tilesIn, k), dotA = 1 - tileA, hlOn = hl.size > 0;
  const xs = posX, ys = posY, ts = L.ts;
  // 1) точки-полутон
  if (dotA > 0.01) {
    const cell = PX * k, base = Math.max(0.9, Math.min(cell * 0.7, L.py * k * 0.55)), round = base > 2.4;
    const baseA = hlOn ? 0.14 : rarF >= 0 ? 0.95 : 0.8 - 0.3 * smooth(0.006, Z.tilesIn, k);
    // проходы: 0 — точки, 1 — подсветка поиска, 2 — проявляются, 3 — гаснут (смена редкости)
    for (const pass of [0, 1, 2, 3]) {
      if (pass === 1 && !hlOn) continue;
      if (pass >= 2 && !(trans && trans.fv)) break;
      ctx.beginPath();
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i], y = ys[i]; if (x < wx0 || x > wx1 || y < wy0 || y > wy1) continue;
        const c = vc(i); if (c < 0 || c !== (pass === 1 ? 0 : pass)) continue;
        if (pass <= 1 && (pass === 1) !== hl.has(i)) continue;
        const s = pass ? Math.max(5, base * 1.6) : Math.max(0.8, base * ts[i]), sx = x * k + vx, sy = y * k + vy;
        if (round || pass) { ctx.moveTo(sx + s / 2, sy); ctx.arc(sx, sy, s / 2, 0, 6.2832); } else ctx.rect(sx - s / 2, sy - s / 2, s, s);
      }
      ctx.fillStyle = pass === 1 ? "#d4342a" : pass === 3 ? trans.fromCol : dotColor();
      ctx.globalAlpha = dotA * (pass === 1 ? 1 : pass === 2 ? baseA * trans.u : pass === 3 ? trans.fromA * (1 - trans.u) : baseA);
      ctx.fill();
    }
  }
  // 2) плитки с картинами
  if (tileA > 0.01) {
    const tw = TW * k, th = TH * k, showTitles = k >= Z.titles, rr = Math.min(8, 10 * k);
    const titleFs = clamp(k * 30, 8.5, 13), byFs = Math.max(7.5, titleFs * 0.78);
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], y = ys[i]; if (x < wx0 || x > wx1 || y < wy0 || y > wy1) continue;
      const c = vc(i); if (c < 0) continue;
      const it = ITEMS[i], sx = (x - TW / 2) * k + vx, sy = (y + TY) * k + vy;
      const dim = (hlOn && !hl.has(i) ? 0.22 : 1) * (c === 2 ? trans.u : c === 3 ? 1 - trans.u : 1);
      ctx.globalAlpha = tileA * dim;
      if (tw < 30) { ctx.fillStyle = it.tone; ctx.fillRect(sx + tw * 0.18, sy, tw * 0.64, th); continue; }
      ctx.fillStyle = "#f1f1f2"; ctx.beginPath(); ctx.roundRect(sx, sy, tw, th, rr); ctx.fill();
      const img = (it.real && tw >= 30 ? realImg(i) : null) || thumb(i, tw);
      if (img) {
        const pad = th * 0.08, aw = tw - pad * 2, ah = th - pad * 2, s = Math.min(aw / img.width, ah / img.height);
        const iw = img.width * s, ih = img.height * s; ctx.drawImage(img, sx + (tw - iw) / 2, sy + (th - ih) / 2, iw, ih);
      } else if (k > 0.6) { ctx.strokeStyle = "#d4d4d8"; ctx.lineWidth = 1; ctx.stroke(); }
      if (rarF >= 0 && c !== 3) { ctx.strokeStyle = RAR_COLOR[rarF]; ctx.lineWidth = clamp(tw * 0.02, 1, 2.5); ctx.beginPath(); ctx.roundRect(sx - 1.5, sy - 1.5, tw + 3, th + 3, rr + 1.5); ctx.stroke(); }
      if (showTitles) {
        ctx.globalAlpha = tileA * dim * smooth(Z.titles, Z.titles + 0.06, k);
        ctx.fillStyle = "#09090b"; ctx.font = "500 " + titleFs.toFixed(1) + "px 'Geist Mono', ui-monospace, monospace"; ctx.textBaseline = "top";
        ctx.fillText(clip(it, "t", it.title, tw, titleFs), sx, sy + th + 6 * Math.min(1.6, k * 2.4));
        ctx.fillStyle = "#6b6b74"; ctx.font = byFs.toFixed(1) + "px 'Geist Mono', ui-monospace, monospace";
        ctx.fillText(clip(it, "b", it.by.toUpperCase(), tw, byFs), sx, sy + th + 6 * Math.min(1.6, k * 2.4) + titleFs * 1.35);
      }
    }
  }
  ctx.globalAlpha = 1;
  // 3) выделение, наведение, результаты поиска
  const ring = (i, color, w) => {
    if (i < 0) return; const x = xs[i], y = ys[i];
    if (tileA > 0.5) { const sx = (x - TW / 2) * k + vx, sy = (y + TY) * k + vy; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.roundRect(sx - 3, sy - 3, TW * k + 6, TH * k + 6, Math.min(10, 12 * k)); ctx.stroke(); }
    else { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x * k + vx, y * k + vy, Math.max(6, PX * k * 0.8), 0, 6.2832); ctx.stroke(); }
  };
  if (hlOn && tileA > 0.5) for (const i of hl) { const x = xs[i], y = ys[i]; if (x < wx0 || x > wx1 || y < wy0 || y > wy1) continue; ring(i, "#d4342a", 1.5); }
  if (hover >= 0 && hover !== selected && !trans) ring(hover, "#09090b", 1.25);
  if (selected >= 0) ring(selected, "#09090b", 2.25);
}
const clipCache = new Map();
function clip(it, kind, s, w, fs) {
  const key = it.i + kind + Math.round(w) + "|" + fs.toFixed(1);
  let v = clipCache.get(key); if (v !== undefined) return v;
  v = s; if (ctx.measureText(v).width > w) { while (v.length > 1 && ctx.measureText(v + "…").width > w) v = v.slice(0, -1); v += "…"; }
  if (clipCache.size > 6000) clipCache.clear(); clipCache.set(key, v); return v;
}

/* ================= миникарта ================= */
function drawMini() {
  const show = view.k > fitK * 2.2 && !trans;
  miniWrap.classList.toggle("show", show);
  if (!show) return;
  const m = L.mini; miniG.setTransform(1, 0, 0, 1, 0, 0); miniG.clearRect(0, 0, miniC.width, miniC.height); miniG.drawImage(m.canvas, 0, 0, miniC.width, miniC.height);
  miniG.setTransform(DPR, 0, 0, DPR, 0, 0);
  const x = (-view.x / view.k) * m.s + m.ox, y = (-view.y / view.k) * m.s + m.oy, w = (W / view.k) * m.s, h = (H / view.k) * m.s;
  miniG.strokeStyle = "#09090b"; miniG.lineWidth = 1.5;
  miniG.strokeRect(Math.max(1, x), Math.max(1, y), Math.max(4, Math.min(175, x + w) - Math.max(1, x)), Math.max(4, Math.min(109, y + h) - Math.max(1, y)));
}
function miniPick(e) { const r = miniC.getBoundingClientRect(), m = L.mini; fly = null; setCenter((e.clientX - r.left - m.ox) / m.s, (e.clientY - r.top - m.oy) / m.s, view.k); dirty(); }
miniC.addEventListener("pointerdown", (e) => { miniC.setPointerCapture(e.pointerId); miniPick(e); });
miniC.addEventListener("pointermove", (e) => { if (e.buttons & 1) miniPick(e); });

/* ================= карточка мира ================= */
function focusRegion() {
  if (view.k < fitK * 3) return null; const c = center();
  for (const r of L.regions) {
    if (L.mode === "grid") { const b = r.box; if (c.cx >= b.x0 && c.cx <= b.x1 && c.cy >= b.y0 - PY && c.cy <= b.y1) return r; }
    else if (Math.hypot(c.cx - r.cx, c.cy - r.cy) < r.r * 1.1) return r;
  }
  return null;
}
function updateCard() {
  const r = focusRegion(); const key = world + "|" + (r ? r.id : "");
  if (key === lastCard) return; lastCard = key;
  const Wd = WORLDS[world];
  $("#wc-title").innerHTML = r ? esc(r.name) : Wd.heading;
  $("#wc-count").textContent = r ? kartin(r.count) : kartin(ITEMS.length);
  const shelf = r ? (world === "styles" ? r.id : r.id) : "";
  $("#wc-link").href = "../world/index.html" + (shelf ? "?shelf=" + shelf : "");
  $("#wc-link span").textContent = r ? "Открыть «" + r.name + "» в Галерее мира" : "Открыть Галерею мира";
  $("#mini-l").textContent = Wd.label;
}

/* ================= ввод: перетаскивание, колесо, щипок ================= */
const ptrs = new Map(); let drag = null, pinch = null;
stage.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".lb")) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  fly = null;
  if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false };
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, vx: view.x, vy: view.y }; drag = null; }
});
stage.addEventListener("pointermove", (e) => {
  const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), k = clamp(pinch.k * (d / pinch.d), minK(), Z.max);
    const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top, wx = (pinch.mx - r.left - pinch.vx) / pinch.k, wy = (pinch.my - r.top - pinch.vy) / pinch.k;
    view.k = k; view.x = mx - wx * k; view.y = my - wy * k; dirty(); return;
  }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; stage.classList.add("dragging"); setHover(-1); }
    if (drag.moved) { view.x = drag.vx + dx; view.y = drag.vy + dy; dirty(); }
    return;
  }
  if (e.pointerType === "mouse") setHover(trans ? -1 : hit(px, py), px, py);
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; drag = null; return; }
  if (drag && !drag.moved && e.type === "pointerup") { const r = stage.getBoundingClientRect(); press(e.clientX - r.left, e.clientY - r.top); }
  drag = null; stage.classList.remove("dragging");
}
stage.addEventListener("pointerup", endPtr); stage.addEventListener("pointercancel", endPtr);
stage.addEventListener("pointerleave", () => setHover(-1));
addEventListener("wheel", hidePv, { passive: true });
stage.addEventListener("wheel", (e) => {
  e.preventDefault(); const r = stage.getBoundingClientRect();
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0024)));
}, { passive: false });
stage.addEventListener("dblclick", (e) => { const r = stage.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top; const wx = (px - view.x) / view.k, wy = (py - view.y) / view.k; flyTo(wx, wy, view.k * 2.2, 420); });

function hit(px, py) {
  if (!L) return -1; const k = view.k, wx = (px - view.x) / k, wy = (py - view.y) / k;
  const i = L.hash.get(Math.round(wx / PX) * 65536 + Math.round((wy - L.oy) / L.py)); if (i === undefined || !L.vis[i]) return -1;
  if (k >= Z.tiles) { const x = L.xs[i], y = L.ys[i]; if (Math.abs(wx - x) > TW / 2 + 8 || wy < y + TY - 8 || wy > y + TY + TH + (k >= Z.titles ? 70 : 8)) return -1; }
  return i;
}
/* предпросмотр при наведении: только крупная картина в рамке редкости, без текста (в духе общего hover card).
   На canvas нет DOM-узлов под attachHoverCard, поэтому свой лёгкий узел; клик — общая модалка «Подробнее». */
const PV_MQ = matchMedia("(hover: hover) and (pointer: fine)");
const pv = document.createElement("div"); pv.className = "pv"; pv.setAttribute("aria-hidden", "true"); pv.innerHTML = "<img alt=\"\" decoding=\"async\">"; document.body.appendChild(pv);
const pvImg = pv.firstChild; let pvT = 0, pvI = -1, pvX = 0, pvY = 0;
function placePv() {
  const w = pv.offsetWidth || 280, h = pv.offsetHeight || 340, r = stage.getBoundingClientRect();
  let x = r.left + pvX + 22, y = r.top + pvY - h / 2;
  if (x + w > innerWidth - 12) x = r.left + pvX - w - 22;
  y = clamp(y, 60, innerHeight - h - 12);
  pv.style.transform = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
}
function showPv(i) {
  const p = ITEMS[i] && ITEMS[i].real; if (!p) return;
  pvI = i; const url = imageUrl(p.id, IMG_W.hover);
  pv.style.setProperty("--rc", RAR_COLOR[RAR_OF[i]]); pv.style.setProperty("--ar", String(p.ar || 0.8));
  pv.classList.remove("ld"); pvImg.onload = () => { if (pvI === i) pv.classList.add("ld"); };
  pvImg.onerror = () => { const raw = metRawUrl(url); if (raw && pvImg.src !== raw) pvImg.src = raw; }; // wsrv не ответил — один раз исходный адрес Met
  pvImg.src = url || ""; placePv(); pv.classList.add("on");
}
function hidePv() { clearTimeout(pvT); pvI = -1; pv.classList.remove("on"); }
function setHover(i, px, py) {
  pvX = px; pvY = py;
  if (i !== hover) {
    hover = i; stage.classList.toggle("over", i >= 0); dirty(); clearTimeout(pvT);
    if (i >= 0 && PV_MQ.matches && !trans) { const quick = pv.classList.contains("on"); pvT = setTimeout(() => showPv(i), quick ? 40 : 240); } else hidePv();
  } else if (pvI >= 0) placePv();
}
function press(px, py) {
  const i = hit(px, py); hidePv();
  if (i >= 0) { select(i); return; } // клик по точке или плитке — общая модалка «Подробнее»
  if (view.k < Z.tiles) {
    const wx = (px - view.x) / view.k, wy = (py - view.y) / view.k;
    flyTo(wx, wy, Math.min(0.12, Math.max(view.k * 5, 0.06)), 650); return;
  }
  if (i >= 0) select(i);
}

/* ================= картина: общая модалка «Подробнее» (шаг 8: боковая панель убрана) ================= */
// Клик по точке открывает ту же модалку, что в магазине (assets/js/painting-modal.js); кольцо выделения держится, пока модалка открыта.
function select(i, { flyIn = false } = {}) {
  selected = i; const it = ITEMS[i], p = it.real;
  const img = (p && imageUrl(p.id, IMG_W.large)) || undefined;
  const onClose = () => { if (selected === i) { selected = -1; dirty(); } };
  openPainting(p.id, { img, onClose });
  if (flyIn) setTimeout(() => { resize(); flyTo(L.xs[i], L.ys[i], Math.max(view.k, 0.5), 700); }, 60);
  dirty();
}
function closePanel() { if (isPaintingOpen()) closePainting(); selected = -1; dirty(); }

/* ================= «Спросить» — поиск по смыслу (как в «Галерее мира») ================= */
const norm = (s) => String(s).toLowerCase().replace(/ё/g, "е");
const SYN = [
  [/^(груст|печал|тоск|депрес|мрач|тяж|одино|смерт|страх|трев|темн|слез|горе|отчая|меланх)/, { g: ["depressive"] }],
  [/^(весел|радос|счаст|праздн|солн|ярк|танц|улыб|смех|летн|позитив)/, { g: ["cheerful"] }],
  [/^(пейзаж|природ|лес|пол[еяи]|гор[аыу]?$|небо|облак|дерев|рек|озер|осен|весн)/, { g: ["landscape"] }],
  [/^(портрет|лиц|девушк|женщ|мужчин|человек|автопортрет|дам[аы]|красав)/, { g: ["portrait"] }],
  [/^(натюрморт|цвет[ыо]|цветок|букет|фрукт|ваз|яблок|подсолн)/, { g: ["stilllife"] }],
  [/^(мор|волн|шторм|корабл|океан|берег|парус|вод[аы]|бур[яи])/, { g: ["marine"] }],
  [/^(миф|бог|богин|сказ|легенд|герой|венер|демон|богатыр)/, { g: ["myth"] }],
  [/^(город|улиц|кафе|мост|дом|париж|бар)/, { g: ["city"] }],
  [/^(религ|библ|христ|мадон|свят|ангел|церк|молитв)/, { g: ["religious"] }],
  [/^(ноч|звезд|лун|темнот|вечер|фонар)/, { g: ["night"] }],
  [/^(зим|снег|лед|мороз|холод)/, { g: ["winter"] }],
  [/^(живот|лошад|кон[ья]|кот|собак|тигр|лев|птиц|медвед|слон|рыб|заяц|олен)/, { g: ["animals"] }],
  [/^(абстра|геометр|квадрат|форм|линии)/, { g: ["abstract"], s: ["abstractionism"] }],
  [/^(истор|войн|битв|сражен|револю|казн|царь|импера|наполеон)/, { g: ["history"] }],
  [/^(импресс|импрес|эмпрес)/, { s: ["impressionism"] }], [/^(постимп)/, { s: ["postimpressionism"] }],
  [/^(барок|борок)/, { s: ["baroque"] }], [/^(ренес|возрожд)/, { s: ["renaissance"] }], [/^(рокок)/, { s: ["rococo"] }],
  [/^(классиц)/, { s: ["classicism"] }], [/^(романт)/, { s: ["romanticism"] }], [/^(реализ|передвиж)/, { s: ["realism"] }],
  [/^(символ)/, { s: ["symbolism"] }], [/^(модерн|ар-нуво|золот)/, { s: ["modern"] }], [/^(экспресс)/, { s: ["expressionism"] }],
  [/^(кубиз|куб)/, { s: ["cubism"] }], [/^(сюрр|сон|снов)/, { s: ["surrealism"] }], [/^(поп|комикс|реклам)/, { s: ["popart"] }],
  [/^(укие|япон|гравюр|ксилог|фудзи)/, { s: ["ukiyoe"] }],
  [/^(начина|новичк|перв|известн|знаменит|популяр|лучш|главн|шедевр)/, { top: true }],
];
const tokens = (q) => norm(q).split(/[^a-zа-я0-9-]+/i).filter((t) => t.length > 1);
const hay = (p) => p._h || (p._h = norm([p.title, p.artistName, p.desc, p.museum, p.city, p.technique, p.year].join(" ")));
function score(p, toks, q) {
  let s = 0;
  for (const t of toks) {
    for (const [re, tg] of SYN) if (re.test(t)) {
      if (tg.g) for (const g of tg.g) if (p.genres.includes(g)) s += p.genres[0] === g ? 3 : 2;
      if (tg.s) for (const st of tg.s) if (p.style === st) s += 3;
      if (tg.top) s += p.likes / 4000;
    }
    if (t.length >= 3 && norm(p.artistName).split(/\s+/).some((w) => w.startsWith(t))) s += 4;
    if (t.length >= 3 && hay(p).includes(t.length > 4 ? t.slice(0, -2) : t)) s += 1;
  }
  if (norm(q).trim().length > 3 && hay(p).includes(norm(q).trim())) s += 6;
  return s;
}
let topN = 20;
const askQ = $("#ask-q"), askGo = $("#ask-go");
askQ.addEventListener("input", () => { askGo.disabled = !askQ.value.trim(); });
document.querySelectorAll("[data-top]").forEach((b) => b.addEventListener("click", () => {
  topN = +b.dataset.top; document.querySelectorAll("[data-top]").forEach((x) => x.classList.toggle("on", x === b));
  if (askQ.value.trim() && hl.size) runAsk();
}));
$("#ask").addEventListener("submit", (e) => { e.preventDefault(); runAsk(); });
function runAsk() {
  const q = askQ.value.trim(); if (!q) return; const toks = tokens(q);
  const ranked = ITEMS.filter((it) => it.real && L.vis[it.i]).map((it) => ({ it, s: score(it.real, toks, q) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || b.it.likes - a.it.likes).slice(0, topN);
  hlList = ranked.map((x) => x.it.i); hl = new Set(hlList); hlPos = -1;
  const res = $("#results");
  if (!ranked.length) { res.hidden = false; res.innerHTML = '<span class="rq">Ничего не нашлось по «' + esc(q) + '» — попробуйте стиль, жанр или художника.</span><button type="button" class="rb" data-res="clear">Сбросить ✕</button>'; dirty(); return; }
  res.hidden = false;
  res.innerHTML = '<span class="rq"><b>' + ranked.length + "</b> " + plural(ranked.length, "картина", "картины", "картин") + " по «" + esc(q) + "» — подсвечены на карте</span>" +
    '<button type="button" class="rb" data-res="next">Следующая →</button><button type="button" class="rb" data-res="clear">Сбросить ✕</button>';
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const i of hlList) { x0 = Math.min(x0, L.xs[i]); y0 = Math.min(y0, L.ys[i]); x1 = Math.max(x1, L.xs[i]); y1 = Math.max(y1, L.ys[i]); }
  flyBounds({ x0: x0 - PX * 2, y0: y0 - PY * 2, x1: x1 + PX * 2, y1: y1 + PY * 2 }, 0.45, 900);
  askQ.blur(); dirty();
}
$("#results").addEventListener("click", (e) => {
  const b = e.target.closest("[data-res]"); if (!b) return;
  if (b.dataset.res === "clear") clearAsk();
  else { hlPos = (hlPos + 1) % hlList.length; const i = hlList[hlPos]; select(i); flyTo(L.xs[i], L.ys[i], Math.max(0.5, view.k), 700); }
});
function clearAsk() { hl = new Set(); hlList = []; $("#results").hidden = true; askQ.value = ""; askGo.disabled = true; dirty(); }

/* ================= фильтр редкости: «Все» или одна редкость ================= */
// Минималистичные переключатели вместо кнопки «Рамки редкости». По умолчанию «Все» — точки нейтральные.
// Выбор редкости — те же знаки только из её точек, в цвете редкости; масштаб подстраивается (fitL).
const rarBar = $("#rar");
const RAR_N = RAR_KEYS.map((_, j) => { let n = 0; for (let i = 0; i < ITEMS.length; i++) if (RAR_OF[i] === j) n++; return n; });
if (rarBar) {
  rarBar.innerHTML = '<button type="button" class="rt" data-rar="-1" title="Все картины · ' + kartin(ITEMS.length) + '">Все</button>' +
    RAR_KEYS.map((k, j) => (RAR_N[j] ? '<button type="button" class="rt" data-rar="' + j + '" style="--rc:' + RAR_COLOR[j] + '" title="' + esc(RAR_LABEL[j]) + " · " + kartin(RAR_N[j]) + '"><i aria-hidden="true"></i><span>' + esc(RAR_LABEL[j]) + "</span></button>" : "")).join("");
  rarBar.addEventListener("click", (e) => { const b = e.target.closest("[data-rar]"); if (b) setRar(+b.dataset.rar); });
}
function syncRar() { if (!rarBar) return; rarBar.querySelectorAll("[data-rar]").forEach((b) => { const on = +b.dataset.rar === rarF; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); }
syncRar();
function setRar(r) {
  if (r === rarF || trans) return;
  const fromCol = dotColor(); rarF = r; syncRar(); hidePv();
  if (hl.size) clearAsk(); if (selected >= 0) closePanel();
  try { const u = new URL(location.href); if (r >= 0) u.searchParams.set("rar", RAR_KEYS[r]); else u.searchParams.delete("rar"); history.replaceState(history.state, "", u); } catch {}
  relayout(world, mode, !RM, { fromCol, quick: true });
}

/* ================= вид, мир, масштаб ================= */
function relayout(newWorld, newMode, animate = true, o = {}) {
  const prevX = Float32Array.from(posX), prevY = Float32Array.from(posY), prevVis = L ? L.vis : ALL_VIS;
  const fromCol = o.fromCol || dotColor(), fromA = fromCol === "#09090b" ? 0.7 : 0.95;
  world = newWorld; mode = newMode; L = getLayout(world, mode, rarF);
  document.querySelectorAll("[data-mode]").forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  document.querySelectorAll("[data-world]").forEach((b) => { const on = b.dataset.world === world; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  buildLabels(); lastCard = ""; hover = -1;
  const f = fitL(); fitK = f.k; const dur = o.quick ? 650 : 1100;
  if (animate) {
    const delay = new Float32Array(ITEMS.length); const R = rng(3);
    for (let i = 0; i < ITEMS.length; i++) delay[i] = R() * 0.35;
    trans = { fx: prevX, fy: prevY, delay, t0: performance.now(), dur, fv: prevVis, fromCol, fromA, u: 0 };
    if (selected >= 0) flyTo(L.xs[selected], L.ys[selected], view.k, dur); else flyTo(f.cx, f.cy, f.k, dur);
  } else { posX.set(L.xs); posY.set(L.ys); setCenter(f.cx, f.cy, f.k); }
  dirty();
}
document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.mode !== mode && !trans) relayout(world, b.dataset.mode); }));
document.querySelectorAll("[data-world]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.world !== world && !trans) { clearAsk(); closePanel(); relayout(b.dataset.world, mode); } }));
$("#zoom-in").addEventListener("click", () => zoomBy(1.8));
$("#zoom-out").addEventListener("click", () => zoomBy(1 / 1.8));
$("#zoom-fit").addEventListener("click", () => fit());
$("#zoom-pct").addEventListener("click", () => { if (view.k < 0.9) { const c = center(); flyTo(c.cx, c.cy, 1, 700); } else fit(); });
$("#cmdk").addEventListener("click", () => askQ.focus());

addEventListener("keydown", (e) => {
  const typing = e.target.closest && e.target.closest("input, textarea");
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); askQ.focus(); return; }
  if (e.key === "Escape") { if (typing) { e.target.blur(); return; } if (isPaintingOpen()) return; if (hl.size) clearAsk(); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === "g" || k === "G" || k === "п" || k === "П") { if (!trans) relayout(world, mode === "map" ? "grid" : "map"); }
  else if (k === "+" || k === "=") zoomBy(1.8);
  else if (k === "-" || k === "_" || k === "−") zoomBy(1 / 1.8);
  else if (k === "1" || k === "0") fit();
  else if (k === "/") { e.preventDefault(); askQ.focus(); }
  else if (k.startsWith("Arrow")) { const d = 120; fly = null; if (k === "ArrowLeft") view.x += d; if (k === "ArrowRight") view.x -= d; if (k === "ArrowUp") view.y += d; if (k === "ArrowDown") view.y -= d; dirty(); }
});

function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; $("#toasts").appendChild(t); setTimeout(() => t.remove(), 2400); }

/* ================= старт ================= */
new ResizeObserver(() => resize()).observe(stage);
resize();
L = getLayout(world, mode, rarF); posX.set(L.xs); posY.set(L.ys); buildLabels();
{ const f = fitL(); fitK = f.k; setCenter(f.cx, f.cy, RM ? f.k : f.k * 6); flyTo(f.cx, f.cy, f.k, 1300); }
const pParam = new URLSearchParams(location.search).get("p");
const deep = resolveId(pParam) || (/^met-\d+$/.test(pParam || "") ? pParam : null); // старые id тоже; met-… — музейные картины
if (deep) { const it = ITEMS.find((x) => x.real && x.real.id === deep); if (it) setTimeout(() => select(it.i, { flyIn: true }), 1350); }
document.fonts && document.fonts.ready.then(() => { buildLabels(); clipCache.clear(); dirty(); });
window.__ready = true;
exposeDev("__hg", { view, items: () => ITEMS.length, real: REAL_COUNT, select: (id) => { const it = ITEMS.find((x) => x.real && x.real.id === id); if (it) select(it.i, { flyIn: true }); }, layout: () => L, state: () => ({ world, mode, k: view.k, fitK, selected, hl: hl.size, rarity: rarF }), layoutMs: () => ({ ...LAYOUT_MS }), symbols: () => (L ? L.regions.map((r) => [r.id, r.symbol ? symbolName(r.symbol) : null, r.count]) : []), rarOf: () => RAR_OF });

bindHeader();
bindLinks(toast); // Сообщество / X / Telegram / LinkedIn — адреса из core/links.js, пустые → «Скоро»
