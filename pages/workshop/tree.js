// Мастерская · Древо Эха. Созвездие сундуков в духе Skyrim / Path of Exile: Исток → четыре ветви по 6 ступеней → Сердце.
// Механика (цены, слоты, исходы, сохранение) — assets/js/core/workshop.js; здесь только вид, камера и инспектор узла.
import { get } from "../../assets/js/core/state.js";
import { FAMILIES, ASPECTS } from "../../assets/js/core/aspects.js";
import { RARITIES, RARITY_FACE, normalizeRarity, rankIndex } from "../../assets/js/core/economy.js";
import {
  BRANCHES, BRANCH_STEPS, MAX_ACTIVE, PANDORA_MERCY,
  nodeById, nodeStatus, nodePool, angelPool, angelOffers, angelPrice, pandoraOptions, pandoraQuote,
  chestPrice, coverAspects, reservedCount,
  buyChest, placeCard, removeCard, autoFill, openChest,
} from "../../assets/js/core/workshop.js";
import { MUSEUM_PAINTINGS, museumPainting, imageUrl, IMG_W } from "../../assets/js/catalog/index.js";
import { buildCard } from "../../assets/js/cards.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { openPainting } from "../../assets/js/painting-modal.js";
import { mountChestStage, toCardInput } from "./reveal.js";

const COPY = {
  eyebrow: "Древо Эха",
  title: "Древо <em>Эха</em>",
  lead: "Каждый узел — сундук. Купите его за монеты, заполните слоты своими картами с нужными аспектами и выберите исход. Пройденный узел зажигает путь к следующему, четыре вершины открывают Сердце.",
  buy: "Купить сундук",
  free: "Забрать бесплатно",
  auto: "Подобрать автоматически",
  full: "Уже три активных сундука. Сначала откройте один из них.",
  closed: "Сначала пройдите предыдущий узел ветви.",
  heartClosed: "Сердце откроется, когда пройдены все четыре вершины.",
  spent: "Карты из слотов будут потрачены. Вернуть их нельзя.",
  plainT: "Обычный исход",
  plainGet: "карту гарантированной редкости из пула узла",
  plainRisk: "ничем — монеты не списываются",
  angelT: "Ангельское провидение",
  angelGet: "карту на ступень выше из пула, который виден заранее",
  angelRisk: "монетами. Если работа уже есть, повтор станет осколками",
  angelPick: "Выберите одну из трёх работ VIII, которых у вас нет.",
  angelNo: "Для Сердца этот путь закрыт.",
  pandoraT: "Ящик Пандоры",
  pandoraGet: "несколько карт. В среднем около 110% ценности гарантии",
  pandoraRisk: "обычный исход скромнее гарантии. Ниже 70% ценности не опустится — разницу вернут осколками",
  mercy: "Милость",
  confirm: "Открыть сундук",
  cancel: "Назад",
  divine: "Божественные работы",
  noCards: "Подходящих карт нет. Их приносят паки Магазина и трансмутация.",
  pool: "Пул награды",
  recipe: "Рецепт",
};

// Имена узлов — только подписи, механика узла от них не зависит.
const NAMES = {
  elements: ["Искра", "Прилив", "Пламя", "Буря", "Горнило", "Первостихия"],
  world: ["Тропа", "Сад", "Долина", "Горы", "Небосвод", "Земной круг"],
  human: ["Взгляд", "Жест", "Портрет", "Память", "Эпоха", "Лик мастера"],
  spirit: ["Тишина", "Сон", "Видение", "Молитва", "Откровение", "Безмолвие"],
};
const NOTABLE = new Set([3, 6]);
const TIER_LABEL = { minor: "малый узел", notable: "значимый узел", keystone: "краеугольный камень", origin: "исток" };

/* ---------- геометрия созвездия (мировые координаты, px) ---------- */
const W = 1200, H = 1040;
const ORIGIN = [600, 948];
const HEART = [600, 104];
const CURVES = {
  elements: [ORIGIN, [372, 900], [118, 640], [176, 292]],
  world:    [ORIGIN, [524, 812], [372, 578], [428, 262]],
  human:    [ORIGIN, [676, 812], [828, 578], [772, 262]],
  spirit:   [ORIGIN, [828, 900], [1082, 640], [1024, 292]],
};
const T_OF = (step) => (step === 0 ? 0 : 0.17 + (step - 1) * (0.83 / (BRANCH_STEPS - 1)));

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function splitAt(pts, t) {
  const [p0, p1, p2, p3] = pts;
  const a = lerp(p0, p1, t), b = lerp(p1, p2, t), c = lerp(p2, p3, t), d = lerp(a, b, t), e = lerp(b, c, t), f = lerp(d, e, t);
  return [[p0, a, d, f], [f, e, c, p3]];
}
function segment(pts, t0, t1) {
  const right = t0 > 0 ? splitAt(pts, t0)[1] : pts;
  return t1 >= 1 && t0 === 0 ? pts : splitAt(right, (t1 - t0) / (1 - t0))[0];
}
const r1 = (v) => Math.round(v * 10) / 10;
const dOf = (c) => "M" + r1(c[0][0]) + " " + r1(c[0][1]) + "C" + r1(c[1][0]) + " " + r1(c[1][1]) + " " + r1(c[2][0]) + " " + r1(c[2][1]) + " " + r1(c[3][0]) + " " + r1(c[3][1]);

