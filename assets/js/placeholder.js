// Нейтральная заглушка вместо картины: мягкий градиент и название. Показывается, пока музейное изображение
// не загрузилось или если оно не загрузилось (офлайн). Процедурных «нарисованных» картин на платформе больше нет.
const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cache = new Map();
function wrap(title, max) {
  const words = String(title || "").split(/\s+/).filter(Boolean); const lines = []; let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur);
  if (lines.length > 4) { lines.length = 4; lines[3] = lines[3].replace(/.{1,2}$/, "") + "…"; }
  return lines;
}
/** SVG data-URL: W×H, необязательная подпись */
export function placeholder(title = "", W = 300, H = 380) {
  const key = title + "|" + W + "|" + H; if (cache.has(key)) return cache.get(key);
  const fs = Math.max(11, Math.round(Math.min(W, H) / 13));
  const lines = W >= 120 ? wrap(title, Math.max(8, Math.floor(W / (fs * 0.55)))) : [];
  const y0 = H / 2 - ((lines.length - 1) * fs * 1.25) / 2;
  const txt = lines.map((l, i) => '<text x="' + W / 2 + '" y="' + (y0 + i * fs * 1.25).toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" font-family="Georgia, serif" font-size="' + fs + '" fill="#6b5844" fill-opacity=".8">' + esc(l) + "</text>").join("");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '"><defs><radialGradient id="g" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#f6efe2"/><stop offset=".6" stop-color="#ece1cf"/><stop offset="1" stop-color="#dccbb1"/></radialGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#g)"/>' + txt + "</svg>";
  const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  cache.set(key, url); return url;
}
/** То же на canvas (для карты Explore, которая рисует миниатюры через drawImage) */
const ccache = new Map();
export function placeholderCanvas(title = "", W = 180, H = 230) {
  const key = title + "|" + W + "|" + H; if (ccache.has(key)) return ccache.get(key);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const gr = g.createRadialGradient(W / 2, H * 0.45, 4, W / 2, H * 0.45, Math.max(W, H) * 0.75);
  gr.addColorStop(0, "#f6efe2"); gr.addColorStop(0.6, "#ece1cf"); gr.addColorStop(1, "#dccbb1");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  ccache.set(key, c); return c;
}
