// Иллюстрации-заглушки для работ, защищённых авторским правом, и монограммы художников.
// Это не репродукции: только намёк на стиль, чтобы карточка выглядела цельно.
const cache = new Map();
function rng(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PAL = {
  cub: ["#8c7b5a", "#b59f74", "#5d4f38", "#d8c7a1", "#3f3a33", "#a7866a"],
  guern: ["#111", "#2b2b2b", "#555", "#8a8a8a", "#cfcfcf", "#f2f2f2"],
  fut: ["#c2412d", "#e9a23b", "#2d4a8a", "#f1e3c2", "#1b1b1b", "#7a2e8e"],
  fauve: ["#e0562b", "#2f6fd6", "#f2c12e", "#2fa36b", "#c3247a", "#f6e7c8"],
  sur: ["#e8c48b", "#c8893a", "#6b8fb3", "#2c3e57", "#f3e2bb", "#7a4a2b"],
  drip: ["#e9e2d0", "#1c1c1c", "#8a6f4a", "#d8d0bd", "#5c5c5c"],
  pop: ["#e23b4a", "#f7d23e", "#2a6bd6", "#ff8fb1", "#111", "#fff"],
};
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function grain(g, w, h, r, a = 0.05) { for (let i = 0; i < 2500; i++) { g.fillStyle = (r() > 0.5 ? "rgba(255,255,255," : "rgba(0,0,0,") + a + ")"; g.fillRect(r() * w, r() * h, 2, 2); } }
const draw = {
  cub(g, w, h, r, pal) {
    g.fillStyle = pal[3]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.beginPath(); const x = r() * w, y = r() * h, s = 60 + r() * 220;
      g.moveTo(x, y); for (let k = 0; k < 3 + (r() * 3 | 0); k++) g.lineTo(x + (r() - 0.5) * s, y + (r() - 0.5) * s); g.closePath();
      g.fillStyle = pal[(r() * pal.length) | 0]; g.globalAlpha = 0.55 + r() * 0.4; g.fill(); g.globalAlpha = 1; g.strokeStyle = "#2a241c"; g.lineWidth = 1.5; g.stroke(); }
  },
  guern(g, w, h, r, pal) { this.cub(g, w, h, r, pal); g.fillStyle = "#f2f2f2"; g.beginPath(); g.ellipse(w * 0.45, h * 0.18, 70, 34, 0, 0, 7); g.fill(); g.strokeStyle = "#111"; g.lineWidth = 6; g.stroke(); },
  fut(g, w, h, r, pal) {
    g.fillStyle = pal[3]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const a = -0.5 + r() * 1.0, len = 200 + r() * 600, x = r() * w, y = r() * h;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = pal[(r() * pal.length) | 0]; g.globalAlpha = 0.5 + r() * 0.45;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(len, -20 - r() * 40); g.lineTo(len * 0.9, 30 + r() * 30); g.closePath(); g.fill(); g.restore(); }
  },
  fauve(g, w, h, r, pal) {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, pal[1]); sky.addColorStop(0.55, pal[4]); sky.addColorStop(1, pal[0]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = pal[(r() * pal.length) | 0]; g.globalAlpha = 0.75; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.fillRect(0, 0, 18 + r() * 30, 7 + r() * 8); g.restore(); }
    g.globalAlpha = 1;
  },
  sur(g, w, h, r, pal) {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.7); sky.addColorStop(0, "#5f86ad"); sky.addColorStop(1, "#f1d9a6"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = "#c89452"; g.fillRect(0, h * 0.66, w, h); g.fillStyle = "#8a5a2b"; g.fillRect(0, h * 0.66, w, 6);
    g.fillStyle = "#6a4a2a"; g.beginPath(); g.moveTo(w * 0.62, h * 0.66); g.lineTo(w, h * 0.5); g.lineTo(w, h * 0.66); g.fill();
    for (let i = 0; i < 3; i++) { const x = w * (0.2 + i * 0.25), y = h * (0.55 + r() * 0.15); g.fillStyle = "#e9e1c9"; g.strokeStyle = "#6d5a3a"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - 60, y); g.bezierCurveTo(x - 50, y - 70, x + 60, y - 70, x + 60, y); g.bezierCurveTo(x + 60, y + 50, x + 20, y + 30, x + 10, y + 110); g.bezierCurveTo(x - 20, y + 40, x - 60, y + 40, x - 60, y); g.fill(); g.stroke();
      g.strokeStyle = "#333"; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 18, y - 4); g.stroke(); }
    g.fillStyle = "rgba(0,0,0,.2)"; g.beginPath(); g.ellipse(w * 0.3, h * 0.86, 160, 18, 0, 0, 7); g.fill();
  },
  pipe(g, w, h) { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, w, h); g.fillStyle = "#5a3418"; g.beginPath(); g.ellipse(w * 0.62, h * 0.42, 70, 95, 0, 0, 7); g.fill();
    g.fillRect(w * 0.18, h * 0.42, w * 0.44, 30); g.fillStyle = "#111"; g.fillRect(w * 0.12, h * 0.42, w * 0.1, 30);
    g.fillStyle = "#2a1a10"; g.font = "italic 56px Georgia, serif"; g.textAlign = "center"; g.fillText("Ceci n'est pas une pipe.", w / 2, h * 0.78); },
  mag(g, w, h) { const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#7f9fbf"); sky.addColorStop(1, "#c9d7e2"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = "#5f6f78"; g.fillRect(0, h * 0.72, w, h); g.fillStyle = "#1f2226"; g.beginPath(); g.moveTo(w * 0.22, h); g.lineTo(w * 0.28, h * 0.45); g.lineTo(w * 0.72, h * 0.45); g.lineTo(w * 0.78, h); g.fill();
    g.fillStyle = "#e7c9ad"; g.beginPath(); g.ellipse(w / 2, h * 0.33, 92, 118, 0, 0, 7); g.fill(); g.fillStyle = "#151515"; g.fillRect(w / 2 - 120, h * 0.18, 240, 14); g.fillRect(w / 2 - 80, h * 0.08, 160, 110);
    g.fillStyle = "#3f9a3a"; g.beginPath(); g.arc(w / 2, h * 0.34, 72, 0, 7); g.fill(); g.fillStyle = "#2e6b2a"; g.beginPath(); g.ellipse(w / 2 + 20, h * 0.25, 24, 10, -0.5, 0, 7); g.fill(); },
  drip(g, w, h, r, pal) { g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.strokeStyle = pal[1 + ((r() * 4) | 0)]; g.lineWidth = 0.8 + r() * 4; g.globalAlpha = 0.75; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 260; y += (r() - 0.5) * 260; g.quadraticCurveTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 120, x, y); } g.stroke(); }
    g.globalAlpha = 1; },
  pop(g, w, h, r, pal) { const n = 4, cw = w / n, ch = h / 5; for (let i = 0; i < n * 5; i++) { const x = (i % n) * cw, y = ((i / n) | 0) * ch;
      g.fillStyle = pal[i % 4]; g.fillRect(x, y, cw, ch); g.fillStyle = "#f3d1b5"; g.beginPath(); g.ellipse(x + cw / 2, y + ch / 2, cw * 0.26, ch * 0.34, 0, 0, 7); g.fill();
      g.fillStyle = "#f7d23e"; g.beginPath(); g.ellipse(x + cw / 2, y + ch * 0.26, cw * 0.32, ch * 0.2, 0, Math.PI, 0); g.fill(); g.fillStyle = "#e23b4a"; g.fillRect(x + cw * 0.42, y + ch * 0.64, cw * 0.16, 5); } },
  soup(g, w, h) { g.fillStyle = "#f6f3ec"; g.fillRect(0, 0, w, h); const cw = w * 0.56, ch = h * 0.7, x = (w - cw) / 2, y = (h - ch) / 2;
    g.fillStyle = "#d32a2f"; g.fillRect(x, y, cw, ch * 0.45); g.fillStyle = "#fbfbfb"; g.fillRect(x, y + ch * 0.45, cw, ch * 0.55); g.strokeStyle = "#999"; g.lineWidth = 3; g.strokeRect(x, y, cw, ch);
    g.fillStyle = "#f2d36b"; g.beginPath(); g.arc(w / 2, y + ch * 0.58, 34, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "italic 700 40px Georgia, serif"; g.textAlign = "center"; g.fillText("Soup", w / 2, y + ch * 0.25);
    g.fillStyle = "#d32a2f"; g.font = "800 30px Montserrat, sans-serif"; g.fillText("TOMATO", w / 2, y + ch * 0.8); g.fillStyle = "#c9c9c9"; g.beginPath(); g.ellipse(w / 2, y, cw / 2, 18, 0, 0, 7); g.fill(); },
  splash(g, w, h, r) { g.fillStyle = "#7ec6e6"; g.fillRect(0, 0, w, h * 0.42); g.fillStyle = "#e6c79a"; g.fillRect(0, h * 0.42, w, h * 0.08); g.fillStyle = "#4aa3d6"; g.fillRect(0, h * 0.5, w, h);
    g.fillStyle = "#f1e7d8"; g.fillRect(w * 0.12, h * 0.2, w * 0.4, h * 0.22); g.fillStyle = "#9a7a5a"; g.fillRect(w * 0.18, h * 0.26, w * 0.12, h * 0.1);
    g.fillStyle = "#f5f2c0"; g.fillRect(w * 0.6, h * 0.48, w * 0.3, 12); g.fillStyle = "#fff";
    for (let i = 0; i < 160; i++) { const a = -Math.PI * r(), d = r() * 140; g.globalAlpha = 0.8; g.fillRect(w * 0.62 + Math.cos(a) * d, h * 0.55 + Math.sin(a) * d * 1.4, 3 + r() * 6, 3 + r() * 6); } g.globalAlpha = 1; },
  dots(g, w, h, r, pal) { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3b9a0"; for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? 6 : 0; x < w; x += 12) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
    g.fillStyle = "#2a6bd6"; g.beginPath(); g.moveTo(0, h * 0.55); for (let x = 0; x <= w; x += 60) g.quadraticCurveTo(x + 30, h * (0.45 + r() * 0.15), x + 60, h * 0.55); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.strokeStyle = "#111"; g.lineWidth = 8; g.stroke(); g.fillStyle = "#f7d23e"; g.beginPath(); g.moveTo(w * 0.15, h * 0.12); g.lineTo(w * 0.85, h * 0.12); g.lineTo(w * 0.8, h * 0.3); g.lineTo(w * 0.2, h * 0.3); g.fill(); g.stroke();
    g.fillStyle = "#111"; g.font = "800 46px Montserrat, sans-serif"; g.textAlign = "center"; g.fillText(pal === PAL.pop ? "POP!" : "WHAAM!", w / 2, h * 0.24); },
};
// Стиль-заглушка картины: "gen:<style>:<id>"
export function genArt(spec) {
  if (cache.has(spec)) return cache.get(spec);
  const [, style, id] = spec.split(":");
  const land = ["fut", "guern", "sur", "drip", "splash", "dots", "fauve"].includes(style);
  const [c, g] = canvas(land ? 900 : 720, land ? 640 : 900); const r = rng(id + style);
  (draw[style] || draw.cub).call(draw, g, c.width, c.height, r, PAL[style] || PAL.cub);
  grain(g, c.width, c.height, r);
  const url = c.toDataURL("image/webp", 0.86); cache.set(spec, url); return url;
}
// Монограмма художника вместо портрета: "gen:mono:<key>"
export function monogram(spec, name, color = "#5a3d26") {
  if (cache.has(spec)) return cache.get(spec);
  const [c, g] = canvas(600, 760); const r = rng(spec);
  const bg = g.createLinearGradient(0, 0, 0, 760); bg.addColorStop(0, "#f3e9d8"); bg.addColorStop(1, "#e4d5bc"); g.fillStyle = bg; g.fillRect(0, 0, 600, 760);
  grain(g, 600, 760, r, 0.04);
  g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(40, 40, 520, 680); g.lineWidth = 1; g.strokeRect(54, 54, 492, 652);
  const ini = name.replace(/^ок\. /, "").split(" ").filter((w) => /^[А-ЯЁA-Z]/.test(w)).map((w) => w[0]).slice(0, 2).join("");
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "italic 400 300px 'Instrument Serif', Georgia, serif"; g.fillText(ini, 300, 360);
  g.font = "700 22px Montserrat, sans-serif"; g.fillText(name.toUpperCase(), 300, 600, 460);
  const url = c.toDataURL("image/webp", 0.86); cache.set(spec, url); return url;
}
