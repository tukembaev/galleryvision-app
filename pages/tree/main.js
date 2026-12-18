import {
  ORIGIN_R, FAMILIES, FAMILY_ORDER,
  FAMILY_TOTALS, nodes, links, HALOS, MINI_GATES, DIVINE_AREAS, polar,
} from "./data.js";
import { RARITIES, ASPECTS, drawAspectGlyph, glyphSvg, areaImages } from "./mock-art.js";
import { createChestSystem } from "./chest.js";
import { createTransmuteView } from "./transmute.js";
import { nodeReward, requiredSectorLevel, sectorLevels, sectorMeters, LEVEL_ROMAN, SIGHT_NAME } from "./collection.js";
import { get, commit, subscribe } from "../../assets/js/core/state.js";

const RAD = { small: 16, notable: 22, keystone: 26, halo_center: 25, cluster_pack: 34, gate: 25, divine_core: 30 };

const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
const areaById = Object.fromEntries(DIVINE_AREAS.map((a) => [a.id, a]));
const near = new Map(nodes.map((n) => [n.id, []]));
for (const l of links) {
  near.get(l.a).push(l.b);
  near.get(l.b).push(l.a);
}

// Координаты 4 гнёзд в центре (0,0)
const SOCKETS = FAMILY_ORDER.map((fam) => {
  const [x, y] = polar(FAMILIES[fam].dirDeg, 54);
  return { family: fam, x, y, r: 25 };
});

// DOM
const canvas = document.getElementById("tree");
const view = canvas.getContext("2d", { alpha: false });
const stage = document.getElementById("stage");
const tip = document.getElementById("tip");
const toast = document.getElementById("toast");
const topBarEl = document.getElementById("topBar");
const modeSwitchEl = document.getElementById("modeSwitch");
const modeIndEl = document.getElementById("modeInd");
const transmuteViewEl = document.getElementById("transmuteView");
const qEl = document.getElementById("q");
const coinsEl = document.getElementById("coins");
const shardsEl = document.getElementById("shards");
const chestsStatEl = document.getElementById("chestsStat");
const divineEl = document.getElementById("divine");
const labelsBtn = document.getElementById("labelsBtn");
const secLevelsEl = document.getElementById("secLevels");
const famFilterEl = document.getElementById("famFilter");
const planBarEl = document.getElementById("planBar");
const inspEl = document.getElementById("tr-panel-slot");
const popoverEl = document.getElementById("slotPickerPopover");
const chestModalEl = document.getElementById("chestModal");
const packSheetEl = document.getElementById("psheet");

// Состояние древа (привязано к реальному state.js)
function loadSeetreeState() {
  const saved = get().seetree || {};
  return {
    completed: new Set(Array.isArray(saved.completed) ? saved.completed : []),
    active: Array.isArray(saved.active) ? saved.active.map((a) => ({ nodeId: a.nodeId, slots: [...a.slots] })) : [],
    divines: new Set(Array.isArray(saved.divines) ? saved.divines : []),
    planned: new Set(Array.isArray(saved.planned) ? saved.planned : []),
  };
}

const state = loadSeetreeState();

function saveSeetreeState() {
  const s = get();
  s.seetree = {
    completed: [...state.completed],
    active: state.active.map((a) => ({ nodeId: a.nodeId, slots: [...a.slots] })),
    divines: [...state.divines],
    planned: [...state.planned],
  };
  commit();
}

let query = "";
let familyFilter = "all";
let showLabels = false;
let activeMode = "tree"; // "tree" | "transmute"
let hover = null; // узел древа
let hoverSocket = null; // гнездо в центре
let hoverPath = null; // { nodeIds: Set, linkKeys: Set, count, coins, aspects }
let ptr = null;
let toastTimer = 0;

// Камера и буферы
const cam = { x: 0, y: 0, z: 0.44 };
let camAnim = null;
let viewW = 1, viewH = 1, dpr = 1;
let stageLeft = 0, stageTop = 0;
let rafId = 0;

const bgCanvas = document.createElement("canvas");
const bgCtx = bgCanvas.getContext("2d", { alpha: false });
const noisePatternCanvas = document.createElement("canvas");
noisePatternCanvas.width = 128;
noisePatternCanvas.height = 128;
{
  const nctx = noisePatternCanvas.getContext("2d");
  const imgData = nctx.createImageData(128, 128);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = 14 + Math.floor(Math.random() * 14);
    imgData.data[i] = v + 3;
    imgData.data[i + 1] = v + 1;
    imgData.data[i + 2] = v - 2;
    imgData.data[i + 3] = 28;
  }
  nctx.putImageData(imgData, 0, 0);
}

let worldDirty = true;
let worldCanvas = null;
let map = { minX: -3050, minY: -3050, w: 6100, h: 6100 };

const fmtNum = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const linkKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

function showToast(msg) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function schedule() {
  if (!rafId) rafId = requestAnimationFrame(renderFrame);
}

// Загрузка картин областей
for (const img of Object.values(areaImages)) {
  if (img.complete) continue;
  img.addEventListener("load", () => { worldDirty = true; schedule(); }, { once: true });
}

// Подсчёт завершённых узлов семьи (в основном древе)
function familyCounts() {
  const counts = { elements: 0, world: 0, human: 0, spirit: 0 };
  for (const id of state.completed) {
    const n = byId[id];
    if (n && !n.areaId && counts[n.family] != null) counts[n.family] += 1;
  }
  return counts;
}

function activeEntry(nodeId) {
  return state.active.find((a) => a.nodeId === nodeId) || null;
}

function meetsThreshold(threshold, counts) {
  if (!threshold) return true;
  return Object.entries(threshold).every(([fam, need]) => (counts[fam] || 0) >= need);
}

function isAvailable(n, counts = familyCounts()) {
  if (!n || state.completed.has(n.id) || activeEntry(n.id)) return false;
  if (n.kind === "divine_core") return false;
  if (n.kind === "gate") return meetsThreshold(n.threshold, counts);
  if (n.startFrom) return true;
  return near.get(n.id).some((nb) => state.completed.has(nb));
}

function nodeState(n, counts = familyCounts()) {
  if (state.completed.has(n.id)) return "done";
  if (activeEntry(n.id)) return "progress";
  if (isAvailable(n, counts)) return "avail";
  return "locked";
}