const LAYOUT = (() => {
  const nodes = { origin: { id: "origin", family: null, step: -1, x: ORIGIN[0], y: ORIGIN[1], tier: "origin" } };
  const segs = [];
  for (const fam of BRANCHES) {
    const pts = CURVES[fam];
    for (let step = 1; step <= BRANCH_STEPS; step++) {
      const seg = segment(pts, T_OF(step - 1), T_OF(step));
      const p = seg[3];
      nodes[fam + "-" + step] = { id: fam + "-" + step, family: fam, step, x: p[0], y: p[1], tier: NOTABLE.has(step) ? "notable" : "minor" };
      segs.push({ fam, step, to: fam + "-" + step, from: step === 1 ? "origin" : fam + "-" + (step - 1), d: dOf(seg) });
    }
  }
  nodes.heart = { id: "heart", family: null, step: 0, x: HEART[0], y: HEART[1], tier: "keystone" };
  const crown = BRANCHES.map((fam) => {
    const a = nodes[fam + "-" + BRANCH_STEPS];
    const c = [[a.x, a.y], [a.x, a.y - 120], [HEART[0] + (a.x - HEART[0]) * 0.32, HEART[1] + 96], HEART];
    return { fam, from: a.id, d: dOf(c) };
  });
  // паутина: тонкие связи между соседними ветвями на ступенях 2 и 4 (декор, как в PoE)
  const web = [];
  for (const step of [2, 4]) for (let i = 0; i < BRANCHES.length - 1; i++) {
    const a = nodes[BRANCHES[i] + "-" + step], b = nodes[BRANCHES[i + 1] + "-" + step];
    const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 26;
    web.push("M" + r1(a.x) + " " + r1(a.y) + "Q" + r1(mx) + " " + r1(my) + " " + r1(b.x) + " " + r1(b.y));
  }
  return { nodes, segs, crown, web };
})();

const DECO = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let stars = "";
  for (let i = 0; i < 120; i++) {
    const x = rnd() * W, y = rnd() * H, r = rnd() < 0.12 ? 1.6 : 0.5 + rnd() * 0.8, o = 0.18 + rnd() * 0.5;
    stars += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(r) + '" opacity="' + r1(o) + '"/>';
  }
  const rings = [250, 520, 800].map((r) => '<circle cx="' + ORIGIN[0] + '" cy="' + ORIGIN[1] + '" r="' + r + '"/>').join("");
  const glows = BRANCHES.map((f) => {
    const a = LAYOUT.nodes[f + "-4"];
    return '<circle cx="' + r1(a.x) + '" cy="' + r1(a.y) + '" r="210" fill="url(#sk-g-' + f + ')"/>';
  }).join("");
  const grads = BRANCHES.map((f) => '<radialGradient id="sk-g-' + f + '"><stop offset="0" stop-color="' + FAMILIES[f].color + '" stop-opacity=".2"/><stop offset="1" stop-color="' + FAMILIES[f].color + '" stop-opacity="0"/></radialGradient>').join("") +
    '<radialGradient id="sk-g-heart"><stop offset="0" stop-color="#f5c542" stop-opacity=".22"/><stop offset="1" stop-color="#f5c542" stop-opacity="0"/></radialGradient>';
  return '<defs>' + grads + '</defs><g class="sk-glows">' + glows + '<circle cx="' + HEART[0] + '" cy="' + HEART[1] + '" r="190" fill="url(#sk-g-heart)"/></g>' +
    '<g class="sk-rings">' + rings + '</g><g class="sk-stars">' + stars + "</g>" +
    '<g class="sk-web">' + LAYOUT.web.map((d) => '<path d="' + d + '"/>').join("") + "</g>";
})();

/* ---------- состояние вида ---------- */
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ui = { selectedId: "elements-1", slot: null, fate: null, pickId: null, n: 3, extras: false, rar: "", busy: false, focus: "all" };
const cam = { x: 0, y: 0, s: 1, touched: false, fitted: false };
const ZMIN = 0.4, ZMAX = 2.2;
let rootEl = null, stageEl = null, worldEl = null;
let helpers = { toast: () => {} };

const face = (r) => RARITY_FACE[normalizeRarity(r)] || RARITY_FACE.common;
const famOf = (id) => (LAYOUT.nodes[id] ? LAYOUT.nodes[id].family : null);
const fcOf = (id) => (famOf(id) ? FAMILIES[famOf(id)].css : "var(--rar-legendary)");
function nodeName(id) {
  if (id === "origin") return "Исток";
  if (id === "heart") return "Сердце галереи";
  const n = nodeById(id);
  return n ? NAMES[n.family][n.step - 1] : id;
}
function condText(c) {
  const bits = [];
  if (c.aspect) bits.push(ASPECTS[c.aspect] ? ASPECTS[c.aspect].label : c.aspect);
  else if (c.family && FAMILIES[c.family]) bits.push("семейство «" + FAMILIES[c.family].label + "»");
  bits.push(c.minRarity ? "от " + face(c.minRarity).rank : "любая редкость");
  if (c.main) bits.push("главный аспект");
  return bits.join(" · ");
}
function condGlyph(c) {
  if (c.aspect && ASPECTS[c.aspect]) return ASPECTS[c.aspect].glyph;
  return '<i class="sk-fdot" style="--fc:' + (c.family && FAMILIES[c.family] ? FAMILIES[c.family].css : "var(--text-dim)") + '"></i>';
}
const ownedMap = () => get().owned || {};
function freeOf(id) {
  const rec = ownedMap()[id];
  return Math.max(0, ((rec && rec.n) || 0) - reservedCount(id));
}
const wsState = () => get().workshop || { active: [], nodes: {}, pandoraMercy: 0 };

function phaseName(st) {
  if (st.phase === "ready") return "Готов к открытию";
  if (st.phase === "progress") return "Собирается · " + st.filled + " из " + st.need;
  if (st.phase === "available") return st.cleared ? "Можно купить снова" : "Доступен";
  return "Закрыт";
}
const thumb = (id, cls = "sk-thumb") => {
  const p = museumPainting(id);
  const src = imageUrl(id, IMG_W.tile);
  return '<button type="button" class="' + cls + '" data-open="' + esc(id) + '" title="' + esc(p ? p.title : id) + '" aria-label="' + esc(p ? p.title : id) + '">' +
    (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : "") + "</button>";
};

/* ---------- рисование древа ---------- */
function renderLinks(w) {
  const cleared = (id) => !!(w.nodes && w.nodes[id]);
  let out = "";
  for (const s of LAYOUT.segs) {
    const st = nodeStatus(s.to, w);
    const cls = cleared(s.to) ? "is-lit" : st.phase !== "closed" ? "is-open" : "is-dark";
    if (cls === "is-lit") out += '<path class="sk-glow" d="' + s.d + '" style="--fc:' + FAMILIES[s.fam].css + '"/>';
    out += '<path class="sk-link ' + cls + '" d="' + s.d + '" style="--fc:' + FAMILIES[s.fam].css + '"/>';
  }
  for (const c of LAYOUT.crown) {
    const cls = cleared("heart") ? "is-lit" : cleared(c.from) ? "is-open" : "is-dark";
    if (cls === "is-lit") out += '<path class="sk-glow sk-crown" d="' + c.d + '"/>';
    out += '<path class="sk-link sk-crown ' + cls + '" d="' + c.d + '" style="--fc:' + FAMILIES[c.fam].css + '"/>';
  }
  return out;
}

