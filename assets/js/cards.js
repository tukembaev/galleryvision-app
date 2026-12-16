// Heart Gallery — общий компонент карточки (шаг 8: один файл для Store, Profile и всех остальных страниц; был в двух копиях
// pages/store/assets/cards.js и pages/profile/assets/cards.js). Редкости, постеры-текстуры, three.js-вертушка с drag/инерцией,
// открытие пака с переворотом карточек. Модалка «Подробнее» — отдельный общий модуль assets/js/painting-modal.js.
// Шаг 8: на лицевой и оборотной стороне больше нет «HEART» / «HEART GALLERY»; шрифт названия картины зависит от направления
// (TITLE_FONTS, Google Fonts с кириллицей — ссылка TITLE_FONTS_HREF подключается на страницах с карточками);
// у эпических и легендарных карточек вместо лучей и частиц — мягкое свечение.
// Heart Gallery — магазин. Вращающиеся карточки повторяют StoreTurntable с heypcb.ai/store
// (three.js r185, камера-«вертушка» вокруг объекта, общий часовой старт, drag + инерция + возврат к автоповороту).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { BY_ID as CATALOG, resolveId, movementKey } from "./catalog/index.js";
import { metImg, IMG_W } from "./catalog/museum-lib.js";
import { RARITIES, RARITY_FACE } from "./core/economy.js";

/* ---------- Шрифт названия по направлению (20 направлений каталога) ---------- */
// fam — семейство Google Fonts (все с кириллицей), w — начертание, upper — писать ли верхним регистром
export const TITLE_FONTS = {
  medieval: { fam: "Ruslan Display", w: 400, upper: true },
  renaissance: { fam: "Cormorant SC", w: 700, upper: true },
  baroque: { fam: "Playfair Display SC", w: 900, upper: true },
  rococo: { fam: "Marck Script", w: 400, upper: false },
  classicism: { fam: "Forum", w: 400, upper: true },
  romanticism: { fam: "Prata", w: 400, upper: true },
  realism: { fam: "PT Serif", w: 700, upper: true },
  impressionism: { fam: "Amatic SC", w: 700, upper: true },
  postimpressionism: { fam: "Underdog", w: 400, upper: true },
  symbolism: { fam: "Cormorant Unicase", w: 700, upper: true },
  modern: { fam: "Poiret One", w: 400, upper: true },
  japonism: { fam: "Kurale", w: 400, upper: true },
  fauvism: { fam: "Rubik Wet Paint", w: 400, upper: true },
  expressionism: { fam: "Rubik Dirt", w: 400, upper: true },
  cubism: { fam: "Rubik Mono One", w: 400, upper: true },
  futurism: { fam: "Russo One", w: 400, upper: true },
  abstractionism: { fam: "Unbounded", w: 800, upper: true },
  surrealism: { fam: "Rubik Puddles", w: 400, upper: true },
  popart: { fam: "Lobster", w: 400, upper: false },
  ukiyoe: { fam: "Yuji Syuku", w: 400, upper: true },
};
const DEFAULT_TITLE_FONT = { fam: "Montserrat", w: 800, upper: true };
// Одна ссылка на все шрифты названий (её же вставляют страницы с карточками в <head>)
export const TITLE_FONTS_HREF = "https://fonts.googleapis.com/css2?family=Ruslan+Display&family=Cormorant+SC:wght@700&family=Playfair+Display+SC:wght@900&family=Marck+Script&family=Forum&family=Prata&family=PT+Serif:wght@700&family=Amatic+SC:wght@700&family=Underdog&family=Cormorant+Unicase:wght@700&family=Poiret+One&family=Kurale&family=Rubik+Wet+Paint&family=Rubik+Dirt&family=Rubik+Mono+One&family=Russo+One&family=Unbounded:wght@800&family=Rubik+Puddles&family=Lobster&family=Yuji+Syuku&display=swap";
const STORE_MOV = { postimp: "postimpressionism", abstract: "abstractionism", neoclassicism: "classicism" };
/** Ключ направления карточки: c.mov (Store) / c.movement, иначе — из каталога по id */
export function cardMovement(c) {
  const raw = c.mov || c.movement; const k = raw ? (STORE_MOV[raw] || movementKey(raw) || raw) : null;
  if (k && TITLE_FONTS[k]) return k;
  const p = CATALOG.get(resolveId(c.id) || c.id); return p ? p.movement : null;
}
export const titleFontOf = (c) => TITLE_FONTS[cardMovement(c)] || DEFAULT_TITLE_FONT;
const fontJobs = new Map();
function loadTitleFont(f) {
  const spec = f.w + " 40px '" + f.fam + "'";
  if (!fontJobs.has(spec)) fontJobs.set(spec, Promise.race([document.fonts.load(spec, "АБВабв ABCabc"), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}));
  return fontJobs.get(spec);
}

/* ---------- Данные и единый конфиг редкостей (8 ступеней; подписи и цвета — economy.js) ---------- */
const LOOK = {
  common: {
    borderWidth: 1.6, borderStyle: "plain", hoverGlow: "#c4a680",
    edgeColor: 0x5a3d26, edgeMetalness: 0, edgeRoughness: 0.6,
    foil: null, sheenPeriod: 0, particles: null, rays: false,
    flipDur: 0.8, reveal: { kind: "cloud", burst: 0, shake: null, pageFlash: false, vibrate: null },
  },
  uncommon: {
    borderWidth: 1.6, borderStyle: "glow", hoverGlow: "#2fa36b",
    edgeColor: 0x164e35, edgeMetalness: 0.05, edgeRoughness: 0.65,
    foil: null, sheenPeriod: 0, particles: null, rays: false,
    flipDur: 0.8, reveal: { kind: "ring", burst: 0, shake: null, pageFlash: false, vibrate: null },
  },
  rare: {
    borderWidth: 1.8, borderStyle: "double-brackets", hoverGlow: "#3b82f6",
    edgeColor: 0x2563eb, edgeMetalness: 0.5, edgeRoughness: 0.42,
    foil: "sheen", foilTint: [0.68, 0.86, 1.0], sheenPeriod: 8, particles: null, rays: false,
    flipDur: 0.8, reveal: { kind: "ring-glints", burst: 0, shake: null, pageFlash: false, vibrate: null },
  },
  epic: {
    borderWidth: 2.0, borderStyle: "gradient-ornament", hoverGlow: "#a855f7",
    edgeColor: 0x9333ea, edgeMetalness: 0.7, edgeRoughness: 0.35,
    foil: "holo", sheenPeriod: 5, particles: null, rays: false,
    flipDur: 0.8, reveal: { kind: "epic", burst: 20, shake: "shaking", pageFlash: false, vibrate: [25, 30, 45] },
  },
  iconic: {
    borderWidth: 2.1, borderStyle: "ruby-ornament", hoverGlow: "#e11d48",
    edgeColor: 0xe11d48, edgeMetalness: 0.85, edgeRoughness: 0.3,
    foil: "ruby-sheen", foilTint: [0.95, 0.28, 0.38], sheenPeriod: 2.4, particles: null, rays: false,
    flipDur: 0.9, reveal: { kind: "ring-glints", burst: 0, shake: null, pageFlash: false, vibrate: [20, 30] },
  },
  sublime: {
    borderWidth: 2.15, borderStyle: "moon-ornament", hoverGlow: "#8e9aaf",
    edgeColor: 0x8e9aaf, edgeMetalness: 0.92, edgeRoughness: 0.28,
    foil: "moon-holo", sheenPeriod: 4.2, particles: null, rays: false,
    flipDur: 1.0, reveal: { kind: "ring-glints", burst: 0, shake: null, pageFlash: false, vibrate: [18, 24] },
  },
  legendary: {
    borderWidth: 2.2, borderStyle: "gold-ornament", hoverGlow: "#f5c542",
    edgeColor: 0xf5c542, edgeMetalness: 1.0, edgeRoughness: 0.25,
    foil: "gold-holo", sheenPeriod: 3.5, particles: null, rays: false,
    flipDur: 1.3, reveal: { kind: "legendary", burst: 50, shake: "shaking-hard", pageFlash: true, vibrate: [40, 30, 80, 30, 120] },
  },
  divine: {
    borderWidth: 2.3, borderStyle: "prism-ornament", hoverGlow: "#fffdf5",
    edgeColor: 0xfffdf5, edgeMetalness: 0.9, edgeRoughness: 0.18,
    foil: "prism", sheenPeriod: 3.2, particles: null, rays: false,
    flipDur: 1.15, reveal: { kind: "divine", burst: 0, shake: null, pageFlash: false, illuminate: true, vibrate: [12, 20, 12] },
  },
};
const RARITY = Object.fromEntries(RARITIES.map((k) => {
  const f = RARITY_FACE[k];
  return [k, { key: k, label: f.label, rank: f.rank, color: f.color, capColor: f.color, css: f.css, ...LOOK[k] }];
}));
const RARITY_ORDER = RARITIES;


const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Текстуры-постеры (канвас 20 px/мм, карта 63 × 88 мм) ---------- */
const MM = 20, CW = 63 * MM, CH = 88 * MM;

function drawHeartLogo(g, cx, cy, size, color = "#0a0a0b") {
  g.save();
  g.translate(cx - size / 2, cy - size / 2);
  g.scale(size / 512, size / 512);
  g.fillStyle = color;
  // Квадратная рамка (как в SVG логотипе index.html)
  g.beginPath();
  g.rect(0, 0, 512, 512);
  g.rect(113, 113, 286, 286);
  g.fill("evenodd");
  // Сердце
  const p = new Path2D("M256 372 L150 268 A58 58 0 0 1 256 186 A58 58 0 0 1 362 268 Z");
  g.fill(p);
  g.restore();
}

function makePlaceholderImg() {
  const c = document.createElement("canvas");
  c.width = 600; c.height = 600;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(300, 270, 30, 300, 300, 420);
  gr.addColorStop(0, "#faf3e6");
  gr.addColorStop(0.6, "#ede0ca");
  gr.addColorStop(1, "#d8c4a5");
  g.fillStyle = gr;
  g.fillRect(0, 0, 600, 600);
  drawHeartLogo(g, 300, 300, 190, "rgba(90, 61, 38, 0.35)");
  c._placeholder = true;
  return c;
}