function matchFilter(n) {
  if (familyFilter !== "all" && n.family !== familyFilter) return false;
  if (!query) return true;
  const r = RARITIES[n.rarity];
  const asps = (n.slots || []).map((s) => ASPECTS[s.aspect]?.name || s.aspect).join(" ");
  const area = n.areaId ? areaById[n.areaId]?.name || "" : "";
  const hay = `${n.name} ${FAMILIES[n.family].name} ${r.name} ${r.ru} ${asps} ${area}`.toLowerCase();
  return hay.includes(query);
}

// Кратчайший путь (Дейкстра по цене монет) от доступных/открытых узлов к недоступному узлу
function computeShortestPath(targetId) {
  const target = byId[targetId];
  if (!target) return null;
  const counts = familyCounts();
  if (nodeState(target, counts) !== "locked") return null;

  const dist = new Map();
  const prev = new Map();
  const q = [];

  for (const n of nodes) {
    if (n.kind === "divine_core") continue;
    if (n.areaId !== target.areaId) continue; // не прыгаем через закрытые врата между областями и древом
    const st = nodeState(n, counts);
    if (st === "done" || st === "progress") {
      dist.set(n.id, 0);
      q.push(n.id);
    } else if (st === "avail") {
      dist.set(n.id, n.coins);
      q.push(n.id);
    }
  }

  while (q.length) {
    let bestIdx = 0;
    for (let i = 1; i < q.length; i++) {
      if (dist.get(q[i]) < dist.get(q[bestIdx])) bestIdx = i;
    }
    const u = q.splice(bestIdx, 1)[0];
    if (u === targetId) break;
    const du = dist.get(u);
    for (const v of near.get(u)) {
      const vn = byId[v];
      if (!vn || vn.kind === "divine_core" || vn.areaId !== target.areaId) continue;
      const cost = nodeState(vn, counts) === "done" || nodeState(vn, counts) === "progress" ? 0 : vn.coins;
      const nd = du + cost;
      if (!dist.has(v) || nd < dist.get(v)) {
        dist.set(v, nd);
        prev.set(v, u);
        q.push(v);
      }
    }
  }

  if (!dist.has(targetId)) return null;
  const nodeIds = new Set();
  const linkKeys = new Set();
  const aspects = new Set();
  let cur = targetId;
  let totalCoins = 0;
  let count = 0;

  while (cur) {
    const cn = byId[cur];
    const st = nodeState(cn, counts);
    if (st !== "done" && st !== "progress") {
      nodeIds.add(cur);
      totalCoins += cn.coins;
      count += 1;
      for (const s of cn.slots || []) aspects.add(s.aspect);
    }
    const p = prev.get(cur);
    if (p) linkKeys.add(linkKey(cur, p));
    cur = p;
  }
  return { nodeIds, linkKeys, count, coins: totalCoins, aspects: [...aspects] };
}

function togglePlan(n) {
  if (state.completed.has(n.id) || n.kind === "divine_core") return;
  if (state.planned.has(n.id)) state.planned.delete(n.id);
  else state.planned.add(n.id);
  paintPlanBar();
  schedule();
}

function paintPlanBar() {
  if (!state.planned.size) {
    planBarEl.hidden = true;
    return;
  }
  const asps = new Set();
  for (const id of state.planned) {
    const n = byId[id];
    if (!n) continue;
    for (const s of n.slots || []) asps.add(s.aspect);
  }
  const aspIcons = [...asps].slice(0, 6).map((a) => glyphSvg(a, 12)).join("");
  planBarEl.hidden = false;
  planBarEl.innerHTML = `
    <div class="plan-top">
      <span>План · <b>${state.planned.size}</b></span>
      <button type="button" class="sk-link-btn" id="clearPlanBtn">Очистить</button>
    </div>
    <div class="plan-meta"><span class="plan-asps">${aspIcons}</span></div>
  `;
}

const SIGHT_REACH = [
  "Центр ещё закрыт",
  "Открыт центр",
  "Открыт первый пояс",
  "Открыт второй пояс",
  "Открыты печати",
  "Открыты божественные области",
];

function paintSectorLevels() {
  if (!secLevelsEl) return;
  const meters = sectorMeters();
  secLevelsEl.innerHTML = FAMILY_ORDER.map((id) => {
    const fam = FAMILIES[id];
    const m = meters[id] || { score: 0, level: 0, pct: 0, next: 1 };
    const pct = Math.max(0, Math.min(88, m.pct || 0));
    const lv = m.level || 0;
    const roman = LEVEL_ROMAN[lv] || "—";
    const reach = SIGHT_REACH[lv] || SIGHT_REACH[0];
    const pts = m.next ? `${fmtNum(m.score)}/${fmtNum(m.next)}` : `${fmtNum(m.score)} · максимум`;
    return `<span class="sec-orb" style="--fc:${fam.color};--p:${pct.toFixed(1)}%"><span class="sec-well"><i></i><b>${lv}</b></span><span class="sec-card"><i></i><span class="sec-card-k">${esc(fam.name)} · ${SIGHT_NAME} ${esc(roman)}</span><b>${esc(reach)}</b><span class="sec-card-pts">${pts}</span><span class="sec-card-why">Число в круге — насколько далеко открыт этот сектор: центр, пояса, печати, области. Очки дают карты с аспектами семьи, редкая карта даёт больше.</span></span></span>`;
  }).join("");
}

function paintHud() {
  coinsEl.textContent = fmtNum(get().coins || 0);
  if (shardsEl) shardsEl.textContent = fmtNum(get().shards || 0);
  chestsStatEl.textContent = `${state.active.length}/3`;
  divineEl.textContent = `${state.divines.size}/${DIVINE_AREAS.length}`;
  paintSectorLevels();
}

function renderFamilyChips() {
  const pills = [
    `<button type="button" class="fchip${familyFilter === "all" ? " is-on" : ""}" data-fam="all">Всё</button>`,
    ...FAMILY_ORDER.map((id) => {
      const f = FAMILIES[id];
      return `<button type="button" class="fchip${familyFilter === id ? " is-on" : ""}" data-fam="${id}" style="--fc:${f.color}"><i class="fdot"></i>${esc(f.name)}</button>`;
    }),
  ];
  famFilterEl.innerHTML = pills.join("");
}

