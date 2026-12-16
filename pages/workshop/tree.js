import { get, commit } from "../../assets/js/core/state.js";
import { FAMILIES, ASPECTS } from "../../assets/js/core/aspects.js";
import {
  BRANCHES,
  NODE_COUNT,
  SEAL_BONUS,
  ESSENCE_BONUS,
  TRANSMUTE_DISCOUNT,
  CYCLE_PRICE,
  nodeId,
  nodeKind,
  nodeCost,
  treeMods,
  familyAspects,
  planEssenceSpend,
  planEachEssence,
  nextSlot,
  heartOpen,
  performBuy,
  rebirth,
} from "../../assets/js/core/workshop.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { plural } from "../../assets/js/core/format.js";

const TOTAL_NODES = BRANCHES.length * (NODE_COUNT + 1) + 1; // 33
const VW = 920, VH = 670;
const HEART_PT = [460, 598];

// Кривые 4 ветвей от Сердца внизу вверх к 4 вершинам
const CURVES = {
  elements: [HEART_PT, [240, 520], [135, 320], [132, 84]],
  world:    [HEART_PT, [375, 512], [346, 315], [348, 84]],
  human:    [HEART_PT, [545, 512], [574, 315], [572, 84]],
  spirit:   [HEART_PT, [680, 520], [785, 320], [788, 84]],
};

