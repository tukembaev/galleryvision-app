import { START, INITIAL_COINS, BRANCH, KIND, HALOS, THEMATIC_CIRCLES, nodes, links } from "./data.js";
import { RARITIES, paintingImages, nodeImages } from "./mock-art.js";

const RAD = { node: 22, halo_center: 34, thematic_core: 38, start: 34 };

const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
const haloById = Object.fromEntries(HALOS.map((h) => [h.id, h]));
const themeById = Object.fromEntries(THEMATIC_CIRCLES.map((t) => [t.id, t]));
const near = new Map(nodes.map((n) => [n.id, []]));
for (const [a, b] of links) {
  near.get(a).push(b);
  near.get(b).push(a);
}

const canvas = document.getElementById("tree");
const view = canvas.getContext("2d", { alpha: false });
let g = view;
const stage = document.getElementById("stage");
const tip = document.getElementById("tip");
const toast = document.getElementById("toast");
const qEl = document.getElementById("q");
const coinsEl = document.getElementById("coins");
const chestsEl = document.getElementById("chests");
const packsEl = document.getElementById("packs");
const divineEl = document.getElementById("divine");

const stars = Array.from({ length: 72 }, () => ({
  x: Math.random(),
  y: Math.random(),
  a: 0.06 + Math.random() * 0.16,
  r: Math.random() < 0.85 ? 0.8 : 1.5,
}));

const opened = new Set([START]);
let coins = INITIAL_COINS;
let query = "";
let hover = null;
let ptr = null;
let toastTimer = 0;
let showLabels = false;
const labelsBtn = document.getElementById("labelsBtn");

// Кэш размеров и фонового буфера для плавного 60fps зума
const cam = { x: 0, y: 0, z: 0.65 };
let viewW = 1, viewH = 1, dpr = 1;
let stageLeft = 0, stageTop = 0;
let rafId = 0;
const bgCanvas = document.createElement("canvas");
const bgCtx = bgCanvas.getContext("2d", { alpha: false });

const fmtNum = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function schedule() {
  if (!rafId) rafId = requestAnimationFrame(renderFrame);
}

// SVG один раз в маленький холст. Масштаб камеры больше не растеризует вектор на весь экран.
const sprites = new WeakMap();
let baking = false;
let worldDirty = true;
let worldCanvas = null;
let map = null;
function sprite(img, size) {
  if (!img || !img.complete || !img.naturalWidth) return null;
  let baked = sprites.get(img);
  if (baked) return baked;
  baked = document.createElement("canvas");
  baked.width = size;
  baked.height = size;
  baked.getContext("2d").drawImage(img, 0, 0, size, size);
  sprites.set(img, baked);
  return baked;
}
function bake(img, size) {
  const run = () => { sprite(img, size); worldDirty = true; schedule(); };
  if (img.complete) run();
  else img.addEventListener("load", run, { once: true });
}
for (const img of Object.values(paintingImages)) bake(img, 256);
for (const img of nodeImages) bake(img, 96);

function hitQ(n) {
  if (!query) return true;
  const r = RARITIES[n.rarity];
  const hay = [
    n.name,
    KIND[n.kind],
    BRANCH[n.branch].name,
    r.name,
    r.ru,
    n.reward.label,
    ...(n.req?.aspects || []),
  ].join(" ").toLowerCase();
  return hay.includes(query);
}

function isReachable(id) {
  return near.get(id).some((nb) => opened.has(nb));
}

function canBuy(n) {
  if (n.kind !== "node") return false;
  if (opened.has(n.id)) return false;
  return isReachable(n.id) && coins >= n.coins;
}

function haloProgress(h) {
  const done = h.ringIds.filter((id) => opened.has(id)).length;
  return { done, total: h.ringIds.length };
}

function themeProgress(t) {
  const done = t.nodeIds.filter((id) => opened.has(id)).length;
  return { done, total: t.nodeIds.length };
}

