// Иллюстрации-заглушки в коде (никаких скачанных картин). Часть стилей берётся из gen.js магазина.
import { genArt, monogram } from "../../../assets/js/core/gen.js";
import { imageUrl } from "../../../assets/js/catalog/index.js";
const cache = new Map();
function rng(seed) { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const W = 520, H = 650;
const lin = (g, a, b, y1 = H) => { const l = g.createLinearGradient(0, 0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
function grain(g, r, n = 1400) { for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)"; g.fillRect(r() * W, r() * H, 2, 2); } }
const S = {
  wave(g, r) {
    g.fillStyle = lin(g, "#f2e7c9", "#dcc99c"); g.fillRect(0, 0, W, H);
    g.fillStyle = "#5b7ea9"; g.beginPath(); g.moveTo(W * .5, H * .66); g.lineTo(W * .63, H * .5); g.lineTo(W * .76, H * .66); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(W * .595, H * .54); g.lineTo(W * .63, H * .5); g.lineTo(W * .665, H * .54); g.lineTo(W * .63, H * .56); g.fill();
    g.fillStyle = "#24467a"; g.fillRect(0, H * .66, W, H);
    for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 2; g.beginPath(); const y = H * .69 + i * H * .024; g.moveTo(0, y); for (let x = 0; x <= W; x += 40) g.quadraticCurveTo(x + 20, y - 8, x + 40, y); g.stroke(); }
    g.fillStyle = "#1b3a6b"; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * .55); g.bezierCurveTo(W * .05, H * .3, W * .25, H * .1, W * .5, H * .14); g.bezierCurveTo(W * .64, H * .17, W * .72, H * .32, W * .6, H * .42); g.bezierCurveTo(W * .56, H * .3, W * .42, H * .26, W * .36, H * .38); g.bezierCurveTo(W * .3, H * .52, W * .4, H * .72, W * .55, H * .82); g.lineTo(W * .62, H); g.fill();
    g.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { const t = r(); g.beginPath(); g.arc(W * (.3 + t * .36), H * (.13 + Math.sin(t * 3) * .1 + r() * .08), 1.5 + r() * 4.5, 0, 7); g.fill(); }
    g.fillStyle = "#8a6a3a"; [[.14, .74], [.32, .8]].forEach(([x, y]) => { g.beginPath(); g.moveTo(W * x, H * y); g.lineTo(W * (x + .14), H * y); g.lineTo(W * (x + .11), H * (y + .02)); g.lineTo(W * (x + .02), H * (y + .02)); g.fill(); });
  },
  night(g, r) {
    g.fillStyle = lin(g, "#0f1f4a", "#2c4a86", H * .8); g.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) { const cx = W * (.2 + r() * .6), cy = H * (.12 + r() * .35); for (let a = 0; a < 5.5; a += .12) { const rad = 6 + a * 11; g.strokeStyle = k % 2 ? "rgba(246,223,120,.55)" : "rgba(130,190,235,.5)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, rad, a, a + .2); g.stroke(); } }
    g.fillStyle = "#f6df78"; [[.78, .14, 22], [.2, .2, 12], [.5, .3, 10]].forEach(([x, y, s]) => { g.beginPath(); g.arc(W * x, H * y, s, 0, 7); g.fill(); g.strokeStyle = "rgba(246,223,120,.4)"; g.lineWidth = 6; g.stroke(); });
    g.fillStyle = "#182a3a"; g.beginPath(); g.moveTo(0, H * .78); g.bezierCurveTo(W * .3, H * .7, W * .6, H * .84, W, H * .75); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = "#0c1d12"; g.beginPath(); g.moveTo(W * .16, H); g.bezierCurveTo(W * .05, H * .6, W * .24, H * .35, W * .17, H * .12); g.bezierCurveTo(W * .3, H * .35, W * .3, H * .6, W * .24, H); g.fill();
    g.fillStyle = "#f2c94c"; for (let i = 0; i < 9; i++) g.fillRect(W * (.4 + r() * .5), H * (.78 + r() * .06), 8, 8);
  },
  impress(g, r) {
    g.fillStyle = lin(g, "#b9c9d8", "#e7c6a6", H * .5); g.fillRect(0, 0, W, H * .5); g.fillStyle = lin(g, "#5d7f9b", "#33506d"); g.fillRect(0, H * .5, W, H);
    for (let i = 0; i < 900; i++) { const y = r() * H, up = y < H * .5; g.fillStyle = up ? (r() > .5 ? "#d9a98a" : "#9fb4c6") : (r() > .5 ? "#7da0b8" : "#3d5a76"); g.globalAlpha = .6; g.save(); g.translate(r() * W, y); g.rotate(up ? 0 : .1); g.fillRect(0, 0, 14 + r() * 24, 4 + r() * 3); g.restore(); }
    g.globalAlpha = 1; g.fillStyle = "#e5572b"; g.beginPath(); g.arc(W * .62, H * .42, 28, 0, 7); g.fill();
    for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(229,87,43,.5)"; g.fillRect(W * .62 - 14 + (r() - .5) * 20, H * .5 + i * 14, 24 - i, 5); }
    g.fillStyle = "#26384b"; g.beginPath(); g.moveTo(W * .15, H * .7); g.lineTo(W * .36, H * .7); g.lineTo(W * .3, H * .74); g.lineTo(W * .19, H * .74); g.fill();
  },
  baroque(g, r) {
    g.fillStyle = "#120d0a"; g.fillRect(0, 0, W, H);
    const l = g.createRadialGradient(W * .4, H * .38, 10, W * .4, H * .4, W * .7); l.addColorStop(0, "rgba(232,190,120,.75)"); l.addColorStop(.5, "rgba(120,70,30,.45)"); l.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = l; g.fillRect(0, 0, W, H);
    [[.3, .5, .1], [.5, .52, .12], [.7, .55, .09], [.4, .62, .08]].forEach(([x, y, s], i) => { g.fillStyle = ["#7a2e22", "#c9a35a", "#3c3a2a", "#a86a3c"][i]; g.beginPath(); g.ellipse(W * x, H * (y + .2), W * s * 1.1, H * .2, 0, 0, 7); g.fill(); g.fillStyle = "#e1b78d"; g.beginPath(); g.arc(W * x, H * (y - .02), W * s * .45, 0, 7); g.fill(); });
    g.fillStyle = "rgba(255,230,170,.18)"; g.beginPath(); g.moveTo(W * .9, 0); g.lineTo(W * .6, H); g.lineTo(W * .3, H); g.lineTo(W * .78, 0); g.fill(); grain(g, r);
  },
  renaissance(g, r) {
    g.fillStyle = lin(g, "#9fb9c4", "#e8dcb8", H * .55); g.fillRect(0, 0, W, H);
    g.fillStyle = "#6d8a64"; g.beginPath(); g.moveTo(0, H * .52); g.bezierCurveTo(W * .25, H * .4, W * .5, H * .58, W, H * .46); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H * .6); g.bezierCurveTo(W * .3, H * .55, W * .6, H * .7, W, H * .58); g.stroke();
    g.fillStyle = "#4a3320"; g.beginPath(); g.moveTo(W * .28, H); g.lineTo(W * .36, H * .5); g.lineTo(W * .64, H * .5); g.lineTo(W * .72, H); g.fill();
    g.fillStyle = "#e7c8a0"; g.beginPath(); g.ellipse(W * .5, H * .36, W * .1, H * .09, 0, 0, 7); g.fill();
    g.fillStyle = "#2b1d12"; g.beginPath(); g.moveTo(W * .39, H * .33); g.bezierCurveTo(W * .4, H * .2, W * .6, H * .2, W * .61, H * .33); g.bezierCurveTo(W * .58, H * .3, W * .42, H * .3, W * .39, H * .33); g.fill();
    g.strokeStyle = "#8a6a3a"; g.lineWidth = 12; g.strokeRect(6, 6, W - 12, H - 12); grain(g, r);
  },
  portrait(g, r) {
    g.fillStyle = lin(g, "#1d1b19", "#3a332b"); g.fillRect(0, 0, W, H);
    g.fillStyle = "#2f4f7a"; g.beginPath(); g.moveTo(W * .12, H); g.bezierCurveTo(W * .15, H * .68, W * .35, H * .66, W * .5, H * .66); g.bezierCurveTo(W * .65, H * .66, W * .85, H * .68, W * .88, H); g.fill();
    g.fillStyle = "#e9c9a4"; g.beginPath(); g.ellipse(W * .5, H * .42, W * .16, H * .17, 0, 0, 7); g.fill();
    g.fillStyle = "#e0a63a"; g.beginPath(); g.moveTo(W * .3, H * .36); g.bezierCurveTo(W * .3, H * .15, W * .72, H * .15, W * .7, H * .38); g.bezierCurveTo(W * .6, H * .28, W * .4, H * .28, W * .3, H * .36); g.fill();
    g.fillStyle = "#f6f1e8"; g.beginPath(); g.arc(W * .38, H * .52, 7, 0, 7); g.fill(); g.fillStyle = "#2a1c12"; [[.44, .41], [.56, .41]].forEach(([x, y]) => { g.beginPath(); g.ellipse(W * x, H * y, 6, 4, 0, 0, 7); g.fill(); }); grain(g, r);
  },
  scream(g, r) {
    for (let i = 0; i < 14; i++) { g.fillStyle = ["#e5572b", "#f0a24a", "#b9341f", "#f3c97a"][i % 4]; g.beginPath(); g.moveTo(0, i * H * .045); for (let x = 0; x <= W; x += 40) g.quadraticCurveTo(x + 20, i * H * .045 + 26 * Math.sin(x / 60 + i), x + 40, i * H * .045 + 6); g.lineTo(W, H * .6); g.lineTo(0, H * .6); g.fill(); }
    g.fillStyle = "#1e3a5a"; g.beginPath(); g.moveTo(0, H * .5); g.bezierCurveTo(W * .3, H * .46, W * .6, H * .6, W, H * .5); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = "#5a4a3a"; g.beginPath(); g.moveTo(0, H * .9); g.lineTo(W * .8, H * .6); g.lineTo(W * .8, H * .66); g.lineTo(0, H); g.fill();
    g.fillStyle = "#e8d3a2"; g.beginPath(); g.ellipse(W * .62, H * .66, 22, 44, .1, 0, 7); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.ellipse(W * .62, H * .66, 6, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#1b1b24"; g.beginPath(); g.moveTo(W * .56, H * .7); g.lineTo(W * .68, H * .7); g.lineTo(W * .74, H * .96); g.lineTo(W * .5, H * .96); g.fill();
  },
  flowers(g, r) {
    g.fillStyle = lin(g, "#cfc08a", "#a8a070"); g.fillRect(0, 0, W, H); g.fillStyle = "#6c5a2c"; g.beginPath(); g.moveTo(W * .3, H); g.lineTo(W * .34, H * .66); g.lineTo(W * .66, H * .66); g.lineTo(W * .7, H); g.fill();
    for (let i = 0; i < 12; i++) { const x = W * (.22 + r() * .56), y = H * (.18 + r() * .42); g.strokeStyle = "#5c7a2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(W * .5 + (r() - .5) * 60, H * .68); g.stroke();
      for (let p = 0; p < 14; p++) { g.fillStyle = r() > .4 ? "#f1c232" : "#e0a21b"; g.beginPath(); g.ellipse(x + Math.cos(p / 14 * 6.28) * 24, y + Math.sin(p / 14 * 6.28) * 24, 11, 5, p / 14 * 6.28, 0, 7); g.fill(); } g.fillStyle = "#5b3b14"; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); }
  },
  kiss(g, r) {
    g.fillStyle = lin(g, "#d9b24c", "#8a6a1f"); g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(255,240,170," + (.1 + r() * .25) + ")"; g.beginPath(); g.arc(r() * W, r() * H * .6, 2 + r() * 5, 0, 7); g.fill(); }
    g.fillStyle = "#2b2418"; g.beginPath(); g.moveTo(W * .26, H); g.bezierCurveTo(W * .2, H * .6, W * .36, H * .34, W * .52, H * .34); g.bezierCurveTo(W * .7, H * .36, W * .76, H * .6, W * .72, H); g.fill();
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 3 ? "#e8c75a" : "#222"; g.fillRect(W * (.3 + (i % 6) * .06), H * (.5 + ((i / 6) | 0) * .1), W * .045, H * .06); }
    g.fillStyle = "#f0c9a4"; g.beginPath(); g.ellipse(W * .5, H * .3, W * .08, H * .07, .3, 0, 7); g.fill(); g.fillStyle = "#6a4a1a"; g.beginPath(); g.ellipse(W * .46, H * .25, W * .1, H * .05, 0, 0, 7); g.fill();
  },
  blacksquare(g) { g.fillStyle = "#e9e3d2"; g.fillRect(0, 0, W, H); g.fillStyle = "#0c0c0c"; g.fillRect(W * .16, H * .2, W * .68, W * .68); },
};
const GENS = { sur: "sur", cub: "cub", soup: "soup", fut: "fut" };
// paint(p) — адрес картинки для картины из data.js (p.img — реальное маленькое изображение, иначе рисуем в коде)
export function paint(p) {
  if (p.img) return p.img;
  const real = imageUrl(p.id); if (real) return real; // настоящее изображение, если есть (catalog/images.js)
  const sk = p.was || p.id; // сид — прежний id: процедурная картинка не меняется
  const key = p.art + ":" + p.id; if (cache.has(key)) return cache.get(key);
  let url;
  if (p.art.startsWith("gen:")) url = genArt("gen:" + GENS[p.art.slice(4)] + ":" + sk);
  else { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); const r = rng(sk); (S[p.art] || S.portrait)(g, r); url = c.toDataURL("image/webp", 0.8); }
  cache.set(key, url); return url;
}
export function avatarImg(name, color) { return monogram("ava:" + name, name, color); }