const GLYPH = {
  essence: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.2C7.4 7.1 5.5 9.6 5.5 12.1a4.5 4.5 0 0 0 9 0c0-2.5-1.9-5-4.5-8.9Z"/></svg>',
  discount: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 5.5 14.5"/><circle cx="6.5" cy="6.5" r="1.7"/><circle cx="13.5" cy="13.5" r="1.7"/></svg>',
  chest: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="13" height="9" rx="1.8"/><path d="M3.5 10.5h13M6.5 7V5.4A1.9 1.9 0 0 1 8.4 3.5h3.2a1.9 1.9 0 0 1 1.9 1.9V7"/><circle cx="10" cy="10.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
  magnum: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.6 11.9 7.8 17.4 10 11.9 12.2 10 17.4 8.1 12.2 2.6 10 8.1 7.8Z"/><circle cx="10" cy="10" r="1.6" fill="currentColor" stroke="none"/></svg>',
  apex: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5 15.8 10 10 17.5 4.2 10Z"/><circle cx="10" cy="10" r="2" fill="currentColor" stroke="none"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.2 5.2 12.6a4.4 4.4 0 0 1 6.8-5.5 4.4 4.4 0 0 1 6.8 5.5Z"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>',
  seal: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><circle cx="10" cy="10" r="3.4"/><circle cx="10" cy="10" r="1" fill="currentColor" stroke="none"/></svg>',
};

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function bez(pts, t) {
  const [p0, p1, p2, p3] = pts, u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

// Координаты всех 33 узлов
const LAYOUT = (() => {
  const nodes = {};
  const paths = {};
  const tOf = (slot) => (slot === "apex" ? 1 : 0.14 + (slot - 1) * (0.74 / (NODE_COUNT - 1)));
  for (const fam of BRANCHES) {
    const pts = CURVES[fam];
    paths[fam] = "M" + pts[0][0] + " " + pts[0][1] + " C" + pts[1][0] + " " + pts[1][1] + " " + pts[2][0] + " " + pts[2][1] + " " + pts[3][0] + " " + pts[3][1];
    for (let k = 1; k <= NODE_COUNT; k++) {
      const [x, y] = bez(pts, tOf(k));
      nodes[nodeId(fam, k)] = { id: nodeId(fam, k), family: fam, slot: k, x, y, t: tOf(k) };
    }
    const [ax, ay] = bez(pts, 1);
    nodes[nodeId(fam, "apex")] = { id: nodeId(fam, "apex"), family: fam, slot: "apex", x: ax, y: ay, t: 1 };
  }
  nodes.heart = { id: "heart", family: null, slot: "heart", x: HEART_PT[0], y: HEART_PT[1], t: 0 };
  return { nodes, paths };
})();

const state = {
  selectedId: null, // выбранный узел для поповера
  mobileBranch: "elements", // ветвь в вертикальной ленте на узких экранах
  confirmRebirth: false,
  echoFx: null, // { x, y, family, id } — одноразовый импульс «эха» к Сердцу
};

let rootEl = null;
let helpers = { toast: () => {} };

/* ---------- Данные и состояния узла ---------- */
function nodeInfo(id) {
  const n = LAYOUT.nodes[id];
  if (!n) return null;
  const w = get().workshop || {};
  const tree = w.tree || {};
  const ess = w.ess || {};
  const echo = w.echo || 0;
  const cycle = w.cycle || 0;
  const cost = nodeCost(n.slot, cycle);
  const opened = !!tree[id];

  let isNext = false;
  let essPlan = {};
  let essOk = true;
  let essHave = 0;

  if (n.slot === "heart") {
    isNext = !opened && heartOpen(tree);
  } else {
    isNext = !opened && nextSlot(tree, n.family) === n.slot;
    if (n.slot === "apex") {
      essPlan = planEachEssence(ess, n.family, cost.essEach);
      essOk = !!essPlan;
    } else if (cost.ess > 0) {
      essPlan = planEssenceSpend(ess, n.family, cost.ess);
      essOk = !!essPlan;
      essHave = familyAspects(n.family).reduce((acc, k) => acc + (ess[k] || 0), 0);
    }
  }

  const echoOk = echo >= cost.echo;
  const canBuy = isNext && echoOk && essOk;
  const status = opened ? "open" : canBuy ? "avail" : isNext ? "next" : "locked";

  let glyphKey = "essence";
  let title = "";
  let desc = "";
  let rewardTag = "";

  if (n.slot === "heart") {
    glyphKey = "heart";
    title = "Сердце Древа Эха";
    desc = "Кульминация цикла. Дарует Сундук Откровения с гарантированной новой Божественной картиной и открывает Перерождение.";
    rewardTag = "Сундук Откровения (Божественная)";
  } else if (n.slot === "apex") {
    const fLabel = FAMILIES[n.family].label;
    glyphKey = "apex";
    title = "Вершина · " + fLabel;
    desc = "Завершает ветвь «" + fLabel + "» и выдаёт Сундук Откровения (карта ≥ VI, 20% шанс Божественной, гарант на 3-м).";
    rewardTag = "Сундук Откровения";
  } else {
    const kind = nodeKind(n.family, n.slot);
    const fLabel = FAMILIES[n.family].label;
    if (kind.bonus === "magnum") {
      glyphKey = "magnum";
      title = "Magnum opus";
      desc = "Открывает ступень трансмутации VI → VII (Возвышенные в Легендарную, раз в 7 дней) и выдаёт Сундук Эха ветви «" + fLabel + "».";
      rewardTag = "VI → VII + Сундук Эха";
    } else if (kind.bonus === "essence") {
      glyphKey = kind.chest ? "chest" : "essence";
      title = "+10% эссенций · " + fLabel;
      desc = "Навсегда в этом цикле усиливает выход эссенций семейства «" + fLabel + "» в Перегонке на +" + Math.round(ESSENCE_BONUS * 100) + "% (множителем)." +
        (kind.chest ? " Дополнительно выдаёт Сундук Эха." : "");
      rewardTag = kind.chest ? "+10% эссенций · Сундук Эха" : "+10% эссенций";
    } else {
      glyphKey = kind.chest ? "chest" : "discount";
      title = "−15% платы трансмутации";
      desc = "Снижает цену трансмутации в осколках на " + Math.round(TRANSMUTE_DISCOUNT * 100) + "% (множителем ×0.85)." +
        (kind.chest ? " Дополнительно выдаёт Сундук Эха." : "");
      rewardTag = kind.chest ? "−15% осколков · Сундук Эха" : "−15% осколков";
    }
  }

  return {
    ...n, cost, opened, isNext, echoOk, essOk, essPlan, essHave, echo, ess,
    canBuy, status, glyphKey, title, desc, rewardTag,
  };
}

function openedCount(tree) {
  let n = 0;
  for (const id of Object.keys(LAYOUT.nodes)) if (tree && tree[id]) n++;
  return n;
}

function branchProgress(tree, fam) {
  let n = 0;
  for (let k = 1; k <= NODE_COUNT; k++) if (tree && tree[nodeId(fam, k)]) n++;
  if (tree && tree[nodeId(fam, "apex")]) n++;
  return n;
}

/* ---------- Действия ---------- */
function buyNode(id) {
  const info = nodeInfo(id);
  if (!info || !info.canBuy) return;
  const res = performBuy(info.family, info.slot, { save: false, autoRebirth: false });
  if (!res.ok) {
    helpers.toast("Не удалось открыть узел: " + esc(res.error || "ошибка"));
    return;
  }
  state.echoFx = { x: info.x, y: info.y, family: info.family, id: info.id };
  commit();
  const chestNote = res.chest === "revelation"
    ? " · получен <b>Сундук Откровения</b>"
    : res.chest === "echo"
      ? " · получен <b>Сундук Эха</b>"
      : "";
  helpers.toast("Открыт узел «" + esc(info.title) + "»" + chestNote, 3400);
}

function executeRebirth() {
  const res = rebirth(true);
  if (!res.ok) {
    helpers.toast("Перерождение недоступно: " + esc(res.error || "нужно Сердце"));
    return;
  }
  state.confirmRebirth = false;
  state.selectedId = null;
  helpers.toast("Перерождение завершено · Печать <b>×" + res.seals + "</b> (+" + Math.round((Math.pow(1 + SEAL_BONUS, res.seals) - 1) * 100) + "% к Перегонке)", 4000);
  updateDynamic();
}

/* ---------- Анимация «эха» (тонкие круги от узла к Сердцу) ---------- */
function playEchoRipple(svgEl, fx) {
  if (!svgEl || !fx || reducedMotion()) return;
  const layer = svgEl.querySelector("#tr-fx-layer");
  if (!layer) return;
  const color = fx.family && FAMILIES[fx.family] ? FAMILIES[fx.family].css : "var(--text)";
  const NS = "http://www.w3.org/2000/svg";

  // 3 тонких расходящихся круга от открытого узла
  for (let i = 0; i < 3; i++) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", fx.x.toFixed(1));
    c.setAttribute("cy", fx.y.toFixed(1));
    c.setAttribute("r", "18");
    c.setAttribute("class", "tr-echo-ring");
    c.style.setProperty("--ec", color);
    c.style.animationDelay = (i * 140) + "ms";
    layer.appendChild(c);
    setTimeout(() => c.remove(), 1250 + i * 140);
  }

  // Волна к Сердцу вдоль кривой ветви (если это не само Сердце)
  if (fx.id !== "heart" && fx.family && CURVES[fx.family]) {
    const pts = CURVES[fx.family];
    const tStart = LAYOUT.nodes[fx.id].t;
    const steps = 4;
    for (let s = 1; s <= steps; s++) {
      const t = tStart * (1 - s / steps);
      const [px, py] = bez(pts, t);
      const ring = document.createElementNS(NS, "circle");
      ring.setAttribute("cx", px.toFixed(1));
      ring.setAttribute("cy", py.toFixed(1));
      ring.setAttribute("r", s === steps ? "24" : "10");
      ring.setAttribute("class", s === steps ? "tr-echo-ring is-heart" : "tr-echo-ring is-hop");
      ring.style.setProperty("--ec", color);
      ring.style.animationDelay = (140 + s * 110) + "ms";
      layer.appendChild(ring);
      setTimeout(() => ring.remove(), 1350 + s * 110);
    }
  }
}

