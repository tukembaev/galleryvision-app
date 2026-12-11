// Мок-изображения: настоящие webp для пары некубистических работ, остальное — процедурная «кубистическая» живопись на canvas.
import { paint, aspectOf } from "./art.js";
import { imageUrl } from "../../../assets/js/catalog/index.js";
const cache = new Map();
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const PAL = {
  proto: ["#c98a6a", "#e0b08a", "#7a5a44", "#d9c0a0", "#5a6b7a", "#a85a3a", "#efd9bd"],
  early: ["#5f7a4a", "#c9a24a", "#8a6a3a", "#3a4a3a", "#d9c690", "#a8b07a", "#6f8a6a"],
  analytical: ["#6b5a44", "#a8946a", "#3a3a36", "#c9b48a", "#7a8078", "#e0d4b0", "#4f4a3c"],
  synthetic: ["#1d3a6b", "#d9a63a", "#2a2a2a", "#e8dcc0", "#a83a2a", "#5a7a5a", "#f2ede0"],
  late: ["#1e1e1e", "#4a4a4a", "#8a8a8a", "#cfcfcf", "#efe9dc", "#333333", "#bdb7aa"],
};
function hexA(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")"; }
export function cubistCanvas(p, side) {
  const a = aspectOf(p); const W = Math.round(a >= 1 ? side : side * a), H = Math.round(a >= 1 ? side / a : side);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); const R = rng(p.seed);
  const pal = PAL[p.per] || PAL.analytical; const pick = () => pal[Math.floor(R() * pal.length)];
  g.fillStyle = pal[3]; g.fillRect(0, 0, W, H);
  const cols = 6 + Math.floor(R() * 3), rows = Math.max(4, Math.round(cols / a)); const pts = [];
  for (let y = 0; y <= rows; y++) { pts[y] = []; for (let x = 0; x <= cols; x++) { const edge = x === 0 || y === 0 || x === cols || y === rows;
    pts[y][x] = [x / cols * W + (edge ? 0 : (R() - 0.5) * W / cols * 0.9), y / rows * H + (edge ? 0 : (R() - 0.5) * H / rows * 0.9)]; } }
  const cx = W * (0.4 + R() * 0.2), cy = H * (0.42 + R() * 0.16), md = Math.hypot(W, H) / 2;
  const tri = (A, B, C) => { const mx = (A[0] + B[0] + C[0]) / 3, my = (A[1] + B[1] + C[1]) / 3; const d = Math.hypot(mx - cx, my - cy) / md;
    const base = pick(); const k = (p.per === "analytical" || p.per === "late" ? 0.35 : 0.15) - d * 0.7 + (R() - 0.5) * 0.35;
    const gr = g.createLinearGradient(A[0], A[1], C[0], C[1]); gr.addColorStop(0, hexA(base, k + 0.18)); gr.addColorStop(1, hexA(base, k - 0.18));
    g.fillStyle = gr; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.closePath(); g.fill(); };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const q = [pts[y][x], pts[y][x + 1], pts[y + 1][x + 1], pts[y + 1][x]];
    if (R() < 0.5) { tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); } else { tri(q[0], q[1], q[3]); tri(q[1], q[2], q[3]); } }
  const G = new Set(p.g); const s = Math.min(W, H);
  if (p.per === "synthetic") for (let i = 0; i < 4; i++) { g.save(); g.translate(W * (0.2 + R() * 0.6), H * (0.2 + R() * 0.6)); g.rotate((R() - 0.5) * 0.6);
    const w = s * (0.22 + R() * 0.25), h = s * (0.15 + R() * 0.3); g.fillStyle = pick(); g.globalAlpha = 0.92; g.fillRect(-w / 2, -h / 2, w, h);
    if (i === 0) { g.fillStyle = "#efe6cf"; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = "rgba(40,30,20,.55)"; for (let l = 0; l < h / 5 - 1; l++) g.fillRect(-w / 2 + 4, -h / 2 + 4 + l * 5, w * (0.5 + R() * 0.4), 1.6); g.font = "700 " + Math.round(s * 0.06) + "px Georgia"; g.fillText("JOURNAL", -w / 2 + 4, -h / 2 + s * 0.07); }
    if (i === 1) { g.strokeStyle = "rgba(90,50,20,.45)"; for (let l = 0; l < 12; l++) { g.beginPath(); g.moveTo(-w / 2, -h / 2 + l * h / 12); g.bezierCurveTo(-w / 6, -h / 2 + l * h / 12 + 6, w / 6, -h / 2 + l * h / 12 - 6, w / 2, -h / 2 + l * h / 12); g.stroke(); } }
    g.restore(); }
  g.globalAlpha = 1; g.lineWidth = Math.max(1, s / 220);
  if (G.has("music")) { g.save(); g.translate(cx, cy); g.rotate((R() - 0.5) * 0.8); g.strokeStyle = "rgba(20,15,10,.7)"; g.fillStyle = "rgba(30,20,10,.75)";
    g.beginPath(); g.arc(0, 0, s * 0.07, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, s * 0.08, s * 0.16, s * 0.2, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, -s * 0.12, s * 0.12, s * 0.13, 0, 0, 7); g.stroke();
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * s * 0.012, -s * 0.42); g.lineTo(i * s * 0.012, s * 0.2); g.stroke(); } g.restore(); }
  else if (G.has("portrait")) { g.save(); g.translate(cx, cy - s * 0.08); g.strokeStyle = "rgba(25,18,12,.7)"; g.fillStyle = "rgba(255,240,220,.18)";
    g.beginPath(); g.moveTo(-s * 0.12, -s * 0.16); g.lineTo(s * 0.1, -s * 0.2); g.lineTo(s * 0.15, s * 0.05); g.lineTo(0, s * 0.2); g.lineTo(-s * 0.14, s * 0.06); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.07, -s * 0.03); g.lineTo(-s * 0.02, -s * 0.05); g.moveTo(s * 0.03, -s * 0.06); g.lineTo(s * 0.08, -s * 0.03); g.moveTo(0, -s * 0.02); g.lineTo(-s * 0.02, s * 0.07); g.lineTo(s * 0.02, s * 0.07); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.25, s * 0.5); g.lineTo(-s * 0.12, s * 0.22); g.lineTo(s * 0.14, s * 0.2); g.lineTo(s * 0.28, s * 0.5); g.stroke(); g.restore(); }
  else if (G.has("stilllife")) { g.strokeStyle = "rgba(25,18,12,.65)"; g.strokeRect(cx - s * 0.05, cy - s * 0.28, s * 0.08, s * 0.38); g.beginPath(); g.ellipse(cx + s * 0.16, cy + s * 0.08, s * 0.12, s * 0.05, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(cx - s * 0.35, cy + s * 0.18); g.lineTo(cx + s * 0.4, cy + s * 0.1); g.stroke(); }
  else if (G.has("city") || G.has("landscape")) { g.strokeStyle = "rgba(25,18,12,.55)"; for (let i = 0; i < 6; i++) { const x = W * (0.12 + R() * 0.7), y = H * (0.35 + R() * 0.4), w = s * (0.1 + R() * 0.1), h = s * (0.1 + R() * 0.15);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y - h * 0.2); g.lineTo(x + w, y + h); g.lineTo(x, y + h * 1.1); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.5, y - h * 0.5); g.lineTo(x + w, y - h * 0.2); g.stroke(); } }
  g.strokeStyle = "rgba(20,15,10,.28)"; for (let i = 0; i < 14; i++) { g.beginPath(); const x = R() * W, y = R() * H, l = s * (0.1 + R() * 0.3), an = R() * Math.PI; g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
  if (p.per === "analytical" && R() < 0.6) { g.fillStyle = "rgba(25,18,12,.6)"; g.font = "600 " + Math.round(s * 0.07) + "px Georgia"; g.fillText(["JOU", "VALSE", "BAL", "MA JOLIE"][Math.floor(R() * 4)], W * (0.1 + R() * 0.4), H * (0.75 + R() * 0.15)); }
  const v = g.createRadialGradient(W / 2, H / 2, s * 0.3, W / 2, H / 2, md * 1.05); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.28)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
export function picUrl(p, side = 360) {
  if (p.src) return p.src;
  const real = imageUrl(p.id); if (real) return real; // настоящее изображение, если есть (catalog/images.js)
  const key = p.id + ":" + side; if (cache.has(key)) return cache.get(key);
  const url = p.style === "cubism" ? cubistCanvas(p, side).toDataURL("image/jpeg", 0.86) : paint(p, side);
  cache.set(key, url); return url;
}
export { aspectOf };
