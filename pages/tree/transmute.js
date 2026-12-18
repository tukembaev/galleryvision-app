// Круг трансмутации на странице seetree (логика из core/workshop.js, стиль — тёмное древо и большие соты).
import { get } from "../../assets/js/core/state.js";
import { RARITIES, RARITY_FACE, normalizeRarity, rankIndex } from "../../assets/js/core/economy.js";
import { FAMILIES, ASPECTS } from "../../assets/js/core/aspects.js";
import {
  TRANSMUTE_COUNT,
  TRANSMUTE_SHARDS,
  LEGEND_GAP_DAYS,
  isShining,
  insightChance,
  insightRarity,
  legendReady,
  legendWaitMs,
  aspectWeights,
  reservedCount,
  performTransmute,
} from "../../assets/js/core/workshop.js";
import { MUSEUM_PAINTINGS, museumPainting, imageUrl, IMG_W } from "../../assets/js/catalog/index.js";
import { CARD_BACK_URL, RARITIES as ST_RARITIES, glyphSvg } from "./mock-art.js";

const STEPS = ["common", "uncommon", "rare", "epic", "iconic", "sublime"];

// 6 уникальных дизайнов стола трансмутации по редкости
const ALTAR_THEMES = {
  common: {
    name: "Бронзовый алтарь",
    accent: "#a99270",
    glow: "rgba(169, 146, 112, 0.24)",
    ring: "#8c7656",
    bg1: "#231d16",
    bg2: "#0d0b08",
    target: "#6fcf97",
  },
  uncommon: {
    name: "Изумрудный алтарь",
    accent: "#49b882",
    glow: "rgba(73, 184, 130, 0.26)",
    ring: "#2f8f61",
    bg1: "#13261d",
    bg2: "#080f0b",
    target: "#56b4ff",
  },
  rare: {
    name: "Сапфировый алтарь",
    accent: "#4c9aff",
    glow: "rgba(76, 154, 255, 0.28)",
    ring: "#3578d4",
    bg1: "#101e33",
    bg2: "#070b14",
    target: "#b78bff",
  },
  epic: {
    name: "Аметистовый алтарь",
    accent: "#b270ff",
    glow: "rgba(178, 112, 255, 0.30)",
    ring: "#8b47db",
    bg1: "#1f1230",
    bg2: "#0a0710",
    target: "#f274b7",
  },
  iconic: {
    name: "Карминный алтарь",
    accent: "#f24872",
    glow: "rgba(242, 72, 114, 0.30)",
    ring: "#be264c",
    bg1: "#2e1019",
    bg2: "#0e0609",
    target: "#cbd5e1",
  },
  sublime: {
    name: "Звёздный алтарь",
    accent: "#f5c542",
    glow: "rgba(245, 197, 66, 0.34)",
    ring: "#d49f1e",
    bg1: "#29210e",
    bg2: "#0b0905",
    target: "#ffe394",
  },
};