function renderNodes(w) {
  let html = "";
  for (const id of Object.keys(LAYOUT.nodes)) {
    const pos = LAYOUT.nodes[id];
    const sel = ui.selectedId === id;
    if (id === "origin") {
      html += '<button type="button" class="sk-node t-origin is-cleared' + (sel ? " is-selected" : "") + '" data-tr-node="origin" style="left:' + r1(pos.x) + "px;top:" + r1(pos.y) + 'px" aria-label="Исток: обзор древа" aria-pressed="' + sel + '">' +
        '<span class="sk-core"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3v18M3 12h18M6 6l12 12M18 6 6 18"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/></svg></span>' +
        '<span class="sk-lbl"><b>Исток</b><small>обзор</small></span></button>';
      continue;
    }
    const node = nodeById(id);
    const st = nodeStatus(id, w);
    const f = face(node.guarantee);
    const fam = pos.family ? FAMILIES[pos.family] : null;
    const cls = "sk-node t-" + pos.tier + " is-" + st.phase + (st.cleared ? " is-cleared" : "") + (sel ? " is-selected" : "");
    const prog = st.phase === "progress" || st.phase === "ready"
      ? '<svg class="sk-prog" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength="100" stroke-dasharray="' + Math.round((st.filled / st.need) * 100) + ' 100"/></svg>'
      : "";
    const label = nodeName(id) + ", " + (fam ? fam.label + ", " : "") + "гарантия " + f.rank + ", " + phaseName(st) + (st.cleared ? ", пройден " + st.cleared : "");
    html += '<button type="button" class="' + cls + '" data-tr-node="' + id + '" style="left:' + r1(pos.x) + "px;top:" + r1(pos.y) + "px;--fc:" + fcOf(id) + ";--rc:" + f.css + '" aria-label="' + esc(label) + '" aria-pressed="' + sel + '">' +
      prog + '<span class="sk-core"><span class="sk-rank">' + (id === "heart" ? "VIII" : f.rank) + "</span></span>" +
      (st.cleared ? '<span class="sk-x">×' + st.cleared + "</span>" : "") +
      '<span class="sk-lbl"><b>' + esc(nodeName(id)) + "</b><small>" + esc(fam ? fam.label + " · " + f.rank : "краеугольный камень") + "</small></span>" +
    "</button>";
  }
  for (const fam of BRANCHES) {
    const apex = LAYOUT.nodes[fam + "-" + BRANCH_STEPS];
    const done = Array.from({ length: BRANCH_STEPS }, (_, i) => (w.nodes && w.nodes[fam + "-" + (i + 1)]) ? 1 : 0).reduce((a, b) => a + b, 0);
    html += '<div class="sk-head" style="left:' + r1(apex.x) + "px;top:" + r1(apex.y - 78) + "px;--fc:" + FAMILIES[fam].css + '"><span>' + esc(FAMILIES[fam].label) + "</span><small>" + done + " / " + BRANCH_STEPS + "</small></div>";
  }
  return html;
}

function countCleared(w) {
  let n = 0;
  for (const id of Object.keys(LAYOUT.nodes)) if (id !== "origin" && w.nodes && w.nodes[id]) n++;
  return n;
}