/* ---------- HTML-рендер ---------- */
function renderProgressBar() {
  const w = get().workshop || {};
  const tree = w.tree || {};
  const mods = treeMods(w);
  const done = openedCount(tree);
  const pct = ((done / TOTAL_NODES) * 100).toFixed(1);
  const sealPct = Math.round((Math.pow(1 + SEAL_BONUS, mods.seals) - 1) * 100);
  const canReborn = !!tree.heart;
  const nextMult = Math.pow(CYCLE_PRICE, (mods.cycle || 0) + 1);

  const bonusChips = [];
  if (mods.discount > 0) bonusChips.push("Трансмутация −" + Math.round((1 - Math.pow(1 - TRANSMUTE_DISCOUNT, mods.discount)) * 100) + "%");
  if (mods.magnum) bonusChips.push("Magnum opus");
  for (const fam of BRANCHES) {
    if (mods.essenceNodes[fam] > 0) {
      bonusChips.push(FAMILIES[fam].label + " +" + Math.round((Math.pow(1 + ESSENCE_BONUS, mods.essenceNodes[fam]) - 1) * 100) + "%");
    }
  }

  return '<div class="tr-top">' +
    '<div class="tr-prog-main">' +
      '<div class="tr-stat-row">' +
        '<div class="tr-stat"><span class="eyebrow">Цикл ' + ((mods.cycle || 0) + 1) + '</span><b>' + done + ' <small>/ ' + TOTAL_NODES + ' узлов</small></b></div>' +
        '<div class="tr-stat"><span class="eyebrow">Печати</span><b class="tr-seal-v">' + GLYPH.seal + " " + mods.seals + (mods.seals > 0 ? " <small>+" + sealPct + "%</small>" : "") + "</b></div>" +
        '<div class="tr-stat"><span class="eyebrow">Эхо</span><b>' + fmt(w.echo || 0) + "</b></div>" +
      "</div>" +
      '<div class="tr-meter" aria-label="Прогресс цикла ' + done + ' из ' + TOTAL_NODES + '"><i style="--p:' + pct + '%"></i></div>' +
      (bonusChips.length ? '<div class="tr-bonuses">' + bonusChips.map((b) => "<span>" + esc(b) + "</span>").join("") + "</div>" : "") +
    "</div>" +
    '<div class="tr-reborn-col">' +
      '<button class="btn' + (canReborn ? "" : " ghost") + ' sm" id="tr-reborn-btn" type="button"' + (canReborn ? "" : " disabled title=\"Откройте Сердце Древа Эха, чтобы начать новый цикл\"") + ">Перерождение</button>" +
      '<span class="tr-reborn-hint">' + (canReborn ? "Сердце открыто — готов новый цикл" : "После открытия Сердца") + "</span>" +
    "</div>" +
  "</div>" +
  (state.confirmRebirth && canReborn
    ? '<div class="tr-confirm" role="dialog" aria-label="Подтверждение перерождения">' +
        '<div class="tr-confirm-copy">' +
          '<p class="eyebrow">Перерождение · цикл ' + ((mods.cycle || 0) + 2) + "</p>" +
          "<h4>Начать новый цикл <em>Древа Эха</em>?</h4>" +
          "<ul>" +
            "<li>Все 33 узла Древа сбросятся — ветви и их сундуки откроются заново.</li>" +
            "<li>Печать вырастет до <b>×" + (mods.seals + 1) + "</b> (+" + Math.round((Math.pow(1 + SEAL_BONUS, mods.seals + 1) - 1) * 100) + "% к Эху и эссенциям Перегонки).</li>" +
            "<li>Цены узлов следующего цикла составят <b>×" + nextMult.toFixed(2).replace(/\.00$/, "") + "</b> от базовых.</li>" +
            "<li>Накопленные Эхо, эссенции, коллекция и нераскрытые сундуки сохраняются.</li>" +
          "</ul>" +
        "</div>" +
        '<div class="tr-confirm-acts">' +
          '<button class="btn sm" type="button" data-tr-do-rebirth="1">Подтвердить Перерождение</button>' +
          '<button class="btn ghost sm" type="button" data-tr-cancel-rebirth="1">Отмена</button>' +
        "</div>" +
      "</div>"
    : "");
}