function showToast(msg) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function bumpEl(el) {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

function buyNode(n) {
  if (n.kind !== "node" || opened.has(n.id)) return;
  if (!isReachable(n.id)) {
    showToast("Сначала откройте соседний узел по линии");
    return;
  }
  if (coins < n.coins) {
    bumpEl(coinsEl);
    showToast(`Недостаточно монет (нужно ${fmtNum(n.coins)})`);
    return;
  }

  coins -= n.coins;
  opened.add(n.id);
  const rar = RARITIES[n.rarity];
  let msg = `Открыто: ${n.name} · Получен сундук с картой (${rar.name})`;

  // Проверка завершения ореола (4 из 4 -> автоматический пак)
  if (n.haloId) {
    const h = haloById[n.haloId];
    if (h && !opened.has(h.centerId) && h.ringIds.every((id) => opened.has(id))) {
      opened.add(h.centerId);
      msg = `Ореол «${h.name}» собран! Выдан ${h.packName}`;
      bumpEl(packsEl);
    }
  }

  // Проверка завершения тематического круга (5 из 5 -> божественная карта)
  if (n.thematicId) {
    const t = themeById[n.thematicId];
    if (t && !opened.has(t.coreId) && t.nodeIds.every((id) => opened.has(id))) {
      opened.add(t.coreId);
      msg = `Круг «${t.name}» завершён! Получена божественная карта «${t.divineCard}»`;
      bumpEl(divineEl);
    }
  }

  paintHud();
  showToast(msg);
  worldDirty = true;
  schedule();
}

function paintHud() {
  const chestCount = nodes.filter((n) => n.kind === "node" && opened.has(n.id)).length;
  const packCount = HALOS.filter((h) => opened.has(h.centerId)).length;
  const divineCount = THEMATIC_CIRCLES.filter((t) => opened.has(t.coreId)).length;

  coinsEl.textContent = fmtNum(coins);
  chestsEl.textContent = String(chestCount);
  packsEl.textContent = `${packCount}/${HALOS.length}`;
  divineEl.textContent = `${divineCount}/${THEMATIC_CIRCLES.length}`;
}

function screenToWorld(sx, sy) {
  return [(sx - viewW / 2) / cam.z - cam.x, (sy - viewH / 2) / cam.z - cam.y];
}

function zoomAt(sx, sy, factor) {
  if (!Number.isFinite(factor) || factor <= 0 || !Number.isFinite(cam.z) || cam.z <= 0) return;
  const z = Math.min(2.2, Math.max(0.35, cam.z * factor));
  if (z === cam.z) return;
  const wx = (sx - viewW / 2) / cam.z - cam.x;
  const wy = (sy - viewH / 2) / cam.z - cam.y;
  cam.z = z;
  cam.x = (sx - viewW / 2) / z - wx;
  cam.y = (sy - viewH / 2) / z - wy;
}

function zoomStep(factor) {
  zoomAt(viewW / 2, viewH / 2, factor);
  schedule();
}

function fit() {
  if (!viewW || !viewH) return;
  const pad = 230;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const n of nodes) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }
  minX -= pad; maxX += pad; minY -= pad; maxY += pad;
  cam.z = Math.max(0.24, Math.min(viewW / (maxX - minX), viewH / (maxY - minY), 1.05));
  cam.x = -(minX + maxX) / 2;
  cam.y = -(minY + maxY) / 2;
}