/* ---------- камера ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function applyCam(anim) {
  if (!worldEl) return;
  worldEl.classList.toggle("is-anim", !!anim && !reducedMotion());
  worldEl.style.transform = "translate(" + r1(cam.x) + "px," + r1(cam.y) + "px) scale(" + cam.s.toFixed(4) + ")";
  stageEl.classList.toggle("z-near", cam.s >= 1.15);
  stageEl.classList.toggle("z-far", cam.s < 0.62);
  const z = stageEl.querySelector("[data-sk-zv]");
  if (z) z.textContent = Math.round(cam.s * 100) + "%";
}
function boundsOf(ids, padTop = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const id of ids) { const p = LAYOUT.nodes[id]; x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x: x0 - 70, y: y0 - 70 - padTop, w: x1 - x0 + 140, h: y1 - y0 + 140 + padTop + 20 };
}
function fitTo(b, anim = true, maxS = 1.35) {
  if (!stageEl) return;
  const r = stageEl.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const pad = 28;
  const s = clamp(Math.min((r.width - pad * 2) / b.w, (r.height - pad * 2) / b.h), ZMIN, maxS);
  cam.s = s;
  cam.x = r.width / 2 - (b.x + b.w / 2) * s;
  cam.y = r.height / 2 - (b.y + b.h / 2) * s;
  applyCam(anim);
}
const ALL_IDS = () => Object.keys(LAYOUT.nodes);
function focusOn(key, anim = true) {
  ui.focus = key;
  if (key === "all") return fitTo(boundsOf(ALL_IDS(), 60), anim);
  if (key === "heart") return fitTo(boundsOf(["heart", ...BRANCHES.map((f) => f + "-" + BRANCH_STEPS)], 60), anim, 1.25);
  const ids = Array.from({ length: BRANCH_STEPS }, (_, i) => key + "-" + (i + 1));
  fitTo(boundsOf(["origin", ...ids], 60), anim, 1.2);
}
function centerOn(id, anim = true) {
  const p = LAYOUT.nodes[id]; if (!p || !stageEl) return;
  const r = stageEl.getBoundingClientRect();
  cam.s = Math.max(cam.s, 0.9);
  cam.x = r.width / 2 - p.x * cam.s;
  cam.y = r.height / 2 - p.y * cam.s;
  applyCam(anim);
}
function zoomAt(px, py, factor, anim = false) {
  const ns = clamp(cam.s * factor, ZMIN, ZMAX);
  cam.x = px - (px - cam.x) * (ns / cam.s);
  cam.y = py - (py - cam.y) * (ns / cam.s);
  cam.s = ns; cam.touched = true;
  applyCam(anim);
}
function zoomCenter(factor) {
  const r = stageEl.getBoundingClientRect();
  zoomAt(r.width / 2, r.height / 2, factor, true);
}
function nextStepOf(fam, w) {
  for (let i = 1; i <= BRANCH_STEPS; i++) {
    const id = fam + "-" + i;
    const st = nodeStatus(id, w);
    if (st.phase === "progress" || st.phase === "ready") return id;
    if (!st.cleared) return id;
  }
  return fam + "-" + BRANCH_STEPS;
}

function bindCamera() {
  let drag = null, suppress = false;
  stageEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".sk-ctl")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  });
  stageEl.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 4) {
      drag.moved = true;
      try { stageEl.setPointerCapture(drag.id); } catch (err) {}
      stageEl.classList.add("is-drag");
      worldEl.classList.remove("is-anim");
    }
    if (drag.moved) { cam.x = drag.cx + dx; cam.y = drag.cy + dy; cam.touched = true; applyCam(false); }
  });
  const end = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (drag.moved) { suppress = true; setTimeout(() => { suppress = false; }, 0); }
    drag = null;
    stageEl.classList.remove("is-drag");
  };
  stageEl.addEventListener("pointerup", end);
  stageEl.addEventListener("pointercancel", end);
  stageEl.addEventListener("click", (e) => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
  stageEl.addEventListener("wheel", (e) => {
    if (e.target.closest(".sk-ctl")) return;
    e.preventDefault();
    const r = stageEl.getBoundingClientRect();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0016)));
  }, { passive: false });
  stageEl.addEventListener("dblclick", (e) => {
    if (e.target.closest(".sk-node,.sk-ctl")) return;
    const r = stageEl.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, 1.5, true);
  });
  stageEl.addEventListener("keydown", (e) => {
    if (e.target !== stageEl) return;
    const k = e.key;
    if (k === "+" || k === "=") { zoomCenter(1.25); e.preventDefault(); }
    else if (k === "-" || k === "_") { zoomCenter(0.8); e.preventDefault(); }
    else if (k === "0") { focusOn("all"); e.preventDefault(); }
    else if (k.startsWith("Arrow")) {
      const d = 70;
      if (k === "ArrowLeft") cam.x += d; if (k === "ArrowRight") cam.x -= d;
      if (k === "ArrowUp") cam.y += d; if (k === "ArrowDown") cam.y -= d;
      cam.touched = true; applyCam(true); e.preventDefault();
    }
  });
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      const r = stageEl.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (!cam.fitted || !cam.touched) { cam.fitted = true; focusOn(ui.focus, false); }
    }).observe(stageEl);
  } else requestAnimationFrame(() => focusOn("all", false));
}

/* ---------- инспектор узла ---------- */
function renderSlots(node, chest) {
  return node.slots.map((cond, i) => {
    const sl = chest && chest.slots[i];
    const card = sl && museumPainting(sl.id);
    const on = ui.slot === i;
    const src = card ? imageUrl(sl.id, IMG_W.tile) : null;
    return '<div class="sk-slot' + (sl ? " is-filled" : "") + (on ? " is-on" : "") + (cond.main ? " is-main" : "") + '">' +
      '<button type="button" class="sk-slot-b" data-tr-slot="' + i + '" aria-pressed="' + on + '">' +
        '<span class="sk-slot-pic">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : '<span class="sk-slot-g">' + condGlyph(cond) + "</span>") + "</span>" +
        '<span class="sk-slot-t"><b>' + esc(card ? card.title : "Слот " + (i + 1)) + "</b><small>" + esc(condText(cond)) + "</small></span>" +
      "</button>" +
      (sl ? '<button type="button" class="sk-unslot" data-tr-unslot="' + i + '" aria-label="Убрать карту">×</button>' : "") +
    "</div>";
  }).join("");
}

function fitting(node, slotIdx) {
  const cond = node.slots[slotIdx];
  const out = [];
  for (const [id, rec] of Object.entries(ownedMap())) {
    if (!rec || !(rec.n > 0) || freeOf(id) <= 0) continue;
    const p = museumPainting(id);
    if (!p) continue;
    const keys = coverAspects(p, cond);
    if (!keys.length) continue;
    if (ui.rar && normalizeRarity(p.rarity) !== ui.rar) continue;
    if (ui.extras && rec.n < 2) continue;
    out.push({ id, p, n: rec.n, free: freeOf(id), keys });
  }
  out.sort((a, b) => rankIndex(a.p.rarity) - rankIndex(b.p.rarity) || b.n - a.n);
  return out;
}

function renderPicker(node) {
  if (ui.slot == null) return "";
  const rows = fitting(node, ui.slot);
  const rarOpts = '<option value="">Любая редкость</option>' + RARITIES.map((r) => '<option value="' + r + '"' + (ui.rar === r ? " selected" : "") + ">" + face(r).rank + " " + esc(face(r).label) + "</option>").join("");
  const list = rows.length ? rows.slice(0, 40).map((row) => {
    const aspects = row.keys.map((k) => '<button type="button" class="sk-asp" data-tr-put="' + esc(row.id) + '" data-tr-aspect="' + k + '">' + (ASPECTS[k] ? ASPECTS[k].glyph : "") + esc(ASPECTS[k] ? ASPECTS[k].label : k) + "</button>").join("");
    const rsv = reservedCount(row.id);
    return '<div class="sk-fit" style="--rc:' + face(row.p.rarity).css + '">' + thumb(row.id, "sk-fit-pic") +
      '<div class="sk-fit-t"><b>' + esc(row.p.title) + "</b><small>" + face(row.p.rarity).rank + " · свободно " + row.free + (rsv ? " · занято " + rsv : "") + "</small><div>" + aspects + "</div></div></div>";
  }).join("") : '<p class="sk-note">' + COPY.noCards + "</p>";
  return '<div class="sk-picker"><div class="sk-picker-h"><span class="eyebrow">Карты для слота ' + (ui.slot + 1) + " · " + rows.length + '</span><button type="button" class="sk-x-btn" data-tr-slot-close="1" aria-label="Закрыть выбор">×</button></div>' +
    '<div class="sk-filters"><select id="tr-rar" aria-label="Редкость">' + rarOpts + "</select>" +
    '<label class="sk-check"><input id="tr-extras" type="checkbox"' + (ui.extras ? " checked" : "") + "> только повторы</label></div>" +
    '<div class="sk-fits">' + list + "</div></div>";
}