function renderSvgTree() {
  const w = get().workshop || {};
  const tree = w.tree || {};

  // Фоновая архитектурная сетка (концентрические дуги от Сердца)
  const guides = [150, 275, 400, 525].map((r) =>
    '<circle cx="' + HEART_PT[0] + '" cy="' + HEART_PT[1] + '" r="' + r + '" stroke="var(--border)" stroke-width="0.9" stroke-dasharray="2 5" opacity="0.72"/>'
  ).join("");

  // Линии 4 ветвей (базовая + заполненная часть прогресса)
  const branchPaths = BRANCHES.map((fam) => {
    const fc = FAMILIES[fam].css;
    const prog = branchProgress(tree, fam);
    const ratio = prog === 0 ? 0 : prog === NODE_COUNT + 1 ? 1 : LAYOUT.nodes[nodeId(fam, prog)].t;
    const dashOffset = (1 - ratio).toFixed(4);
    return '<path class="tr-path-bg" d="' + LAYOUT.paths[fam] + '"/>' +
      '<path class="tr-path-lit" d="' + LAYOUT.paths[fam] + '" pathLength="1" stroke="' + fc + '" stroke-dasharray="1" stroke-dashoffset="' + dashOffset + '"/>';
  }).join("");

  // Заголовки 4 ветвей над вершинами
  const headers = BRANCHES.map((fam) => {
    const apex = LAYOUT.nodes[nodeId(fam, "apex")];
    const f = FAMILIES[fam];
    const prog = branchProgress(tree, fam);
    const leftPct = (apex.x / VW * 100).toFixed(2);
    return '<div class="tr-fam-head" style="left:' + leftPct + '%;--fc:' + f.css + '">' +
      '<i class="fdot" aria-hidden="true"></i>' +
      "<span>" + esc(f.label) + "</span>" +
      "<small>" + prog + "/8</small>" +
    "</div>";
  }).join("");

  // Кнопки 33 узлов
  const nodeBtns = Object.keys(LAYOUT.nodes).map((id) => {
    const info = nodeInfo(id);
    const leftPct = (info.x / VW * 100).toFixed(2);
    const topPct = (info.y / VH * 100).toFixed(2);
    const fc = info.family ? FAMILIES[info.family].css : "var(--text)";
    const isApex = info.slot === "apex";
    const isHeart = info.slot === "heart";
    const hasChest = !isHeart && !isApex && nodeKind(info.family, info.slot).chest;
    const sel = state.selectedId === id;
    const cls = "tr-node is-" + info.status +
      (isApex ? " is-apex" : "") +
      (isHeart ? " is-heart" : "") +
      (info.glyphKey === "magnum" ? " is-magnum" : "") +
      (sel ? " is-selected" : "");
    return '<button class="' + cls + '" type="button" data-tr-node="' + id + '" style="left:' + leftPct + "%;top:" + topPct + "%;--fc:" + fc + '" aria-label="' + esc(info.title) + '" aria-expanded="' + sel + '" title="' + esc(info.title + " · " + info.rewardTag) + '">' +
      '<span class="tr-node-g">' + GLYPH[info.glyphKey] + "</span>" +
      (hasChest && info.glyphKey !== "chest" ? '<span class="tr-node-dot" aria-hidden="true"></span>' : "") +
      (isHeart ? '<span class="tr-heart-lbl">Сердце</span>' : "") +
    "</button>";
  }).join("");

  return '<div class="tr-canvas-wrap">' +
    '<div class="tr-canvas" id="tr-canvas">' +
      '<svg class="tr-svg" id="tr-svg" viewBox="0 0 ' + VW + " " + VH + '" fill="none" aria-hidden="true">' +
        guides +
        branchPaths +
        '<g id="tr-fx-layer"></g>' +
      "</svg>" +
      headers +
      nodeBtns +
      renderPopover() +
    "</div>" +
    '<div class="tr-legend">' +
      '<span class="tr-leg"><i class="tr-leg-s is-locked"></i>Закрыт</span>' +
      '<span class="tr-leg"><i class="tr-leg-s is-avail"></i>Доступен</span>' +
      '<span class="tr-leg"><i class="tr-leg-s is-open"></i>Открыт</span>' +
      '<span class="tr-leg-sep">·</span>' +
      '<span class="tr-leg">' + GLYPH.essence + " Эссенции</span>" +
      '<span class="tr-leg">' + GLYPH.discount + " Скидка</span>" +
      '<span class="tr-leg">' + GLYPH.chest + " Сундук</span>" +
      '<span class="tr-leg">' + GLYPH.magnum + " Magnum opus</span>" +
      '<span class="tr-leg">' + GLYPH.apex + " Вершина</span>" +
    "</div>" +
  "</div>";
}