const loadImg = (src) => new Promise((res) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = () => res(makePlaceholderImg());
  src = metImg(src, IMG_W.card); // Met — через wsrv.nl (отдаёт CORS *); при ошибке — нейтральная заглушка
  if (/^https?:/.test(src)) i.crossOrigin = "anonymous"; // внешние музейные изображения (CORS *): иначе canvas «пачкается» и getImageData падает
  i.src = src;
});

function fitText(g, text, maxW, size, weight, family) {
  let s = size; do { g.font = weight + " " + s + "px " + family; s -= 2; } while (g.measureText(text).width > maxW && s > 10); return s + 2;
}
function wrap(g, text, maxW) { const w = text.split(" "), out = []; let line = "";
  for (const x of w) { const t = line ? line + " " + x : x; if (g.measureText(t).width > maxW && line) { out.push(line); line = x; } else line = t; }
  out.push(line); return out; }
function cover(g, img, x, y, w, h, fy = 0.5) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  const sx = (img.width - sw) / 2, sy = (img.height - sh) * fy; g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function addPaperGrain(g, w, h, amount = 10) {
  const n = g.getImageData(0, 0, w, h), d = n.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = (Math.random() - 0.5) * amount;
    d[i] += r; d[i + 1] += r; d[i + 2] += r;
  }
  g.putImageData(n, 0, 0);
}