function fateBlock(node, w) {
  const mercy = w.pandoraMercy || 0;
  const ns = pandoraOptions(node.guarantee) || [];
  const n = ns.includes(ui.n) ? ui.n : (ns.includes(3) ? 3 : ns[0]);
  ui.n = n || 3;
  const quote = n ? pandoraQuote(node.guarantee, n, mercy) : null;
  const angel = node.id === "heart" ? null : angelPrice(node.guarantee);
  const offers = node.guarantee === "legendary" ? angelOffers(MUSEUM_PAINTINGS, ownedMap()) : [];
  const pct = (x) => Math.round((x || 0) * 100) + "%";
  const fate = (key, title, price, get, risk, extra = "") =>
    '<button type="button" class="sk-fate f-' + key + (ui.fate === key ? " is-on" : "") + '" data-tr-fate="' + key + '" aria-pressed="' + (ui.fate === key) + '">' +
      '<span class="sk-fate-h"><b>' + title + "</b><em>" + (price ? '<i class="ic-coin" aria-hidden="true"></i>' + fmt(price) : "бесплатно") + "</em></span>" +
      "<span><i>получите</i> " + get + "</span><span><i>рискуете</i> " + risk + "</span>" + extra + "</button>";
  const plain = fate("plain", COPY.plainT, 0, COPY.plainGet, COPY.plainRisk);
  const angelCard = angel == null
    ? '<div class="sk-fate f-angel is-off"><span class="sk-fate-h"><b>' + COPY.angelT + "</b></span><span>" + COPY.angelNo + "</span></div>"
    : fate("angel", COPY.angelT, angel, COPY.angelGet, COPY.angelRisk);
  const odds = quote ? '<small class="sk-odds">Крупный исход ' + pct(quote.jackpot) + " · не хуже гарантии " + pct(quote.fair) + " · обычный " + fmt(Math.round(quote.median)) + " · худший " + fmt(Math.round(quote.worst)) + "</small>" : "";
  const pandora = ns.length ? fate("pandora", COPY.pandoraT, quote ? quote.price : 0, COPY.pandoraGet, COPY.pandoraRisk, odds) : "";
  const angelShown = ui.fate === "angel" && angel != null && node.guarantee !== "legendary"
    ? (() => {
      const bag = angelPool(MUSEUM_PAINTINGS, node);
      return '<div class="sk-block"><p class="eyebrow">Пул ступенью выше · ' + bag.length + '</p><div class="sk-pool">' + bag.slice(0, 6).map((p) => thumb(p.id)).join("") + "</div></div>";
    })()
    : "";
  const offerHtml = ui.fate === "angel" && node.guarantee === "legendary"
    ? '<div class="sk-offers"><p class="sk-note">' + COPY.angelPick + "</p>" + (offers.length ? '<div class="sk-offer-row">' + offers.map((c) => {
      const src = imageUrl(c.id, IMG_W.tile);
      return '<button type="button" class="sk-offer' + (ui.pickId === c.id ? " is-on" : "") + '" data-tr-offer="' + esc(c.id) + '">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : "") + "<span>" + esc(c.title || c.id) + "</span></button>";
    }).join("") + "</div>" : '<p class="sk-note">Свободных работ VIII не осталось.</p>') + "</div>"
    : "";
  const nBtns = ns.map((k) => '<button type="button" class="sk-n' + (k === n ? " is-on" : "") + '" data-tr-n="' + k + '">' + k + "</button>").join("");
  const nHtml = ui.fate === "pandora" ? '<div class="sk-ns" role="group" aria-label="Сколько карт"><span class="eyebrow">Карт в ящике</span>' + nBtns + "</div>" : "";
  const mercyHtml = '<p class="sk-mercy"><span class="eyebrow">' + COPY.mercy + "</span> " + Array.from({ length: PANDORA_MERCY }, (_, i) => '<i class="' + (i < Math.min(mercy, PANDORA_MERCY) ? "on" : "") + '"></i>').join("") +
    (mercy >= PANDORA_MERCY ? " <span>следующий исход не ниже гарантии</span>" : "") + "</p>";
  return '<div class="sk-block"><p class="eyebrow">Исход сундука</p><div class="sk-fates">' + plain + angelCard + pandora + "</div>" + angelShown + offerHtml + nHtml + mercyHtml + "</div>";
}

function renderOverview(w) {
  const total = Object.keys(LAYOUT.nodes).length - 1;
  const rows = BRANCHES.map((fam) => {
    const done = Array.from({ length: BRANCH_STEPS }, (_, i) => (w.nodes && w.nodes[fam + "-" + (i + 1)]) ? 1 : 0).reduce((a, b) => a + b, 0);
    const next = nextStepOf(fam, w);
    return '<button type="button" class="sk-br" data-sk-focus="' + fam + '" style="--fc:' + FAMILIES[fam].css + '">' +
      '<span class="sk-br-h"><i class="sk-fdot"></i><b>' + esc(FAMILIES[fam].label) + "</b><small>" + done + " / " + BRANCH_STEPS + "</small></span>" +
      '<span class="sk-meter"><i style="width:' + Math.round((done / BRANCH_STEPS) * 100) + '%"></i></span>' +
      "<small>Следующий узел: " + esc(nodeName(next)) + "</small></button>";
  }).join("");
  const hs = nodeStatus("heart", w);
  return '<div class="sk-ih" style="--fc:var(--rar-legendary)"><div class="sk-ih-top"><span class="eyebrow">Исток · обзор</span></div>' +
    "<h3>Древо <em>Эха</em></h3><p class=\"sk-desc\">" + COPY.lead + "</p></div>" +
    '<dl class="sk-facts"><div><dt>Пройдено</dt><dd>' + countCleared(w) + " / " + total + "</dd></div><div><dt>Активно</dt><dd>" + (w.active || []).length + " / " + MAX_ACTIVE + "</dd></div><div><dt>Сердце</dt><dd>" + (hs.cleared ? "×" + hs.cleared : hs.phase === "closed" ? "закрыто" : "открыто") + "</dd></div></dl>" +
    '<div class="sk-block"><p class="eyebrow">Ветви</p><div class="sk-brs">' + rows + "</div></div>" +
    '<div class="sk-block"><p class="eyebrow">Как читать древо</p><ul class="sk-legend-list">' +
      '<li><i class="lg is-closed"></i>Закрыт — нужен предыдущий узел ветви</li>' +
      '<li><i class="lg is-available"></i>Доступен — сундук можно купить</li>' +
      '<li><i class="lg is-progress"></i>Собирается — кольцо показывает заполненные слоты</li>' +
      '<li><i class="lg is-ready"></i>Готов — выберите исход и откройте</li>' +
      '<li><i class="lg is-cleared"></i>Пройден — путь дальше светится</li>' +
    "</ul><p class=\"sk-note\">Круглые узлы — малые, ромбы — значимые ступени III и VII, в центре короны — краеугольное Сердце. Перетаскивайте древо, колесо меняет масштаб.</p></div>";
}