function renderPopover() {
  if (!state.selectedId) return "";
  const info = nodeInfo(state.selectedId);
  if (!info) return "";
  const fc = info.family ? FAMILIES[info.family].css : "var(--text)";

  // Позиция на десктопном SVG-холсте (уходит влево/вправо, чтобы не обрезаться)
  const rightSide = info.x > VW * 0.56;
  const nearTop = info.y < 160;
  const nearBottom = info.y > VH * 0.72;
  const leftPct = (info.x / VW * 100).toFixed(2);
  const topPct = (info.y / VH * 100).toFixed(2);

  const eyebrow = info.slot === "heart"
    ? "Сердце · узел 33"
    : info.slot === "apex"
      ? FAMILIES[info.family].label + " · Вершина"
      : FAMILIES[info.family].label + " · Узел " + info.slot + " из " + NODE_COUNT;

  // Разбор цены
  let essRow = "";
  if (info.slot === "apex") {
    const keys = familyAspects(info.family);
    const pills = keys.map((k) => {
      const a = ASPECTS[k];
      const have = info.ess[k] || 0;
      const ok = have >= info.cost.essEach;
      return '<span class="tr-epill' + (ok ? "" : " is-short") + '" style="--fc:' + fc + '"><i>' + a.glyph + "</i>" + esc(a.label) + " <b>" + fmt(have) + "/" + fmt(info.cost.essEach) + "</b></span>";
    }).join("");
    essRow = '<div class="tr-cost-block"><span class="tr-cost-l">По ' + fmt(info.cost.essEach) + ' каждой эссенции семейства</span><div class="tr-epills">' + pills + "</div></div>";
  } else if (info.cost.ess > 0) {
    const planHtml = info.essPlan
      ? Object.entries(info.essPlan).map(([k, v]) => {
          const a = ASPECTS[k];
          return '<span class="tr-epill" style="--fc:' + fc + '"><i>' + a.glyph + "</i>" + esc(a.label) + " <b>−" + fmt(v) + "</b></span>";
        }).join("")
      : "";
    essRow = '<div class="tr-cost-row' + (info.essOk ? "" : " is-short") + '">' +
      "<span>Эссенции «" + esc(FAMILIES[info.family].label) + "»</span>" +
      "<b>" + fmt(info.essHave) + " / " + fmt(info.cost.ess) + "</b>" +
    "</div>" +
    (planHtml ? '<div class="tr-epills">' + planHtml + "</div>" : "");
  } else if (info.slot === "heart") {
    const apexDone = BRANCHES.filter((f) => (get().workshop.tree || {})[nodeId(f, "apex")]).length;
    essRow = '<div class="tr-cost-row' + (apexDone === 4 ? "" : " is-short") + '">' +
      "<span>Четыре вершины</span><b>" + apexDone + " / 4</b>" +
    "</div>";
  }

  let btnHtml = "";
  if (info.opened) {
    btnHtml = '<div class="tr-pop-done">Узел открыт в этом цикле</div>';
  } else if (info.canBuy) {
    btnHtml = '<button class="btn sm tr-buy-btn" type="button" data-tr-buy="' + info.id + '">Открыть узел</button>';
  } else {
    const reason = !info.isNext
      ? (info.slot === "heart" ? "Откройте все 4 вершины" : "Сначала откройте предыдущий узел")
      : !info.echoOk
        ? "Не хватает " + fmt(info.cost.echo - info.echo) + " Эха"
        : "Не хватает эссенций семейства";
    btnHtml = '<button class="btn sm tr-buy-btn" type="button" disabled>' + esc(reason) + "</button>";
  }

  return '<div class="tr-pop' + (rightSide ? " is-left" : "") + (nearTop ? " is-below" : "") + (nearBottom ? " is-above" : "") + '" role="dialog" aria-label="' + esc(info.title) + '" style="left:' + leftPct + "%;top:" + topPct + "%;--fc:" + fc + '">' +
    '<div class="tr-pop-h">' +
      '<div><span class="eyebrow">' + esc(eyebrow) + "</span><h4>" + esc(info.title) + "</h4></div>" +
      '<button class="al-rm" type="button" data-tr-close-pop="1" aria-label="Закрыть">×</button>' +
    "</div>" +
    '<p class="tr-pop-d">' + esc(info.desc) + "</p>" +
    '<div class="tr-pop-cost">' +
      '<div class="tr-cost-row' + (info.echoOk || info.opened ? "" : " is-short") + '">' +
        '<span class="tr-cost-ic"><i class="ic-echo" aria-hidden="true"></i>Эхо</span>' +
        "<b>" + fmt(info.cost.echo) + (info.opened ? "" : " <small>(есть " + fmt(info.echo) + ")</small>") + "</b>" +
      "</div>" +
      essRow +
    "</div>" +
    btnHtml +
  "</div>";
}