function drawCornerBrackets(g, x, y, w, h, len, lw, style, ornate) {
  g.save();
  g.strokeStyle = style;
  g.fillStyle = style;
  g.lineWidth = lw;
  g.lineCap = "square";
  const corners = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    g.beginPath();
    g.moveTo(cx + dx * len, cy);
    g.lineTo(cx, cy);
    g.lineTo(cx, cy + dy * len);
    g.stroke();
    if (ornate >= 1) {
      // Внутренний мини-уголок и ромбик
      const o = 1.15 * MM;
      g.beginPath();
      g.moveTo(cx + dx * (len * 0.62), cy + dy * o);
      g.lineTo(cx + dx * o, cy + dy * o);
      g.lineTo(cx + dx * o, cy + dy * (len * 0.62));
      g.lineWidth = lw * 0.55;
      g.stroke();
      const rx = cx + dx * (o + 1.05 * MM), ry = cy + dy * (o + 1.05 * MM), r = 0.55 * MM;
      g.beginPath();
      g.moveTo(rx, ry - r); g.lineTo(rx + r, ry); g.lineTo(rx, ry + r); g.lineTo(rx - r, ry); g.closePath();
      g.fill();
      g.lineWidth = lw;
    }
    if (ornate >= 2) {
      // Дополнительный золотой орнамент-засечка на углах legendary
      const d2 = len * 0.92;
      const sx = cx + dx * d2, sy = cy + dy * 0.95 * MM;
      g.beginPath();
      g.arc(sx, sy, 0.35 * MM, 0, Math.PI * 2);
      g.arc(cx + dx * 0.95 * MM, cy + dy * d2, 0.35 * MM, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

function poster({ heading, img, focusY, vertical, red, redSmall, lines, rarityColor, headFont }) {
  const rarity = typeof rarityColor === "object" && rarityColor !== null ? rarityColor : (rarityColor ? { color: rarityColor, borderStyle: "glow" } : RARITY.common);
  const rc = rarity.color;
  const style = rarity.borderStyle || "plain";
  const c = document.createElement("canvas"); c.width = CW; c.height = CH; const g = c.getContext("2d");
  g.fillStyle = "#f3e9d8"; g.fillRect(0, 0, CW, CH);

  if (rc && style !== "plain") {
    // мягкое свечение по краю на самой текстуре
    g.save();
    g.shadowColor = rc;
    g.shadowBlur = (style === "gold-ornament" ? 6.5 : style === "gradient-ornament" ? 5.5 : 4.5) * MM;
    g.strokeStyle = rc;
    g.lineWidth = (style === "glow" ? 1.1 : 1.4) * MM;
    g.strokeRect(1.1 * MM, 1.1 * MM, CW - 2.2 * MM, CH - 2.2 * MM);
    g.restore();
  }

  // лёгкое «бумажное» зерно
  addPaperGrain(g, CW, CH, 10);

  // Рамка по уровню редкости (для common — 1-в-1 как раньше)
  if (!rc || style === "plain") {
    g.strokeStyle = "#5a3d26"; g.lineWidth = 1.6 * MM; g.strokeRect(0.8 * MM, 0.8 * MM, CW - 1.6 * MM, CH - 1.6 * MM);
    g.strokeStyle = "#3a2a1c"; g.lineWidth = 0.12 * MM; g.strokeRect(2.1 * MM, 2.1 * MM, CW - 4.2 * MM, CH - 4.2 * MM);
  } else if (style === "glow") {
    g.strokeStyle = rc; g.lineWidth = 1.6 * MM; g.strokeRect(0.8 * MM, 0.8 * MM, CW - 1.6 * MM, CH - 1.6 * MM);
    g.strokeStyle = rc; g.lineWidth = 0.22 * MM; g.strokeRect(2.1 * MM, 2.1 * MM, CW - 4.2 * MM, CH - 4.2 * MM);
  } else if (style === "double-brackets") {
    g.strokeStyle = rc; g.lineWidth = 1.8 * MM; g.strokeRect(0.9 * MM, 0.9 * MM, CW - 1.8 * MM, CH - 1.8 * MM);
    g.strokeStyle = "#93c5fd"; g.lineWidth = 0.32 * MM; g.strokeRect(2.35 * MM, 2.35 * MM, CW - 4.7 * MM, CH - 4.7 * MM);
    drawCornerBrackets(g, 2.75 * MM, 2.75 * MM, CW - 5.5 * MM, CH - 5.5 * MM, 3.6 * MM, 0.42 * MM, rc, 0);
  } else if (style === "gradient-ornament") {
    const gr = g.createLinearGradient(0, 0, CW, CH);
    gr.addColorStop(0, "#581c87");
    gr.addColorStop(0.32, "#a855f7");
    gr.addColorStop(0.55, "#e9d5ff");
    gr.addColorStop(0.78, "#9333ea");
    gr.addColorStop(1, "#4c1d95");
    g.strokeStyle = gr; g.lineWidth = 2.0 * MM; g.strokeRect(1.0 * MM, 1.0 * MM, CW - 2.0 * MM, CH - 2.0 * MM);
    g.strokeStyle = "#d8b4fe"; g.lineWidth = 0.34 * MM; g.strokeRect(2.55 * MM, 2.55 * MM, CW - 5.1 * MM, CH - 5.1 * MM);
    drawCornerBrackets(g, 2.95 * MM, 2.95 * MM, CW - 5.9 * MM, CH - 5.9 * MM, 4.2 * MM, 0.48 * MM, gr, 1);
  } else if (style === "gold-ornament") {
    const gr = g.createLinearGradient(0, 0, CW, CH);
    gr.addColorStop(0, "#8a5a10");
    gr.addColorStop(0.2, "#f5c542");
    gr.addColorStop(0.38, "#fff4bd");
    gr.addColorStop(0.54, "#d4941a");
    gr.addColorStop(0.74, "#ffe380");
    gr.addColorStop(0.9, "#b87914");
    gr.addColorStop(1, "#7c4d0b");
    g.strokeStyle = gr; g.lineWidth = 2.2 * MM; g.strokeRect(1.1 * MM, 1.1 * MM, CW - 2.2 * MM, CH - 2.2 * MM);
    g.strokeStyle = "#fff1a8"; g.lineWidth = 0.22 * MM; g.strokeRect(2.25 * MM, 2.25 * MM, CW - 4.5 * MM, CH - 4.5 * MM);
    g.strokeStyle = gr; g.lineWidth = 0.42 * MM; g.strokeRect(2.95 * MM, 2.95 * MM, CW - 5.9 * MM, CH - 5.9 * MM);
    drawCornerBrackets(g, 3.35 * MM, 3.35 * MM, CW - 6.7 * MM, CH - 6.7 * MM, 4.6 * MM, 0.52 * MM, gr, 2);
  } else if (style === "ruby-ornament") {
    const gr = g.createLinearGradient(0, 0, CW, CH);
    gr.addColorStop(0, "#7f1239"); gr.addColorStop(0.28, "#e11d48"); gr.addColorStop(0.5, "#fecdd3"); gr.addColorStop(0.72, "#be123c"); gr.addColorStop(1, "#4c0519");
    g.strokeStyle = gr; g.lineWidth = 2.1 * MM; g.strokeRect(1.05 * MM, 1.05 * MM, CW - 2.1 * MM, CH - 2.1 * MM);
    g.strokeStyle = "#fda4af"; g.lineWidth = 0.28 * MM; g.strokeRect(2.5 * MM, 2.5 * MM, CW - 5 * MM, CH - 5 * MM);
    drawCornerBrackets(g, 2.9 * MM, 2.9 * MM, CW - 5.8 * MM, CH - 5.8 * MM, 4.3 * MM, 0.48 * MM, gr, 2);
  } else if (style === "moon-ornament") {
    const gr = g.createLinearGradient(0, 0, CW, CH);
    gr.addColorStop(0, "#475569"); gr.addColorStop(0.3, "#cbd5e1"); gr.addColorStop(0.5, "#f8fafc"); gr.addColorStop(0.72, "#8e9aaf"); gr.addColorStop(1, "#334155");
    g.strokeStyle = gr; g.lineWidth = 2.15 * MM; g.strokeRect(1.05 * MM, 1.05 * MM, CW - 2.1 * MM, CH - 2.1 * MM);
    g.strokeStyle = "#e2e8f0"; g.lineWidth = 0.26 * MM; g.strokeRect(2.5 * MM, 2.5 * MM, CW - 5 * MM, CH - 5 * MM);
    drawCornerBrackets(g, 2.9 * MM, 2.9 * MM, CW - 5.8 * MM, CH - 5.8 * MM, 4.3 * MM, 0.46 * MM, gr, 1);
  } else if (style === "prism-ornament") {
    const gr = g.createLinearGradient(0, 0, CW, CH);
    gr.addColorStop(0, "#fffdf5"); gr.addColorStop(0.18, "#fecdd3"); gr.addColorStop(0.36, "#fde68a"); gr.addColorStop(0.54, "#bbf7d0"); gr.addColorStop(0.72, "#bfdbfe"); gr.addColorStop(0.88, "#e9d5ff"); gr.addColorStop(1, "#fffdf5");
    g.strokeStyle = gr; g.lineWidth = 2.3 * MM; g.strokeRect(1.05 * MM, 1.05 * MM, CW - 2.1 * MM, CH - 2.1 * MM);
    g.strokeStyle = "#fff"; g.lineWidth = 0.22 * MM; g.strokeRect(2.55 * MM, 2.55 * MM, CW - 5.1 * MM, CH - 5.1 * MM);
    drawCornerBrackets(g, 3.0 * MM, 3.0 * MM, CW - 6 * MM, CH - 6 * MM, 4.4 * MM, 0.46 * MM, gr, 1);
  }

  const pad = 6 * MM;
  // заголовок: жирный гротеск, верхний регистр, слева сверху
  g.fillStyle = "#111"; g.textBaseline = "alphabetic";
  const hf = headFont || DEFAULT_TITLE_FONT, hfam = "'" + hf.fam + "', Montserrat";
  let fs = 5.4 * MM; g.font = hf.w + " " + fs + "px " + hfam;
  let ls = wrap(g, heading, 42 * MM);
  while (ls.length > 2 && fs > 3.4 * MM) { fs -= 0.2 * MM; g.font = hf.w + " " + fs + "px " + hfam; ls = wrap(g, heading, 42 * MM); }
  ls.forEach((l, k) => g.fillText(l, pad, pad + fs * 0.85 + k * fs * 0.98));
  // вертикальные мелкие знаки справа сверху
  g.font = "600 " + 2.1 * MM + "px 'Noto Serif JP', Montserrat"; g.textAlign = "center";
  [...(vertical || "")].forEach((ch, k) => g.fillText(ch, CW - pad - 1.2 * MM, pad + 2 * MM + k * 2.5 * MM));
  g.textAlign = "left";
  // картина — квадрат, чуть уменьшенный, по центру
  const S = 47 * MM, ix = (CW - S) / 2, iy = 20.5 * MM;
  cover(g, img, ix, iy, S, S, focusY);
  // низ: крупный текст слева + мелкие подписи справа (колонки не пересекаются)
  const by = CH - pad, colL = 27 * MM, colR = 24 * MM;
  g.fillStyle = "#000";
  fitText(g, redSmall, colL, 2.2 * MM, "600", "'Noto Serif JP', Montserrat"); g.fillText(redSmall, pad, by - 7.4 * MM);
  fitText(g, red, colL, 6.6 * MM, "800", "Montserrat"); g.fillText(red, pad, by - 0.6 * MM);
  g.fillStyle = "#111"; g.textAlign = "right";
  lines.forEach((l, k) => { fitText(g, l, colR, (k === 0 ? 2.0 : 1.5) * MM, k === 0 ? "800" : "700", "Montserrat");
    g.fillText(l, CW - pad, by - (lines.length - 1 - k) * 2.5 * MM - 0.6 * MM); });
  g.textAlign = "left";
  return c;
}

/* ---------- Текстура рубашки закрытой карточки (нейтральная, одинаковая у всех) ---------- */
function makeCardBackCanvas() {
  const c = document.createElement("canvas"); c.width = CW; c.height = CH; const g = c.getContext("2d");
  g.fillStyle = "#f3e9d8"; g.fillRect(0, 0, CW, CH);
  addPaperGrain(g, CW, CH, 10);
  // едва заметный диагональный узор-решётка коричневым с малой прозрачностью
  g.save();
  g.beginPath();
  g.rect(3 * MM, 3 * MM, CW - 6 * MM, CH - 6 * MM);
  g.clip();
  g.strokeStyle = "rgba(90, 61, 38, 0.085)";
  g.lineWidth = 0.25 * MM;
  const step = 4.2 * MM;
  for (let d = -CH; d < CW + CH; d += step) {
    g.beginPath(); g.moveTo(d, 0); g.lineTo(d + CH, CH); g.stroke();
    g.beginPath(); g.moveTo(d, CH); g.lineTo(d + CH, 0); g.stroke();
  }
  g.restore();
  // двойная коричневая рамка как у карточек
  g.strokeStyle = "#5a3d26"; g.lineWidth = 1.6 * MM; g.strokeRect(0.8 * MM, 0.8 * MM, CW - 1.6 * MM, CH - 1.6 * MM);
  g.strokeStyle = "#3a2a1c"; g.lineWidth = 0.2 * MM; g.strokeRect(2.3 * MM, 2.3 * MM, CW - 4.6 * MM, CH - 4.6 * MM);
  // крупный знак-сердце Heart Gallery по центру
  drawHeartLogo(g, CW / 2, CH / 2, 22 * MM, "#0a0a0b");
  return c;
}

/* ---------- Текстуры пака (72 × 112 мм, запайка сверху и снизу по 8 мм) ---------- */
const PW = 72 * MM, PH = 112 * MM, CRIMP = 8 * MM;

function drawPackCrimp(g, y0, h, isTop) {
  g.fillStyle = "#e6d8c0";
  g.fillRect(0, y0, PW, h);
  // мелкие вертикальные рёбра запайки
  for (let x = 0; x < PW; x += 1.4 * MM) {
    g.fillStyle = "rgba(90, 61, 38, 0.11)";
    g.fillRect(x, y0, 0.55 * MM, h);
    g.fillStyle = "rgba(255, 255, 255, 0.22)";
    g.fillRect(x + 0.55 * MM, y0, 0.4 * MM, h);
  }
  // коричневая линия-граница запайки
  const lineY = isTop ? y0 + h : y0;
  g.strokeStyle = "#5a3d26";
  g.lineWidth = 0.55 * MM;
  g.beginPath(); g.moveTo(0, lineY); g.lineTo(PW, lineY); g.stroke();
}

function makePackFrontCanvas(cardImgs, opt = {}) {
  const pTitle = (opt.title || "Шедевры").toUpperCase(), pCount = opt.count || 5, pSub = opt.sub || "Masterpieces";
  const c = document.createElement("canvas"); c.width = PW; c.height = PH; const g = c.getContext("2d");
  g.fillStyle = "#f3e9d8"; g.fillRect(0, 0, PW, PH);
  addPaperGrain(g, PW, PH, 10);

  // Полоски запайки сверху и снизу
  drawPackCrimp(g, 0, CRIMP, true);
  drawPackCrimp(g, PH - CRIMP, CRIMP, false);

  // Двойная коричневая рамка в основной области пака
  const by0 = CRIMP + 1.2 * MM, bh = PH - 2 * CRIMP - 2.4 * MM;
  g.strokeStyle = "#5a3d26"; g.lineWidth = 1.6 * MM; g.strokeRect(1.2 * MM, by0, PW - 2.4 * MM, bh);
  g.strokeStyle = "#3a2a1c"; g.lineWidth = 0.16 * MM; g.strokeRect(2.6 * MM, by0 + 1.4 * MM, PW - 5.2 * MM, bh - 2.8 * MM);

  const padX = 6.5 * MM, topY = CRIMP + 6.5 * MM;
  // Заголовок слева сверху: ПАК / ШЕДЕВРЫ
  g.fillStyle = "#111"; g.textBaseline = "alphabetic";
  g.font = "800 " + (5.2 * MM) + "px Montserrat";
  g.fillText("ПАК", padX, topY + 4.4 * MM);
  { const words = pTitle.split(" "); const tl = [];
    words.forEach((w) => { const last = tl[tl.length - 1]; if (last && (last + " " + w).length <= 14 && tl.length) tl[tl.length - 1] = last + " " + w; else tl.push(w); });
    const L = tl.length > 2 ? [tl[0], tl.slice(1).join(" ")] : tl;
    L.forEach((l, k) => { fitText(g, l, 44 * MM, (L.length > 1 ? 4.2 : 5.2) * MM, "800", "Montserrat"); g.fillText(l, padX, topY + (L.length > 1 ? 9.4 + k * 4.6 : 10.2) * MM); }); }

  // Вертикальное HEART справа сверху
  g.font = "600 " + (2.15 * MM) + "px 'Noto Serif JP', Montserrat";
  g.textAlign = "center";
  [..."HEART"].forEach((ch, k) => g.fillText(ch, PW - padX - 1.2 * MM, topY + 2.0 * MM + k * 2.55 * MM));
  g.textAlign = "left";

  // Квадрат по центру: коллаж из 5 вертикальных полосок-срезов пяти картин с разделителями цветами редкостей
  const S = 52 * MM, ix = (PW - S) / 2, iy = CRIMP + 21.5 * MM;
  const sliceW = S / 5;
  const rColors = ["#5a3d26", "#2fa36b", "#3b82f6", "#a855f7", "#f5c542"];
  for (let i = 0; i < 5; i++) {
    const sx = ix + i * sliceW;
    const im = cardImgs.length ? cardImgs[i % cardImgs.length] : null;
    if (im && !im._placeholder) {
      g.save();
      g.beginPath(); g.rect(sx, iy, sliceW, S); g.clip();
      cover(g, im, sx, iy, sliceW, S, 0.45);
      g.restore();
    } else {
      g.fillStyle = rColors[i];
      g.fillRect(sx, iy, sliceW, S);
    }
    if (i > 0) {
      g.fillStyle = rColors[i];
      g.fillRect(sx - 0.35 * MM, iy, 0.7 * MM, S);
    }
  }
  g.strokeStyle = "#3a2a1c"; g.lineWidth = 0.25 * MM; g.strokeRect(ix, iy, S, S);

  // Низ слева: крупное красное ×5 и мелкий курсив Masterpieces
  const botY = PH - CRIMP - 6.2 * MM;
  g.fillStyle = "#5a3d26";
  g.font = "italic 400 " + (2.7 * MM) + "px 'Instrument Serif', Georgia, serif";
  g.fillText(pSub, padX, botY - 8.2 * MM);
  g.fillStyle = "#c8392b";
  g.font = "800 " + (8.4 * MM) + "px Montserrat";
  g.fillText("×" + pCount, padX, botY);

  // Низ справа: 5 КАРТИН / У КАЖДОЙ СВОЯ РЕДКОСТЬ / HEART GALLERY
  g.fillStyle = "#111"; g.textAlign = "right";
  const rLines = [pCount + (pCount < 5 ? " КАРТИНЫ" : " КАРТИН"), opt.line || "У КАЖДОЙ СВОЯ РЕДКОСТЬ", "HEART GALLERY"];
  rLines.forEach((l, k) => {
    fitText(g, l, 34 * MM, (k === 0 ? 2.1 : 1.55) * MM, k === 0 ? "800" : "700", "Montserrat");
    g.fillText(l, PW - padX, botY - (rLines.length - 1 - k) * 2.6 * MM - 0.5 * MM);
  });
  g.textAlign = "left";
  return c;
}

function makePackBackCanvas() {
  const c = document.createElement("canvas"); c.width = PW; c.height = PH; const g = c.getContext("2d");
  g.fillStyle = "#f3e9d8"; g.fillRect(0, 0, PW, PH);
  addPaperGrain(g, PW, PH, 10);
  drawPackCrimp(g, 0, CRIMP, true);
  drawPackCrimp(g, PH - CRIMP, CRIMP, false);

  const by0 = CRIMP + 1.2 * MM, bh = PH - 2 * CRIMP - 2.4 * MM;
  g.strokeStyle = "#5a3d26"; g.lineWidth = 1.6 * MM; g.strokeRect(1.2 * MM, by0, PW - 2.4 * MM, bh);
  g.strokeStyle = "#3a2a1c"; g.lineWidth = 0.16 * MM; g.strokeRect(2.6 * MM, by0 + 1.4 * MM, PW - 5.2 * MM, bh - 2.8 * MM);

  // Крупный знак-сердце по центру
  drawHeartLogo(g, PW / 2, PH / 2 - 4 * MM, 26 * MM, "#0a0a0b");

  // Ряд из 5 цветных точек-редкостей под ним
  const dotColors = RARITY_ORDER.map((k) => RARITY[k].color);
  const dotY = PH / 2 + 16 * MM, dotGap = 4.15 * MM, startX = PW / 2 - ((dotColors.length - 1) * dotGap) / 2;
  dotColors.forEach((col, i) => {
    g.beginPath();
    g.arc(startX + i * dotGap, dotY, 1.8 * MM, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = "rgba(90,61,38,.4)"; g.lineWidth = 0.16 * MM; g.stroke();
  });
  return c;
}

/* ---------- Спрайт для 3D-частиц (THREE.Points) ---------- */
let particleSpriteTex = null;
function getParticleSprite() {
  if (particleSpriteTex) return particleSpriteTex;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.35, "rgba(255,255,255,0.7)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  particleSpriteTex = new THREE.CanvasTexture(c);
  return particleSpriteTex;
}

/* ---------- Механика вращения (перенесено из чанка StoreTurntable heypcb.ai) ---------- */
const FRAME = 1000 / 60, MAXV = 3 * Math.PI, M = (2 * Math.PI) / 20;      // 1 оборот за 20 с
const clock = { boards: 0, waiting: 0, start: Infinity, timer: 0 };      // общий старт для всех карточек
function startClock() { if (clock.start === Infinity) { clearTimeout(clock.timer); clock.timer = 0; clock.start = performance.now(); } }
function readyOne() { clock.waiting = Math.max(0, clock.waiting - 1); clock.waiting === 0 ? startClock() : clock.timer || (clock.timer = setTimeout(startClock, 1000)); }
const angle = (now) => { const t = (now - clock.start) / 1000; return t > 0 ? (t < 0.6 ? (M * t * t) / 1.2 : M * (t - 0.3)) : 0; }; // разгон 0.6 с
const speed = (now) => { const t = (now - clock.start) / 1000; return t > 0 ? (t < 0.6 ? (M * t) / 0.6 : M) : 0; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const UPRIGHT = { elevation: 8, azimuth: 152 }, FOV = 26;

function createFoilMaterial(rarity) {
  const mode = { sheen: 1, "ruby-sheen": 1, holo: 2, "gold-holo": 3, "moon-holo": 4, prism: 5 }[rarity.foil] || 1;
  const tint = rarity.foilTint || [0.68, 0.86, 1];
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAngle: { value: 0 },
      uTilt: { value: 0 },
      uHover: { value: 0 },
      uMode: { value: mode },
      uPeriod: { value: rarity.sheenPeriod || 8.0 },
      uTint: { value: new THREE.Vector3(tint[0], tint[1], tint[2]) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAngle;
      uniform float uTilt;
      uniform float uHover;
      uniform int uMode;
      uniform float uPeriod;
      uniform vec3 uTint;
      varying vec2 vUv;

      vec3 rainbow(float t) {
        return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      void main() {
        // Маска области картины: u в [8/63, 55/63], v в [20.5/88, 67.5/88]
        float inX = smoothstep(0.115, 0.135, vUv.x) * (1.0 - smoothstep(0.865, 0.885, vUv.x));
        float inY = smoothstep(0.222, 0.242, vUv.y) * (1.0 - smoothstep(0.758, 0.778, vUv.y));
        float artMask = inX * inY;
        float foilStrength = mix(1.0, 0.13, artMask);

        // Диагональный блик-проход раз в uPeriod секунд
        float phase = fract(uTime / uPeriod);
        float sweepPos = -0.6 + phase * 3.8;
        float diag = vUv.x * 0.85 + vUv.y * 0.55;
        float band = exp(-pow((diag - sweepPos) * 14.0, 2.0));
        float sweepVis = step(phase, 0.42) * band;

        vec3 col = vec3(0.0);
        float alpha = 0.0;

        if (uMode == 1) {
          col = uTint * sweepVis * 0.55;
          alpha = sweepVis * mix(0.65, 0.28, artMask);
        } else if (uMode == 2) {
          float shift = vUv.x * 1.15 + vUv.y * 0.85 + uAngle * 0.55 + uTilt * 1.4;
          vec3 holo = mix(rainbow(shift), vec3(0.75, 0.45, 1.0), 0.35);
          float shimmer = 0.26 + 0.18 * sin(uAngle * 2.0 + vUv.y * 5.0);
          col = holo * shimmer * foilStrength + vec3(0.92, 0.82, 1.0) * sweepVis * 0.62;
          alpha = shimmer * foilStrength * 0.78 + sweepVis * mix(0.6, 0.25, artMask);
        } else if (uMode == 4) {
          float shift = vUv.x * 1.1 + vUv.y * 0.8 + uAngle * 0.5 + uTilt * 1.3;
          vec3 silver = mix(vec3(0.62, 0.7, 0.82), vec3(0.96, 0.97, 1.0), 0.5 + 0.5 * sin(shift * 3.2));
          float shimmer = 0.3 + 0.16 * sin(uAngle * 2.1 + vUv.y * 4.0);
          col = silver * shimmer * foilStrength + vec3(0.9, 0.94, 1.0) * sweepVis * 0.6;
          alpha = shimmer * foilStrength * 0.72 + sweepVis * mix(0.55, 0.22, artMask);
        } else if (uMode == 5) {
          float shift = vUv.x * 1.3 + vUv.y * 0.95 + uAngle * 0.7 + uTilt * 1.5;
          vec3 prism = mix(vec3(1.0, 0.992, 0.96), rainbow(shift), 0.62);
          float shimmer = (0.36 + 0.16 * sin(uAngle * 2.2 + vUv.x * 5.0)) * (1.0 + uHover * 0.3);
          col = prism * shimmer * foilStrength + vec3(1.0) * sweepVis * 0.7;
          alpha = shimmer * foilStrength * 0.8 + sweepVis * mix(0.62, 0.2, artMask);
        } else {
          float shift = vUv.x * 1.2 + vUv.y * 0.9 + uAngle * 0.65 + uTilt * 1.6;
          vec3 gold = mix(vec3(1.0, 0.82, 0.32), vec3(1.0, 0.95, 0.72), 0.5 + 0.5 * sin(shift * 4.0));
          vec3 irid = rainbow(shift * 0.8);
          float frameEdge = 1.0 - smoothstep(0.06, 0.14, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
          vec3 baseCol = mix(gold, mix(gold, irid, 0.42), frameEdge);
          float shimmer = (0.34 + 0.18 * sin(uAngle * 2.4 + vUv.x * 6.0)) * (1.0 + uHover * 0.35);
          col = baseCol * shimmer * foilStrength + vec3(1.0, 0.95, 0.76) * sweepVis * 0.75;
          alpha = shimmer * foilStrength * 0.85 + sweepVis * mix(0.68, 0.26, artMask);
        }

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}

function createCardParticles(cfg) {
  const count = cfg.count;
  const positions = new Float32Array(count * 3);
  const seeds = [];
  const W = 0.078, H = 0.105;
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * W * 1.15;
    const y = (Math.random() - 0.5) * H;
    const z = (Math.random() - 0.5) * 0.018;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    seeds.push({
      x, y0: y, z,
      phase: Math.random() * Math.PI * 2,
      spd: cfg.speed * (0.7 + Math.random() * 0.65),
      drift: (Math.random() - 0.5) * 0.006,
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: new THREE.Color(cfg.color),
    map: getParticleSprite(),
    size: cfg.size,
    sizeAttenuation: true,
    transparent: true,
    opacity: cfg.type === "smoke" ? 0.36 : 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData.update = (t, dt, hover) => {
    const pos = geo.attributes.position.array;
    const halfH = H * 0.62;
    for (let i = 0; i < count; i++) {
      const sd = seeds[i];
      let y = pos[i * 3 + 1] + sd.spd * dt * (1 + hover * 0.45);
      if (y > halfH) {
        y = -halfH;
        sd.x = (Math.random() - 0.5) * W * 1.15;
      }
      pos[i * 3] = sd.x + Math.sin(t * 1.4 + sd.phase) * sd.drift;
      pos[i * 3 + 1] = y;
    }
    geo.attributes.position.needsUpdate = true;
    if (cfg.type === "sparks") {
      mat.opacity = clamp((0.68 + 0.25 * Math.sin(t * 6.5)) * (1 + hover * 0.35), 0.35, 1.0);
    } else {
      mat.opacity = clamp((0.32 + 0.08 * Math.sin(t * 1.8)) * (1 + hover * 0.25), 0.2, 0.55);
    }
  };
  return pts;
}

function makeCard(front, back, rarity = RARITY.common) {
  const W = 0.063, H = 0.088, T = 0.00153, R = 0.003;                    // 63 × 88 × 1.53 мм, радиус 3 мм — как у платы Charizard
  const s = new THREE.Shape(), x0 = -W / 2, y0 = -H / 2;
  s.moveTo(x0 + R, y0); s.lineTo(x0 + W - R, y0); s.quadraticCurveTo(x0 + W, y0, x0 + W, y0 + R);
  s.lineTo(x0 + W, y0 + H - R); s.quadraticCurveTo(x0 + W, y0 + H, x0 + W - R, y0 + H);
  s.lineTo(x0 + R, y0 + H); s.quadraticCurveTo(x0, y0 + H, x0, y0 + H - R); s.lineTo(x0, y0 + R); s.quadraticCurveTo(x0, y0, x0 + R, y0);
  const body = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 10 }); body.translate(0, 0, -T / 2);
  const edge = new THREE.MeshStandardMaterial({
    color: rarity.edgeColor ?? 0x5a3d26,
    roughness: rarity.edgeRoughness ?? 0.6,
    metalness: rarity.edgeMetalness ?? 0,
  });
  const g = new THREE.Group(); g.add(new THREE.Mesh(body, edge));
  const faceGeo = () => {
    const geo = new THREE.ShapeGeometry(s, 10); const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / W, (p.getY(i) - y0) / H);
    return geo;
  };
  const face = (tex, z, flip) => {
    const m = new THREE.Mesh(faceGeo(), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    m.position.z = z; if (flip) m.rotation.y = Math.PI; return m;
  };
  g.add(face(front, -T / 2 - 1e-6, true));   // лицевая сторона смотрит на стартовую камеру (азимут 152°)
  g.add(face(back, T / 2 + 1e-6, false));

  let foilMat = null;
  if (rarity.foil) {
    foilMat = createFoilMaterial(rarity);
    const fm = new THREE.Mesh(faceGeo(), foilMat);
    fm.position.z = -T / 2 - 2.2e-4;
    fm.rotation.y = Math.PI;
    g.add(fm);
  }

  const pivot = new THREE.Group();
  pivot.add(g);
  pivot.userData.boundsTarget = g;

  let pts = null;
  if (rarity.particles) {
    pts = createCardParticles(rarity.particles);
    pivot.add(pts);
  }

  if (foilMat || pts) {
    pivot.userData.animated = true;
    pivot.userData.update = (t, dt, az, tilt, hover) => {
      if (foilMat) {
        foilMat.uniforms.uTime.value = t;
        foilMat.uniforms.uAngle.value = az;
        foilMat.uniforms.uTilt.value = tilt;
        foilMat.uniforms.uHover.value = hover;
      }
      if (pts) pts.userData.update(t, dt, hover);
    };
  }
  return pivot;
}

/* ---------- 3D-модель фольгированного пака (makePack) ---------- */
function makeCrimpGeometry(W, H, T, teethOnTop) {
  const s = new THREE.Shape();
  const x0 = -W / 2, x1 = W / 2;
  const teeth = 36, step = W / teeth, amp = 0.0011;
  if (teethOnTop) {
    s.moveTo(x0, 0);
    s.lineTo(x1, 0);
    s.lineTo(x1, H - amp);
    for (let i = teeth - 1; i >= 0; i--) {
      const mx = x0 + (i + 0.5) * step;
      const lx = x0 + i * step;
      s.lineTo(mx, H);
      s.lineTo(lx, H - amp);
    }
    s.closePath();
  } else {
    s.moveTo(x0, H);
    s.lineTo(x1, H);
    s.lineTo(x1, amp);
    for (let i = teeth - 1; i >= 0; i--) {
      const mx = x0 + (i + 0.5) * step;
      const lx = x0 + i * step;
      s.lineTo(mx, 0);
      s.lineTo(lx, amp);
    }
    s.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -T / 2);
  return geo;
}

function makePack(frontTex, backTex) {
  const W = 0.072, H = 0.112, CH_P = 0.008, H_BODY = H - 2 * CH_P; // 72 × 112 мм, запайки по 8 мм
  const foilProps = { clearcoat: 0.62, clearcoatRoughness: 0.22, roughness: 0.35, metalness: 0.16 };

  // «Подушка» основной части пака: толще в центре (~5.5 мм), тоньше к краям (~1.4 мм)
  const bodyGeo = new THREE.BoxGeometry(W, H_BODY, 0.0014, 24, 24, 1);
  const pos = bodyGeo.attributes.position, uv = bodyGeo.attributes.uv;
  const vMin = CH_P / H, vMax = (H - CH_P) / H;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = clamp(x / (W / 2), -1, 1), ny = clamp(y / (H_BODY / 2), -1, 1);
    const bulge = 0.0022 * Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5);
    pos.setZ(i, Math.sign(z || 1) * (Math.abs(z) + bulge));
    // Подгоняем V для передней и задней граней под центральную область текстуры
    if (Math.abs(z) > 0.0005) {
      uv.setY(i, vMin + uv.getY(i) * (vMax - vMin));
    }
  }
  bodyGeo.computeVertexNormals();

  const edgeMat = new THREE.MeshPhysicalMaterial({ color: 0xcbbba0, ...foilProps });
  const frontMat = new THREE.MeshPhysicalMaterial({ map: frontTex, ...foilProps });
  const backMat = new THREE.MeshPhysicalMaterial({ map: backTex, ...foilProps });
  // BoxGeometry: 0:+x, 1:-x, 2:+y, 3:-y, 4:+z (back), 5:-z (front, смотрит на стартовую камеру 152°)
  const bodyMesh = new THREE.Mesh(bodyGeo, [edgeMat, edgeMat, edgeMat, edgeMat, backMat, frontMat]);

  const packGroup = new THREE.Group();
  packGroup.add(bodyMesh);

  // Запайки (нижняя + верхняя как отдельный меш для отрыва)
  const crimpFace = (tex, isTop) => {
    const geo = new THREE.PlaneGeometry(W, CH_P);
    const u = geo.attributes.uv;
    for (let i = 0; i < u.count; i++) {
      u.setY(i, isTop ? vMax + u.getY(i) * (1 - vMax) : u.getY(i) * vMin);
    }
    return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, ...foilProps, polygonOffset: true, polygonOffsetFactor: -1 }));
  };

  // Нижняя запайка
  const botGroup = new THREE.Group();
  botGroup.position.y = -H / 2;
  botGroup.add(new THREE.Mesh(makeCrimpGeometry(W, CH_P, 0.0014, false), edgeMat));
  const bf = crimpFace(frontTex, false); bf.position.set(0, CH_P / 2, -0.00072); bf.rotation.y = Math.PI; botGroup.add(bf);
  const bb = crimpFace(backTex, false); bb.position.set(0, CH_P / 2, 0.00072); botGroup.add(bb);
  packGroup.add(botGroup);

  // Верхняя запайка — отдельный меш с шарниром в правом углу (в системе зрителя с -Z правый край — это -W/2)
  const topPivot = new THREE.Group();
  topPivot.position.set(-W / 2, H_BODY / 2, 0);
  const topInner = new THREE.Group();
  topInner.position.set(W / 2, 0, 0);
  const topEdgeMat = edgeMat.clone(); topEdgeMat.transparent = true;
  const topFrontMat = frontMat.clone(); topFrontMat.transparent = true;
  const topBackMat = backMat.clone(); topBackMat.transparent = true;
  topInner.add(new THREE.Mesh(makeCrimpGeometry(W, CH_P, 0.0014, true), topEdgeMat));
  const tf = crimpFace(frontTex, true); tf.material = topFrontMat; tf.position.set(0, CH_P / 2, -0.00072); tf.rotation.y = Math.PI; topInner.add(tf);
  const tb = crimpFace(backTex, true); tb.material = topBackMat; tb.position.set(0, CH_P / 2, 0.00072); topInner.add(tb);
  topPivot.add(topInner);
  packGroup.add(topPivot);

  // Полоска просачивающегося света вдоль линии разрыва
  const seamMat = new THREE.MeshBasicMaterial({
    color: 0xf5c542, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const seamMesh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.04, 0.007), seamMat);
  seamMesh.position.set(0, H_BODY / 2, -0.0022);
  packGroup.add(seamMesh);

  const pivot = new THREE.Group();
  pivot.add(packGroup);
  pivot.userData.boundsTarget = packGroup;
  pivot.userData.packGroup = packGroup;
  pivot.userData.topPivot = topPivot;
  pivot.userData.topMats = [topEdgeMat, topFrontMat, topBackMat];
  pivot.userData.seamMat = seamMat;
  pivot.userData.resetPackMesh = () => {
    packGroup.position.set(0, 0, 0);
    packGroup.rotation.set(0, 0, 0);
    packGroup.scale.set(1, 1, 1);
    topPivot.position.set(-W / 2, H_BODY / 2, 0);
    topPivot.rotation.set(0, 0, 0);
    topPivot.visible = true;
    pivot.userData.topMats.forEach((m) => { m.opacity = 1; });
    seamMat.opacity = 0;
  };
  return pivot;
}

function shadowPlane(box) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,0.5)"); gr.addColorStop(0.4, "rgba(0,0,0,0.2)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  const w = box.max.x - box.min.x; m.rotation.x = -Math.PI / 2; m.scale.set(1.25 * w, 0.55 * w, 1);
  m.position.set((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2); return m;
}

function turntable(el, frontCanvas, backCanvas, onClick, opts = {}) {
  clock.boards += 1; clock.waiting += 1;
  let readyFlag = true; const ready = () => { if (readyFlag) { readyFlag = false; readyOne(); } };
  const factory = opts.factory || makeCard;
  const rarity = opts.rarity || RARITY.common;

  if (REDUCED_MOTION) {
    el.dataset.state = "still";
    ready();
    el.addEventListener("click", onClick);
    return { setOverride() {}, resetToClock() {}, dispose() {}, model: null };
  }

  const az0 = (UPRIGHT.azimuth * Math.PI) / 180, el0 = (UPRIGHT.elevation * Math.PI) / 180;
  let mode = "clock", k = 0, S = az0, C = 0, E = 0, tilt = 0, last = performance.now(), hold = null, suppress = false;
  let hovered = false, overrideFn = null;

  el.addEventListener("pointerenter", () => { hovered = true; });
  el.addEventListener("pointerleave", () => { hovered = false; });

  // drag: порог 6 px, полный проход по ширине = пол-оборота, наклон ±0.35 рад (не для touch)
  el.addEventListener("pointerdown", (e) => {
    if (overrideFn || !e.isPrimary || e.button !== 0) return;
    suppress = false;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, azimuth: S, tilt, dragging: false, trail: [] };
    if (e.pointerType === "mouse") e.preventDefault();
  });
  el.addEventListener("pointermove", (e) => {
    if (overrideFn || !hold || e.pointerId !== hold.id) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (!hold.dragging) { if (Math.hypot(dx, dy) < 6) return; hold.dragging = true; mode = "hand"; C = 0; el.setPointerCapture(e.pointerId); el.dataset.hand = "held"; }
    const a = Math.PI / Math.max(1, el.clientWidth);
    S = hold.azimuth - dx * a; if (e.pointerType !== "touch") tilt = clamp(hold.tilt + dy * a, -0.35, 0.35);
    hold.trail.push({ t: e.timeStamp, a: S }); while (hold.trail.length > 2 && hold.trail[0].t < e.timeStamp - 100) hold.trail.shift();
  });
  const release = (e, fling) => {
    if (!hold || e.pointerId !== hold.id) return;
    const h = hold; hold = null; if (!h.dragging) return;
    delete el.dataset.hand; if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    const a = h.trail[0], b = h.trail[h.trail.length - 1], dt = a && b ? (b.t - a.t) / 1000 : 0;
    C = fling && b && dt > 0.008 && e.timeStamp - b.t < 80 ? clamp((b.a - a.a) / dt, -MAXV, MAXV) : 0; mode = "coast"; suppress = fling;
  };
  el.addEventListener("pointerup", (e) => release(e, true));
  el.addEventListener("pointercancel", (e) => release(e, false));
  el.addEventListener("click", (e) => { if (suppress) { suppress = false; e.preventDefault(); e.stopPropagation(); return; } onClick(e); }, true);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95; renderer.setClearColor(0, 0);
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 5e-4, 10), sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-0.4, 0.6, 0); sun.target.position.set(0, 0, -1); cam.add(sun, sun.target); scene.add(cam);
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const card = factory(tex(frontCanvas), tex(backCanvas), rarity); scene.add(card);
  const box = new THREE.Box3().setFromObject(card.userData.boundsTarget || card);
  const shPlane = shadowPlane(box); scene.add(shPlane);
  const halfH = (box.max.y - box.min.y) / 2, rad = Math.hypot((box.max.x - box.min.x) / 2, (box.max.z - box.min.z) / 2);
  let dist = 1, lastS = NaN, lastT = NaN, dirty = true;
  const resize = () => { const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight); renderer.setSize(w, h, false); cam.aspect = w / h;
    const tv = Math.tan(THREE.MathUtils.degToRad(FOV) / 2), th = tv * cam.aspect;
    dist = Math.max(halfH / (0.86 * tv), rad / (0.86 * th)) + rad; cam.near = dist / 100; cam.far = 10 * dist; cam.updateProjectionMatrix(); dirty = true; };

  const step = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (overrideFn) {
      const state = { S, tilt, az0, el0, card, shadow: shPlane };
      overrideFn(now, dt, state);
      S = state.S; tilt = state.tilt;
      dirty = true;
    } else {
      if (mode === "clock") { const off = k - 2 * Math.PI * Math.round(k / (2 * Math.PI)), v = speed(now);
        if (off !== 0 && v > 0) { const lim = 0.4 * v * dt, d = clamp((off / 3) * dt, -lim, lim); k = Math.abs(off - d) < 1e-4 ? k - off : k - d; }
        S = az0 + angle(now) + k; }
      else if (mode === "coast") { C = Math.sign(C) * Math.max(0, Math.abs(C) * Math.exp(-dt / 0.6) - 0.6 * dt); S += C * dt; if (C === 0) { mode = "rest"; E = now + 1600; } }
      else if (mode === "rest") { if (now >= E) mode = "resume"; }
      else if (mode === "resume") { const v = speed(now), a = (M / 0.6) * dt; C += clamp(v - C, -a, a); S += C * dt; if (Math.abs(v - C) < 0.001) { mode = "clock"; k = S - az0 - angle(now); } }
      if (mode !== "hand" && tilt !== 0 && Math.abs((tilt *= Math.exp(-dt / 0.35))) < 1e-4) tilt = 0;
    }
    if (card.userData.animated) {
      card.userData.update(now / 1000, dt, S, tilt, hovered ? 1 : 0);
      dirty = true;
    }
    if (dirty || S !== lastS || tilt !== lastT) {
      cam.position.setFromSphericalCoords(dist, Math.PI / 2 - (el0 + tilt), S); cam.lookAt(0, 0, 0);
      scene.environmentRotation.y = S; renderer.render(scene, cam); lastS = S; lastT = tilt; dirty = false;
    }
  };
  el.__azimuth = () => S; // для автотестов: текущий азимут камеры
  resize();
  let visible = true, raf = 0, prev = -Infinity, drawn = false, dead = false, io = null, ro = null;
  const loop = (now) => { raf = 0; if (dead || !visible || document.hidden) return;
    if (now - prev >= FRAME - 1) { prev = now; if (!drawn && mode === "clock" && speed(now) > 0) mode = "resume"; step(performance.now());
      if (!drawn) { drawn = true; el.dataset.state = "3d"; ready(); } }
    raf = requestAnimationFrame(loop); };
  const go = () => { dead || raf || (raf = requestAnimationFrame(loop)); };
  (io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; visible ? go() : (cancelAnimationFrame(raf), (raf = 0)); })).observe(el);
  document.addEventListener("visibilitychange", () => (document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : go()));
  (ro = new ResizeObserver(() => { if (!dead) { resize(); if (drawn) step(performance.now()); } })).observe(el);
  go();

  return {
    dispose() { // добавлено для профиля: освобождаем WebGL-контекст
      if (dead) return; dead = true; cancelAnimationFrame(raf); raf = 0; io && io.disconnect(); ro && ro.disconnect(); ready();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); el.dataset.state = "still";
    },
    model: card,
    setOverride(fn) {
      overrideFn = fn;
      if (fn) { hold = null; delete el.dataset.hand; go(); }
    },
    resetToClock() {
      overrideFn = null;
      shPlane.visible = true;
      if (card.userData.resetPackMesh) card.userData.resetPackMesh();
      mode = "clock"; C = 0; tilt = 0; k = 0;
      dirty = true;
      go();
    },
  };
}


