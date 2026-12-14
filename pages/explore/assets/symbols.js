// Heart Gallery · Обзор — символы кластеров: процедурные маски (полигоны, круги, параметрические кривые; y — вверх),
// выборка узлов решётки внутри символа и глубина точки (расстояние до границы символа) для порядка по редкости.

const TAU = Math.PI * 2;
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const disc = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
function segD(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
const ribbon = (x, y, pts, w) => { for (let i = 1; i < pts.length; i++) if (segD(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= w) return true; return false; };
function starPoly(n, ri, ro, rot = Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, r = i % 2 ? ri : ro; p.push([r * Math.cos(a), r * Math.sin(a)]); } return p; }
function spiral(cx, cy, a0, a1, r0, r1, n = 80) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
const ang = (x, y) => Math.atan2(y, x);
const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
// расстояние от точки до ближайшей из n ветвей-лучей (для снежинки/звёзд)
const STAR5 = starPoly(5, 0.46, 1), BURST = starPoly(12, 0.62, 1);
const HEART = []; for (let i = 0; i < 96; i++) { const t = (i / 96) * TAU; HEART.push([(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]); }

// Архимедова спираль аналитически: r = r0 + k·(θ − a0), проверяем ближайшие витки
function armD(x, y, a0, a1, r0, r1) {
  const r = Math.hypot(x, y); let th = Math.atan2(y, x) - a0; th -= TAU * Math.floor(th / TAU);
  const k = (r1 - r0) / (a1 - a0), span = a1 - a0; let best = Infinity;
  for (let m = -1; m <= Math.ceil(span / TAU) + 1; m++) { const t = th + m * TAU; if (t < -0.3 || t > span + 0.3) continue; const rr = r0 + k * Math.max(0, Math.min(span, t)); const d = Math.abs(r - rr); if (d < best) best = d; }
  const e0 = Math.hypot(x - r0 * Math.cos(a0), y - r0 * Math.sin(a0)), e1 = Math.hypot(x - r1 * Math.cos(a1), y - r1 * Math.sin(a1));
  return Math.min(best, e0, e1);
}
const SP = spiral(0, 0, 0.4, 0.4 + TAU * 2.3, 0.08, 0.95, 90);
const SW = [0, 1, 2].map((k) => spiral(0, 0, (k * TAU) / 3, (k * TAU) / 3 + 2.6, 0.12, 0.98, 40));
const CLOUD = [[-0.95, -0.15, 0.36], [-0.55, 0.18, 0.46], [-0.05, 0.34, 0.52], [0.5, 0.16, 0.44], [0.92, -0.12, 0.32]];
const waveBody = [[-1, -0.66], [-0.95, -0.1], [-0.7, 0.45], [-0.3, 0.82], [0.15, 0.95], [0.5, 0.82], [0.62, 0.55], [0.42, 0.42], [0.34, 0.62], [0.1, 0.58], [-0.12, 0.36], [-0.2, 0.0], [0.05, -0.35], [0.45, -0.55], [1, -0.5], [1, -0.7], [0.3, -0.72]];
const clockBody = [[-0.72, 0.3], [-0.75, -0.1], [-0.5, -0.55], [-0.2, -0.75], [0.25, -0.82], [0.75, -0.7], [0.8, -0.95], [1.0, -0.95], [0.98, -0.55], [0.55, -0.45], [0.2, -0.42], [0.22, 0.1], [0.1, 0.42]];
const archO = (x, y, w) => (y <= 0.1 && Math.abs(x) <= w && y >= -1) || (y > 0.1 && disc(x, y, 0, 0.1, w));
const pointedO = (x, y, w) => { if (y < -1) return false; if (y <= 0) return Math.abs(x) <= w; return Math.hypot(x - w, y) <= 2 * w && Math.hypot(x + w, y) <= 2 * w; };

const SHAPES = {
  heart: { name: "сердце (логотип)", f: (x, y) => { const yy = y + 0.08; if (yy > 1.05 || yy < -1.05 || Math.abs(x) > 1.05) return false; const a = x * x + yy * yy - 0.62; return a * a * a - x * x * yy * yy * yy <= 0; } },
  sun: { name: "солнце с лучами", f: (x, y) => { const r = Math.hypot(x, y); if (r <= 0.6) return true; if (r > 1) return false; const a = ang(x, y) * 12; const f = Math.abs(wrap(a) / Math.PI); const wdt = 0.42 + 0.58 * (1 - r) / 0.4; return f <= Math.min(1, wdt) * 0.62 + 0.05; } },
  lily: { name: "кувшинка", f: (x, y) => { const a = ang(x, y), r = Math.hypot(x, y); return r <= 0.98 && !(Math.abs(wrap(a - Math.PI)) < 0.34 * (1 - 0.55 * r) + 0.04); } },
  cube: { name: "куб (изометрия)", f: (x, y) => { const ax = Math.abs(x); if (ax > 0.9) return false; return y <= 1 - ax * 0.5 && y >= -1 + ax * 0.5; } },
  wave: { name: "волна", f: (x, y) => (Math.abs(x) <= 1.02 && y >= -0.95 && y <= -0.62 + 0.06 * Math.sin(x * 7)) || inPoly(x, y, waveBody) || disc(x, y, 0.78, -0.2, 0.13) || disc(x, y, 0.95, 0.12, 0.1) || disc(x, y, 0.62, 0.05, 0.09) },
  eye: { name: "глаз", f: (x, y) => ell(x, y, 0, 0, 1, 0.62) && (!disc(x, y, 0, 0, 0.27) || disc(x, y, 0, 0, 0.1)) },
  clock: { name: "тающие часы", f: (x, y) => disc(x, y, -0.25, 0.45, 0.5) || inPoly(x, y, clockBody) },
  arch: { name: "арка", f: (x, y) => archO(x, y, 0.85) && !(y > -1 && archO(x, y, 0.45) && (y > 0.1 || Math.abs(x) < 0.45)) },
  pointed: { name: "стрельчатая арка", f: (x, y) => pointedO(x, y, 0.56) && !(y > -0.99 && pointedO(x, y, 0.28)) },
  column: { name: "колонна", f: (x, y) => rect(x, y, -0.72, 0.72, 0.72, 1) || rect(x, y, -0.56, 0.56, 0.56, 0.72) || (Math.abs(x) <= 0.42 && y > -0.72 && y < 0.56 && !(Math.abs(Math.abs(x) - 0.2) < 0.05)) || rect(x, y, -0.56, -0.86, 0.56, -0.72) || rect(x, y, -0.74, -1, 0.74, -0.86) },
  temple: { name: "античный храм", f: (x, y) => inPoly(x, y, [[-1, 0.5], [0, 1], [1, 0.5]]) || rect(x, y, -1, 0.3, 1, 0.52) || (y > -0.7 && y < 0.3 && [-0.78, -0.26, 0.26, 0.78].some((c) => Math.abs(x - c) <= 0.13)) || rect(x, y, -1, -0.86, 1, -0.7) || rect(x, y, -1.05, -1, 1.05, -0.86) },
  shell: { name: "раковина-завиток", f: (x, y) => { const fan = ell(x, y, 0, -0.15, 0.95, 0.8); const a = Math.atan2(y + 0.85, x); const ribs = y < -0.82 ? true : Math.cos(a * 9) > -0.55; return (fan && y >= -0.85 && ribs) || disc(x, y, 0, -0.85, 0.2); } },
  spiral: { name: "спираль", f: (x, y) => armD(x, y, 0.4, 0.4 + TAU * 2.3, 0.08, 0.95) <= 0.17 },
  star: { name: "звезда", f: (x, y) => inPoly(x, y, STAR5) },
  burst: { name: "вспышка комикса", f: (x, y) => inPoly(x, y, BURST) },
  composition: { name: "композиция круг + треугольник", f: (x, y) => disc(x, y, -0.38, -0.3, 0.6) || inPoly(x, y, [[0.05, 1], [1, -0.55], [-0.35, -0.25]]) || rect(x, y, -1, -0.05, 0.2, 0.12) },
  flame: { name: "пламя", f: (x, y) => inPoly(x, y, [[0.05, 1], [-0.18, 0.55], [-0.1, 0.3], [-0.42, 0.5], [-0.62, 0.05], [-0.66, -0.4], [-0.45, -0.8], [-0.1, -1], [0.3, -0.95], [0.6, -0.7], [0.68, -0.25], [0.5, 0.2], [0.38, 0.02], [0.36, 0.42], [0.2, 0.72]]) },
  zigzag: { name: "молния", f: (x, y) => inPoly(x, y, [[0.25, 1], [-0.6, -0.05], [-0.12, -0.05], [-0.32, -1], [0.62, 0.18], [0.12, 0.18]]) },
  mountain: { name: "горы", f: (x, y) => inPoly(x, y, [[-1, -0.85], [-0.45, 0.35], [-0.15, -0.1], [0.3, 1], [1, -0.85]]) },
  house: { name: "дом", f: (x, y) => (rect(x, y, -0.7, -0.95, 0.7, 0.15) || inPoly(x, y, [[-0.92, 0.1], [0, 0.95], [0.92, 0.1]]) || rect(x, y, 0.42, 0.45, 0.62, 0.9)) && !rect(x, y, -0.16, -0.95, 0.16, -0.38) },
  bow: { name: "бант", f: (x, y) => inPoly(x, y, [[-0.05, 0.05], [-0.95, 0.62], [-0.8, -0.05], [-0.95, -0.6]]) || inPoly(x, y, [[0.05, 0.05], [0.95, 0.62], [0.8, -0.05], [0.95, -0.6]]) || disc(x, y, 0, 0.02, 0.2) || inPoly(x, y, [[-0.12, -0.1], [-0.02, -0.1], [-0.2, -0.95], [-0.45, -0.9]]) || inPoly(x, y, [[0.02, -0.1], [0.12, -0.1], [0.45, -0.9], [0.2, -0.95]]) },
  palette: { name: "палитра", f: (x, y) => ell(x, y, 0, 0, 1, 0.82) && !disc(x, y, 0.42, -0.28, 0.24) && !(disc(x, y, -0.5, 0.3, 0.11) || disc(x, y, -0.12, 0.55, 0.11) || disc(x, y, 0.32, 0.45, 0.11) || disc(x, y, -0.62, -0.18, 0.11)) },
  crescent: { name: "полумесяц", f: (x, y) => disc(x, y, -0.05, 0, 0.98) && !disc(x, y, 0.38, 0.18, 0.82) },
  moonstar: { name: "луна и звезда", f: (x, y) => (disc(x, y, -0.2, -0.05, 0.8) && !disc(x, y, 0.12, 0.12, 0.66)) || inPoly(x - 0.62, y - 0.55, starPoly(5, 0.15, 0.34)) },
  flower: { name: "цветок", f: (x, y) => { const r = Math.hypot(x, y + 0.08); if (y < -0.62 && Math.abs(x) <= 0.08) return true; if (r > 1) return false; return r <= 0.7 + 0.3 * Math.cos(6 * ang(x, y + 0.08)); } },
  swirl: { name: "вихрь", f: (x, y) => disc(x, y, 0, 0, 0.2) || [0, 1, 2].some((k) => armD(x, y, (k * TAU) / 3, (k * TAU) / 3 + 2.6, 0.12, 0.98) <= 0.13) },
  drop: { name: "капля", f: (x, y) => disc(x, y, 0, -0.32, 0.66) || inPoly(x, y, [[-0.6, -0.1], [0, 1], [0.6, -0.1]]) },
  smile: { name: "улыбка", f: (x, y) => disc(x, y, 0, 0, 0.98) && !(ell(x, y, -0.36, 0.28, 0.12, 0.18) || ell(x, y, 0.36, 0.28, 0.12, 0.18)) && !(y < -0.12 && disc(x, y, 0, -0.08, 0.66) && !disc(x, y, 0, -0.08, 0.5)) },
  hills: { name: "холмы и солнце", f: (x, y) => (y <= -0.1 + 0.45 * Math.sin((x + 1) * 2.2) && y >= -0.95 && Math.abs(x) <= 1) || disc(x, y, 0.45, 0.55, 0.32) },
  bust: { name: "силуэт портрета", f: (x, y) => disc(x, y, 0, 0.42, 0.44) || (y <= -0.12 && y >= -0.95 && (x * x) / 0.92 ** 2 + ((y + 0.95) / 0.85) ** 2 <= 1) },
  vase: { name: "ваза", f: (x, y) => { if (y > 0.95 || y < -0.95) return false; const t = (y + 0.95) / 1.9; const w = 0.34 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 1.2 - (t > 0.78 ? (t - 0.78) * 0.9 : 0); return Math.abs(x) <= (t > 0.86 ? 0.36 : w); } },
  anchor: { name: "якорь", f: (x, y) => (disc(x, y, 0, 0.8, 0.2) && !disc(x, y, 0, 0.8, 0.09)) || rect(x, y, -0.09, -0.8, 0.09, 0.62) || rect(x, y, -0.5, 0.42, 0.5, 0.56) || ribbon(x, y, [[-0.85, -0.25], [-0.7, -0.62], [-0.35, -0.82], [0, -0.88], [0.35, -0.82], [0.7, -0.62], [0.85, -0.25]], 0.11) || inPoly(x, y, [[-1, -0.05], [-0.62, -0.3], [-0.95, -0.5]]) || inPoly(x, y, [[1, -0.05], [0.62, -0.3], [0.95, -0.5]]) },
  ship: { name: "парусник", f: (x, y) => inPoly(x, y, [[-0.95, -0.45], [0.95, -0.45], [0.7, -0.9], [-0.7, -0.9]]) || rect(x, y, -0.04, -0.45, 0.04, 1) || inPoly(x, y, [[0.08, 0.95], [0.08, -0.3], [0.8, -0.3]]) || inPoly(x, y, [[-0.08, 0.8], [-0.08, -0.3], [-0.68, -0.3]]) },
  lyre: { name: "лира", f: (x, y) => ribbon(x, y, [[-0.3, -0.6], [-0.62, -0.1], [-0.66, 0.5], [-0.5, 0.9]], 0.1) || ribbon(x, y, [[0.3, -0.6], [0.62, -0.1], [0.66, 0.5], [0.5, 0.9]], 0.1) || rect(x, y, -0.58, 0.78, 0.58, 0.92) || ell(x, y, 0, -0.62, 0.42, 0.34) || (y > -0.5 && y < 0.8 && [-0.3, -0.1, 0.1, 0.3].some((c) => Math.abs(x - c) < 0.035)) },
  skyline: { name: "городской силуэт", f: (x, y) => y >= -0.95 && [[-1, -0.65, 0.1], [-0.65, -0.35, 0.55], [-0.35, -0.05, 0.25], [-0.05, 0.25, 0.95], [0.25, 0.55, 0.4], [0.55, 1, 0.7]].some(([a, b, h]) => x >= a && x <= b && y <= h) },
  cross: { name: "крест", f: (x, y) => rect(x, y, -0.2, -1, 0.2, 1) || rect(x, y, -0.72, 0.22, 0.72, 0.58) },
  snowflake: { name: "снежинка", f: (x, y) => { for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a); const px = x * c + y * s, py = -x * s + y * c; if (px >= 0 && px <= 1 && Math.abs(py) <= 0.09) return true; for (const b of [0.5, 0.75]) if (segD(px, py, b, 0, b + 0.22, 0.2) <= 0.07 || segD(px, py, b, 0, b + 0.22, -0.2) <= 0.07) return true; } return disc(x, y, 0, 0, 0.14); } },
  paw: { name: "лапа", f: (x, y) => ell(x, y, 0, -0.38, 0.55, 0.46) || ell(x, y, -0.66, 0.12, 0.2, 0.27) || ell(x, y, -0.25, 0.55, 0.21, 0.29) || ell(x, y, 0.25, 0.55, 0.21, 0.29) || ell(x, y, 0.66, 0.12, 0.2, 0.27) },
  shield: { name: "геральдический щит", f: (x, y) => { if (y > 0.9 || y < -1) return false; const w = y > -0.2 ? 0.8 : 0.8 * Math.sqrt(Math.max(0, 1 - ((-0.2 - y) / 0.8) ** 2)); return Math.abs(x) <= w; } },
  crown: { name: "корона", f: (x, y) => inPoly(x, y, [[-0.95, -0.55], [-0.95, 0.55], [-0.5, 0.05], [0, 0.8], [0.5, 0.05], [0.95, 0.55], [0.95, -0.55]]) || rect(x, y, -0.95, -0.9, 0.95, -0.55) },
  leaf: { name: "лист", f: (x, y) => { const u = (x + y) / Math.SQRT2, v = (y - x) / Math.SQRT2; return ell(u, v, 0.05, 0, 0.85, 0.5) || ribbon(x, y, [[-0.55, -0.55], [-0.95, -0.95]], 0.07); } },
  gear: { name: "шестерня", f: (x, y) => { const r = Math.hypot(x, y); if (r < 0.3 || r > 1) return false; return r <= 0.76 || Math.cos(8 * ang(x, y)) > 0.25; } },
  cloud: { name: "облако", f: (x, y) => CLOUD.some(([a, b, r]) => disc(x, y, a, b, r)) || rect(x, y, -0.95, -0.5, 0.95, -0.1) },
};