function hitNode(clientX, clientY) {
  const [x, y] = screenToWorld(clientX - stageLeft, clientY - stageTop);
  let best = null, bestD = Infinity;
  for (const n of nodes) {
    const r = RAD[n.kind] + 6 / cam.z;
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d <= r * r && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function placeTip(clientX, clientY) {
  if (!hover) { tip.hidden = true; return; }
  const n = hover;
  const b = BRANCH[n.branch];
  const r = RARITIES[n.rarity];
  const req = n.req || { cards: 0, cardRarity: 1, aspects: [] };
  const reqR = RARITIES[req.cardRarity] || RARITIES[1];
  const isOpen = opened.has(n.id);

  let reqBlock = "";
  if (n.kind === "node") {
    const slots = Array.from({ length: req.cards }, (_, i) =>
      `<span class="tip-slot${isOpen ? " filled" : ""}" style="color:${reqR.color}" title="Карта ${i + 1}">${isOpen ? "✓" : ""}</span>`
    ).join("");
    const aspects = req.aspects.map((a) => `<span class="tip-asp">${esc(a)}</span>`).join("");
    reqBlock = `
      <div class="tip-box">
        <div class="tip-lbl">Условия открытия сундука</div>
        <div class="tip-slots">${slots}</div>
        <div class="tip-meta">Нужно карт: <b>${req.cards} шт.</b> · редкость от <span style="color:${reqR.color}">${reqR.name}</span></div>
        <div class="tip-aspects">${aspects}</div>
      </div>`;
  } else if (n.kind === "halo_center") {
    const h = haloById[n.haloId];
    const p = haloProgress(h);
    reqBlock = `
      <div class="tip-box">
        <div class="tip-lbl">Условие ореола</div>
        <div class="tip-meta">Откройте все 4 узелка вокруг ореола: <b>${p.done} / ${p.total}</b></div>
      </div>`;
  } else if (n.kind === "thematic_core") {
    const t = themeById[n.thematicId];
    const p = themeProgress(t);
    reqBlock = `
      <div class="tip-box">
        <div class="tip-lbl">Условие тематического круга</div>
        <div class="tip-meta">Откройте все 5 узлов круга: <b>${p.done} / ${p.total}</b></div>
      </div>`;
  }

  let rewardLabel = n.reward.label;
  if (n.reward.type === "chest_card") rewardLabel = `Сундук с картой (${r.name})`;

  let footerClass = "tip-buy";
  let footerLeft = "";
  let footerRight = "";

  if (isOpen) {
    footerClass += n.kind === "thematic_core" ? " divine" : " done";
    footerLeft = n.kind === "start" ? "Исток открыт" : "✓ Открыто · Награда получена";
  } else if (n.kind === "halo_center") {
    footerLeft = "Откроется после 4/4 узелков";
    footerRight = "Пак";
  } else if (n.kind === "thematic_core") {
    footerClass += " divine";
    footerLeft = "Откроется после 5/5 узлов";
    footerRight = "Divine";
  } else if (!isReachable(n.id)) {
    footerLeft = "Откройте связанный узел";
    footerRight = `${fmtNum(n.coins)} монет`;
  } else if (coins < n.coins) {
    footerLeft = "Недостаточно монет";
    footerRight = `${fmtNum(n.coins)} монет`;
  } else {
    footerClass += " ready";
    footerLeft = "Купить (клик по узлу)";
    footerRight = `${fmtNum(n.coins)} монет`;
  }

  tip.innerHTML = `
    <div class="tip-head">
      <b>${esc(n.name)}</b>
      <span class="lvl" style="color:${r.color};background:${r.bg}">Ур.${r.level} · ${r.name}</span>
    </div>
    <div class="k" style="color:${b.color}">${esc(KIND[n.kind])} · ${esc(b.name)}</div>
    <div class="tip-box">
      <div class="tip-lbl">Награда</div>
      <div class="tip-reward" style="color:${r.color}">${esc(rewardLabel)}</div>
    </div>
    ${reqBlock}
    <div class="${footerClass}">
      <span>${footerLeft}</span>
      ${footerRight ? `<span class="tip-price">${footerRight}</span>` : ""}
    </div>
  `;

  tip.hidden = false;
  const pad = 14, tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = clientX + 18, y = clientY + 18;
  if (x + tw > innerWidth - pad) x = clientX - tw - 14;
  if (y + th > innerHeight - pad) y = clientY - th - 14;
  if (x < pad) x = pad;
  if (y < pad) y = pad;
  tip.style.left = x + "px";
  tip.style.top = y + "px";
}

function rebuildBg() {
  bgCanvas.width = Math.max(1, Math.round(viewW * dpr));
  bgCanvas.height = Math.max(1, Math.round(viewH * dpr));
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = bgCtx.createRadialGradient(viewW / 2, viewH * 0.45, 40, viewW / 2, viewH * 0.5, Math.max(viewW, viewH) * 0.74);
  bg.addColorStop(0, "#1d1813");
  bg.addColorStop(1, "#090807");
  bgCtx.fillStyle = bg;
  bgCtx.fillRect(0, 0, viewW, viewH);

  bgCtx.fillStyle = "#f3ead8";
  for (const s of stars) {
    bgCtx.globalAlpha = s.a;
    bgCtx.beginPath();
    bgCtx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2);
    bgCtx.fill();
  }
  bgCtx.globalAlpha = 1;
}

function drawCircleDisc(c, isThematic) {
  const R = c.discRadius;
  const done = isThematic ? opened.has(c.coreId) : opened.has(c.centerId);
  const prog = isThematic ? themeProgress(c) : haloProgress(c);
  const col = BRANCH[c.branch].color;
  const img = sprite(paintingImages[c.painting], 256);

  g.save();
  g.beginPath();
  g.arc(c.x, c.y, R, 0, Math.PI * 2);
  g.clip();

  if (img) {
    g.globalAlpha = done ? 0.78 : 0.46;
    g.drawImage(img, c.x - R, c.y - R, R * 2, R * 2);
  } else {
    g.fillStyle = "#17130f";
    g.fill();
  }

  // Тёмная виньетка внутри круга, чтобы узлы читались контрастно
  g.globalAlpha = 1;
  g.fillStyle = done ? "rgba(10, 8, 6, 0.28)" : "rgba(10, 8, 6, 0.52)";
  g.fillRect(c.x - R, c.y - R, R * 2, R * 2);
  g.restore();

  // Внешний обод круга и орбита узлов
  g.beginPath();
  g.arc(c.x, c.y, R, 0, Math.PI * 2);
  g.lineWidth = done ? 3.2 : 1.8;
  g.strokeStyle = done ? (isThematic ? "#ffe394" : col) : "rgba(255, 244, 220, 0.22)";
  g.stroke();

  if (done) {
    g.beginPath();
    g.arc(c.x, c.y, R + 7, 0, Math.PI * 2);
    g.lineWidth = 1.2;
    g.strokeStyle = isThematic ? "rgba(255, 227, 148, 0.35)" : "rgba(255, 244, 220, 0.25)";
    g.stroke();
  }

  g.beginPath();
  g.arc(c.x, c.y, c.orbit, 0, Math.PI * 2);
  g.lineWidth = 1.2;
  g.strokeStyle = "rgba(255, 244, 220, 0.14)";
  g.stroke();

  // Подпись ореола / тематического круга
  if (cam.z >= 0.34) {
    g.textAlign = "center";
    g.font = "600 15px Instrument Serif, Georgia, serif";
    g.fillStyle = done ? "#fff3cf" : "#e3d6c0";
    g.fillText(c.name, c.x, c.y - R - 20);

    g.font = "500 10px Geist Mono, monospace";
    g.fillStyle = done ? (isThematic ? "#ffe394" : col) : "#9a8d7c";
    const sub = isThematic
      ? (done ? `БОЖЕСТВЕННАЯ КАРТА · ${c.divineCard}` : `ТЕМАТИЧЕСКИЙ КРУГ · ${prog.done}/${prog.total}`)
      : (done ? `ПАК ПОЛУЧЕН · ${prog.done}/${prog.total}` : `ОРЕОЛ · ${prog.done}/${prog.total}`);
    g.fillText(sub, c.x, c.y - R - 6);
  }
}

function drawScene() {
  for (const h of HALOS) drawCircleDisc(h, false);
  for (const t of THEMATIC_CIRCLES) drawCircleDisc(t, true);

  // 4. Соединяющие линии (без дорогого shadowBlur!)
  g.lineCap = "round";
  for (const [a, b] of links) {
    const A = byId[a], B = byId[b];
    const on = opened.has(a) && opened.has(b);
    const dim = query && !hitQ(A) && !hitQ(B);
    const col = on ? (A.branch === B.branch ? BRANCH[A.branch].color : "#f0e2c4") : "rgba(232, 214, 180, 0.2)";

    g.globalAlpha = dim ? 0.12 : 1;
    if (on && !dim) {
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.lineWidth = 8;
      g.strokeStyle = col;
      g.globalAlpha = 0.18;
      g.stroke();
      g.globalAlpha = 1;
    }

    g.beginPath();
    g.moveTo(A.x, A.y);
    g.lineTo(B.x, B.y);
    g.lineWidth = on ? 3.2 : 1.7;
    g.strokeStyle = col;
    g.stroke();
  }
  g.globalAlpha = 1;

  // 5. Узлы с изображениями внутри кружков и рамкой редкости
  const order = ["node", "halo_center", "thematic_core", "start"];
  for (const kind of order) {
    for (const n of nodes) {
      if (n.kind !== kind) continue;
      const isOpen = opened.has(n.id);
      const buyable = canBuy(n);
      const reach = !isOpen && n.kind === "node" && isReachable(n.id);
      const dim = query && !hitQ(n);
      const r = RAD[n.kind];
      const rar = RARITIES[n.rarity];
      const img = sprite(nodeImages[n.art], 96);
      const isHov = !baking && hover && hover.id === n.id;

      g.save();
      g.globalAlpha = dim ? 0.16 : 1;
      g.translate(n.x, n.y);

      // Мягкое свечение без shadowBlur
      if ((isOpen || buyable || isHov) && !dim) {
        g.beginPath();
        g.arc(0, 0, r + (isHov ? 10 : 7), 0, Math.PI * 2);
        g.fillStyle = isOpen ? rar.color : buyable ? "#f6cd72" : "#fff";
        g.globalAlpha = (dim ? 0.16 : 1) * (isHov ? 0.28 : 0.16);
        g.fill();
        g.globalAlpha = dim ? 0.16 : 1;
      }

      // Изображение внутри круга
      g.save();
      g.beginPath();
      g.arc(0, 0, r - 1.5, 0, Math.PI * 2);
      g.clip();
      if (img) {
        g.drawImage(img, -r, -r, r * 2, r * 2);
      } else {
        g.fillStyle = "#1a1510";
        g.fillRect(-r, -r, r * 2, r * 2);
      }
      if (!isOpen) {
        g.fillStyle = reach ? "rgba(12, 10, 8, 0.36)" : "rgba(10, 8, 7, 0.68)";
        g.fillRect(-r, -r, r * 2, r * 2);
      }
      g.restore();

      // Рамка редкости
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.lineWidth = isOpen ? 3.2 : buyable ? 2.8 : 2;
      g.strokeStyle = isOpen ? rar.color : buyable ? rar.color : reach ? "#9a8a73" : "#4b4135";
      g.stroke();

      // Внешнее декоративное кольцо для особых узлов и открытых узелков
      if (n.kind !== "node" || isOpen || isHov) {
        g.beginPath();
        g.arc(0, 0, r + 4.5, 0, Math.PI * 2);
        g.lineWidth = isHov ? 1.8 : 1.1;
        g.strokeStyle = isOpen ? "rgba(255, 245, 224, 0.72)" : isHov ? "#ffe394" : "rgba(255, 244, 220, 0.25)";
        g.stroke();
      }

      // Маленький бейдж статуса справа сверху на узле (✓ или кол-во карт)
      if (n.kind === "node") {
        const bx = r * 0.72, by = -r * 0.72;
        g.beginPath();
        g.arc(bx, by, 8.5, 0, Math.PI * 2);
        g.fillStyle = isOpen ? "#173326" : "#16120e";
        g.fill();
        g.lineWidth = 1.4;
        g.strokeStyle = isOpen ? "#8fd0b0" : rar.color;
        g.stroke();

        g.fillStyle = isOpen ? "#a7f3d0" : "#f4efe6";
        g.font = "600 9px Geist Mono, monospace";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(isOpen ? "✓" : String(n.req.cards), bx, by + 0.5);
      }

      g.restore();
    }
  }

  // 6. Подписи узлов (управляются кнопкой «Подписи»)
  if (showLabels) {
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    for (const n of nodes) {
      const dim = query && !hitQ(n);
      const isOpen = opened.has(n.id);
      const r = RAD[n.kind];
      g.globalAlpha = dim ? 0.14 : 0.94;
      g.font = n.kind === "node" ? "500 11.5px Geist, sans-serif" : "600 13.5px Instrument Serif, Georgia, serif";
      g.fillStyle = isOpen ? "#fff7e6" : "#c7baa5";
      g.fillText(n.name, n.x, n.y + r + 15);

      if (n.kind === "node" && !isOpen) {
        g.font = "500 9.5px Geist Mono, monospace";
        g.fillStyle = coins >= n.coins && isReachable(n.id) ? "#f6cd72" : "#8a7d6c";
        g.fillText(`${n.coins} м.`, n.x, n.y + r + 27);
      }
    }
    g.globalAlpha = 1;
  }
}

function paintWorld() {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const grow = (x, y, r) => {
    if (x - r < minX) minX = x - r;
    if (y - r < minY) minY = y - r;
    if (x + r > maxX) maxX = x + r;
    if (y + r > maxY) maxY = y + r;
  };
  for (const n of nodes) grow(n.x, n.y, RAD[n.kind] + 40);
  for (const c of HALOS) grow(c.x, c.y, c.discRadius + 28);
  for (const c of THEMATIC_CIRCLES) grow(c.x, c.y, c.discRadius + 28);
  const S = 1.25;
  map = { minX, minY, w: maxX - minX, h: maxY - minY };
  worldCanvas = document.createElement("canvas");
  worldCanvas.width = Math.max(1, Math.ceil(map.w * S));
  worldCanvas.height = Math.max(1, Math.ceil(map.h * S));
  const baked = worldCanvas.getContext("2d");
  baked.clearRect(0, 0, worldCanvas.width, worldCanvas.height);
  const prev = g;
  g = baked;
  baking = true;
  try {
    g.setTransform(S, 0, 0, S, -minX * S, -minY * S);
    drawScene();
    worldDirty = false;
  } finally {
    baking = false;
    g = prev;
  }
}

function renderFrame() {
  rafId = 0;
  if (worldDirty || !worldCanvas) paintWorld();
  g = view;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.drawImage(bgCanvas, 0, 0);
  const dx = viewW / 2 + (map.minX + cam.x) * cam.z;
  const dy = viewH / 2 + (map.minY + cam.y) * cam.z;
  g.drawImage(worldCanvas, dx, dy, map.w * cam.z, map.h * cam.z);
  if (hover) {
    g.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (viewW / 2 + cam.x * cam.z), dpr * (viewH / 2 + cam.y * cam.z));
    g.beginPath();
    g.arc(hover.x, hover.y, RAD[hover.kind] + 7, 0, Math.PI * 2);
    g.lineWidth = 2;
    g.strokeStyle = "#ffe394";
    g.stroke();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

function syncLayout() {
  const rect = canvas.getBoundingClientRect();
  stageLeft = rect.left;
  stageTop = rect.top;
  const nextW = Math.max(1, Math.round(rect.width));
  const nextH = Math.max(1, Math.round(rect.height));
  const nextDpr = Math.min(devicePixelRatio || 1, 2);

  if (nextW !== viewW || nextH !== viewH || nextDpr !== dpr) {
    viewW = nextW;
    viewH = nextH;
    dpr = nextDpr;
    canvas.width = Math.max(1, Math.round(viewW * dpr));
    canvas.height = Math.max(1, Math.round(viewH * dpr));
    rebuildBg();
    schedule();
  }
}

const ro = new ResizeObserver(() => syncLayout());
ro.observe(stage);
addEventListener("resize", syncLayout);

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  stage.classList.add("grab");
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
});