/* ======================================================================
   Ниже — обвязка для магазина и профиля Heart Gallery. Логика карточек выше
   перенесена из присланных файлов без изменений, кроме метода dispose() у turntable
   (освобождает WebGL-контекст, чтобы в сетке могло быть много карточек).
   ====================================================================== */
export { RARITY, RARITY_ORDER, REDUCED_MOTION, poster, turntable, makeCard, makePack, loadImg, makePackFrontCanvas, makeCardBackCanvas };

export const fontsReady = Promise.all([
  "800 40px Montserrat", "700 40px Montserrat", "600 40px 'Noto Serif JP'", "italic 400 40px 'Instrument Serif'",
].map((f) => document.fonts.load(f, "АБВабв ABCabc 0123456789–.× 神奈川沖浪裏葛飾北斎富嶽三十六景"))).catch(() => {});

// То же, что сборка built в исходном файле: лицевая сторона — картина, оборот — портрет художника
export async function buildCard(c) {
  const hf = titleFontOf(c);
  await Promise.all([fontsReady, loadTitleFont(hf)]);
  const [img, por] = await Promise.all([loadImg(c.img), loadImg(c.portrait)]);
  const rarity = RARITY[c.rarity] || RARITY.common;
  // шаг 8: без вертикальной надписи бренда справа сверху и подписи бренда справа снизу; шрифт названия — по направлению
  const front = poster({ heading: hf.upper ? c.title.toUpperCase() : c.title, headFont: hf, img, focusY: 0.5, vertical: c.id === "great-wave" ? "富嶽三十六景" : "",
    redSmall: c.native, red: c.year, lines: [c.artistUp, c.technique.toUpperCase()],
    rarityColor: rarity });
  const back = poster({ heading: c.artistUp, img: por, focusY: c.portraitPos, vertical: c.side,
    redSmall: c.portraitCap, red: c.life, lines: ["ХУДОЖНИК", c.side === "葛飾北斎" ? "ЯПОНИЯ" : c.side],
    rarityColor: rarity });
  const still = front.toDataURL("image/webp", 0.85);
  stills.set(c.id, still);
  return { c, img, rarity, front, back, still };
}
const stills = new Map();
const stillJobs = new Map();
// Только картинка-still (для списка, превью и пока 3D не подключено). Канвасы после этого не держим.
export function getStill(c) {
  if (stills.has(c.id)) return Promise.resolve(stills.get(c.id));
  if (!stillJobs.has(c.id)) stillJobs.set(c.id, (async () => { const b = await buildCard(c); return b.still; })());
  return stillJobs.get(c.id);
}