// Круг трансмутации
const transmuteView = createTransmuteView({
  rootEl: transmuteViewEl,
  showToast,
  onStateChange: () => {
    paintHud();
    worldDirty = true;
    schedule();
  },
});

function syncModeInd() {
  if (!modeSwitchEl || !modeIndEl) return;
  const activeBtn = modeSwitchEl.querySelector(`.mode-btn[data-mode="${activeMode}"]`);
  if (!activeBtn) return;
  modeIndEl.style.width = `${activeBtn.offsetWidth}px`;
  modeIndEl.style.transform = `translateX(${activeBtn.offsetLeft - 3}px)`;
}

function setMode(mode) {
  if (mode !== "tree" && mode !== "transmute") return;
  if (activeMode === mode) return;
  activeMode = mode;
  const isTm = mode === "transmute";
  stage.classList.toggle("is-transmute", isTm);
  if (topBarEl) topBarEl.classList.toggle("is-transmute", isTm);
  if (modeSwitchEl) {
    modeSwitchEl.querySelectorAll(".mode-btn").forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", String(on));
    });
  }
  syncModeInd();
  tip.hidden = true;
  if (isTm) {
    chestSys.closeAll();
    transmuteView.open();
  } else {
    transmuteView.close();
    syncLayout();
    schedule();
  }
}

modeSwitchEl?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-mode]");
  if (btn) setMode(btn.dataset.mode);
});

addEventListener("resize", syncModeInd);

// Система сундуков и паков узлов
const chestSys = createChestSystem({
  state,
  byId,
  areaById,
  inspEl,
  popoverEl,
  modalEl: chestModalEl,
  packSheetEl,
  stageEl: stage,
  nodeState,
  familyCounts,
  showToast,
  onStateChange: () => {
    saveSeetreeState();
    paintHud();
    paintPlanBar();
    worldDirty = true;
    schedule();
  },
  onCompleteNode: (node) => {
    // Проверка завершения божественной области
    if (node.areaId) {
      const area = areaById[node.areaId];
      if (area && !state.divines.has(area.id) && area.nodeIds.every((id) => state.completed.has(id))) {
        state.completed.add(area.coreId);
        state.divines.add(area.id);
        const core = byId[area.coreId];
        if (core) chestSys.showDivineReveal(area, core);
      }
    }
    saveSeetreeState();
    paintHud();
    paintPlanBar();
    worldDirty = true;
    schedule();
  },
});

// Геометрия и камера
function screenToWorld(sx, sy) {
  return [(sx - viewW / 2) / cam.z - cam.x, (sy - viewH / 2) / cam.z - cam.y];
}

function zoomAt(sx, sy, factor) {
  if (!Number.isFinite(factor) || factor <= 0) return false;
  const next = Math.min(3.4, Math.max(0.1, cam.z * factor));
  if (next === cam.z) return false;
  const wx = (sx - viewW / 2) / cam.z - cam.x;
  const wy = (sy - viewH / 2) / cam.z - cam.y;
  cam.z = next;
  cam.x = (sx - viewW / 2) / next - wx;
  cam.y = (sy - viewH / 2) / next - wy;
  return true;
}

function panTo(wx, wy, targetZ = cam.z) {
  const startX = cam.x, startY = cam.y, startZ = cam.z;
  const endX = -wx, endY = -wy, endZ = Math.min(3.4, Math.max(0.1, targetZ));
  const t0 = performance.now();
  camAnim = (now) => {
    const t = Math.min(1, (now - t0) / 360);
    const e = 1 - Math.pow(1 - t, 3);
    cam.x = startX + (endX - startX) * e;
    cam.y = startY + (endY - startY) * e;
    cam.z = startZ + (endZ - startZ) * e;
    if (t >= 1) camAnim = null;
  };
  schedule();
}

function fit() {
  if (!viewW || !viewH) return;
  camAnim = null;
  const pad = 160;
  const spanW = map.w + pad;
  const spanH = map.h + pad;
  cam.z = Math.max(0.1, Math.min(viewW / spanW, viewH / spanH, 0.95));
  cam.x = -(map.minX + map.w / 2);
  cam.y = -(map.minY + map.h / 2);
}

function hitTest(clientX, clientY) {
  const [wx, wy] = screenToWorld(clientX - stageLeft, clientY - stageTop);
  // Сначала проверка центральных гнёзд
  for (const s of SOCKETS) {
    const r = s.r + 4 / cam.z;
    if ((s.x - wx) ** 2 + (s.y - wy) ** 2 <= r * r) return { type: "socket", socket: s };
  }
  let best = null, bestD = Infinity;
  for (const n of nodes) {
    const r = (n.radius || RAD[n.kind] || 18) + 6 / cam.z;
    const d = (n.x - wx) ** 2 + (n.y - wy) ** 2;
    if (d <= r * r && d < bestD) { best = n; bestD = d; }
  }
  return best ? { type: "node", node: best } : null;
}

// Подсказка по наведению (компактная светлая hovercard)
function showSocketTip(clientX, clientY, famId) {
  const fam = FAMILIES[famId];
  const counts = familyCounts();
  const done = counts[famId] || 0;
  const total = FAMILY_TOTALS[famId] || 0;
  const lv = sectorLevels()[famId] || 0;
  const asps = fam.aspects.map((a) => `<span class="tip-chip" style="--fc:${fam.color}">${glyphSvg(a, 12)}${esc(ASPECTS[a].name)}</span>`).join("");

  tip.innerHTML = `
    <div class="tip-accent" style="background:${fam.color}"></div>
    <div class="tip-copy">
      <p class="tip-kicker">Сектор · уровень ${LEVEL_ROMAN[lv]}</p>
      <div class="tip-head">
        <b>${esc(fam.name)}</b>
        <span class="tip-cnt">${done}/${total}</span>
      </div>
      <div class="tip-chips">${asps}</div>
    </div>
  `;
  positionTip(clientX, clientY);
}

