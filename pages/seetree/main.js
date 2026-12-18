import { POINTS, START, BRANCH, KIND, nodes, links } from "./data.js";

const RAD = { small: 6, notable: 13, keystone: 17, start: 21 };
const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
const near = new Map(nodes.map((n) => [n.id, []]));
for (const [a, b] of links) { near.get(a).push(b); near.get(b).push(a); }

const canvas = document.getElementById("tree");
const ctx = canvas.getContext("2d");
const tip = document.getElementById("tip");
const qEl = document.getElementById("q");
const ptsEl = document.getElementById("pts");
const stage = document.getElementById("stage");

const alloc = new Set([START]);
const cam = { x: 0, y: 0, z: 1 };
const stars = Array.from({ length: 64 }, () => ({
  x: Math.random(), y: Math.random(), a: 0.05 + Math.random() * 0.14, r: Math.random() < 0.85 ? 0.7 : 1.4,
}));

let query = "";
let hover = null;
let ptr = null;

const left = () => POINTS - (alloc.size - 1);
const hitQ = (n) => !query || (n.name + " " + n.stats.join(" ") + " " + BRANCH[n.branch].name + " " + KIND[n.kind]).toLowerCase().includes(query);
const linked = (id) => near.get(id).some((n) => alloc.has(n));

function canTake(id) {
  return !alloc.has(id) && left() > 0 && linked(id);
}
function canRefund(id) {
  if (id === START || !alloc.has(id)) return false;
  const seen = new Set([START]);
  const q = [START];
  while (q.length) {
    const cur = q.pop();
    for (const nb of near.get(cur)) {
      if (nb === id || !alloc.has(nb) || seen.has(nb)) continue;
      seen.add(nb);
      q.push(nb);
    }
  }
  return seen.size === alloc.size - 1;
}

function cssSize() {
  const r = canvas.getBoundingClientRect();
  return [r.width, r.height];
}
function screenToWorld(sx, sy) {
  const [w, h] = cssSize();
  return [(sx - w / 2) / cam.z - cam.x, (sy - h / 2) / cam.z - cam.y];
}
function zoomAt(sx, sy, factor) {
  const before = screenToWorld(sx, sy);
  cam.z = Math.min(2.4, Math.max(0.42, cam.z * factor));
  const after = screenToWorld(sx, sy);
  cam.x += after.x - before.x;
  cam.y += after.y - before.y;
}
function fit() {
  const [w, h] = cssSize();
  if (!w || !h) return;
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs) - 70, maxX = Math.max(...xs) + 70;
  const minY = Math.min(...ys) - 50, maxY = Math.max(...ys) + 64;
  cam.z = Math.min(w / (maxX - minX), h / (maxY - minY), 1.35);
  cam.x = -(minX + maxX) / 2;
  cam.y = -(minY + maxY) / 2;
}