// Плитка карточки — та же разметка, что в магазине (a.tile > .turn > img.still + .cap)
// still: true — статичная плитка (только картинка лицевой стороны, без 3D-вращения): профиль, «Недавно из паков»
export function makeTile(c, { index = 0, animate = true, onOpen, still: isStatic = false } = {}) {
  const rarity = RARITY[c.rarity] || RARITY.common;
  const a = document.createElement("a"); a.className = "tile"; a.href = "#" + c.id; a.draggable = false; a.dataset.storeTile = c.id;
  a.dataset.rarity = c.rarity;
  if (rarity.color) a.style.setProperty("--rarity", rarity.color);
  a.style.setProperty("--cap-color", rarity.capColor);
  const d1 = animate ? 120 + 75 * index : 0, d2 = animate ? 220 + 75 * index : 0;
  a.innerHTML = '<div class="hero-slide" style="animation-delay:' + d1 + 'ms"><div class="turn" data-state="loading"><img class="still" alt="" draggable="false"></div></div>' +
    '<div class="hero-rise cap" style="animation-delay:' + d2 + 'ms"><h2><span>' + c.titleHtml + '</span></h2><p>' + c.short + '</p></div>';
  const open = onOpen || (() => {});
  if (isStatic) { a.classList.add("is-static"); a.querySelector(".turn").dataset.state = "still"; }
  a.addEventListener("click", (e) => { e.preventDefault(); if (isStatic || !e.target.closest(".turn")) open(c, stills.get(c.id)); });
  a.__card = c; a.__open = open;
  getStill(c).then((s) => { const im = a.querySelector(".still"); if (im) im.src = s; });
  if (!isStatic) pool.observe(a);
  return a;
}