canvas.addEventListener("pointermove", (e) => {
  if (ptr && ptr.id === e.pointerId) {
    const dx = e.clientX - ptr.x;
    const dy = e.clientY - ptr.y;
    if (dx * dx + dy * dy > 9) ptr.moved = true;
    if (ptr.moved) {
      cam.x += dx / cam.z;
      cam.y += dy / cam.z;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      tip.hidden = true;
      schedule();
    }
    return;
  }
  const next = hitNode(e.clientX, e.clientY);
  if (next !== hover) {
    hover = next;
    stage.classList.toggle("on-node", !!hover);
    schedule();
  }
  placeTip(e.clientX, e.clientY);
});

canvas.addEventListener("pointerup", (e) => {
  if (!ptr || ptr.id !== e.pointerId) return;
  const was = ptr;
  ptr = null;
  stage.classList.remove("grab");
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);

  if (was.moved) {
    hover = hitNode(e.clientX, e.clientY);
    schedule();
    placeTip(e.clientX, e.clientY);
    return;
  }
  const n = hitNode(e.clientX, e.clientY);
  if (n) {
    buyNode(n);
    hover = n;
    placeTip(e.clientX, e.clientY);
  }
});

canvas.addEventListener("pointercancel", () => {
  ptr = null;
  stage.classList.remove("grab");
});

