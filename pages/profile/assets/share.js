// Heart Gallery · Профиль — «Поделиться музеем»: ссылка только для чтения, карточка-превью на canvas, Web Share API, копирование ссылки, PNG.
// Картины берутся через imageUrl → wsrv.nl (отдаёт Access-Control-Allow-Origin), поэтому canvas не «загрязняется» и toBlob работает.
// В ссылку и на карточку попадают только общедоступные карточки (и лайкнутые работы, которых нет в коллекции) — приватные никогда.
import { imageUrl, IMG_W } from "../../../assets/js/catalog/index.js";
import { RARITY } from "../../../assets/js/cards.js";
import { icon } from "./achievements.js";

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const short = (id) => String(id).replace(/^met-/, ""), full = (s) => (/^\d+$/.test(s) ? "met-" + s : s);

/* ---------- ссылка ---------- */
export function buildLink(m) {
  const base = location.href.split(/[?#]/)[0];
  const q = new URLSearchParams({ tab: "museum", v: "1", u: m.name, lv: String(m.level), n: String(m.n), pb: String(m.pub), rr: String(m.rare), lk: String(m.likes) });
  if (m.pins.length) q.set("pin", m.pins.map((c) => short(c.id)).join("."));
  if (m.rest.length) q.set("pub", m.rest.slice(0, 24).map((c) => short(c.id)).join("."));
  return base + "?" + q.toString();
}
/** Параметры ?tab=museum&v=1&… → { name, level, n, pub, rare, likes, pin:[id], rest:[id] } либо null (обычный режим) */
export function parseShare(search) {
  const p = new URLSearchParams(search); if (p.get("v") !== "1" || (p.get("tab") || "") !== "museum") return null;
  const int = (k) => Math.max(0, Math.min(99999, parseInt(p.get(k) || "0", 10) || 0));
  const ids = (k) => (p.get(k) || "").split(".").map(full).filter((x) => /^[\w-]{1,40}$/.test(x));
  return { name: (p.get("u") || "").replace(/[<>]/g, "").trim().slice(0, 40) || "Коллекционер", level: int("lv") || 1, n: int("n"), pub: int("pb"), rare: int("rr"), likes: int("lk"), pin: ids("pin").slice(0, 5), rest: ids("pub").slice(0, 24) };
}

/* ---------- карточка-превью (canvas 1200×630) ---------- */
const FR = { common: ["#8a6238", "#4d331c"], uncommon: ["#4aa57a", "#1f5a40"], rare: ["#5b8fe0", "#23498f"], epic: ["#b066e6", "#52207f"], iconic: ["#e11d48", "#7f1239"], sublime: ["#d5dbe6", "#5c6b80"], legendary: ["#f3d27a", "#a8791a"], divine: ["#fffdf5", "#d9d3c4"] };
const W = 1200, H = 630, FLOOR = 84;
function loadImg(url) {
  return new Promise((res) => { if (!url) return res(null); const im = new Image(); im.crossOrigin = "anonymous"; im.decoding = "async"; const t = setTimeout(() => res(null), 9000); im.onload = () => { clearTimeout(t); res(im); }; im.onerror = () => { clearTimeout(t); res(null); }; im.src = url; });
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fit(g, text, maxW) { if (g.measureText(text).width <= maxW) return text; let t = text; while (t.length > 1 && g.measureText(t + "…").width > maxW) t = t.slice(0, -1); return t + "…"; }
const POS = { 1: [0], 2: [1, 0], 3: [1, 0, 2], 4: [3, 1, 0, 2], 5: [3, 1, 0, 2, 4] };
const HS = [270, 215, 215, 165, 165];

export async function drawCard(canvas, m) {
  const g = canvas.getContext("2d"); canvas.width = W; canvas.height = H;
  try { await Promise.all([document.fonts.load('italic 400 80px "Instrument Serif"'), document.fonts.load('500 14px "Geist Mono"'), document.fonts.load('600 40px Geist'), document.fonts.load('400 14px Geist')]); } catch (e) {}
  const imgs = await Promise.all(m.pins.map((c) => loadImg(imageUrl(c.id, IMG_W.thumb))));
  // стена, свет, пол
  let bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#efeadf"); bg.addColorStop(1, "#ddd5c4"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  let gl = g.createRadialGradient(W * 0.68, -40, 10, W * 0.68, -40, 620); gl.addColorStop(0, "rgba(255,250,232,.95)"); gl.addColorStop(1, "rgba(255,250,232,0)"); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  const fy = H - FLOOR;
  g.fillStyle = "#cfc6b3"; g.fillRect(0, fy - 12, W, 12); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, fy - 12, W, 1);
  let fl = g.createLinearGradient(0, fy, 0, H); fl.addColorStop(0, "#8c7655"); fl.addColorStop(1, "#5c4a31"); g.fillStyle = fl; g.fillRect(0, fy, W, FLOOR);
  g.fillStyle = "rgba(0,0,0,.07)"; for (let x = 0; x < W; x += 96) g.fillRect(x, fy, 1, FLOOR);
  // левая колонка
  g.textBaseline = "alphabetic"; g.fillStyle = "#18181b";
  g.font = '500 13px "Geist Mono", ui-monospace, monospace'; try { g.letterSpacing = "3px"; } catch (e) {}
  g.fillText("HEART GALLERY", 64, 84); g.fillStyle = "#8a8578"; g.fillText("ЛИЧНЫЙ МУЗЕЙ", 64, 150); try { g.letterSpacing = "0px"; } catch (e) {}
  let size = 96; g.fillStyle = "#18181b"; do { g.font = 'italic 400 ' + size + 'px "Instrument Serif", Georgia, serif'; size -= 4; } while (g.measureText(m.name).width > 360 && size > 36);
  g.fillText(fit(g, m.name, 360), 62, 150 + 22 + size + 30);
  g.font = '400 18px Geist, system-ui, sans-serif'; g.fillStyle = "#57534e"; g.fillText("Уровень " + m.level + " · коллекционер", 64, 150 + 22 + size + 64);
  const stats = [[m.n, "карточек"], [m.rare, "редких"], [m.likes, "лайков"]];
  stats.forEach(([v, l], i) => { const x = 64 + i * 128; g.fillStyle = "#18181b"; g.font = '600 40px Geist, system-ui, sans-serif'; g.fillText(String(v), x, 438); g.fillStyle = "#8a8578"; g.font = '500 11px "Geist Mono", ui-monospace, monospace'; g.fillText(l.toUpperCase(), x, 462); if (i) { g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(x - 18, 408, 1, 62); } });
  g.fillStyle = "#18181b"; rr(g, 64, 492, 238, 34, 17); g.fill(); g.fillStyle = "#fafafa"; g.font = '500 13px Geist, system-ui, sans-serif'; g.fillText("Загляните в мой музей", 84, 514);
  // правая часть: развеска закреплённых работ
  const n = m.pins.length, x0 = 470, aw = W - 50 - x0;
  if (!n) { g.fillStyle = "#8a8578"; g.font = 'italic 400 30px "Instrument Serif", Georgia, serif'; g.textAlign = "center"; g.fillText("Здесь появятся общедоступные работы", x0 + aw / 2, 290); g.textAlign = "left"; return; }
  const asp = imgs.map((im) => (im ? Math.max(0.55, Math.min(1.6, im.width / im.height)) : 0.8));
  const order = POS[n]; const PAD = 22, GAP = 20; let k = 1, items = [];
  for (let it = 0; it < 8; it++) {
    items = order.map((i) => { const h = HS[i] * k, w = Math.min(h * asp[i], 340 * k); return { i, h, w, ow: w + PAD * 2, oh: h + PAD * 2 }; });
    const total = items.reduce((a, b) => a + b.ow, 0) + GAP * (items.length - 1); if (total <= aw) break; k *= 0.92;
  }
  const total = items.reduce((a, b) => a + b.ow, 0) + GAP * (items.length - 1); let x = x0 + (aw - total) / 2; const cy = 262;
  const cones = items.map((it) => { const cx = (x += 0) + it.ow / 2; x += it.ow + GAP; return cx; });
  x = x0 + (aw - total) / 2;
  items.forEach((it, j) => { const cx = cones[j]; const cg = g.createLinearGradient(0, 28, 0, fy - 12); cg.addColorStop(0, "rgba(255,246,214,.55)"); cg.addColorStop(1, "rgba(255,246,214,0)"); g.fillStyle = cg; g.beginPath(); g.moveTo(cx - 7, 34); g.lineTo(cx + 7, 34); g.lineTo(cx + it.ow * 0.8, fy - 12); g.lineTo(cx - it.ow * 0.8, fy - 12); g.closePath(); g.fill(); g.fillStyle = "#27272a"; rr(g, cx - 15, 22, 30, 11, 5); g.fill(); });
  items.forEach((it, j) => {
    const c = m.pins[it.i], im = imgs[it.i], [c1, c2] = FR[c.rarity] || FR.common; const left = x, top = cy - it.oh / 2; x += it.ow + GAP;
    g.save(); g.shadowColor = c.rarity === "legendary" ? "rgba(245,197,66,.65)" : "rgba(40,30,15,.45)"; g.shadowBlur = c.rarity === "legendary" ? 34 : 22; g.shadowOffsetY = c.rarity === "legendary" ? 4 : 12;
    const fg = g.createLinearGradient(left, top, left + it.ow, top + it.oh); fg.addColorStop(0, c1); fg.addColorStop(0.55, c2); fg.addColorStop(1, c1); g.fillStyle = fg; g.fillRect(left, top, it.ow, it.oh); g.restore();
    g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 1; g.strokeRect(left + 0.5, top + 0.5, it.ow - 1, it.oh - 1); g.strokeStyle = "rgba(255,255,255,.3)"; g.strokeRect(left + 1.5, top + 1.5, it.ow - 3, it.oh - 3);
    const fw = 11, mx = left + fw, my = top + fw, mw = it.ow - fw * 2, mh = it.oh - fw * 2; g.fillStyle = "#f6f2ea"; g.fillRect(mx, my, mw, mh); g.strokeStyle = "rgba(0,0,0,.25)"; g.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
    const ix = mx + 9, iy = my + 9, iw = mw - 18, ih = mh - 18; g.fillStyle = "#e5dfd2"; g.fillRect(ix, iy, iw, ih);
    if (im) { const s = Math.min(iw / im.width, ih / im.height), dw = im.width * s, dh = im.height * s; g.drawImage(im, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh); }
    g.fillStyle = "#3f3a30"; g.font = '500 12px Geist, system-ui, sans-serif'; g.textAlign = "center"; const pw = Math.min(it.ow, 190); g.fillText(fit(g, c.title, pw - 8), left + it.ow / 2, top + it.oh + 24); g.fillStyle = "#8a8578"; g.font = '400 10px "Geist Mono", ui-monospace, monospace'; g.fillText(fit(g, (RARITY[c.rarity].label || "").toUpperCase(), pw), left + it.ow / 2, top + it.oh + 40); g.textAlign = "left";
  });
}
const blobOf = (cv) => new Promise((res) => { try { cv.toBlob((b) => res(b), "image/png"); } catch (e) { res(null); } });

/* ---------- модалка ---------- */
let root = null, api = null;
function ensure() {
  if (root) return;
  root = document.createElement("div"); root.className = "shm"; root.id = "shm"; root.hidden = true;
  root.innerHTML = `<div class="shm-scrim" data-sh="close"></div><div class="shm-sheet" role="dialog" aria-modal="true" aria-label="Поделиться музеем"><button class="shm-x" type="button" data-sh="close" aria-label="Закрыть">×</button>
    <p class="eyebrow">Поделиться музеем</p><h3 class="shm-t">Ваш музей — <em>одной картинкой</em></h3>
    <div class="shm-prev"><canvas id="shm-cv" width="1200" height="630"></canvas><div class="shm-load" id="shm-load"><span class="spinner"></span>Развешиваем картины…</div></div>
    <p class="shm-note" id="shm-note"></p>
    <div class="shm-link"><input id="shm-url" readonly aria-label="Ссылка на музей"><button type="button" data-sh="copy">${icon("copy", 13)} Копировать</button></div>
    <div class="shm-acts"><button class="shm-main" type="button" data-sh="share">${icon("share", 15)} Поделиться</button><button class="btn-out" type="button" data-sh="png">Скачать PNG</button><button class="btn-out" type="button" data-sh="publish" id="shm-pub" hidden>Опубликовать закреплённые</button></div></div>`;
  document.body.appendChild(root);
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-sh]"); if (!b) return; const a = b.dataset.sh;
    if (a === "close") return close();
    if (a === "copy") return copy();
    if (a === "png") return download();
    if (a === "share") return share();
    if (a === "publish") { api.publish(); return refresh(); }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !root.hidden) close(); });
}
let model = null, link = "";
function close() { root.hidden = true; document.body.style.overflow = ""; }
async function refresh() {
  model = api.model(); link = buildLink(model);
  $("#shm-url").value = link;
  const hid = model.hiddenPins; const pubBtn = $("#shm-pub"); pubBtn.hidden = !hid; pubBtn.textContent = "Опубликовать закреплённые (" + hid + ")";
  $("#shm-note").innerHTML = model.pins.length
    ? "На картинке и по ссылке — только <b>общедоступные</b> работы: " + model.pins.length + " на главной стене" + (model.rest.length ? " и ещё " + Math.min(24, model.rest.length) + " в залах" : "") + "." + (hid ? " Ещё " + hid + " закреплённых приватные — они не видны другим." : "")
    : "Пока нет общедоступных работ — опубликуйте карточки во вкладке «Коллекция» или закрепите их на стене и нажмите «Опубликовать закреплённые».";
  const ld = $("#shm-load"); ld.hidden = false;
  await drawCard($("#shm-cv"), model); ld.hidden = true;
}
export function openShare(a) { api = a; ensure(); root.hidden = false; document.body.style.overflow = "hidden"; refresh(); const x = $(".shm-x", root); x && x.focus({ preventScroll: true }); }
async function copy() {
  try { await navigator.clipboard.writeText(link); api.toast("Ссылка на музей скопирована"); }
  catch (e) { const i = $("#shm-url"); i.select(); try { document.execCommand("copy"); api.toast("Ссылка на музей скопирована"); } catch (e2) { api.toast("Скопируйте ссылку из поля вручную"); } }
}
async function download() {
  const blob = await blobOf($("#shm-cv")); if (!blob) return api.toast("Не удалось сохранить картинку — скопируйте ссылку");
  const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = "heart-gallery-museum-" + model.name + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  api.toast("Картинка сохранена");
}
async function share() {
  const title = "Музей " + model.name + " · Heart Gallery", text = model.n + " карточек, уровень " + model.level + ". Загляните в мой музей в Heart Gallery.";
  try {
    const blob = await blobOf($("#shm-cv"));
    if (blob && navigator.canShare) { const file = new File([blob], "heart-gallery-museum-" + model.name + ".png", { type: "image/png" }); if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title, text, url: link }); return; } }
    if (navigator.share) { await navigator.share({ title, text, url: link }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  copy();
}