/* Пул живых 3D-вертушек: подключаем только видимые плитки (браузер даёт ~16 WebGL-контекстов) */
const POOL_MAX = 10;
const live = new Map(); // tile -> ctrl | "pending"
const visible = new Set();
const pool = new IntersectionObserver((ents) => {
  for (const e of ents) { if (e.isIntersecting) visible.add(e.target); else { visible.delete(e.target); detach(e.target); } }
  fill();
}, { rootMargin: "120px 0px" });
async function attach(tile) {
  live.set(tile, "pending");
  const c = tile.__card; const b = await buildCard(c);
  if (live.get(tile) !== "pending" || !tile.isConnected) { live.delete(tile); fill(); return; }
  const ctrl = turntable(tile.querySelector(".turn"), b.front, b.back, (e) => { e.preventDefault(); tile.__open(c, b.still); }, { rarity: b.rarity });
  live.set(tile, ctrl);
}
function detach(tile) { const ctrl = live.get(tile); if (!ctrl) return; live.delete(tile); if (ctrl !== "pending" && ctrl.dispose) ctrl.dispose(); }
function fill() {
  for (const t of [...live.keys()]) if (!t.isConnected) detach(t);
  for (const t of visible) { if (!t.isConnected) { visible.delete(t); continue; } if (live.size >= POOL_MAX) break; if (!live.has(t)) attach(t); }
}
export function releaseTiles(root) { for (const t of [...live.keys()]) if (!t.isConnected || root.contains(t)) detach(t); for (const t of [...visible]) if (root.contains(t)) { visible.delete(t); pool.unobserve(t); } }
export function liveCount() { return [...live.values()].filter((v) => v !== "pending").length; }