function showNodeTip(clientX, clientY, n) {
  const fam = FAMILIES[n.family];
  const reward = nodeReward(n);
  const rr = RARITIES[reward?.rarity] || RARITIES[n.rarity] || RARITIES[1];
  const isPack = n.kind === "notable" || n.kind === "keystone" || n.kind === "cluster_pack";
  const need = requiredSectorLevel(n);
  const have = sectorLevels()[n.family] || 0;
  const art = reward?.img
    ? `<img class="tip-art" src="${esc(reward.img)}" alt="">`
    : "";

  let meta = "";
  if (n.kind === "divine_core") {
    const area = areaById[n.areaId];
    const doneCount = area ? area.nodeIds.filter((id) => state.completed.has(id)).length : 0;
    const totalCount = area?.nodeIds.length || 9;
    meta = `${doneCount}/${totalCount}`;
  } else if (isPack) {
    meta = `Пак · ${n.kind === "keystone" ? 5 : 3}`;
  } else {
    const slotCount = n.slots?.length || 0;
    meta = `${slotCount} ${slotCount === 1 ? "ячейка" : slotCount < 5 ? "ячейки" : "ячеек"}`;
  }

  const chipsHtml = (n.slots || []).slice(0, 4).map((s) => {
    const asp = ASPECTS[s.aspect];
    const aspFam = FAMILIES[asp?.family] || fam;
    return `<span class="tip-glyph" style="--fc:${aspFam.color}" title="${esc(asp?.name || s.aspect)}">${glyphSvg(s.aspect, 13)}</span>`;
  }).join("");

  const rewardLine = isPack
    ? `Пак · ${n.kind === "keystone" ? "5" : "3"} карт`
    : esc(reward?.title || n.name);

  tip.innerHTML = `
    <div class="tip-accent" style="background:${fam.color}"></div>
    <div class="tip-layout">
      ${art}
      <div class="tip-copy">
        <p class="tip-kicker">${esc(fam.name)} · ${have >= need ? "уровень" : "нужен"} ${LEVEL_ROMAN[need]}</p>
        <div class="tip-head">
          <b>${esc(n.name)}</b>
          <span class="tip-cnt">${meta}</span>
        </div>
        ${chipsHtml ? `<div class="tip-glyphs">${chipsHtml}</div>` : ""}
        <div class="tip-rew">
          <span class="tip-rew-lbl">Награда</span>
          <span class="tip-rew-val" style="--rc:${rr.ink}">${rewardLine}</span>
        </div>
      </div>
    </div>
  `;
  positionTip(clientX, clientY);
}