function renderInspector(w) {
  const id = ui.selectedId;
  if (id === "origin") return renderOverview(w);
  const node = id && nodeById(id);
  if (!node) return '<p class="sk-note">Выберите узел древа.</p>';
  const st = nodeStatus(id, w);
  const pos = LAYOUT.nodes[id];
  const chest = st.activeIndex >= 0 ? w.active[st.activeIndex] : null;
  const price = chestPrice(node, w);
  const f = face(node.guarantee);
  const famName = node.family ? FAMILIES[node.family].label : "Корона";
  const where = node.family ? famName + " · ступень " + node.step + " · " + TIER_LABEL[pos.tier] : "Корона · " + TIER_LABEL.keystone;

  let req = "";
  if (id === "heart") {
    req = '<div class="sk-block"><p class="eyebrow">Требует</p><ul class="sk-req">' + BRANCHES.map((fam) => {
      const ok = !!(w.nodes && w.nodes[fam + "-" + BRANCH_STEPS]);
      return '<li class="' + (ok ? "ok" : "") + '" style="--fc:' + FAMILIES[fam].css + '"><button type="button" data-tr-node="' + fam + "-" + BRANCH_STEPS + '"><i></i>' + esc(nodeName(fam + "-" + BRANCH_STEPS)) + " · " + esc(FAMILIES[fam].label) + "</button></li>";
    }).join("") + "</ul></div>";
  } else if (node.step > 1) {
    const prev = node.family + "-" + (node.step - 1);
    const ok = !!(w.nodes && w.nodes[prev]);
    req = '<div class="sk-block"><p class="eyebrow">Требует</p><ul class="sk-req"><li class="' + (ok ? "ok" : "") + '" style="--fc:' + fcOf(id) + '"><button type="button" data-tr-node="' + prev + '"><i></i>' + esc(nodeName(prev)) + " · ступень " + (node.step - 1) + "</button></li></ul></div>";
  }

  let acts = "";
  if (st.phase === "closed") {
    acts = '<p class="sk-lock"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>' + (id === "heart" ? COPY.heartClosed : COPY.closed) + "</p>";
  } else if (st.phase === "available") {
    const blocked = (w.active || []).length >= MAX_ACTIVE;
    acts = '<button class="btn sk-cta" type="button" data-tr-buy="' + id + '"' + (blocked ? " disabled" : "") + ">" + (price ? COPY.buy + ' · <i class="ic-coin" aria-hidden="true"></i>' + fmt(price) : COPY.free) + "</button>" +
      (blocked ? '<p class="sk-note">' + COPY.full + "</p>" : '<p class="sk-note">После покупки откроются ' + node.slots.length + " слотов для ваших карт.</p>");
  } else {
    acts = '<div class="sk-block"><div class="sk-block-h"><p class="eyebrow">' + COPY.recipe + " · " + st.filled + " / " + st.need + '</p><button class="sk-link-btn" type="button" data-tr-auto="1">' + COPY.auto + "</button></div>" +
      '<span class="sk-meter" style="--fc:' + fcOf(id) + '"><i style="width:' + Math.round((st.filled / st.need) * 100) + '%"></i></span>' +
      '<div class="sk-slots">' + renderSlots(node, chest) + "</div>" + renderPicker(node) + "</div>" +
      (st.phase === "ready"
        ? fateBlock(node, w) + (ui.fate ? '<div class="sk-confirm"><p>' + COPY.spent + '</p><div><button class="btn ghost sm" type="button" data-tr-back="1">' + COPY.cancel + '</button><button class="btn sm" type="button" data-tr-go="1"' + (ui.fate === "angel" && node.guarantee === "legendary" && !ui.pickId ? " disabled" : "") + ">" + COPY.confirm + "</button></div></div>" : "")
        : '<p class="sk-note">Нажмите на слот, чтобы выбрать карту, или подберите автоматически.</p>');
  }

  const recipe = st.activeIndex >= 0 ? "" : '<div class="sk-block"><p class="eyebrow">' + COPY.recipe + " · " + node.slots.length + ' слотов</p><ul class="sk-recipe">' +
    node.slots.map((c) => "<li>" + condGlyph(c) + "<span>" + esc(condText(c)) + "</span></li>").join("") + "</ul></div>";
  const pool = nodePool(MUSEUM_PAINTINGS, node);
  const poolHtml = '<div class="sk-block"><p class="eyebrow">' + COPY.pool + " · " + pool.length + '</p><div class="sk-pool">' + pool.slice(0, 6).map((p) => thumb(p.id)).join("") +
    (pool.length > 6 ? '<span class="sk-more">+' + fmt(pool.length - 6) + "</span>" : "") + "</div></div>";

  return '<div class="sk-ih" style="--fc:' + fcOf(id) + ";--rc:" + f.css + '">' +
      '<div class="sk-ih-top"><span class="eyebrow">' + esc(where) + '</span><span class="sk-phase is-' + st.phase + (st.cleared ? " is-cleared" : "") + '">' + esc(phaseName(st)) + "</span></div>" +
      "<h3>" + esc(nodeName(id)) + "</h3>" +
      '<p class="sk-gar"><i class="sk-rpip"></i>Гарантия · ' + f.rank + " " + esc(f.label) + "</p>" +
    "</div>" +
    '<dl class="sk-facts"><div><dt>Цена</dt><dd>' + (price ? '<i class="ic-coin" aria-hidden="true"></i>' + fmt(price) : "бесплатно") + "</dd></div><div><dt>Слотов</dt><dd>" + node.slots.length + "</dd></div><div><dt>Пройден</dt><dd>" + (st.cleared ? "×" + st.cleared : "—") + "</dd></div></dl>" +
    req + acts + recipe + poolHtml;
}