// Позиции больших сот (в % внутри круглой сцены 500×500)
const HEX_LAYOUTS = {
  5: [
    [50, 15],
    [83, 39],
    [71, 79],
    [29, 79],
    [17, 39],
  ],
  4: [
    [50, 15],
    [84, 50],
    [50, 85],
    [16, 50],
  ],
  3: [
    [50, 16],
    [80, 74],
    [20, 74],
  ],
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtNum = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").trim();

function fmtCountdown(ms) {
  if (ms <= 0) return "готов";
  const sec = Math.floor(ms / 1000);
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d} д ${h} ч ${m} м`;
  if (h > 0) return `${h} ч ${m} м`;
  return `${m} м ${String(sec % 60).padStart(2, "0")} с`;
}

function nextRarityOf(r) {
  return RARITIES[rankIndex(r) + 1] || null;
}

// Уникальный SVG-орнамент стола трансмутации под каждую редкость
function buildAltarSvg(step, count, theme, slots) {
  const pts = HEX_LAYOUTS[count] || HEX_LAYOUTS[5];
  const cx = 250, cy = 250;
  const coords = pts.map(([px, py]) => [(px / 100) * 500, (py / 100) * 500]);

  const spokes = coords.map(([x, y], i) => {
    const filled = !!slots[i];
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="tm-rune-line${filled ? " is-lit" : ""}"/>`;
  }).join("");

  const poly = coords.map(([x, y]) => `${x},${y}`).join(" ");
  let ornament = "";
  if (step === "common") {
    ornament = `<circle cx="${cx}" cy="${cy}" r="185" fill="none" stroke="${theme.ring}" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="6 8"/>
      <polygon points="${poly}" fill="none" stroke="${theme.accent}" stroke-opacity=".32" stroke-width="1.6"/>`;
  } else if (step === "uncommon") {
    ornament = `<g class="tm-breathe" style="transform-origin:${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="196" fill="none" stroke="${theme.accent}" stroke-opacity=".45" stroke-width="1.4"/>
        <circle cx="${cx}" cy="${cy}" r="168" fill="none" stroke="${theme.ring}" stroke-opacity=".35" stroke-width="1"/>
      </g>
      <circle class="tm-dash" cx="${cx}" cy="${cy}" r="142" fill="none" stroke="${theme.accent}" stroke-opacity=".7" stroke-dasharray="2 7" stroke-width="1.6"/>
      <polygon points="${poly}" fill="none" stroke="${theme.accent}" stroke-opacity=".38" stroke-width="1.8"/>`;
  } else if (step === "rare") {
    const ticks = Array.from({ length: 24 }, (_, i) => {
      const a = (i * Math.PI * 2) / 24;
      const r1 = i % 3 === 0 ? 186 : 194, r2 = 204;
      return `<line x1="${cx + Math.cos(a) * r1}" y1="${cy + Math.sin(a) * r1}" x2="${cx + Math.cos(a) * r2}" y2="${cy + Math.sin(a) * r2}"/>`;
    }).join("");
    ornament = `<g class="tm-spin-rev" style="transform-origin:${cx}px ${cy}px" stroke="${theme.accent}" stroke-opacity=".55" stroke-width="1.3">${ticks}</g>
      <circle cx="${cx}" cy="${cy}" r="180" fill="none" stroke="${theme.ring}" stroke-opacity=".45" stroke-width="1.5"/>
      <g class="tm-spin-slow" style="transform-origin:${cx}px ${cy}px">
        <rect x="${cx - 122}" y="${cy - 122}" width="244" height="244" transform="rotate(45 ${cx} ${cy})" fill="none" stroke="${theme.accent}" stroke-opacity=".4" stroke-width="1.2"/>
      </g>
      <polygon points="${poly}" fill="none" stroke="${theme.accent}" stroke-opacity=".44" stroke-width="1.8"/>`;
  } else if (step === "epic") {
    ornament = `<g class="tm-spin-slow" style="transform-origin:${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="202" fill="none" stroke="${theme.accent}" stroke-opacity=".38" stroke-dasharray="18 8 4 8" stroke-width="1.6"/>
        <rect x="${cx - 140}" y="${cy - 140}" width="280" height="280" fill="none" stroke="${theme.ring}" stroke-opacity=".25" stroke-width="1.2"/>
        <rect x="${cx - 140}" y="${cy - 140}" width="280" height="280" transform="rotate(45 ${cx} ${cy})" fill="none" stroke="${theme.accent}" stroke-opacity=".25" stroke-width="1.2"/>
      </g>
      <polygon points="${poly}" fill="none" stroke="${theme.accent}" stroke-opacity=".5" stroke-width="2"/>`;
  } else if (step === "iconic") {
    ornament = `<g class="tm-throb" style="transform-origin:${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="204" fill="none" stroke="${theme.accent}" stroke-opacity=".7" stroke-width="2.2"/>
        <circle cx="${cx}" cy="${cy}" r="176" fill="${theme.accent}" fill-opacity=".06" stroke="none"/>
      </g>
      <circle class="tm-dash" cx="${cx}" cy="${cy}" r="192" fill="none" stroke="${theme.ring}" stroke-opacity=".8" stroke-dasharray="10 8" stroke-width="1.4"/>
      <polygon points="${poly}" fill="${theme.accent}" fill-opacity=".04" stroke="${theme.accent}" stroke-opacity=".56" stroke-width="2.2"/>`;
  } else {
    const rays = Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI * 2) / 12;
      return `<line x1="${cx + Math.cos(a) * 116}" y1="${cy + Math.sin(a) * 116}" x2="${cx + Math.cos(a) * 218}" y2="${cy + Math.sin(a) * 218}"/>`;
    }).join("");
    ornament = `<g class="tm-spin-slow" style="transform-origin:${cx}px ${cy}px">
        <g stroke="${theme.accent}" stroke-opacity=".26" stroke-width="1.3">${rays}</g>
        <circle cx="${cx}" cy="${cy}" r="206" fill="none" stroke="${theme.accent}" stroke-opacity=".55" stroke-width="2" stroke-dasharray="22 8 6 8"/>
      </g>
      <circle class="tm-dash" cx="${cx}" cy="${cy}" r="176" fill="none" stroke="${theme.target}" stroke-opacity=".7" stroke-dasharray="4 10" stroke-width="1.5"/>
      <polygon points="${poly}" fill="${theme.accent}" fill-opacity=".06" stroke="${theme.accent}" stroke-opacity=".65" stroke-width="2.4"/>`;
  }

  return `<svg class="tm-altar-svg" viewBox="0 0 500 500" aria-hidden="true">
    <defs>
      <radialGradient id="tmCoreG" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.22"/>
        <stop offset="55%" stop-color="${theme.accent}" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="230" fill="url(#tmCoreG)"/>
    ${ornament}
    <g class="tm-rune-spokes">${spokes}</g>
  </svg>`;
}