function positionTip(clientX, clientY) {
  tip.hidden = false;
  const pad = 12, tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = clientX + 18, y = clientY + 18;
  if (x + tw > innerWidth - pad) x = clientX - tw - 14;
  if (y + th > innerHeight - pad) y = clientY - th - 14;
  if (x < pad) x = pad;
  if (y < pad) y = pad;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

// Фон (шум + тёплый радиальный свет)
function rebuildBg() {
  bgCanvas.width = Math.max(1, Math.round(viewW * dpr));
  bgCanvas.height = Math.max(1, Math.round(viewH * dpr));
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = bgCtx.createRadialGradient(viewW / 2, viewH / 2, 40, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.75);
  bg.addColorStop(0, "#1c1712");
  bg.addColorStop(1, "#090807");
  bgCtx.fillStyle = bg;
  bgCtx.fillRect(0, 0, viewW, viewH);
  const pat = bgCtx.createPattern(noisePatternCanvas, "repeat");
  if (pat) {
    bgCtx.fillStyle = pat;
    bgCtx.fillRect(0, 0, viewW, viewH);
  }
}

// Геометрия связей PoE: точные круговые дуги для орбит, прямые отрезки для радиальных/входных спиц
function traceLink(ctx, l) {
  const A = byId[l.a], B = byId[l.b];
  ctx.beginPath();
  if (l.kind === "arc") {
    const r = Math.hypot(A.x - l.cx, A.y - l.cy);
    const a0 = Math.atan2(A.y - l.cy, A.x - l.cx);
    const a1 = Math.atan2(B.y - l.cy, B.x - l.cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    ctx.arc(l.cx, l.cy, r, a0, a0 + da, da < 0);
  } else {
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
  }
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function traceNodeShape(ctx, n, r) {
  ctx.beginPath();
  if (n.kind === "keystone" || n.kind === "divine_core") {
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides + Math.PI / 8;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
}

// Статическое запекание мира в worldCanvas (без анимаций и без shadowBlur)
function paintWorld() {
  const S = 0.85;
  map = { minX: -3050, minY: -3050, w: 6100, h: 6100 };
  if (!worldCanvas) worldCanvas = document.createElement("canvas");
  worldCanvas.width = Math.ceil(map.w * S);
  worldCanvas.height = Math.ceil(map.h * S);
  const g = worldCanvas.getContext("2d");
  g.clearRect(0, 0, worldCanvas.width, worldCanvas.height);
  g.setTransform(S, 0, 0, S, -map.minX * S, -map.minY * S);

  const counts = familyCounts();

  // 1. Божественные области с мягким затуханием (без фоновых кругов с радиусами)
  for (const area of DIVINE_AREAS) {
    const done = state.divines.has(area.id);
    const img = areaImages[area.artKey];
    const R = area.discRadius;
    const famCol = FAMILIES[area.family].color;

    g.save();
    g.beginPath();
    g.arc(area.x, area.y, R, 0, Math.PI * 2);
    g.clip();
    if (img && img.complete && img.naturalWidth) {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const scale = Math.max((R * 2) / iw, (R * 2) / ih);
      const dw = iw * scale, dh = ih * scale;
      g.globalAlpha = done ? 0.48 : 0.24;
      g.drawImage(img, area.x - dw / 2, area.y - dh / 2, dw, dh);
    }
    const vig = g.createRadialGradient(area.x, area.y, R * 0.25, area.x, area.y, R);
    vig.addColorStop(0, "rgba(9, 8, 7, 0.25)");
    vig.addColorStop(1, "rgba(9, 8, 7, 0.96)");
    g.globalAlpha = 1;
    g.fillStyle = vig;
    g.fillRect(area.x - R, area.y - R, R * 2, R * 2);
    g.restore();

    // Подпись области
    g.textAlign = "center";
    g.font = "600 18px Instrument Serif, Georgia, serif";
    g.fillStyle = done ? "#ffe394" : "#e3d6c0";
    g.fillText(area.name, area.x, area.y - R - 16);
    g.font = "500 10.5px Geist Mono, monospace";
    g.fillStyle = famCol;
    const thrTxt = Object.entries(area.threshold).map(([fId, k]) => `${FAMILIES[fId].name} ≥ ${k}`).join(" · ");
    g.fillText(done ? `БОЖЕСТВЕННАЯ КАРТА · ${area.divineCard}` : `ВРАТА: ${thrTxt}`, area.x, area.y - R - 2);
  }

  // 2. Узлы-сокровищницы кластеров теперь рисуются в цикле узлов как кликабельные медальоны

  // 3. Скруглённые соединительные линии и дуги (линии выполненных узлов всегда светятся)
  g.lineCap = "round";
  for (const l of links) {
    const A = byId[l.a], B = byId[l.b];
    const aDone = state.completed.has(l.a);
    const bDone = state.completed.has(l.b);
    const bothDone = aDone && bDone;
    const anyDone = aDone || bDone;
    const dim = !matchFilter(A) && !matchFilter(B);
    const famCol = FAMILIES[aDone ? A.family : B.family].color;
    g.globalAlpha = dim ? 0.15 : 1;
    if (anyDone) {
      traceLink(g, l);
      g.lineWidth = bothDone ? 8 : 6;
      g.strokeStyle = famCol;
      g.globalAlpha = dim ? 0.08 : (bothDone ? 0.24 : 0.14);
      g.stroke();
      g.globalAlpha = dim ? 0.15 : 1;
      traceLink(g, l);
      g.lineWidth = bothDone ? 3.2 : 2.2;
      g.strokeStyle = famCol;
      g.stroke();
    } else {
      traceLink(g, l);
      g.lineWidth = 1.6;
      g.strokeStyle = "rgba(232, 214, 180, 0.18)";
      g.stroke();
    }
  }
  g.globalAlpha = 1;

  // 4. Стилизованный центральный медальон истока и 4 гнезда семей (по референсу)
  {
    const coreGrad = g.createRadialGradient(0, 0, 14, 0, 0, ORIGIN_R + 18);
    coreGrad.addColorStop(0, "#2c2217");
    coreGrad.addColorStop(0.6, "#16120e");
    coreGrad.addColorStop(1, "rgba(14, 12, 10, 0)");
    g.fillStyle = coreGrad;
    g.beginPath();
    g.arc(0, 0, ORIGIN_R + 18, 0, Math.PI * 2);
    g.fill();

    // Резная 8-угольная бронзовая оправа
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const rad = i % 2 === 0 ? ORIGIN_R + 5 : ORIGIN_R - 2;
      if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    g.closePath();
    g.fillStyle = "#14100c";
    g.fill();
    g.lineWidth = 2.4;
    g.strokeStyle = "#8a724d";
    g.stroke();

    // Внутренние дуги между гнёздами
    g.beginPath();
    g.arc(0, 0, 54, 0, Math.PI * 2);
    g.lineWidth = 3.5;
    g.strokeStyle = "#3a2e20";
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 54, 0, Math.PI * 2);
    g.lineWidth = 1;
    g.strokeStyle = "#b89b6a";
    g.stroke();

    // Центральная чаша с эмблемой Heart Gallery
    g.beginPath();
    g.arc(0, 0, 26, 0, Math.PI * 2);
    g.fillStyle = "#1b1510";
    g.fill();
    g.lineWidth = 1.8;
    g.strokeStyle = "#c9ab78";
    g.stroke();
    // Сердце в центре
    g.save();
    g.fillStyle = "#e6cfa3";
    g.beginPath();
    g.moveTo(0, 10);
    g.bezierCurveTo(-12, 0, -11, -11, 0, -4);
    g.bezierCurveTo(11, -11, 12, 0, 0, 10);
    g.fill();
    g.restore();
  }

  for (const s of SOCKETS) {
    const f = FAMILIES[s.family];
    const done = counts[s.family] || 0;
    const tot = FAMILY_TOTALS[s.family] || 0;

    // Цветной ореол гнезда
    const sg = g.createRadialGradient(s.x, s.y, 8, s.x, s.y, s.r + 14);
    sg.addColorStop(0, f.color);
    sg.addColorStop(1, "rgba(0,0,0,0)");
    g.save();
    g.globalAlpha = 0.28;
    g.fillStyle = sg;
    g.beginPath();
    g.arc(s.x, s.y, s.r + 14, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Внешнее бронзовое кольцо
    g.beginPath();
    g.arc(s.x, s.y, s.r + 3, 0, Math.PI * 2);
    g.fillStyle = "#221b14";
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = "#a88b5b";
    g.stroke();

    // Светящееся кольцо семьи
    g.beginPath();
    g.arc(s.x, s.y, s.r - 1, 0, Math.PI * 2);
    g.fillStyle = "#120f0c";
    g.fill();
    g.lineWidth = 2.4;
    g.strokeStyle = f.color;
    g.stroke();

    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#f8f1e4";
    g.font = "600 16px Instrument Serif, Georgia, serif";
    g.fillText(String(done), s.x, s.y - 4);
    g.fillStyle = "#a69884";
    g.font = "500 9px Geist Mono, monospace";
    g.fillText(`/${tot}`, s.x, s.y + 10);
  }

  // 5. Соединительные линии от гнёзд центра к первым узелкам (рисуются поверх медальона, от края гнезда)
  for (const n of nodes) {
    if (!n.startFrom) continue;
    const s = SOCKETS.find((k) => k.family === n.startFrom);
    const done = state.completed.has(n.id);
    const dx = n.x - s.x, dy = n.y - s.y;
    const len = Math.hypot(dx, dy) || 1;
    const sx = s.x + (dx / len) * (s.r + 3);
    const sy = s.y + (dy / len) * (s.r + 3);
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(n.x, n.y);
    if (done) {
      g.lineWidth = 7;
      g.strokeStyle = FAMILIES[n.family].color;
      g.globalAlpha = 0.22;
      g.stroke();
      g.globalAlpha = 1;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(n.x, n.y);
      g.lineWidth = 3;
      g.strokeStyle = FAMILIES[n.family].color;
      g.stroke();
    } else {
      g.lineWidth = 2;
      g.strokeStyle = "rgba(217, 199, 162, 0.48)";
      g.stroke();
    }
  }

  // 6. Узлы (базовая графика, без живых пульсаций)
  for (const n of nodes) {
    const st = nodeState(n, counts);
    const r = n.radius || RAD[n.kind] || 18;
    const rar = RARITIES[n.rarity];
    const fam = FAMILIES[n.family];
    const dim = !matchFilter(n);

    g.save();
    g.globalAlpha = dim ? 0.18 : 1;
    g.translate(n.x, n.y);

    // Кликабельный центр кластера (сокровищница-пак в стиле Mastery PoE)
    if (n.kind === "cluster_pack") {
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const sr = i % 2 === 0 ? r + 3 : r - 2;
        if (i === 0) g.moveTo(Math.cos(a) * sr, Math.sin(a) * sr);
        else g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      }
      g.closePath();
      g.fillStyle = st === "done" ? "#261d12" : "#120f0c";
      g.fill();
      g.lineWidth = st === "done" ? 2.2 : st === "avail" ? 2 : 1.3;
      g.strokeStyle = st === "locked" ? "rgba(168, 146, 110, 0.3)" : st === "done" ? "#ffe394" : rar.color;
      g.stroke();

      g.beginPath();
      g.arc(0, 0, Math.round(r * 0.74), 0, Math.PI * 2);
      g.fillStyle = st === "done" ? "#2c2214" : "#0e0c09";
      g.fill();
      g.lineWidth = 1.1;
      g.strokeStyle = st === "locked" ? "rgba(217, 199, 162, 0.14)" : fam.color;
      g.stroke();
      g.restore();
      continue;
    }

    // Посередине врат — карточка-картина божественная (всегда видна)
    if (n.kind === "divine_core") {
      const cw = 46, ch = 64;
      const img = areaImages[areaById[n.areaId]?.artKey];
      traceRoundedRect(g, -cw / 2, -ch / 2, cw, ch, 6);
      g.fillStyle = "#18130e";
      g.fill();
      if (img && img.complete && img.naturalWidth) {
        g.save();
        g.clip();
        const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
        g.globalAlpha = st === "done" ? 1 : 0.78;
        g.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        g.restore();
      }
      traceRoundedRect(g, -cw / 2, -ch / 2, cw, ch, 6);
      g.lineWidth = st === "done" ? 3 : 2;
      g.strokeStyle = st === "done" ? "#ffe394" : "#b89b60";
      g.stroke();
      g.restore();
      continue;
    }

    // Золотая резная оправа для узлов (notable) и печатей (keystone)
    if (n.kind === "notable" || n.kind === "keystone") {
      g.beginPath();
      const spikes = n.kind === "keystone" ? 12 : 10;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i * Math.PI) / spikes;
        const sr = i % 2 === 0 ? r + 6 : r + 2;
        if (i === 0) g.moveTo(Math.cos(a) * sr, Math.sin(a) * sr);
        else g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      }
      g.closePath();
      g.strokeStyle = st === "locked" ? "rgba(130, 112, 85, 0.3)" : "#d6a444";
      g.lineWidth = 1.4;
      g.stroke();
    }

    // Заливка
    traceNodeShape(g, n, r);
    if (st === "done") {
      g.fillStyle = "#221b14";
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = fam.color;
      g.globalAlpha = 0.28;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    } else {
      g.fillStyle = st === "avail" ? "#201a13" : "#0d0b09";
      g.fill();
    }

    // Рамка редкости
    traceNodeShape(g, n, r);
    g.lineWidth = st === "done" ? 2.8 : st === "avail" ? 2.4 : 1.4;
    g.strokeStyle = st === "locked" ? "#342d25" : rar.color;
    g.stroke();

    // Двойная рамка для Яруса II
    if (n.kind === "notable" || n.kind === "gate") {
      g.beginPath();
      g.arc(0, 0, r - 4, 0, Math.PI * 2);
      g.lineWidth = 1;
      g.strokeStyle = st === "locked" ? "rgba(217,199,162,0.08)" : "rgba(244,239,230,0.35)";
      g.stroke();
    }

    // Второстепенные аспекты — точки-пипсы по нижнему краю
    const secs = (n.slots || []).filter((s) => !s.main);
    if (secs.length) {
      const span = (secs.length - 1) * 7;
      for (let i = 0; i < secs.length; i++) {
        const px = -span / 2 + i * 7;
        const py = r - 1;
        const sf = FAMILIES[ASPECTS[secs[i].aspect]?.family] || fam;
        g.beginPath();
        g.arc(px, py, 2.3, 0, Math.PI * 2);
        g.fillStyle = sf.color;
        g.fill();
      }
    }

    g.restore();
  }

  worldDirty = false;
}

// Главный цикл 60fps
function renderFrame(now = performance.now()) {
  rafId = 0;
  if (camAnim) camAnim(now);
  if (worldDirty || !worldCanvas) paintWorld();

  // 1. Фон и запечённый мир
  view.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.drawImage(bgCanvas, 0, 0, viewW, viewH);
  const dx = viewW / 2 + (map.minX + cam.x) * cam.z;
  const dy = viewH / 2 + (map.minY + cam.y) * cam.z;
  view.drawImage(worldCanvas, dx, dy, map.w * cam.z, map.h * cam.z);

  // 2. Живой оверлей: анимации доступных/активных узлов, пути, LOD-глифы и подписи
  view.save();
  view.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (viewW / 2 + cam.x * cam.z), dpr * (viewH / 2 + cam.y * cam.z));

  const [vx0, vy0] = screenToWorld(-80, -80);
  const [vx1, vy1] = screenToWorld(viewW + 80, viewH + 80);
  const inView = (x, y) => x >= vx0 && x <= vx1 && y >= vy0 && y <= vy1;
  const counts = familyCounts();
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
  let hasLive = false;

  // Бегущий штрих доступных линий и подсветка пути
  view.lineCap = "round";
  for (const l of links) {
    const A = byId[l.a], B = byId[l.b];
    if (!inView(A.x, A.y) && !inView(B.x, B.y)) continue;
    const isHoverPath = hoverPath && hoverPath.linkKeys.has(linkKey(l.a, l.b));
    const aDone = state.completed.has(l.a), bDone = state.completed.has(l.b);
    if (isHoverPath) {
      traceLink(view, l);
      view.lineWidth = 3.2;
      view.strokeStyle = "#ffe394";
      view.stroke();
    } else if (aDone !== bDone) {
      hasLive = true;
      traceLink(view, l);
      view.lineWidth = 2;
      view.setLineDash([7, 7]);
      view.lineDashOffset = -(now * 0.02) % 14;
      view.strokeStyle = FAMILIES[aDone ? A.family : B.family].color;
      view.globalAlpha = 0.72;
      view.stroke();
      view.setLineDash([]);
      view.globalAlpha = 1;
    }
  }

    // Бегущий штрих от центра к доступным стартовым узелкам
    for (const n of nodes) {
      if (!n.startFrom || state.completed.has(n.id)) continue;
      const s = SOCKETS.find((k) => k.family === n.startFrom);
      const dx = n.x - s.x, dy = n.y - s.y;
      const len = Math.hypot(dx, dy) || 1;
      const sx = s.x + (dx / len) * (s.r + 3);
      const sy = s.y + (dy / len) * (s.r + 3);
      hasLive = true;
      view.beginPath();
      view.moveTo(sx, sy);
      view.lineTo(n.x, n.y);
      view.lineWidth = 2;
      view.setLineDash([7, 7]);
      view.lineDashOffset = -(now * 0.02) % 14;
      view.strokeStyle = FAMILIES[n.family].color;
      view.globalAlpha = 0.72;
      view.stroke();
      view.setLineDash([]);
      view.globalAlpha = 1;
    }

  // Узлы в оверлее: пульс доступных, кольцо прогресса, план, глифы и подписи
  const showGlyphs = cam.z >= 0.16;

  for (const n of nodes) {
    if (!inView(n.x, n.y)) continue;
    const r = n.radius || RAD[n.kind] || 18;
    const st = nodeState(n, counts);
    const fam = FAMILIES[n.family];
    const dim = !matchFilter(n);
    const isPlan = state.planned.has(n.id);
    const isHoverPath = hoverPath && hoverPath.nodeIds.has(n.id);
    const isHi = (hover && hover.id === n.id) || chestSys.getSelectedId() === n.id;

    if (st === "avail") {
      hasLive = true;
      view.beginPath();
      view.arc(n.x, n.y, r + 4 + pulse * 3, 0, Math.PI * 2);
      view.lineWidth = 1.4;
      view.strokeStyle = RARITIES[n.rarity].color;
      view.globalAlpha = (dim ? 0.12 : 0.48) * (1 - pulse * 0.45);
      view.stroke();
      view.globalAlpha = 1;
    }

    if (st === "progress") {
      hasLive = true;
      const ch = activeEntry(n.id);
      const frac = ch.slots.filter(Boolean).length / ch.slots.length;
      view.beginPath();
      view.arc(n.x, n.y, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.12, frac));
      view.lineWidth = 2.6;
      view.strokeStyle = "#ffe394";
      view.globalAlpha = 0.65 + 0.35 * pulse;
      view.stroke();
      view.globalAlpha = 1;
    }

    if (isPlan || isHoverPath || isHi) {
      view.beginPath();
      view.arc(n.x, n.y, r + (isHi ? 7 : 5.5), 0, Math.PI * 2);
      view.lineWidth = isHi ? 2.2 : 1.6;
      if (isPlan && !isHi) view.setLineDash([4, 4]);
      view.strokeStyle = isHi ? "#fff2cf" : isHoverPath ? "#ffe394" : "#d9c7a2";
      view.stroke();
      view.setLineDash([]);
    }

    // Глиф главного аспекта (серый для недоступных; замок для закрытых врат)
    if (showGlyphs && !dim && n.kind !== "divine_core") {
      if (n.kind === "gate" && st === "locked") {
        view.save();
        view.strokeStyle = "#6c6255";
        view.lineWidth = 1.8;
        view.lineCap = "round";
        view.lineJoin = "round";
        view.beginPath();
        view.roundRect ? view.roundRect(n.x - 6, n.y - 1, 12, 9, 2) : view.rect(n.x - 6, n.y - 1, 12, 9);
        view.moveTo(n.x - 3.5, n.y - 1);
        view.arc(n.x, n.y - 1, 3.5, Math.PI, 0);
        view.stroke();
        view.restore();
      } else {
        const mainSlot = n.slots && n.slots[0];
        if (mainSlot) {
          const glyphCol = st === "done" ? "#fff7e6" : st === "progress" ? "#ffe394" : st === "avail" ? fam.color : "#4f4840";
          drawAspectGlyph(view, mainSlot.aspect, n.x, n.y, r * 1.15, glyphCol);
        }
      }
    }

    // Подписи: кнопка — только доступные, и только уровень. Наведение — имя и уровень всегда.
    const isHoverNode = !!(hover && hover.id === n.id);
    const showCaption = !dim && (isHoverNode || (showLabels ? st === "avail" : cam.z >= 0.84));
    if (showCaption) {
      const minLv = n.slots?.length ? Math.max(...n.slots.map((s) => s.minRarity || 1)) : n.rarity;
      const sub = `Ур. ${minLv}`;
      const nameFont = n.kind === "small" ? "500 10.5px Geist, sans-serif" : "600 12.5px Instrument Serif, Georgia, serif";
      const nameY = n.y + r + 14;
      const subY = nameY + 12;
      view.textAlign = "center";
      view.textBaseline = "alphabetic";
      if (isHoverNode) {
        view.font = nameFont;
        const nameW = view.measureText(n.name).width;
        view.font = "500 9.5px Geist Mono, monospace";
        const subW = view.measureText(sub).width;
        const bw = Math.max(nameW, subW) + 16;
        const bx = n.x - bw / 2;
        const by = nameY - 13;
        view.beginPath();
        if (view.roundRect) view.roundRect(bx, by, bw, 28, 6);
        else view.rect(bx, by, bw, 28);
        view.fillStyle = "rgba(12, 10, 8, 0.9)";
        view.fill();
      }
      view.font = nameFont;
      view.fillStyle = isHoverNode ? "#fff6e0" : st === "done" ? "#fff7e6" : "#cfc2ad";
      view.fillText(n.name, n.x, nameY);
      view.font = "500 9.5px Geist Mono, monospace";
      view.fillStyle = isHoverNode ? "#ffe394" : st === "avail" ? "#f6cd72" : "#9a8d7c";
      view.fillText(sub, n.x, subY);
    }
  }

  // Выделение наведённого гнезда в центре
  if (hoverSocket) {
    view.beginPath();
    view.arc(hoverSocket.x, hoverSocket.y, hoverSocket.r + 4, 0, Math.PI * 2);
    view.lineWidth = 2;
    view.strokeStyle = "#fff2cf";
    view.stroke();
  }

  view.restore();

  if (camAnim || hasLive) schedule();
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