function renderActive(w) {
  const list = w.active || [];
  const chips = list.map((a) => {
    const st = nodeStatus(a.node, w);
    return '<button type="button" class="sk-chip' + (st && st.phase === "ready" ? " is-ready" : "") + '" data-tr-jump="' + esc(a.node) + '" style="--fc:' + fcOf(a.node) + '"><i class="sk-fdot"></i>' + esc(nodeName(a.node)) +
      "<small>" + (st ? st.filled + "/" + st.need : "") + "</small></button>";
  }).join("");
  return '<span class="eyebrow">Активные ' + list.length + "/" + MAX_ACTIVE + "</span>" + (chips || '<span class="sk-chip-empty">нет</span>');
}

function renderFocus() {
  const keys = ["all", ...BRANCHES, "heart"];
  return keys.map((k) => {
    const label = k === "all" ? "Всё древо" : k === "heart" ? "Сердце" : FAMILIES[k].label;
    const fc = k === "all" ? "var(--text)" : k === "heart" ? "var(--rar-legendary)" : FAMILIES[k].css;
    return '<button type="button" class="sk-pill' + (ui.focus === k ? " is-on" : "") + '" data-sk-focus="' + k + '" style="--fc:' + fc + '">' + (k === "all" ? "" : '<i class="sk-fdot"></i>') + esc(label) + "</button>";
  }).join("");
}

function renderDivine() {
  const owned = ownedMap();
  const all = MUSEUM_PAINTINGS.filter((p) => normalizeRarity(p.rarity) === "divine");
  const got = all.filter((p) => owned[p.id] && owned[p.id].n > 0);
  const cells = got.map((p) => {
    const src = imageUrl(p.id, IMG_W.thumb);
    return '<button type="button" class="sk-div" data-open="' + esc(p.id) + '" aria-label="' + esc(p.title || p.id) + '">' +
      '<span class="sk-div-pic">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async">' : "") + "</span><span class=\"sk-div-t\">" + esc(p.title || p.id) + "</span></button>";
  }).join("");
  const empty = Array.from({ length: Math.min(4, Math.max(0, all.length - got.length)) }, () => '<span class="sk-div is-empty" aria-hidden="true"><span class="sk-div-pic"><b>VIII</b></span></span>').join("");
  return '<div class="sec-h sk-div-h"><p class="eyebrow">Награда Сердца</p><h2>' + COPY.divine + " <em>" + got.length + " из " + all.length + '</em></h2><p class="sec-d">Работы VIII приходят только из Сердца древа.</p></div>' +
    '<div class="sk-divs">' + cells + empty + "</div>";
}

function update() {
  if (!rootEl) return;
  const w = wsState();
  const q = (s) => rootEl.querySelector(s);
  q("#sk-links").innerHTML = renderLinks(w);
  q("#sk-nodes").innerHTML = renderNodes(w);
  q("#sk-active").innerHTML = renderActive(w);
  q("#sk-focus").innerHTML = renderFocus();
  q("#sk-count").textContent = countCleared(w) + " / " + (Object.keys(LAYOUT.nodes).length - 1);
  const insp = q("#tr-panel-slot");
  const top = insp.scrollTop;
  insp.innerHTML = renderInspector(w);
  insp.scrollTop = top;
  q("#tr-divine").innerHTML = renderDivine();
}

function select(id) {
  if (ui.selectedId !== id) { ui.selectedId = id; ui.fate = null; ui.slot = null; ui.pickId = null; const insp = rootEl.querySelector("#tr-panel-slot"); if (insp) insp.scrollTop = 0; }
  update();
}

async function showReveal(res) {
  const host = rootEl.querySelector("#tr-reveal");
  if (!host) return;
  host.hidden = false;
  if (!res.cards || !res.cards.length) {
    host.innerHTML = '<div class="ch-stage"><div class="ch-stage-h"><h3>Все работы VIII уже <em>собраны</em></h3><p>+' + fmt(res.shards || 0) + " осколков</p></div>" +
      '<button class="btn sm" type="button" data-tr-hide="1">Закрыть</button></div>';
    host.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    return;
  }
  const items = [];
  for (const row of res.cards) {
    let built = { still: imageUrl(row.card.id, IMG_W.card) || "" };
    try { built = await buildCard(toCardInput(row.card)); } catch (e) {}
    items.push({ card: row.card, dup: row.dup, shards: row.shards, built });
  }
  const ceremony = res.fate === "angel" ? "angel" : res.fate === "pandora" ? "pandora" : "plain";
  mountChestStage(host, {
    items,
    ceremony,
    eyebrow: res.fate === "angel" ? "Свет" : res.fate === "pandora" ? "Дым" : "Обычный исход",
    heading: items.length > 1 ? "Карты <em>выпали</em>" : "Награда <em>открыта</em>",
    note: items.map((it) => esc(it.card.title) + (it.dup ? " · повтор" : " · новая")).join("<br>"),
    onClose: () => { host.hidden = true; host.innerHTML = ""; update(); },
  });
  host.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
}

async function doOpen() {
  if (ui.busy) return;
  const st = nodeStatus(ui.selectedId);
  if (!st || st.activeIndex < 0 || !ui.fate) return;
  ui.busy = true;
  const res = openChest(st.activeIndex, { pool: MUSEUM_PAINTINGS, fate: ui.fate, n: ui.n, pickId: ui.pickId });
  ui.busy = false;
  if (!res.ok) { helpers.toast(esc(res.error || "не вышло")); update(); return; }
  ui.fate = null; ui.slot = null; ui.pickId = null;
  helpers.toast(res.heartFallback ? "Осколки вместо повтора" : "Сундук открыт · путь дальше светится");
  update();
  await showReveal(res);
}

