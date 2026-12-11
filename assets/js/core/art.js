// Общая часть рисовальщика мок-картин для world / explore / path: кэш, ГПСЧ, палитры, aspectOf, drawGlobe.
// Функции paint()/paintCanvas() различаются между страницами и остаются в их assets/art.js.
export const cache = new Map();
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const PAL = {
  renaissance: ["#3b2a1a", "#8a6a3b", "#c9a46a", "#5a6b4a", "#2c3e50", "#d9c3a0"],
  baroque: ["#120d09", "#3a2414", "#7a4a22", "#c08a4a", "#e8c890", "#5a1e14"],
  rococo: ["#f3d9d2", "#c9a7b8", "#9fb7c9", "#e8d3a0", "#86a07a", "#fff5ea"],
  classicism: ["#2a2622", "#7b6650", "#b8a07c", "#8a1e1e", "#d8ccb4", "#3c4a5a"],
  romanticism: ["#1b2330", "#4a5a6a", "#a98b5c", "#e0c48a", "#6b3a22", "#c9d2d8"],
  realism: ["#2e2b22", "#5f5a44", "#8c8460", "#b9ac80", "#4a5a3a", "#d6cfb4"],
  impressionism: ["#7fa8d1", "#f2d36b", "#e88a6a", "#9cc58a", "#c6a3d9", "#f6efe0"],
  postimpressionism: ["#1f3f8a", "#f2c12e", "#2e7d5b", "#e8622c", "#7fb3e0", "#fbe7a1"],
  symbolism: ["#1a1d2e", "#3d3a5c", "#7a6a9a", "#c9b26a", "#2e4a4a", "#d8d0e0"],
  modern: ["#c9a24a", "#2a2a2a", "#8a5a2a", "#e8d9a8", "#4a6a5a", "#a83a2a"],
  expressionism: ["#d6332a", "#1d3a8a", "#f2b632", "#2a8a5a", "#111111", "#f07a2a"],
  cubism: ["#6b5a44", "#a8946a", "#3a3a3a", "#c9b48a", "#7a8a8a", "#e0d4b0"],
  abstractionism: ["#e63027", "#1d4ed8", "#f5c400", "#111111", "#f5f2ea", "#2f9e6a"],
  surrealism: ["#d9b26a", "#5a8ac9", "#2a2a3a", "#e8d6a8", "#9a5a2a", "#a8c9e0"],
  popart: ["#ff3b6b", "#ffd400", "#00a3e0", "#111111", "#ffffff", "#ff7a00"],
  ukiyoe: ["#1f3b6b", "#e9dfc6", "#6d8fb3", "#c23b22", "#2a2a2a", "#d9c08a"],
};
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")"; }
export function aspectOf(p) { const m = /^([\d,]+)\s*×\s*([\d,]+)/.exec(p.size || ""); if (!m) return 0.8;
  const h = parseFloat(m[1].replace(",", ".")), w = parseFloat(m[2].replace(",", ".")); const a = w / h; return Math.max(0.55, Math.min(2.4, a)); }
export function drawGlobe(canvas) {
  const W = 880, H = 678; canvas.width = W; canvas.height = H; const g = canvas.getContext("2d");
  const cx = W / 2, cy = H / 2, r = 300; const R = rng(7); g.fillStyle = "#09090b";
  // грубые «континенты» — набор эллипсов в координатах широта/долгота
  const C = [[0.75, -1.75, 0.35, 0.55], [0.45, -1.6, 0.25, 0.25], [-0.35, -1.0, 0.55, 0.28], [0.85, 0.2, 0.22, 0.55], [0.15, 0.35, 0.55, 0.3], [0.85, 1.4, 0.35, 1.0], [0.4, 1.35, 0.2, 0.25], [-0.45, 2.3, 0.2, 0.35], [1.25, -0.7, 0.12, 0.35]];
  const land = (lat, lon) => C.some(([la, lo, rl, rn]) => { let d = lon - lo; d = Math.atan2(Math.sin(d), Math.cos(d)); return ((lat - la) / rl) ** 2 + (d / rn) ** 2 < 1; });
  const step = 9;
  for (let y = -r; y <= r; y += step) for (let x = -r; x <= r; x += step) { const d = x * x + y * y; if (d > r * r) continue;
    const z = Math.sqrt(r * r - d); const nx = x / r, ny = y / r, nz = z / r; const lat = Math.asin(-ny), lon = Math.atan2(nx, nz) - 0.6;
    const light = Math.max(0, nx * -0.45 + ny * -0.5 + nz * 0.74); const isLand = land(lat, lon);
    const limb = 0.7 + 0.3 * (1 - nz) + (1 - light) * 0.15; let s = (isLand ? 0.95 : 0.34) * limb; if (R() < 0.05) s *= 0.75; s = Math.min(1, s);
    g.beginPath(); g.arc(cx + x, cy + y, (step / 2) * s, 0, 7); g.fill(); }
  g.strokeStyle = "#09090b"; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, r * 1.32, r * 0.32, -0.32, 0.15 * Math.PI, 0.95 * Math.PI, true); g.stroke();
  g.beginPath(); g.arc(cx + r * 1.15, cy - r * 0.62, 7, 0, 7); g.fill();
}