/* ---------- Секция пака: перенесено из файлов карточек, обёрнуто в функцию (магазин: вкладка «Паки») ----------
   Отличия: 5 выпавших карточек и название пака приходят параметрами, кнопка после открытия — «В коллекцию»
   (закрывает оверлей) вместо «Ещё пак». */
export function openPackFlow(built, { packName = "Шедевры", subtitle = "", sub = "", line = "", results = null, doneLabel = "Итоги", onDone = () => {}, onAllFlipped = () => {}, beforeOpen = null, shuffleCards = false } = {}) {
  const tryOpen = () => { if (beforeOpen && !beforeOpen()) return; openPack(); };
  let flippedN = 0;
  const cardBackUrl = makeCardBackCanvas().toDataURL("image/webp", 0.85);
  const packFrontCanvas = makePackFrontCanvas(built.map((b) => b.img), { title: packName, count: built.length, sub, line });
  const packBackCanvas = makePackBackCanvas();
  const packStillUrl = packFrontCanvas.toDataURL("image/webp", 0.85);

  const packStage = document.getElementById("pack-stage");
  const packHolder = document.getElementById("pack-holder");
  const packCardsEl = document.getElementById("pack-cards");
  const packFlashEl = document.getElementById("pack-flash");
  const packBtn = document.getElementById("pack-btn");
  const pageFlashEl = document.getElementById("page-flash");

  const packTile = document.createElement("div");
  packTile.className = "tile pack-tile";
  packTile.setAttribute("role", "button");
  packTile.setAttribute("tabindex", "0");
  packTile.setAttribute("aria-label", "Пак «" + packName + "» — нажмите, чтобы открыть");
  packTile.innerHTML =
    '<div class="hero-slide" style="animation-delay:480ms"><div class="turn" data-state="loading"><img class="still" alt="Пак" draggable="false"></div></div>' +
    '<div class="hero-rise cap" style="animation-delay:560ms"><h2><span>Пак <em>' + packName + '</em></span></h2><p>' + (subtitle || built.length + " картин · любая редкость") + '</p></div>';
  packTile.querySelector(".still").src = packStillUrl;
  packHolder.appendChild(packTile);

  let packState = "idle"; // "idle" | "opening" | "opened"
  const packCtrl = turntable(
    packTile.querySelector(".turn"),
    packFrontCanvas,
    packBackCanvas,
    () => { if (packState === "idle") tryOpen(); },
    { factory: makePack }
  );

  packTile.addEventListener("click", (e) => {
    if (!e.target.closest(".turn") && packState === "idle") tryOpen();
  });
  packTile.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && packState === "idle") { e.preventDefault(); tryOpen(); }
  });
  packBtn.addEventListener("click", () => {
    if (packState === "idle") tryOpen();
    else if (packState === "opened") {
      const rest = [...packCardsEl.querySelectorAll(".pcard:not(.is-flipped)")];
      if (rest.length) rest.forEach((b, i) => setTimeout(() => b.click(), i * 280));
      else onDone();
    }
  });

  /* ---------- Анимация открытия пака и карточки с переворотом ---------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function triggerShake(cls) {
    if (REDUCED_MOTION || !cls) return;
    packStage.classList.remove("shaking", "shaking-hard");
    void packStage.offsetWidth;
    packStage.classList.add(cls);
    setTimeout(() => packStage.classList.remove(cls), 560);
  }

  function addAmbientParticles(btn, rarity) {
    if (REDUCED_MOTION || !rarity.particles) return;
    const box = document.createElement("div");
    box.className = "pcard-ambient";
    box.setAttribute("aria-hidden", "true");
    const isSparks = rarity.particles.type === "sparks";
    const count = isSparks ? 14 : 8;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "pcard-dot";
      const sz = isSparks ? (3 + Math.random() * 3.5) : (10 + Math.random() * 14);
      dot.style.setProperty("--x", (8 + Math.random() * 84) + "%");
      dot.style.setProperty("--y", (Math.random() * 55) + "%");
      dot.style.setProperty("--sz", sz + "px");
      dot.style.setProperty("--dur", (isSparks ? 1.5 + Math.random() * 1.4 : 3.2 + Math.random() * 2.2) + "s");
      dot.style.setProperty("--del", (-Math.random() * 3.5) + "s");
      dot.style.setProperty("--dx", ((Math.random() - 0.5) * 26) + "px");
      dot.style.setProperty("--op", isSparks ? "0.95" : "0.34");
      dot.style.setProperty("--dot-bg", isSparks
        ? "radial-gradient(circle, #fff 0%, #f5c542 55%, transparent 72%)"
        : "radial-gradient(circle, rgba(192,132,252,0.75) 0%, rgba(168,85,247,0.18) 55%, transparent 75%)");
      box.appendChild(dot);
    }
    btn.appendChild(box);
  }

  function spawnRevealFx(btn, rarity) {
    if (REDUCED_MOTION) return;
    const rev = rarity.reveal;
    if (rev.vibrate && navigator.vibrate) navigator.vibrate(rev.vibrate);
    if (rev.shake) triggerShake(rev.shake);
    if (rev.pageFlash) {
      pageFlashEl.classList.remove("active");
      void pageFlashEl.offsetWidth;
      pageFlashEl.classList.add("active");
      setTimeout(() => pageFlashEl.classList.remove("active"), 560);
    }

    const fx = document.createElement("div");
    fx.className = "pcard-fx";
    fx.setAttribute("aria-hidden", "true");
    fx.style.setProperty("--fx-color", rarity.color || "#c4a680");

    if (rev.kind === "cloud") {
      const cl = document.createElement("div"); cl.className = "fx-cloud"; fx.appendChild(cl);
    } else if (rev.kind === "ring" || rev.kind === "ring-glints") {
      const rg = document.createElement("div"); rg.className = "fx-ring"; fx.appendChild(rg);
      if (rev.kind === "ring-glints") {
        [[18, 22, 0.05], [82, 28, 0.14], [76, 78, 0.22]].forEach(([gx, gy, gd]) => {
          const gl = document.createElement("div"); gl.className = "fx-glint";
          gl.style.setProperty("--gx", gx + "%"); gl.style.setProperty("--gy", gy + "%"); gl.style.setProperty("--gd", gd + "s");
          fx.appendChild(gl);
        });
      }
    } else if (rev.kind === "divine") {
      const fl = document.createElement("div"); fl.className = "fx-illume"; fx.appendChild(fl);
    } else if (rev.kind === "epic" || rev.kind === "legendary") {
      const fl = document.createElement("div"); fl.className = "fx-flash"; fx.appendChild(fl);
      const rg = document.createElement("div"); rg.className = "fx-ring"; fx.appendChild(rg);
      const count = rev.burst;
      for (let i = 0; i < count; i++) {
        const sp = document.createElement("span"); sp.className = "fx-spark";
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const dist = (rev.kind === "legendary" ? 85 : 60) + Math.random() * (rev.kind === "legendary" ? 115 : 70);
        sp.style.setProperty("--tx", Math.cos(ang) * dist + "px");
        sp.style.setProperty("--ty", Math.sin(ang) * dist + "px");
        sp.style.setProperty("--s", (rev.kind === "legendary" ? 3 + Math.random() * 4.5 : 4 + Math.random() * 5) + "px");
        sp.style.setProperty("--t", (0.55 + Math.random() * 0.45) + "s");
        sp.style.setProperty("--d", (Math.random() * 0.14) + "s");
        sp.style.setProperty("--c", rev.kind === "legendary"
          ? (Math.random() > 0.35 ? "#f5c542" : "#fff7cc")
          : (Math.random() > 0.35 ? "#a855f7" : "#e9d5ff"));
        fx.appendChild(sp);
      }
    }

    btn.appendChild(fx);
    setTimeout(() => fx.remove(), 1200);
  }

  function buildPackCardEl(item, idx) {
    const { c, rarity, still } = item; const res = item.res;
    const wrapEl = document.createElement("div");
    wrapEl.className = "pcard-wrap";
    wrapEl.style.setProperty("--float-delay", (-idx * 0.72) + "s");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pcard";
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.dataset.rarity = c.rarity;
    btn.setAttribute("aria-label", "Карточка закрыта, нажмите, чтобы перевернуть");
    if (rarity.color) btn.style.setProperty("--rarity", rarity.color);
    btn.style.setProperty("--hover-glow", rarity.hoverGlow);
    btn.style.setProperty("--flip-dur", rarity.flipDur + "s");
    if (rarity.sheenPeriod) {
      btn.dataset.sheen = "1";
      btn.style.setProperty("--sheen-dur", rarity.sheenPeriod + "s");
    }

    btn.innerHTML =
      '<div class="pcard-halo" aria-hidden="true"></div>' +
      '<div class="pcard-rays" aria-hidden="true"></div>' +
      '<div class="pcard-inner">' +
        '<div class="pcard-face pcard-back"><img src="' + cardBackUrl + '" alt="" draggable="false"></div>' +
        '<div class="pcard-face pcard-front">' +
          '<img src="' + still + '" alt="" draggable="false">' +
          '<div class="pcard-foil" aria-hidden="true"></div>' +
          '<div class="pcard-sheen" aria-hidden="true"></div>' +
        '</div>' +
      '</div>';

    // 3D-наклон за указателем (±8° на закрытой, лёгкий параллакс на открытой + --mx/--my для фольги)
    btn.addEventListener("pointermove", (e) => {
      if (REDUCED_MOTION || e.pointerType === "touch") return;
      const r = btn.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width, 0, 1);
      const py = clamp((e.clientY - r.top) / r.height, 0, 1);
      const maxTilt = btn.classList.contains("is-flipped") ? 6 : 8;
      btn.style.setProperty("--rx", ((0.5 - py) * 2 * maxTilt).toFixed(2) + "deg");
      btn.style.setProperty("--ry", ((px - 0.5) * 2 * maxTilt).toFixed(2) + "deg");
      btn.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      btn.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      btn.style.setProperty("--mx-n", (px - 0.5).toFixed(3));
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.setProperty("--rx", "0deg");
      btn.style.setProperty("--ry", "0deg");
    });

    // Переворот (один раз, обратно не возвращается)
    btn.addEventListener("click", () => {
      if (btn.classList.contains("is-flipped")) return;
      btn.classList.add("is-flipped");
      btn.setAttribute("aria-label", c.title + " — " + rarity.label + (res ? (res.isNew ? ", новая, +" + res.pts + " очков стиля" : ", повтор, +" + res.shards + " осколков") : ""));
      wrapEl.classList.add("revealed");
      flippedN++;
      if (flippedN >= built.length && packState === "opened") { packBtn.textContent = doneLabel; onAllFlipped(); }
      spawnRevealFx(btn, rarity);
      addAmbientParticles(btn, rarity);
    });

    wrapEl.appendChild(btn);
    if (res) {
      const chip = document.createElement("div");
      chip.className = "pres " + (res.isNew ? "is-new" : "is-dup");
      chip.innerHTML = res.isNew
        ? '<b>Новая</b><span>+' + res.pts + ' · ' + res.mov + '</span>'
        : '<b>Повтор</b><span>+' + res.shards + ' осколков</span>';
      wrapEl.appendChild(chip);
    }
    return wrapEl;
  }

  function dealCardsFromPack(shuffled, packRect) {
    packCardsEl.innerHTML = "";
    packCardsEl.classList.remove("dismissing");
    packCardsEl.classList.add("active");

    const wraps = shuffled.map((item, idx) => {
      const w = buildPackCardEl(item, idx);
      packCardsEl.appendChild(w);
      return w;
    });

    if (REDUCED_MOTION) {
      packHolder.classList.add("hidden-pack");
      packState = "opened";
      packBtn.textContent = flippedN >= built.length ? doneLabel : "Перевернуть все";
      packBtn.disabled = false;
      return;
    }

    const px = packRect.left + packRect.width / 2;
    const py = packRect.top + packRect.height * 0.42;

    // Фаза 1: карточки стопкой в центре пака (scale 0.55)
    const deltas = wraps.map((w) => {
      const r = w.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2);
      const dy = py - (r.top + r.height / 2);
      w.style.transition = "none";
      w.style.opacity = "0";
      w.style.transform = `translate3d(${dx}px, ${dy + 12}px, 0) scale(0.55)`;
      return { dx, dy };
    });

    // Выезд вверх из разрыва пака
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        wraps.forEach((w, i) => {
          const { dx, dy } = deltas[i];
          w.style.transition = "transform .34s cubic-bezier(.22,1,.36,1), opacity .22s ease-out";
          w.style.transitionDelay = (i * 45) + "ms";
          w.style.opacity = "1";
          w.style.transform = `translate3d(${dx}px, ${dy - 72}px, 0) scale(0.62) rotate(${(i - 2) * 3.5}deg)`;
        });
      });
    });

    // Веером разлетаются и садятся в ряд с пружинящим ease (задержка 90 мс между картами)
    setTimeout(() => {
      wraps.forEach((w, i) => {
        w.style.transition = "transform .62s cubic-bezier(.22,1.18,.36,1)";
        w.style.transitionDelay = (i * 90) + "ms";
        w.style.transform = "translate3d(0, 0, 0) scale(1) rotate(0deg)";
      });
    }, 360);

    // Финал (~2.8 с от старта): парение и кнопка «Ещё пак»
    setTimeout(() => {
      wraps.forEach((w) => {
        w.style.transition = "";
        w.style.transitionDelay = "";
        w.style.transform = "";
        w.classList.add("floating");
      });
      packHolder.classList.add("hidden-pack");
      packHolder.classList.remove("leaving");
      packState = "opened";
      packBtn.textContent = flippedN >= built.length ? doneLabel : "Перевернуть все";
      packBtn.disabled = false;
    }, 1150);
  }

  function openPack() {
    if (packState !== "idle") return;
    packState = "opening";
    packBtn.disabled = true;
    packBtn.textContent = "Открываем…";

    const shuffled = shuffleCards ? built.slice().sort(() => Math.random() - 0.5) : built.slice();
    const packRect = packTile.getBoundingClientRect();

    if (REDUCED_MOTION) {
      packHolder.classList.add("leaving");
      setTimeout(() => {
        packHolder.classList.remove("leaving");
        dealCardsFromPack(shuffled, packRect);
      }, 260);
      return;
    }

    const t0 = performance.now();
    const flashColors = ["#8a7a66", "#2fa36b", "#3b82f6", "#a855f7", "#f5c542"];
    const flashHex = [0x8a7a66, 0x2fa36b, 0x3b82f6, 0xa855f7, 0xf5c542];
    let startS = null, startTilt = 0, torn = false, dealt = false, vibrated = false;

    packCtrl.setOverride((now, _dt, st) => {
      const elapsed = (now - t0) / 1000;
      const pg = st.card.userData.packGroup;
      const tp = st.card.userData.topPivot;
      const seam = st.card.userData.seamMat;

      if (startS === null) {
        // Кратчайший путь азимута до UPRIGHT (az0)
        const diff = ((st.S - st.az0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        startS = st.az0 + diff;
        startTilt = st.tilt;
      }

      if (elapsed < 0.5) {
        // 0.0–0.5 с: доворот лицом, лёгкий подъём и масштаб ~1.06
        const u = clamp(elapsed / 0.5, 0, 1);
        const e = 1 - Math.pow(1 - u, 3);
        st.S = startS + (st.az0 - startS) * e;
        st.tilt = startTilt * (1 - e);
        pg.position.set(0, 0.007 * e, 0);
        pg.scale.setScalar(1 + 0.06 * e);
        pg.rotation.set(0, 0, 0);
      } else if (elapsed < 1.4) {
        // 0.5–1.4 с: нарастающая тряска (~12 колебаний), ореол, мигание цветами редкостей вдоль запайки
        if (!vibrated) {
          vibrated = true;
          packTile.classList.add("charging");
          if (navigator.vibrate) navigator.vibrate([20, 40, 30, 35, 45, 30, 60, 25, 90]);
        }
        const u = clamp((elapsed - 0.5) / 0.9, 0, 1);
        const amp = u * u;
        const osc = Math.sin(u * Math.PI * 24); // ~12 полных колебаний
        st.S = st.az0;
        st.tilt = 0;
        pg.position.set(osc * 0.0038 * amp, 0.007 + Math.cos(u * Math.PI * 16) * 0.0018 * amp, 0);
        pg.rotation.z = osc * 0.095 * amp;
        pg.scale.setScalar(1.06 + 0.045 * amp);

        // Мигание цветами редкостей, финал всегда золотой (индекс 4)
        const ci = u > 0.78 ? 4 : Math.min(4, Math.floor(u * 15) % 5);
        seam.color.setHex(flashHex[ci]);
        seam.opacity = 0.25 + 0.75 * amp;
        packTile.style.setProperty("--pack-halo", flashColors[ci]);
      } else {
        // >= 1.4 с: срыв запайки, вспышка, встряска сцены
        if (!torn) {
          torn = true;
          packFlashEl.classList.remove("boom");
          void packFlashEl.offsetWidth;
          packFlashEl.classList.add("boom");
          triggerShake("shaking");
        }
        const tu = clamp((elapsed - 1.4) / 0.6, 0, 1);
        const te = 1 - Math.pow(1 - tu, 2.5);
        // Отрыв слева направо (шарнир в правом углу) + улетает вверх-вправо с затуханием
        tp.rotation.z = te * 1.45;
        tp.position.x = -0.036 - te * 0.048;
        tp.position.y = 0.048 + te * 0.055;
        st.card.userData.topMats.forEach((m) => { m.opacity = clamp(1 - tu * 1.15, 0, 1); });
        if (tu >= 1) tp.visible = false;

        seam.color.setHex(0xf5c542);
        seam.opacity = clamp(1 - tu * 1.6, 0, 1);
        pg.rotation.z = 0;
        pg.position.set(0, 0.007 * (1 - te), 0);
        pg.scale.setScalar(1.06);

        // 1.7 с: вылетают 5 карточек, пак опускается и растворяется
        if (elapsed >= 1.7 && !dealt) {
          dealt = true;
          packTile.classList.remove("charging");
          packTile.style.removeProperty("--pack-halo");
          packHolder.classList.add("leaving");
          dealCardsFromPack(shuffled, packRect);
        }
      }
    });
  }

  function resetPack() {
    if (packState !== "opened") return;
    packState = "opening";
    packBtn.disabled = true;

    if (REDUCED_MOTION) {
      packCardsEl.classList.remove("active", "dismissing");
      packCardsEl.innerHTML = "";
      packHolder.classList.remove("hidden-pack", "leaving");
      packCtrl.resetToClock();
      packState = "idle";
      packBtn.textContent = "Открыть";
      packBtn.disabled = false;
      return;
    }

    // Карточки быстро уходят вниз с затуханием
    packCardsEl.classList.add("dismissing");
    setTimeout(() => {
      packCardsEl.classList.remove("active", "dismissing");
      packCardsEl.innerHTML = "";
      packFlashEl.classList.remove("boom");
      packCtrl.resetToClock();

      // Новый пак «падает» на место с мягким отскоком
      packHolder.classList.remove("hidden-pack", "leaving", "drop-in");
      void packHolder.offsetWidth;
      packHolder.classList.add("drop-in");
      setTimeout(() => {
        packHolder.classList.remove("drop-in");
        packState = "idle";
        packBtn.textContent = "Открыть";
        packBtn.disabled = false;
      }, 620);
    }, 320);
  }
  return { open: () => openPack(), tryOpen, dispose: () => packCtrl.dispose && packCtrl.dispose(), state: () => packState };
}