function bind(container) {
  container.addEventListener("click", (e) => {
    const t = e.target;
    const hide = t.closest("[data-tr-hide]");
    if (hide) { const host = container.querySelector("#tr-reveal"); if (host) { host.hidden = true; host.innerHTML = ""; } return; }
    const ctl = t.closest("[data-sk-zoom]");
    if (ctl) {
      const k = ctl.dataset.skZoom;
      if (k === "in") zoomCenter(1.25); else if (k === "out") zoomCenter(0.8); else focusOn("all");
      if (k === "fit") update();
      return;
    }
    const foc = t.closest("[data-sk-focus]");
    if (foc) {
      const k = foc.dataset.skFocus;
      cam.touched = true;
      focusOn(k);
      if (k === "heart") select("heart");
      else if (k !== "all") select(nextStepOf(k, wsState()));
      else update();
      return;
    }
    const jump = t.closest("[data-tr-jump]");
    if (jump) { cam.touched = true; centerOn(jump.dataset.trJump); select(jump.dataset.trJump); return; }
    const nodeBtn = t.closest("[data-tr-node]");
    if (nodeBtn) {
      const id = nodeBtn.dataset.trNode;
      if (!nodeBtn.closest(".sk-stage")) { cam.touched = true; centerOn(id); }
      select(id); return;
    }
    const openArt = t.closest("[data-open]");
    if (openArt) { openPainting(openArt.dataset.open); return; }
    const buy = t.closest("[data-tr-buy]");
    if (buy) {
      const res = buyChest(buy.dataset.trBuy);
      helpers.toast(res.ok ? "Сундук активен · заполните слоты" : esc(res.error || "не вышло"));
      update(); return;
    }
    const un = t.closest("[data-tr-unslot]");
    if (un) {
      const st = nodeStatus(ui.selectedId);
      if (st && st.activeIndex >= 0) removeCard(st.activeIndex, Number(un.dataset.trUnslot));
      update(); return;
    }
    if (t.closest("[data-tr-slot-close]")) { ui.slot = null; update(); return; }
    const slot = t.closest("[data-tr-slot]");
    if (slot) { const i = Number(slot.dataset.trSlot); ui.slot = ui.slot === i ? null : i; update(); return; }
    const put = t.closest("[data-tr-put]");
    if (put) {
      const st = nodeStatus(ui.selectedId);
      if (st && st.activeIndex >= 0 && ui.slot != null) {
        const res = placeCard(st.activeIndex, ui.slot, put.dataset.trPut, put.dataset.trAspect, { pool: MUSEUM_PAINTINGS });
        if (!res.ok) helpers.toast(esc(res.error || "не вышло"));
        else ui.slot = null;
      }
      update(); return;
    }
    if (t.closest("[data-tr-auto]")) {
      const st = nodeStatus(ui.selectedId);
      if (st && st.activeIndex >= 0) autoFill(st.activeIndex, { pool: MUSEUM_PAINTINGS });
      update(); return;
    }
    const fate = t.closest("[data-tr-fate]");
    if (fate) { ui.fate = fate.dataset.trFate; ui.pickId = null; update(); return; }
    const offer = t.closest("[data-tr-offer]");
    if (offer) { ui.pickId = offer.dataset.trOffer; update(); return; }
    const nn = t.closest("[data-tr-n]");
    if (nn) { ui.n = Number(nn.dataset.trN); update(); return; }
    if (t.closest("[data-tr-back]")) { ui.fate = null; update(); return; }
    if (t.closest("[data-tr-go]")) { doOpen(); return; }
  });
  container.addEventListener("change", (e) => {
    if (e.target.id === "tr-rar") { ui.rar = e.target.value; update(); }
    if (e.target.id === "tr-extras") { ui.extras = e.target.checked; update(); }
  });
  container.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (ui.fate || ui.slot != null)) { ui.fate = null; ui.slot = null; update(); }
  });
}

const ZOOM_IC = {
  in: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  out: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  fit: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
};

export function renderTreeTab(container, opts = {}) {
  helpers = { ...helpers, ...opts };
  if (rootEl !== container || !container.querySelector("#sk-stage")) {
    rootEl = container;
    container.innerHTML =
      '<div class="sec sk-sec"><div class="sec-h"><p class="eyebrow">' + COPY.eyebrow + " · четыре ветви и Сердце</p><h2>" + COPY.title + '</h2><p class="sec-d">' + COPY.lead + "</p></div>" +
      '<div class="sk-top"><div class="sk-focus" id="sk-focus" role="group" aria-label="Навигация по ветвям"></div><div class="sk-active" id="sk-active" aria-label="Активные сундуки"></div></div>' +
      '<div class="sk-grid">' +
        '<div class="sk-stage" id="sk-stage" tabindex="0" role="application" aria-label="Древо Эха. Перетаскивайте, колесо — масштаб, 0 — показать всё">' +
          '<div class="sk-world" id="sk-world" style="width:' + W + "px;height:" + H + 'px">' +
            '<svg class="sk-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + DECO + '<g id="sk-links"></g></svg>' +
            '<div class="sk-nodes" id="sk-nodes"></div>' +
          "</div>" +
          '<div class="sk-hud sk-ctl"><span class="eyebrow">Пройдено</span><b id="sk-count">0</b></div>' +
          '<div class="sk-zoom sk-ctl" role="group" aria-label="Масштаб">' +
            '<button type="button" data-sk-zoom="in" aria-label="Приблизить">' + ZOOM_IC.in + '</button><span data-sk-zv>100%</span><button type="button" data-sk-zoom="out" aria-label="Отдалить">' + ZOOM_IC.out + '</button><button type="button" data-sk-zoom="fit" aria-label="Показать всё древо">' + ZOOM_IC.fit + "</button>" +
          "</div>" +
          '<div class="sk-legend sk-ctl" aria-hidden="true"><span><i class="lg is-closed"></i>закрыт</span><span><i class="lg is-available"></i>доступен</span><span><i class="lg is-progress"></i>собирается</span><span><i class="lg is-ready"></i>готов</span><span><i class="lg is-cleared"></i>пройден</span></div>' +
        "</div>" +
        '<aside class="sk-insp" id="tr-panel-slot" aria-label="Узел древа" aria-live="polite"></aside>' +
      "</div>" +
      '<div id="tr-reveal" class="sk-reveal" hidden></div>' +
      '<section class="sk-divine" id="tr-divine" aria-label="' + COPY.divine + '"></section></div>';
    stageEl = container.querySelector("#sk-stage");
    worldEl = container.querySelector("#sk-world");
    cam.fitted = false; cam.touched = false;
    bindCamera();
    if (!container.dataset.trBound) { container.dataset.trBound = "1"; bind(container); }
  }
  update();
}