new ResizeObserver(() => syncLayout()).observe(stage);
addEventListener("resize", syncLayout);

// Взаимодействие с холстом
canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  camAnim = null;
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

  const hit = hitTest(e.clientX, e.clientY);
  const nextNode = hit?.type === "node" ? hit.node : null;
  const nextSock = hit?.type === "socket" ? hit.socket : null;

  if (nextNode !== hover || nextSock !== hoverSocket) {
    hover = nextNode;
    hoverSocket = nextSock;
    hoverPath = hover ? computeShortestPath(hover.id) : null;
    stage.classList.toggle("on-node", !!(hover || hoverSocket));
    schedule();
  }
  if (hoverSocket) showSocketTip(e.clientX, e.clientY, hoverSocket.family);
  else if (hover) showNodeTip(e.clientX, e.clientY, hover);
  else tip.hidden = true;
});

canvas.addEventListener("pointerup", (e) => {
  if (!ptr || ptr.id !== e.pointerId) return;
  const was = ptr;
  ptr = null;
  stage.classList.remove("grab");
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);

  if (was.moved) return;
  const hit = hitTest(e.clientX, e.clientY);
  if (!hit) return;

  if (hit.type === "socket") {
    const [tx, ty] = polar(FAMILIES[hit.socket.family].dirDeg, 480);
    panTo(tx, ty, 0.72);
    return;
  }

  const n = hit.node;
  if (e.shiftKey) {
    togglePlan(n);
    showNodeTip(e.clientX, e.clientY, n);
    return;
  }

  tip.hidden = true;
  if (n.kind === "gate" && nodeState(n) === "locked") {
    const counts = familyCounts();
    const reqs = Object.entries(n.threshold || {})
      .map(([fId, need]) => `${FAMILIES[fId].name} ${counts[fId] || 0}/${need}`)
      .join(" · ");
    showToast(`Врата закрыты · нужно: ${reqs}`);
    return;
  }
  if (n.kind === "notable" || n.kind === "keystone" || n.kind === "cluster_pack") {
    chestSys.openPackNode(n);
  } else {
    chestSys.selectNode(n.id);
    schedule();
  }
});