const PX = 300, PY = 420;
const SQ = Math.sqrt(PX / PY), SY = Math.sqrt(PY / PX); // изотропная решётка: шаг PX по x и PY по y → квадрат
// Образец символа в координатах решётки (u, v), нормированный: центр масс в 0, радиус описанной окружности 1.
const TPL = new Map();
function template(key) {
  if (TPL.has(key)) return TPL.get(key);
  const sh = (SHAPES[key] || SHAPES.heart).f, N = 96, h = 2.4 / N, m = new Uint8Array(N * N); let cnt = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -1.2 + (i + 0.5) * h, y = -1.2 + (j + 0.5) * h; if (sh(x, y)) { m[j * N + i] = 1; cnt++; } }
  const tpl = { key, N, h, mask: m, area: cnt * h * h };
  TPL.set(key, tpl); return tpl;
}
function maskAt(t, x, y) { const i = Math.floor((x + 1.2) / t.h), j = Math.floor((y + 1.2) / t.h); return i >= 0 && j >= 0 && i < t.N && j < t.N && t.mask[j * t.N + i] === 1; }
// Расстояние до границы (в ячейках сетки) — двухпроходное chamfer-преобразование
function boundaryDist(mask, W, H) {
  const INF = 1e9, d = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (!mask[k]) { d[k] = 0; continue; } d[k] = (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 1 : INF; }
  const a = 1, b = Math.SQRT2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (!mask[k]) continue; let v = d[k];
    if (x > 0) v = Math.min(v, d[k - 1] + a); if (y > 0) { v = Math.min(v, d[k - W] + a); if (x > 0) v = Math.min(v, d[k - W - 1] + b); if (x < W - 1) v = Math.min(v, d[k - W + 1] + b); } d[k] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const k = y * W + x; if (!mask[k]) continue; let v = d[k];
    if (x < W - 1) v = Math.min(v, d[k + 1] + a); if (y < H - 1) { v = Math.min(v, d[k + W] + a); if (x < W - 1) v = Math.min(v, d[k + W + 1] + b); if (x > 0) v = Math.min(v, d[k + W - 1] + b); } d[k] = v; }
  return d;
}
const MIN_SIDE = 9; // минимальный «узнаваемый» размер символа в шагах решётки
// Масштаб подбирается двоичным поиском так, чтобы узлов решётки внутри символа было >= n и как можно ближе к n.
// Промежуточные пробы — только подсчёт (без глубины); полная сборка один раз.
function symbolCells(key, n) {
  const t = template(key);
  let lo = Math.max(Math.sqrt((n * PX * PY) / t.area) * 0.9, (MIN_SIDE * Math.sqrt(PX * PY)) / 2 * 0.8);
  let hi = lo * 1.6;
  while (countInside(t, hi) < n) { lo = hi; hi *= 1.3; }
  for (let it = 0; it < 14 && hi - lo > hi * 0.004; it++) { const mid = (lo + hi) / 2; if (countInside(t, mid) >= n) hi = mid; else lo = mid; }
  let best = build(t, hi);
  for (let g = 0; best.cells.length < n && g < 6; g++) best = build(t, hi * (1.01 + g * 0.01));
  const cells = best.cells;
  let pick = cells;
  if (cells.length > n) pick = cells.length - n <= cells.length * 0.12 && n > 40 ? trimExcess(cells, cells.length - n) : selectSubset(cells, n, best);
  return { cells: pick, R: best.R, s: hi };
}
function build(t, s) {
  // точки образца → изотропные координаты решётки; проверяем узлы решётки
  const R = Math.ceil((s * 1.25) / PX) + 2, W = 2 * R + 1;
  const mask = new Uint8Array(W * W);
  // растеризация: для каждого узла решётки проверяем маску? Образец дискретный; вместо этого заполняем маску по точкам образца.
  const sh = (SHAPES[t.key] || SHAPES.heart).f;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = x - R, v = y - R; if (maskAt(t, (u * PX) / s, (v * PY) / s)) mask[y * W + x] = 1; }
  const cells = [];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) cells.push({ u: x - R, v: y - R, k: y * W + x });
  const dist = boundaryDist(mask, W, W);
  for (const c of cells) { c.d = dist[c.k]; c.r = Math.hypot(c.u * SQ, c.v * SY); }
  let mx = 0, my = 0; for (const c of cells) { mx += c.u; my += c.v; } mx /= cells.length || 1; my /= cells.length || 1;
  for (const c of cells) { c.u -= Math.round(mx); c.v -= Math.round(my); }
  let rad = 0; for (const c of cells) rad = Math.max(rad, Math.hypot(c.u * PX, c.v * PY));
  return { cells, R: rad, W };
}
function countInside(t, s) {
  const R = Math.ceil((s * 1.25) / PX) + 2; let c = 0;
  for (let v = -R; v <= R; v++) { const yy = (v * PY) / s; for (let u = -R; u <= R; u++) if (maskAt(t, (u * PX) / s, yy)) c++; }
  return c;
}
// Лишние узлы (обычно несколько процентов) убираем равномерно по площади, чтобы не было заметных дыр и форма не менялась
function trimExcess(cells, extra) {
  const drop = new Set();
  for (let i = 0; i < extra; i++) drop.add(Math.floor(((i + 0.5) * cells.length) / extra));
  const out = []; for (let i = 0; i < cells.length; i++) if (!drop.has(i)) out.push(cells[i]);
  return out;
}
function selectSubset(cells, n, b) {
  // мало точек: сохраняем силуэт — сначала граница (равномерно по углу), затем внутренние слои
  const byAng = (p, q) => Math.atan2(p.v * SY, p.u * SQ) - Math.atan2(q.v * SY, q.u * SQ) || q.r - p.r;
  const bnd = cells.filter((c) => c.d <= 1.01).sort(byAng);
  const inner = cells.filter((c) => c.d > 1.01);
  const out = [];
  if (n <= bnd.length) { for (let i = 0; i < n; i++) out.push(bnd[Math.floor((i * bnd.length) / n)]); return out; }
  out.push(...bnd);
  const need = n - bnd.length;
  inner.sort((p, q) => p.d - q.d || byAng(p, q));
  for (let i = 0; i < need; i++) out.push(inner[Math.floor(((i + 0.5) * inner.length) / need)]);
  return out;
}
// Порядок редкости: самые редкие — в самые глубокие точки (дальше всего от границы), при равенстве — ближе к центру
function depthOrder(cells) {
  return cells.slice().sort((a, b) => b.d - a.d || a.r - b.r || a.v - b.v || a.u - b.u);
}

// Какой символ у стиля / жанра
export const STYLE_SYMBOL = {
  renaissance: "arch", baroque: "shell", rococo: "bow", classicism: "temple", romanticism: "mountain", realism: "house",
  impressionism: "sun", postimpressionism: "palette", symbolism: "crescent", modern: "flower", expressionism: "flame", cubism: "cube",
  abstractionism: "composition", surrealism: "eye", popart: "star", ukiyoe: "wave", gothic: "pointed",
};
export const GENRE_SYMBOL = {
  depressive: "drop", cheerful: "smile", landscape: "hills", portrait: "bust", stilllife: "vase", marine: "ship", myth: "lyre",
  city: "skyline", religious: "cross", night: "moonstar", winter: "snowflake", animals: "paw", abstract: "gear", history: "crown",
};
export const symbolFor = (world, id) => (world === "genres" ? GENRE_SYMBOL[id] : STYLE_SYMBOL[id]) || "heart";
export const symbolName = (key) => (SHAPES[key] || SHAPES.heart).name;
export { symbolCells, depthOrder };