export function createTransmuteView({ rootEl, onStateChange, showToast }) {
  const state = {
    step: "common",
    slots: [], // [id | null, ...] длины TRANSMUTE_COUNT[step]
    query: "",
    busy: false,
    reveal: null, // { res, flipped }
    justPlacedIdx: -1,
  };

  let cdTimer = null;
  let dragCardId = null;

  function ensureSlots() {
    const need = TRANSMUTE_COUNT[state.step] || 5;
    if (state.slots.length !== need) {
      state.slots = Array(need).fill(null);
    }
    const owned = get().owned || {};
    const used = new Map();
    for (let i = 0; i < state.slots.length; i++) {
      const id = state.slots[i];
      if (!id) continue;
      const p = museumPainting(id);
      const have = (owned[id] && owned[id].n) || 0;
      const cap = Math.max(0, have - reservedCount(id));
      const cur = used.get(id) || 0;
      if (!p || normalizeRarity(p.rarity) !== state.step || cur >= cap) {
        state.slots[i] = null;
      } else {
        used.set(id, cur + 1);
      }
    }
  }

  function ownedOfStep(step) {
    const owned = get().owned || {};
    const list = [];
    for (const [id, rec] of Object.entries(owned)) {
      const n = rec && rec.n ? rec.n : 0;
      if (n <= 0) continue;
      const p = museumPainting(id);
      if (!p || normalizeRarity(p.rarity) !== step) continue;
      list.push({ id, n, p, shining: isShining(p) });
    }
    list.sort((a, b) => {
      if (b.n !== a.n) return b.n - a.n;
      if (a.shining !== b.shining) return a.shining ? -1 : 1;
      return a.p.title.localeCompare(b.p.title, "ru");
    });
    return list;
  }

  function slotCounts() {
    const map = new Map();
    for (const id of state.slots) if (id) map.set(id, (map.get(id) || 0) + 1);
    return map;
  }

  function maxCap(id, have) {
    return Math.max(0, have - reservedCount(id));
  }

  function filledCards() {
    return state.slots.map((id) => (id ? museumPainting(id) : null)).filter(Boolean);
  }

  function animateCardFly(fromRect, slotIdx, imgUrl) {
    const slotEl = rootEl.querySelector(`[data-tm-slot="${slotIdx}"]`);
    if (!fromRect || !slotEl) return;
    const tr = slotEl.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "tm-fly-card";
    if (imgUrl) el.innerHTML = `<img src="${esc(imgUrl)}" alt="">`;
    el.style.left = `${fromRect.left}px`;
    el.style.top = `${fromRect.top}px`;
    el.style.width = `${Math.max(48, fromRect.width)}px`;
    el.style.height = `${Math.max(64, fromRect.height)}px`;
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      const dx = tr.left + tr.width / 2 - (fromRect.left + fromRect.width / 2);
      const dy = tr.top + tr.height / 2 - (fromRect.top + fromRect.height / 2);
      el.style.transform = `translate(${dx}px, ${dy}px) scale(0.75)`;
      el.style.opacity = "0.2";
    });
    setTimeout(() => el.remove(), 380);
  }

  function placeCardAt(id, slotIdx = -1, fromRect = null) {
    if (state.busy || state.reveal) return false;
    const p = museumPainting(id);
    if (!p || normalizeRarity(p.rarity) !== state.step) {
      showToast("Эта карта не подходит для текущей ступени");
      return false;
    }
    const have = (get().owned && get().owned[id] && get().owned[id].n) || 0;
    const cap = maxCap(id, have);
    const cur = slotCounts().get(id) || 0;
    if (cur >= cap) {
      showToast("Все свободные копии уже в круге");
      return false;
    }
    let idx = slotIdx;
    if (idx < 0 || idx >= state.slots.length || state.slots[idx]) {
      idx = state.slots.findIndex((s) => !s);
    }
    if (idx < 0) {
      showToast("Все клетки уже заполнены");
      return false;
    }
    if (fromRect) animateCardFly(fromRect, idx, imageUrl(id, IMG_W.tile));
    state.slots[idx] = id;
    state.justPlacedIdx = idx;
    render();
    setTimeout(() => { state.justPlacedIdx = -1; }, 450);
    return true;
  }

  function removeSlotAt(idx) {
    if (state.busy || state.reveal || !state.slots[idx]) return;
    state.slots[idx] = null;
    render();
  }

  function fillDuplicates() {
    if (state.busy || state.reveal) return;
    const counts = slotCounts();
    let added = 0;
    for (const e of ownedOfStep(state.step)) {
      const cap = Math.max(0, e.n - reservedCount(e.id) - 1);
      let used = counts.get(e.id) || 0;
      for (let i = 0; i < state.slots.length && used < cap; i++) {
        if (!state.slots[i]) {
          state.slots[i] = e.id;
          counts.set(e.id, ++used);
          added++;
        }
      }
    }
    if (!added) showToast("Свободных повторов этой редкости нет");
    render();
  }

  function syncCdTimer(legendCd) {
    if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
    if (!legendCd) return;
    cdTimer = setInterval(() => {
      if (rootEl.hidden) { clearInterval(cdTimer); cdTimer = null; return; }
      const ms = legendWaitMs(get().workshop?.legendAt || 0, Date.now());
      if (ms <= 0) {
        clearInterval(cdTimer); cdTimer = null;
        render();
        return;
      }
      const el = rootEl.querySelector("#tm-cd");
      if (el) el.textContent = fmtCountdown(ms);
    }, 1000);
  }

  function doTransmute() {
    if (state.busy || state.reveal) return;
    const cards = filledCards();
    const need = TRANSMUTE_COUNT[state.step];
    if (cards.length < need) {
      showToast(`Заполните все ${need} сот`);
      return;
    }
    state.busy = true;
    const altar = rootEl.querySelector("#tm-altar-stage");
    if (altar) altar.classList.add("is-firing");

    setTimeout(() => {
      const res = performTransmute(cards, { pool: MUSEUM_PAINTINGS, save: true });
      state.busy = false;
      if (!res.ok) {
        if (altar) altar.classList.remove("is-firing");
        showToast(res.error || "Не удалось выполнить трансмутацию");
        return;
      }
      state.slots = Array(need).fill(null);
      state.reveal = { res, flipped: false };
      render();
      onStateChange();
    }, 520);
  }

  function render() {
    ensureSlots();
    const s = get();
    const w = s.workshop || {};
    const step = state.step;
    const theme = ALTAR_THEMES[step] || ALTAR_THEMES.common;
    const f1 = RARITY_FACE[step];
    const nextRar = nextRarityOf(step);
    const f2 = RARITY_FACE[nextRar];
    const need = TRANSMUTE_COUNT[step];
    const shardsCost = TRANSMUTE_SHARDS[step];
    const cards = filledCards();
    const filled = cards.length;
    const isLegend = step === "sublime";
    const legendCd = isLegend && !legendReady(w.legendAt || 0, Date.now());
    const legendMs = legendCd ? legendWaitMs(w.legendAt || 0, Date.now()) : 0;
    const lackShards = (s.shards || 0) < shardsCost;
    const canGo = filled === need && !lackShards && !legendCd && !state.busy;

    const chance = Math.round(insightChance(cards) * 100);
    const up = insightRarity(step);
    const weights = aspectWeights(cards);
    const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
    const weightPills = totalW
      ? Object.entries(weights)
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => {
            const asp = ASPECTS[k];
            const fam = FAMILIES[asp?.family];
            return `<span class="tm-wp" style="--fc:${fam?.color || theme.accent}">${glyphSvg(k, 12)}<b>${Math.round((v / totalW) * 100)}%</b></span>`;
          })
          .join("")
      : `<span class="tm-wempty">Перетащите карты в клетки слева</span>`;

    // Шаги редкостей (I→II .. VI→VII)
    const stepsHtml = STEPS.map((k) => {
      const a = RARITY_FACE[k];
      const b = RARITY_FACE[nextRarityOf(k)];
      const t = ALTAR_THEMES[k];
      const on = k === step;
      return `<button type="button" class="tm-step-btn${on ? " is-on" : ""}" data-tm-step="${k}" style="--ac:${t.accent}" aria-pressed="${on}">
        <i style="background:${t.accent}"></i>
        <span><b>${esc(a.label)}</b><small>→ ${esc(b.label)}</small></span>
      </button>`;
    }).join("");

    // Большие шестиугольные соты
    const pts = HEX_LAYOUTS[need] || HEX_LAYOUTS[5];
    const hexSlotsHtml = pts.map(([px, py], i) => {
      const id = state.slots[i];
      const p = id ? museumPainting(id) : null;
      const src = p ? imageUrl(id, IMG_W.thumb) : "";
      const just = state.justPlacedIdx === i ? " is-pop" : "";
      if (p) {
        return `<div class="tm-hex-slot is-filled${just}" data-tm-slot="${i}" style="left:${px}%;top:${py}%">
          <div class="tm-hex-frame">
            <img src="${esc(src)}" alt="${esc(p.title)}" draggable="false">
            <button type="button" class="tm-hex-rm" data-tm-unslot="${i}" aria-label="Убрать ${esc(p.title)}">×</button>
            <span class="tm-hex-cap">${esc(p.title)}</span>
          </div>
        </div>`;
      }
      return `<div class="tm-hex-slot is-empty" data-tm-slot="${i}" style="left:${px}%;top:${py}%">
        <div class="tm-hex-frame">
          <span class="tm-hex-plus">+</span>
          <small>${i + 1}</small>
        </div>
      </div>`;
    }).join("");

    // Сцена раскрытия результата или алтарь с сотами
    let leftStageHtml = "";
    if (state.reveal) {
      const { res, flipped } = state.reveal;
      const resFace = RARITY_FACE[normalizeRarity(res.rarity)] || RARITY_FACE.common;
      const resLv = rankIndex(res.rarity) + 1;
      const resRar = ST_RARITIES[resLv] || ST_RARITIES[1];
      const resImg = imageUrl(res.card.id, IMG_W.card) || "";
      leftStageHtml = `
        <div class="tm-reveal-box" style="--rc:${resRar.color}">
          <div class="tm-rev-eyebrow">${res.insight ? "✦ ОЗАРЕНИЕ · +1 ЯРУС" : "РЕЗУЛЬТАТ ТРАНСМУТАЦИИ"}</div>
          <h3 class="tm-rev-title">${esc(res.card.title)}</h3>
          <button type="button" class="tm-rev-card${flipped ? " is-flipped" : ""}" data-tm-flip="1">
            <span class="tm-rev-inner">
              <span class="tm-rev-face tm-rev-back"><img src="${CARD_BACK_URL}" alt="Рубашка"></span>
              <span class="tm-rev-face tm-rev-front">
                <img src="${esc(resImg)}" alt="${esc(res.card.title)}">
                <span class="tm-rev-cap"><b>${esc(res.card.title)}</b><small>${resFace.rank} · ${esc(resFace.label)}</small></span>
              </span>
            </span>
          </button>
          <p class="tm-rev-note">${flipped ? `${esc(res.card.artistName || "")} · ${res.dup ? `повтор (+${res.dupShards} оск.)` : "новая карта в коллекции"}` : "Нажмите на карту, чтобы раскрыть"}</p>
          <div class="tm-rev-acts">
            ${!flipped ? `<button type="button" class="tm-btn primary" data-tm-flip="1">Раскрыть</button>` : ""}
            <button type="button" class="tm-btn" data-tm-new="1">Новый круг</button>
          </div>
        </div>
      `;
    } else {
      leftStageHtml = `
        <div class="tm-altar-stage" id="tm-altar-stage">
          <div class="tm-altar-head">
            <span class="tm-altar-name">${esc(theme.name)}</span>
            <span class="tm-altar-sub">${esc(f1.label)} (${f1.rank}) → ${esc(f2.label)} (${f2.rank})</span>
          </div>
          <div class="tm-circle-wrap">
            ${buildAltarSvg(step, need, theme, state.slots)}
            <div class="tm-hex-core">
              <span class="tm-core-rank">${f2.rank}</span>
              <small>${filled}/${need}</small>
              ${up ? `<em title="Шанс получить на ярус выше">Озар. ${chance}%</em>` : ""}
            </div>
            ${hexSlotsHtml}
          </div>
          ${legendCd ? `<div class="tm-cd-bar">Пауза VI→VII: <b id="tm-cd">${fmtCountdown(legendMs)}</b> (раз в ${LEGEND_GAP_DAYS} дн.)</div>` : ""}
          <div class="tm-altar-foot">
            <div class="tm-weights">${weightPills}</div>
            <div class="tm-actions">
              <button type="button" class="tm-btn ghost" data-tm-auto="1">Повторы</button>
              <button type="button" class="tm-btn ghost" data-tm-clear="1"${filled ? "" : " disabled"}>Очистить</button>
              <button type="button" class="tm-btn primary" data-tm-go="1"${canGo ? "" : " disabled"}>
                ${legendCd ? `Откат ${fmtCountdown(legendMs)}` : `Трансмутировать · ${fmtNum(shardsCost)} оск.`}
              </button>
            </div>
            ${lackShards ? `<p class="tm-warn">Недостаточно осколков: нужно ${fmtNum(shardsCost)}, у вас ${fmtNum(s.shards || 0)}.</p>` : ""}
          </div>
        </div>
      `;
    }

    const counts = slotCounts();
    const q = norm(state.query);
    const filtered = ownedOfStep(step).filter((e) => {
      if (!q) return true;
      return norm(e.p.title).includes(q) || norm(e.p.artistName).includes(q);
    });

    const invCardsHtml = filtered.length
      ? filtered.map((e) => {
          const cap = maxCap(e.id, e.n);
          const used = counts.get(e.id) || 0;
          const freeLeft = Math.max(0, cap - used);
          const src = imageUrl(e.id, IMG_W.tile) || "";
          const lv = rankIndex(e.p.rarity) + 1;
          const rObj = ST_RARITIES[lv] || ST_RARITIES[1];
          const aspsHtml = (e.p.aspects || []).slice(0, 3).map((row) => {
            const ak = Array.isArray(row) ? row[0] : row;
            const asp = ASPECTS[ak];
            if (!asp) return "";
            const isMain = Array.isArray(row) && (row[2] === 1 || row[2] === true);
            return `<span class="tm-c-asp${isMain ? " is-main" : ""}" style="--fc:${FAMILIES[asp.family]?.color || "#d9c7a2"}" title="${esc(asp.label)}">${glyphSvg(ak, 11)}</span>`;
          }).join("");

          const blocked = freeLeft <= 0;
          return `<button type="button" class="tm-inv-card${blocked ? " is-used" : ""}${used > 0 ? " is-in-circle" : ""}"
            draggable="${!blocked && !state.reveal}" data-tm-card="${esc(e.id)}" style="--rc:${rObj.color}"
            ${blocked ? "disabled" : ""} title="${esc(e.p.title)} · перетащите в клетку или нажмите">
            <span class="tm-inv-pic">
              ${src ? `<img src="${esc(src)}" alt="${esc(e.p.title)}" draggable="false">` : `<span>${f1.rank}</span>`}
              <span class="tm-inv-lv">${lv}</span>
              <span class="tm-inv-qty">×${e.n}</span>
              ${e.shining ? `<span class="tm-inv-shine" title="Сияющий аспект: +2% Озарения">✦</span>` : ""}
              ${used > 0 ? `<span class="tm-inv-used-tag">${used} в круге</span>` : ""}
            </span>
            <span class="tm-inv-meta">
              <b>${esc(e.p.title)}</b>
              <small>${esc(e.p.artistName || "")}</small>
              <span class="tm-inv-asps">${aspsHtml}</span>
            </span>
          </button>`;
        }).join("")
      : `<div class="tm-inv-empty">
          <p>${q ? "Ничего не найдено." : `Карт редкости «${f1.label}» пока нет.`}</p>
        </div>`;

    rootEl.dataset.step = step;
    rootEl.style.setProperty("--tm-accent", theme.accent);
    rootEl.style.setProperty("--tm-glow", theme.glow);
    rootEl.style.setProperty("--tm-ring", theme.ring);
    rootEl.style.setProperty("--tm-bg1", theme.bg1);
    rootEl.style.setProperty("--tm-bg2", theme.bg2);
    rootEl.style.setProperty("--tm-target", theme.target);

    rootEl.innerHTML = `
      <div class="tm-shell">
        <div class="tm-left">
          <div class="tm-steps-bar" role="group" aria-label="Ступень трансмутации">${stepsHtml}</div>
          ${leftStageHtml}
        </div>
        <aside class="tm-right" aria-label="Карты для трансмутации">
          <div class="tm-inv-search">
            <input type="search" id="tm-q" placeholder="Поиск по названию или автору" value="${esc(state.query)}" autocomplete="off">
            <span>${filtered.length}</span>
          </div>
          <div class="tm-inv-grid">${invCardsHtml}</div>
        </aside>
      </div>
    `;

    syncCdTimer(legendCd);
  }

  // События кликов
  rootEl.addEventListener("click", (e) => {
    const t = e.target;
    const stepBtn = t.closest("[data-tm-step]");
    if (stepBtn) {
      const next = stepBtn.dataset.tmStep;
      if (next !== state.step && !state.busy) {
        state.step = next;
        state.slots = Array(TRANSMUTE_COUNT[next] || 5).fill(null);
        state.reveal = null;
        rootEl.classList.remove("is-step-swap");
        void rootEl.offsetWidth;
        rootEl.classList.add("is-step-swap");
        render();
      }
      return;
    }

    if (t.closest("[data-tm-auto]")) { fillDuplicates(); return; }
    if (t.closest("[data-tm-clear]")) { state.slots = state.slots.map(() => null); render(); return; }
    if (t.closest("[data-tm-go]")) { doTransmute(); return; }
    if (t.closest("[data-tm-flip]") && state.reveal) {
      state.reveal.flipped = !state.reveal.flipped;
      render();
      return;
    }
    if (t.closest("[data-tm-new]")) { state.reveal = null; render(); return; }

    const rm = t.closest("[data-tm-unslot]");
    if (rm) { removeSlotAt(Number(rm.dataset.tmUnslot)); return; }

    const slot = t.closest("[data-tm-slot]");
    if (slot && state.slots[Number(slot.dataset.tmSlot)]) {
      removeSlotAt(Number(slot.dataset.tmSlot));
      return;
    }

    const cardBtn = t.closest("[data-tm-card]");
    if (cardBtn && !cardBtn.disabled) {
      const rect = cardBtn.getBoundingClientRect();
      placeCardAt(cardBtn.dataset.tmCard, -1, rect);
    }
  });

  rootEl.addEventListener("input", (e) => {
    if (e.target.id === "tm-q") {
      state.query = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = rootEl.querySelector("#tm-q");
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    }
  });

  // Drag & Drop из правой коллекции в большие соты слева
  rootEl.addEventListener("dragstart", (e) => {
    const cardBtn = e.target.closest("[data-tm-card]");
    if (!cardBtn || cardBtn.disabled || state.reveal) { e.preventDefault(); return; }
    dragCardId = cardBtn.dataset.tmCard;
    cardBtn.classList.add("is-dragging");
    if (e.dataTransfer) {
      e.dataTransfer.setData("text/plain", dragCardId);
      e.dataTransfer.effectAllowed = "move";
    }
  });

  rootEl.addEventListener("dragend", () => {
    dragCardId = null;
    rootEl.querySelectorAll(".is-dragging, .is-drop-hot").forEach((el) => {
      el.classList.remove("is-dragging", "is-drop-hot");
    });
  });

  rootEl.addEventListener("dragover", (e) => {
    const slot = e.target.closest("[data-tm-slot]");
    const altar = e.target.closest(".tm-circle-wrap");
    if (!slot && !altar) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    rootEl.querySelectorAll(".is-drop-hot").forEach((el) => {
      if (el !== slot) el.classList.remove("is-drop-hot");
    });
    if (slot) slot.classList.add("is-drop-hot");
  });

  rootEl.addEventListener("dragleave", (e) => {
    const slot = e.target.closest("[data-tm-slot]");
    if (slot && !slot.contains(e.relatedTarget)) slot.classList.remove("is-drop-hot");
  });

  rootEl.addEventListener("drop", (e) => {
    const slot = e.target.closest("[data-tm-slot]");
    const altar = e.target.closest(".tm-circle-wrap");
    if (!slot && !altar) return;
    e.preventDefault();
    const id = dragCardId || e.dataTransfer?.getData("text/plain");
    rootEl.querySelectorAll(".is-drop-hot").forEach((el) => el.classList.remove("is-drop-hot"));
    dragCardId = null;
    if (!id) return;
    const idx = slot ? Number(slot.dataset.tmSlot) : -1;
    placeCardAt(id, idx, null);
  });

  return {
    render,
    open: () => {
      rootEl.hidden = false;
      render();
    },
    close: () => {
      if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
      rootEl.hidden = true;
    },
  };
}