canvas.addEventListener("pointercancel", () => { ptr = null; stage.classList.remove("grab"); });
canvas.addEventListener("pointerleave", () => {
  if (ptr) return;
  hover = null;
  hoverSocket = null;
  hoverPath = null;
  tip.hidden = true;
  schedule();
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  camAnim = null;
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * viewH : e.deltaY;
  if (!Number.isFinite(dy) || dy === 0) return;
  const clamped = Math.max(-64, Math.min(64, dy));
  zoomAt(e.clientX - stageLeft, e.clientY - stageTop, Math.exp(-clamped * (e.ctrlKey ? 0.008 : 0.002)));
  schedule();
}, { passive: false });

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Шапка, фильтры, зум, хоткеи
qEl.addEventListener("input", () => {
  query = qEl.value.trim().toLowerCase();
  worldDirty = true;
  schedule();
});

famFilterEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-fam]");
  if (!btn) return;
  familyFilter = btn.dataset.fam;
  renderFamilyChips();
  worldDirty = true;
  schedule();
});

planBarEl.addEventListener("click", (e) => {
  if (e.target.closest("#clearPlanBtn")) {
    state.planned.clear();
    paintPlanBar();
    schedule();
  }
});

labelsBtn.addEventListener("click", () => {
  showLabels = !showLabels;
  labelsBtn.setAttribute("aria-pressed", String(showLabels));
  schedule();
});