/* ---------- Вертикальная лента по ветвям для узких экранов ---------- */
function renderVerticalRibbon() {
  const w = get().workshop || {};
  const tree = w.tree || {};
  const tabs = [...BRANCHES, "heart"].map((k) => {
    const on = state.mobileBranch === k;
    const isH = k === "heart";
    const f = !isH ? FAMILIES[k] : null;
    const label = isH ? "Сердце" : f.label;
    const badge = isH ? (tree.heart ? "1/1" : "0/1") : (branchProgress(tree, k) + "/8");
    return '<button class="tm-step tr-vtab" type="button" role="tab" aria-selected="' + on + '" data-tr-vbranch="' + k + '">' +
      (f ? '<i class="tm-rdot" style="--rc:' + f.css + '" aria-hidden="true"></i>' : "") +
      "<span>" + esc(label) + "</span><small>" + badge + "</small>" +
    "</button>";
  }).join("");

  let ids = [];
  let fc = "var(--text)";
  let ratio = 0;
  if (state.mobileBranch === "heart") {
    ids = ["heart"];
    ratio = tree.heart ? 1 : 0;
  } else {
    const fam = state.mobileBranch;
    fc = FAMILIES[fam].css;
    for (let k = 1; k <= NODE_COUNT; k++) ids.push(nodeId(fam, k));
    ids.push(nodeId(fam, "apex"));
    ratio = branchProgress(tree, fam) / (NODE_COUNT + 1);
  }

  const rows = ids.map((id, idx) => {
    const info = nodeInfo(id);
    const sel = state.selectedId === id;
    const stText = info.opened ? "Открыт" : info.canBuy ? "Доступен" : info.isNext ? "Нужны ресурсы" : "Закрыт";
    return '<li class="tr-vitem is-' + info.status + (sel ? " is-selected" : "") + '" style="--fc:' + fc + '">' +
      '<button class="tr-vbtn" type="button" data-tr-node="' + id + '" aria-expanded="' + sel + '">' +
        '<span class="tr-vdot">' + GLYPH[info.glyphKey] + "</span>" +
        '<span class="tr-vcopy">' +
          "<small>" + (info.slot === "heart" ? "Сердце" : info.slot === "apex" ? "Вершина" : "Узел 0" + (idx + 1)) + " · " + esc(stText) + "</small>" +
          "<b>" + esc(info.title) + "</b>" +
          "<span>" + esc(info.rewardTag) + "</span>" +
        "</span>" +
        '<span class="tr-vprice"><i class="ic-echo" aria-hidden="true"></i>' + fmt(info.cost.echo) + "</span>" +
      "</button>" +
      (sel ? '<div class="tr-vpop-slot">' + renderPopover() + "</div>" : "") +
    "</li>";
  }).join("");

  return '<div class="tr-vert">' +
    '<div class="tm-steps tr-vtabs" role="tablist" aria-label="Ветви Древа Эха">' + tabs + "</div>" +
    '<div class="tr-vspine-wrap" style="--fc:' + fc + ";--p:" + (ratio * 100).toFixed(1) + '%">' +
      (ids.length > 1 ? '<span class="tr-vspine" aria-hidden="true"><i></i></span>' : "") +
      '<ol class="tr-vlist">' + rows + "</ol>" +
    "</div>" +
  "</div>";
}