canvas.addEventListener("pointerleave", () => {
  if (ptr) return;
  hover = null;
  tip.hidden = true;
  schedule();
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * viewH : e.deltaY;
  if (!Number.isFinite(dy) || dy === 0) return;
  const clamped = Math.max(-48, Math.min(48, dy));
  zoomAt(e.clientX - stageLeft, e.clientY - stageTop, Math.exp(-clamped * 0.0018));
  schedule();
}, { passive: false });

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

qEl.addEventListener("input", () => {
  query = qEl.value.trim().toLowerCase();
  worldDirty = true;
  schedule();
});

labelsBtn.addEventListener("click", () => {
  showLabels = !showLabels;
  labelsBtn.setAttribute("aria-pressed", String(showLabels));
  worldDirty = true;
  schedule();
});

document.getElementById("reset").addEventListener("click", () => {
  opened.clear();
  opened.add(START);
  coins = INITIAL_COINS;
  paintHud();
  if (hover) tip.hidden = true;
  showToast("Прогресс древа сброшен");
  worldDirty = true;
  schedule();
});

const zoomBar = document.querySelector(".zoom");
zoomBar?.addEventListener("pointerdown", (e) => e.stopPropagation());
zoomBar?.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn || !zoomBar.contains(btn)) return;
  e.preventDefault();
  e.stopPropagation();
  if (btn.id === "zin") zoomStep(1.2);
  else if (btn.id === "zout") zoomStep(1 / 1.2);
  else if (btn.id === "fit") { fit(); renderFrame(); }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { qEl.value = ""; query = ""; worldDirty = true; qEl.blur(); schedule(); }
  if (e.key === "/" && document.activeElement !== qEl) { e.preventDefault(); qEl.focus(); }
  if (document.activeElement === qEl) return;
  if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomStep(1.2); }
  if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomStep(1 / 1.2); }
  if (e.key === "0") { e.preventDefault(); fit(); renderFrame(); }
});

paintHud();
syncLayout();
fit();
schedule();
