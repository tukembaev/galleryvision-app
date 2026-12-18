// Реальные редкости, аспекты и картины Метрополитен-музея из общих модулей проекта.
import { RARITIES as ECON_KEYS, RARITY_FACE } from "../../assets/js/core/economy.js";
import { ASPECTS as CORE_ASPECTS } from "../../assets/js/core/aspects.js";
import { imageUrl, IMG_W } from "../../assets/js/catalog/index.js";

// 8 ступеней редкости (индексы 1..8 для совместимости с data.js)
const DARK_COLORS = {
  common: "#9a948a",
  uncommon: "#6fcf97",
  rare: "#56b4ff",
  epic: "#b78bff",
  iconic: "#f274b7",
  sublime: "#a8b4c8",
  legendary: "#f5c542",
  divine: "#ffe394",
};
const INK_COLORS = {
  common: "#6e6254",
  uncommon: "#218754",
  rare: "#2563eb",
  epic: "#8b3dff",
  iconic: "#be185d",
  sublime: "#64748b",
  legendary: "#b47b09",
  divine: "#9a6b10",
};

export const RARITIES = [
  null,
  ...ECON_KEYS.map((key, idx) => {
    const face = RARITY_FACE[key];
    return {
      level: idx + 1,
      key,
      rank: face.rank,
      name: key,
      ru: face.label,
      color: DARK_COLORS[key] || face.color,
      ink: INK_COLORS[key] || face.color,
      bg: "rgba(138,122,102,.12)",
    };
  }),
];

// SVG-пути аспектов для canvas (Path2D) + названия из core/aspects.js
const GLYPH_PATHS = {
  light:   "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1",
  shadow:  "M15.5 4.5A8 8 0 1 0 19.5 16 6.2 6.2 0 0 1 15.5 4.5Z",
  fire:    "M12.5 2.5C15 6 18 8.7 18 13a6 6 0 1 1-12 0c0-2.6 1.2-5 3-6.6.3 1.9 1.6 3.1 2.8 3.6-.5-2.6.1-5.3.7-7.5Z",
  water:   "M12 3c3.5 4.7 6 8.2 6 11.4a6 6 0 1 1-12 0C6 11.2 8.5 7.7 12 3Z",
  sky:     "M6.5 18h11a4 4 0 0 0 .6-7.9A5.5 5.5 0 0 0 7.4 8.7 3.8 3.8 0 0 0 6.5 18Z",
  earth:   "M3 18h18M4.5 18l5.2-8.5 3.6 5 2.8-3.8L19.5 18",
  nature:  "M19 4C11 4 6 9 6 16c0 1 .2 2 .5 3M6 16c4 0 9-3 11.5-8.5M6 16l-2 4",
  city:    "M4 20V9h5v11M9 20V4h6v16M15 20v-8h5v8M2 20h20",
  face:    "M12 4.5c3.6 0 6 3 6 7s-2.4 8-6 8-6-4-6-8 2.4-7 6-7Zm-2.5 6.5h.5m4 0h.5M9.8 14.8c1.2 1 3.2 1 4.4 0",
  motion:  "M4 15c3.5-6 7.5-7 11-2 1.8 2.5 3.5 2 5 0M16 7l4 1-1 4",
  time:    "M7 4h10M7 20h10M8 4c0 4 4 6 4 8s-4 4-4 8m8-16c0 4-4 6-4 8s4 4 4 8",
  memory:  "M6 5h9a3 3 0 0 1 3 3v11H8a2 2 0 0 0-2 2V5Zm0 14h12",
  myth:    "M12 3l2.3 6.2L21 9.8l-5 4.2 1.6 6.5L12 17l-5.6 3.5L8 14 3 9.8l6.7-.6L12 3Z",
  dream:   "M13.5 4.5a7.5 7.5 0 1 0 6 12A6 6 0 0 1 13.5 4.5ZM17 5v3m-1.5-1.5h3",
  sacred:  "M12 3v18M6 9h12M12 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  silence: "M4 12h4l2-4 3 8 2-4h5",
};

export const ASPECTS = Object.fromEntries(
  Object.entries(CORE_ASPECTS).map(([id, a]) => [
    id,
    { id, family: a.family, name: a.label, path: GLYPH_PATHS[id] || "", glyph: a.glyph },
  ])
);