function updateDynamic() {
  if (!rootEl) return;
  const w = get().workshop || {};
  const tree = w.tree || {};

  const sideNum = rootEl.querySelector("#tr-side-num");
  if (sideNum) sideNum.textContent = openedCount(tree) + " / " + TOTAL_NODES;

  const progEl = rootEl.querySelector("#tr-prog-wrap");
  if (progEl) progEl.innerHTML = renderProgressBar();

  const deskEl = rootEl.querySelector("#tr-desk-wrap");
  if (deskEl) deskEl.innerHTML = renderSvgTree();

  const mobEl = rootEl.querySelector("#tr-mob-wrap");
  if (mobEl) mobEl.innerHTML = renderVerticalRibbon();

  if (state.echoFx) {
    const fx = state.echoFx;
    state.echoFx = null;
    playEchoRipple(rootEl.querySelector("#tr-svg"), fx);
  }
}

function bindEvents(container) {
  container.addEventListener("click", (e) => {
    const buyBtn = e.target.closest("[data-tr-buy]");
    if (buyBtn) { buyNode(buyBtn.dataset.trBuy); return; }

    if (e.target.closest("[data-tr-close-pop]")) {
      state.selectedId = null;
      updateDynamic();
      return;
    }

    const vbr = e.target.closest("[data-tr-vbranch]");
    if (vbr) {
      state.mobileBranch = vbr.dataset.trVbranch;
      state.selectedId = null;
      updateDynamic();
      return;
    }

    const nodeBtn = e.target.closest("[data-tr-node]");
    if (nodeBtn) {
      const id = nodeBtn.dataset.trNode;
      state.selectedId = state.selectedId === id ? null : id;
      updateDynamic();
      return;
    }

    if (e.target.closest("#tr-reborn-btn")) {
      state.confirmRebirth = !state.confirmRebirth;
      updateDynamic();
      return;
    }
    if (e.target.closest("[data-tr-cancel-rebirth]")) {
      state.confirmRebirth = false;
      updateDynamic();
      return;
    }
    if (e.target.closest("[data-tr-do-rebirth]")) {
      executeRebirth();
      return;
    }

    // Клик по пустому холсту закрывает поповер
    if (state.selectedId && !e.target.closest(".tr-pop")) {
      state.selectedId = null;
      updateDynamic();
    }
  });

  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && rootEl && !rootEl.hidden && (state.selectedId || state.confirmRebirth)) {
      state.selectedId = null;
      state.confirmRebirth = false;
      updateDynamic();
    }
  });
}

export function renderTreeTab(container, opts = {}) {
  helpers = { ...helpers, ...opts };
  if (rootEl !== container || !container.querySelector("#tr-desk-wrap")) {
    rootEl = container;
    container.innerHTML =
      '<div class="sec">' +
        '<div class="sec-h">' +
          '<p class="eyebrow">Четыре семейства</p>' +
          "<h2>Древо <em>Эха</em></h2>" +
          '<p class="sec-d">Сердце в основании питает четыре ветви — Стихии, Мир, Человек и Дух. Открывайте узлы за Эхо и эссенции, чтобы усиливать Мастерскую и получать сундуки.</p>' +
          '<div class="sec-side">Открыто узлов<b id="tr-side-num">0 / 33</b></div>' +
        "</div>" +
        '<div id="tr-prog-wrap"></div>' +
        '<div id="tr-desk-wrap" class="tr-desk-only"></div>' +
        '<div id="tr-mob-wrap" class="tr-mob-only"></div>' +
      "</div>";
    if (!container.dataset.trBound) {
      container.dataset.trBound = "1";
      bindEvents(container);
    }
  }
  updateDynamic();
}