chestsStatEl.closest(".stat")?.addEventListener("click", () => {
  if (!state.active.length) {
    showToast("Активных сундуков пока нет — выберите ларец на древе");
    return;
  }
  const first = state.active[0];
  const n = byId[first.nodeId];
  if (n) panTo(n.x, n.y, Math.max(cam.z, 0.75));
  chestSys.selectNode(first.nodeId);
  schedule();
});

document.getElementById("reset").addEventListener("click", () => {
  state.completed.clear();
  state.active.length = 0;
  state.divines.clear();
  state.planned.clear();
  saveSeetreeState();
  chestSys.closeAll();
  paintHud();
  paintPlanBar();
  if (activeMode === "transmute") transmuteView.render();
  worldDirty = true;
  showToast("Прогресс древа сброшен");
  schedule();
});

document.addEventListener("keydown", (e) => {
  if (activeMode === "transmute") {
    if (e.key === "Escape") setMode("tree");
    return;
  }
  if (e.key === "Escape") {
    if (chestSys.handleEscape()) { schedule(); return; }
    qEl.value = "";
    query = "";
    qEl.blur();
    worldDirty = true;
    schedule();
    return;
  }
  if (e.key === "/" && document.activeElement !== qEl) {
    e.preventDefault();
    qEl.focus();
    return;
  }
  if (document.activeElement === qEl || chestSys.isAnyOverlayOpen()) return;
  if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(viewW / 2, viewH / 2, 1.25); schedule(); }
  else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomAt(viewW / 2, viewH / 2, 0.8); schedule(); }
  else if (e.key === "0") { e.preventDefault(); fit(); schedule(); }
  else if (["1", "2", "3", "4"].includes(e.key)) {
    const fam = FAMILY_ORDER[Number(e.key) - 1];
    const [tx, ty] = polar(FAMILIES[fam].dirDeg, 480);
    panTo(tx, ty, 0.72);
  }
});

// Инициализация и синхронизация с общим состоянием
subscribe(() => {
  paintHud();
  chestSys.renderAll();
  if (activeMode === "transmute") transmuteView.render();
  schedule();
});
renderFamilyChips();
paintHud();
paintPlanBar();
chestSys.renderAll();
syncModeInd();
syncLayout();
fit();
schedule();