const PATH_CACHE = new Map();
export function drawAspectGlyph(ctx, aspectId, x, y, size, color) {
  const asp = ASPECTS[aspectId];
  if (!asp || !asp.path) return;
  let p = PATH_CACHE.get(aspectId);
  if (!p && typeof Path2D === "function") {
    p = new Path2D(asp.path);
    PATH_CACHE.set(aspectId, p);
  }
  if (!p) return;
  const s = size / 24;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(p);
  ctx.restore();
}

export function glyphSvg(aspectId, size = 14) {
  const asp = ASPECTS[aspectId];
  if (!asp) return "";
  return `<svg class="asp-ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${asp.path}"/></svg>`;
}

// 12 реальных божественных картин Мет из каталога
export const DIVINE_PAINTING_IDS = {
  wave:       "met-39799",
  venus:      "met-435844",
  starry:     "met-436535",
  lilies:     "met-435809",
  pearl:      "met-437881",
  fog:        "met-436575",
  aristotle:  "met-437394",
  pareja:     "met-437869",
  socrates:   "met-436105",
  madonna:    "met-438754",
  circus:     "met-437654",
  eyck:       "met-436282",
};

export const AREA_ART = Object.fromEntries(
  Object.entries(DIVINE_PAINTING_IDS).map(([k, id]) => [k, imageUrl(id, IMG_W.card) || ""])
);

export const areaImages = {};
if (typeof Image === "function") {
  for (const [key, url] of Object.entries(AREA_ART)) {
    if (!url) continue;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    areaImages[key] = img;
  }
}

export const CARD_BACK_URL =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 240">
    <rect width="180" height="240" rx="12" fill="#15110d"/>
    <rect x="8" y="8" width="164" height="224" rx="8" fill="none" stroke="#b99352" stroke-width="1.6"/>
    <rect x="16" y="16" width="148" height="208" rx="5" fill="none" stroke="#6f5834" stroke-width="1"/>
    <circle cx="90" cy="120" r="44" fill="none" stroke="#c89f58" stroke-width="1.4"/>
    <circle cx="90" cy="120" r="24" fill="none" stroke="#c89f58" stroke-width="1" stroke-dasharray="3 4"/>
    <path d="M90 56L102 108L154 120L102 132L90 184L78 132L26 120L78 108Z" fill="#c89f58" fill-opacity="0.22" stroke="#e4c282" stroke-width="1.2"/>
  </svg>`);

export function makePackCoverUrl(node, famName, famColor) {
  const rar = RARITIES[node.rarity] || RARITIES[3];
  const mainAsp = node.slots?.[0]?.aspect || "light";
  const path = ASPECTS[mainAsp]?.path || "";
  const count = node.kind === "keystone" ? 5 : 3;
  const kindLabel = node.kind === "keystone" ? "ПЕЧАТЬ · III" : node.kind === "cluster_pack" ? "СОКРОВИЩНИЦА" : "АЛЬБОМ · II";
  const escXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f7efe0"/>
        <stop offset="55%" stop-color="#ead9bd"/>
        <stop offset="100%" stop-color="#d8c098"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="42%" r="48%">
        <stop offset="0%" stop-color="${famColor}" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="${famColor}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="250" height="350" rx="14" fill="url(#bg)"/>
    <rect width="250" height="350" rx="14" fill="url(#glow)"/>
    <rect x="12" y="12" width="226" height="326" rx="9" fill="none" stroke="#8a7250" stroke-opacity="0.45" stroke-width="1.2"/>
    <rect x="18" y="18" width="214" height="314" rx="6" fill="none" stroke="${rar.ink}" stroke-opacity="0.55" stroke-width="1"/>
    <text x="125" y="46" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" letter-spacing="2.4" fill="#5e4b34">${escXml(famName.toUpperCase())} · ${escXml(kindLabel)}</text>
    <circle cx="125" cy="148" r="56" fill="#fffaf0" fill-opacity="0.72" stroke="${famColor}" stroke-width="1.6"/>
    <circle cx="125" cy="148" r="46" fill="none" stroke="${rar.ink}" stroke-opacity="0.4" stroke-dasharray="3 4" stroke-width="1"/>
    <g transform="translate(95 118) scale(2.5)" fill="none" stroke="#231b12" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="${path}"/>
    </g>
    <text x="125" y="248" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#18130e">${escXml(node.name)}</text>
    <line x1="56" y1="268" x2="194" y2="268" stroke="#8a7250" stroke-opacity="0.35"/>
    <text x="125" y="294" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" letter-spacing="1.6" fill="#4f402e">${count} КАРТИН · ОТ ${escXml(rar.rank)} ${escXml(rar.ru.toUpperCase())}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