function hitNode(e) {
  const rect = canvas.getBoundingClientRect();
  const [x, y] = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  let best = null, bestD = Infinity;
  for (const n of nodes) {
    const r = RAD[n.kind] + 7 / cam.z;
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d <= r * r && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function esc(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
function placeTip(e) {
  if (!hover) { tip.hidden = true; return; }
  const n = hover;
  const b = BRANCH[n.branch];
  let act = "";
  if (n.id === START) act = "Уже ваш";
  else if (alloc.has(n.id)) act = canRefund(n.id) ? "Клик снимает узел" : "Сначала снимите узлы дальше по ветви";
  else if (left() <= 0) act = "Очки зрения кончились";
  else if (!linked(n.id)) act = "Нет пути от взятых узлов";
  else act = "Клик берёт узел · 1 очко";
  tip.innerHTML = `<b>${esc(n.name)}</b><div class="k" style="color:${b.color}">${KIND[n.kind]} · ${esc(b.name)}</div><ul>${n.stats.map((s) => `<li>${esc(s)}</li>`).join("")}</ul><p class="act">${act}</p>`;
  tip.hidden = false;
  const pad = 16, tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = e.clientX + 18, y = e.clientY + 18;
  if (x + tw > innerWidth - pad) x = e.clientX - tw - 14;
  if (y + th > innerHeight - pad) y = e.clientY - th - 14;
  tip.style.left = x + "px";
  tip.style.top = y + "px";
}

function paintHud() {
  const n = left();
  ptsEl.textContent = String(n);
  ptsEl.classList.toggle("empty", n === 0);
}

function icon(n) {
  const on = alloc.has(n.id);
  ctx.strokeStyle = on ? "#1a1208" : BRANCH[n.branch].color;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 1.35;
  ctx.lineCap = "round";
  if (n.kind === "start") {
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 2.1, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (n.branch === "light") {
    ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 5.2, Math.sin(a) * 5.2);
      ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.stroke();
    }
    return;
  }
  if (n.branch === "form") {
    ctx.strokeRect(-5.5, -4, 11, 8);
    return;
  }
  ctx.beginPath(); ctx.arc(1.5, 0, 5, 0.7, 5.6); ctx.stroke();
}

function draw() {
  const [w, h] = cssSize();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = ctx.createRadialGradient(w / 2, h * 0.46, 40, w / 2, h * 0.5, Math.max(w, h) * 0.72);
  bg.addColorStop(0, "#1c1814");
  bg.addColorStop(1, "#090807");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = "#f3ead8";
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (w / 2 + cam.x * cam.z), dpr * (h / 2 + cam.y * cam.z));
  ctx.lineCap = "round";
  for (const n of nodes) {
    if (!n.orbit) continue;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.orbit, 0, Math.PI * 2);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = query && !hitQ(n) ? "rgba(255,244,220,.03)" : "rgba(255,244,220,.08)";
    ctx.stroke();
  }
  for (const [a, b] of links) {
    const A = byId[a], B = byId[b];
    const on = alloc.has(a) && alloc.has(b);
    const dim = query && !hitQ(A) && !hitQ(B);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.lineWidth = on ? 3.4 : 1.6;
    ctx.strokeStyle = on ? (A.branch === B.branch ? BRANCH[A.branch].color : "#f0e2c4") : "rgba(232,214,180,.18)";
    ctx.globalAlpha = dim ? 0.12 : 1;
    if (on && !dim) { ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10; }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;

  const order = ["small", "notable", "keystone", "start"];
  for (const kind of order) {
    for (const n of nodes) {
      if (n.kind !== kind) continue;
      const on = alloc.has(n.id);
      const hot = canTake(n.id);
      const dim = query && !hitQ(n);
      const col = BRANCH[n.branch].color;
      const r = RAD[n.kind];
      ctx.save();
      ctx.globalAlpha = dim ? 0.16 : 1;
      ctx.translate(n.x, n.y);
      if (on && !dim) { ctx.shadowColor = col; ctx.shadowBlur = n.kind === "small" ? 8 : 16; }
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = on ? col : "#14110e";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = n.kind === "small" ? 1.7 : 2;
      ctx.strokeStyle = on ? "#fff8ee" : hot ? col : "#6d6256";
      ctx.stroke();
      if (n.kind !== "small") {
        ctx.beginPath();
        ctx.arc(0, 0, r + (n.kind === "start" ? 6 : 4.5), 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.strokeStyle = on ? "rgba(255,248,238,.7)" : hot ? col : "#3c342c";
        ctx.stroke();
        icon(n);
      }
      ctx.restore();
    }
  }

  if (cam.z >= 0.72) {
    ctx.textAlign = "center";
    ctx.font = "600 13px Instrument Serif, Georgia, serif";
    for (const n of nodes) {
      if (n.kind === "small") continue;
      const dim = query && !hitQ(n);
      ctx.globalAlpha = dim ? 0.15 : 0.92;
      ctx.fillStyle = alloc.has(n.id) ? "#fff8ee" : "#b5a894";
      ctx.fillText(n.name, n.x, n.y + RAD[n.kind] + 18);
    }
    ctx.globalAlpha = 1;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,.45)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  stage.classList.toggle("on-node", !!hover);
}

function resize() {
  const [w, h] = cssSize();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  draw();
}

canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  stage.classList.add("grab");
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
});
canvas.addEventListener("pointermove", (e) => {
  if (ptr && ptr.id === e.pointerId) {
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    if (dx * dx + dy * dy > 9) ptr.moved = true;
    if (ptr.moved) {
      cam.x += dx / cam.z;
      cam.y += dy / cam.z;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      tip.hidden = true;
      draw();
    }
    return;
  }
  const next = hitNode(e);
  const changed = next !== hover;
  hover = next;
  if (changed) draw();
  placeTip(e);
});
canvas.addEventListener("pointerup", (e) => {
  if (!ptr || ptr.id !== e.pointerId) return;
  const was = ptr;
  ptr = null;
  stage.classList.remove("grab");
  if (was.moved) { hover = hitNode(e); draw(); placeTip(e); return; }
  const n = hitNode(e);
  if (!n) return;
  if (canTake(n.id)) alloc.add(n.id);
  else if (canRefund(n.id)) alloc.delete(n.id);
  else {
    ptsEl.classList.remove("bump");
    void ptsEl.offsetWidth;
    ptsEl.classList.add("bump");
  }
  paintHud();
  hover = n;
  draw();
  placeTip(e);
});
canvas.addEventListener("pointercancel", () => { ptr = null; stage.classList.remove("grab"); });
canvas.addEventListener("pointerleave", () => { if (ptr) return; hover = null; tip.hidden = true; draw(); });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.09 : 1 / 1.09);
  draw();
  if (hover) placeTip(e);
}, { passive: false });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

qEl.addEventListener("input", () => { query = qEl.value.trim().toLowerCase(); draw(); });
document.getElementById("reset").addEventListener("click", () => {
  alloc.clear();
  alloc.add(START);
  paintHud();
  draw();
});
document.getElementById("zin").addEventListener("click", () => { const [w, h] = cssSize(); zoomAt(w / 2, h / 2, 1.15); draw(); });
document.getElementById("zout").addEventListener("click", () => { const [w, h] = cssSize(); zoomAt(w / 2, h / 2, 1 / 1.15); draw(); });
document.getElementById("fit").addEventListener("click", () => { fit(); draw(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { qEl.value = ""; query = ""; qEl.blur(); draw(); }
  if (e.key === "/" && document.activeElement !== qEl) { e.preventDefault(); qEl.focus(); }
});

addEventListener("resize", resize);
paintHud();
fit();
resize();
