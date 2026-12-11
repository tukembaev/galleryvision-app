// Копия из heart-gallery-world/assets/art.js. Для карты добавлен paintCanvas(): тот же рисунок, но canvas без кэша dataURL.
// Мок-изображения картин: процедурная генерация на canvas (никаких реальных произведений).
import { cache, rng, PAL, shade, aspectOf, drawGlobe } from "../../../assets/js/core/art.js";
import { imageUrl } from "../../../assets/js/catalog/index.js";
export { aspectOf, drawGlobe };
// Сначала настоящее изображение assets/img/<id>.webp (карта catalog/images.js), иначе рисуем как раньше
export function paint(p, maxSide = 320) {
  const real = imageUrl(p.id); if (real) return real;
  const key = p.id + ":" + maxSide; if (cache.has(key)) return cache.get(key);
  const url = paintCanvas(p, maxSide).toDataURL("image/jpeg", 0.86); cache.set(key, url); return url;
}
export function paintCanvas(p, maxSide = 320) {
  const a = aspectOf(p); const W = Math.round(a >= 1 ? maxSide : maxSide * a), H = Math.round(a >= 1 ? maxSide / a : maxSide);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); const R = rng(p.seed);
  let pal = PAL[p.style] || PAL.realism; const G = new Set(p.genres);
  const dark = G.has("depressive") || G.has("night"); const bright = G.has("cheerful");
  const pick = () => pal[Math.floor(R() * pal.length)];
  // фон / небо
  const sky = g.createLinearGradient(0, 0, 0, H);
  if (G.has("night")) { sky.addColorStop(0, "#0b1430"); sky.addColorStop(1, "#24305a"); }
  else if (G.has("winter")) { sky.addColorStop(0, "#c9d6e2"); sky.addColorStop(1, "#eef2f5"); }
  else { sky.addColorStop(0, shade(pal[0], dark ? -0.3 : bright ? 0.45 : 0.15)); sky.addColorStop(1, shade(pal[5] || pal[1], dark ? -0.45 : 0.1)); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const horizon = H * (0.45 + R() * 0.2);
  if (G.has("abstract") && !G.has("landscape")) {
    for (let i = 0; i < 14; i++) { g.fillStyle = pick(); g.globalAlpha = 0.75 + R() * 0.25;
      const t = R(); const x = R() * W, y = R() * H, s = (0.08 + R() * 0.3) * Math.max(W, H);
      if (p.style === "abstractionism" && t < 0.5) g.fillRect(Math.round(x / 20) * 20, Math.round(y / 20) * 20, s * 0.7, s * 0.5);
      else if (t < 0.75) { g.beginPath(); g.arc(x, y, s / 2, 0, 7); g.fill(); }
      else { g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * (R() - 0.5)); g.lineTo(x + s * (R() - 0.5), y + s); g.fill(); } }
    g.globalAlpha = 1;
    if (p.style === "abstractionism") { g.strokeStyle = "#111"; g.lineWidth = Math.max(2, W / 60); for (let i = 0; i < 4; i++) { const x = R() * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); const y = R() * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
  } else {
    if (G.has("night")) { for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,240,200," + (0.4 + R() * 0.6) + ")"; g.beginPath(); g.arc(R() * W, R() * horizon, R() * 1.6 + 0.4, 0, 7); g.fill(); }
      g.fillStyle = "#f6e7a6"; g.beginPath(); g.arc(W * (0.65 + R() * 0.25), H * 0.18, Math.min(W, H) * 0.07, 0, 7); g.fill(); }
    else if (!G.has("winter")) { g.fillStyle = bright ? "rgba(255,230,150,.85)" : "rgba(255,255,255,.25)"; g.beginPath(); g.arc(W * R(), H * 0.2, Math.min(W, H) * 0.08, 0, 7); g.fill(); }
    // облака
    for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255," + (dark ? 0.05 : 0.18) + ")"; g.beginPath(); g.ellipse(R() * W, R() * horizon * 0.8, W * (0.1 + R() * 0.2), H * 0.03, 0, 0, 7); g.fill(); }
    // земля / вода
    if (G.has("marine")) { for (let i = 0; i < 9; i++) { const y = horizon + (H - horizon) * (i / 9);
        g.fillStyle = shade(G.has("night") ? "#1b2b4a" : pal[2] === undefined ? "#2c5a7a" : "#2c5a7a", -0.05 * i + (dark ? -0.3 : 0)); g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 6) g.lineTo(x, y + Math.sin(x / (14 + i * 3) + i * 1.7 + R()) * (4 + i * 1.5));
        g.lineTo(W, H); g.fill(); }
      if (R() < 0.7) { g.fillStyle = "#2a1d12"; const x = W * (0.2 + R() * 0.5), y = horizon + (H - horizon) * 0.3; g.fillRect(x, y - H * 0.18, 2, H * 0.18); g.beginPath(); g.moveTo(x - W * 0.08, y); g.lineTo(x + W * 0.08, y); g.lineTo(x + W * 0.05, y + 6); g.lineTo(x - W * 0.05, y + 6); g.fill(); g.fillStyle = "#e8dcc0"; g.beginPath(); g.moveTo(x + 2, y - H * 0.17); g.lineTo(x + W * 0.07, y - 4); g.lineTo(x + 2, y - 4); g.fill(); }
      if (p.style === "ukiyoe") { g.fillStyle = "#1f3b6b"; g.beginPath(); g.moveTo(W * 0.05, H); g.quadraticCurveTo(W * 0.2, H * 0.1, W * 0.55, H * 0.35); g.quadraticCurveTo(W * 0.35, H * 0.35, W * 0.4, H); g.fill(); g.fillStyle = "#f4efe2"; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(W * (0.2 + i * 0.022), H * (0.2 + Math.sin(i / 3) * 0.06), 4, 0, 7); g.fill(); } } }
    else { const ground = G.has("winter") ? ["#f2f4f6", "#d8dee4", "#c4ccd4"] : [pick(), pick(), pick()];
      for (let k = 0; k < 3; k++) { g.fillStyle = shade(ground[k], (dark ? -0.35 : 0) - k * 0.08); g.beginPath(); g.moveTo(0, H); const base = horizon + k * (H - horizon) * 0.3;
        for (let x = 0; x <= W; x += 8) g.lineTo(x, base + Math.sin(x / (40 + k * 30) + R() * 0.2 + k) * H * 0.05);
        g.lineTo(W, H); g.fill(); } }
    if (G.has("landscape") || G.has("winter")) for (let i = 0; i < 6; i++) { const x = R() * W, y = horizon + R() * (H - horizon) * 0.5, h = H * (0.08 + R() * 0.2);
      g.fillStyle = G.has("winter") ? "#3a3a3a" : shade(pal[1], -0.35); g.fillRect(x, y - h, 2, h); g.beginPath(); g.ellipse(x + 1, y - h, h * 0.25, h * 0.4, 0, 0, 7); g.fill(); }
    if (G.has("city")) for (let i = 0; i < 10; i++) { const w = W * (0.05 + R() * 0.08), h = H * (0.15 + R() * 0.35), x = R() * W;
      g.fillStyle = shade(pick(), dark ? -0.5 : -0.15); g.fillRect(x, horizon + H * 0.1 - h, w, h + H);
      g.fillStyle = G.has("night") ? "rgba(255,210,110,.9)" : "rgba(255,255,255,.35)"; for (let j = 0; j < 5; j++) g.fillRect(x + w * 0.2 + (j % 2) * w * 0.4, horizon + H * 0.1 - h + 6 + j * h * 0.17, w * 0.2, h * 0.07); }
    if (G.has("portrait") || G.has("religious") || G.has("myth")) { const n = G.has("portrait") && !G.has("history") ? 1 : 3;
      for (let i = 0; i < n; i++) { const cx = n === 1 ? W * 0.5 : W * (0.25 + i * 0.25), s = n === 1 ? Math.min(W, H) * 0.22 : Math.min(W, H) * 0.12, cy = n === 1 ? H * 0.38 : H * 0.55;
        g.fillStyle = shade(pick(), -0.35); g.beginPath(); g.moveTo(cx - s * 1.6, H); g.quadraticCurveTo(cx - s * 1.4, cy + s * 1.1, cx, cy + s * 0.9); g.quadraticCurveTo(cx + s * 1.4, cy + s * 1.1, cx + s * 1.6, H); g.fill();
        g.fillStyle = "#e3c4a2"; g.beginPath(); g.ellipse(cx, cy, s * 0.62, s * 0.8, 0, 0, 7); g.fill();
        g.fillStyle = shade(pal[0], -0.3); g.beginPath(); g.ellipse(cx, cy - s * 0.35, s * 0.7, s * 0.55, 0, Math.PI, 0); g.fill();
        if (G.has("religious") && i === Math.floor(n / 2)) { g.strokeStyle = "rgba(240,200,90,.9)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy - s * 0.2, s * 0.95, 0, 7); g.stroke(); } } }
    if (G.has("stilllife")) { g.fillStyle = shade(pal[1], -0.2); g.fillRect(0, H * 0.68, W, H); const cx = W * 0.5;
      g.fillStyle = shade(pick(), -0.1); g.beginPath(); g.ellipse(cx, H * 0.6, W * 0.11, H * 0.12, 0, 0, 7); g.fill(); g.fillRect(cx - W * 0.04, H * 0.4, W * 0.08, H * 0.2);
      for (let i = 0; i < 9; i++) { g.fillStyle = G.has("cheerful") ? ["#f2c12e", "#e8622c", "#f6d860"][i % 3] : pick(); g.beginPath(); g.arc(cx + (R() - 0.5) * W * 0.35, H * (0.22 + R() * 0.18), Math.min(W, H) * (0.04 + R() * 0.03), 0, 7); g.fill(); }
      for (let i = 0; i < 3; i++) { g.fillStyle = ["#b8322a", "#d99a2a", "#6a8a3a"][i]; g.beginPath(); g.arc(W * (0.2 + i * 0.28), H * 0.74, Math.min(W, H) * 0.05, 0, 7); g.fill(); } }
    if (G.has("animals")) { const cx = W * (0.35 + R() * 0.3), cy = H * 0.72, s = Math.min(W, H) * 0.14; g.fillStyle = shade(pick(), -0.45);
      g.beginPath(); g.ellipse(cx, cy, s * 1.3, s * 0.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * 1.3, cy - s * 0.6, s * 0.45, s * 0.3, -0.6, 0, 7); g.fill();
      for (let k = 0; k < 4; k++) g.fillRect(cx - s + k * s * 0.6, cy, s * 0.15, s * 0.9); }
  }
  // фактура стиля
  if (p.style === "impressionism" || p.style === "postimpressionism") { const n = Math.round(W * H / 55); for (let i = 0; i < n; i++) { const x = R() * W, y = R() * H; const d = g.getImageData(Math.min(W - 1, x | 0), Math.min(H - 1, y | 0), 1, 1).data;
      g.fillStyle = "rgba(" + Math.min(255, d[0] + (R() * 50 - 25)) + "," + Math.min(255, d[1] + (R() * 50 - 25)) + "," + Math.min(255, d[2] + (R() * 50 - 25)) + ",.85)";
      g.save(); g.translate(x, y); g.rotate(p.style === "postimpressionism" ? Math.sin(x / 30 + y / 40) * 2 : R()); g.fillRect(-3, -1, 6, 2.2); g.restore(); } }
  if (p.style === "cubism") { for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(" + (R() < 0.5 ? "255,255,255" : "0,0,0") + "," + (0.06 + R() * 0.12) + ")"; g.beginPath(); g.moveTo(R() * W, R() * H); g.lineTo(R() * W, R() * H); g.lineTo(R() * W, R() * H); g.fill(); } }
  if (p.style === "popart") { g.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 * 3; x < W; x += 6) { g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); } g.strokeStyle = "#111"; g.lineWidth = 3; g.strokeRect(2, 2, W - 4, H - 4); }
  if (p.style === "ukiyoe") { g.fillStyle = "rgba(233,223,198,.18)"; g.fillRect(0, 0, W, H); g.fillStyle = "#c23b22"; g.fillRect(W * 0.86, H * 0.05, W * 0.08, H * 0.16); }
  if (p.style === "baroque" || p.style === "renaissance" || p.style === "classicism") { const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0," + (p.style === "baroque" ? 0.75 : 0.4) + ")"); g.fillStyle = v; g.fillRect(0, 0, W, H); }
  if (dark && p.style !== "abstractionism") { g.fillStyle = "rgba(10,10,20,.22)"; g.fillRect(0, 0, W, H); }
  // зерно холста
  g.fillStyle = "rgba(255,255,255,.035)"; for (let i = 0; i < W * H / 40; i++) g.fillRect(R() * W, R() * H, 1, 1);
  return c;
}

// Глобус в технике полутона (дизеринг), рисуется точками
