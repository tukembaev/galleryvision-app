// Реальная коллекция игрока из state.js и каталог Метрополитен-музея (MUSEUM_PAINTINGS).
import { get, commit } from "../../assets/js/core/state.js";
import { rankIndex, stylePoints, RARITIES as RAR_KEYS } from "../../assets/js/core/economy.js";
import { ASPECTS } from "./mock-art.js";
import { MUSEUM_PAINTINGS, museumPainting, imageUrl, IMG_W } from "../../assets/js/catalog/index.js";

export function toSeetreeCard(p, count = 1) {
  if (!p) return null;
  return {
    id: p.id,
    title: p.title,
    artist: p.artistName || "Метрополитен-музей",
    rarity: rankIndex(p.rarity) + 1,
    aspects: (p.aspects || []).map((a) => (Array.isArray(a) ? a[0] : a)).filter((k) => ASPECTS[k]),
    img: imageUrl(p.id, IMG_W.thumb) || "",
    count,
  };
}

export function getOwnedCards() {
  const owned = get().owned || {};
  const list = [];
  for (const [id, rec] of Object.entries(owned)) {
    if (!rec || !(rec.n > 0)) continue;
    const p = museumPainting(id);
    if (p) list.push(toSeetreeCard(p, rec.n));
  }
  return list;
}

export function ownsPainting(id) {
  const owned = get().owned || {};
  return !!owned[id] && owned[id].n > 0;
}

export function grantPainting(id) {
  const s = get();
  if (!s.owned) s.owned = {};
  const cur = s.owned[id];
  if (cur) {
    cur.n = (cur.n || 1) + 1;
  } else {
    s.owned[id] = { n: 1, vis: "private", t: Date.now() };
  }
  commit();
}

export function consumePaintings(ids) {
  const s = get();
  if (!s.owned) return;
  for (const id of ids) {
    const cur = s.owned[id];
    if (!cur) continue;
    cur.n = (cur.n || 1) - 1;
    if (cur.n <= 0) delete s.owned[id];
  }
  commit();
}

export function getNodePackPool(node) {
  const wanted = new Set((node.slots || []).map((s) => s.aspect));
  const fam = node.family;
  const byLv = new Map([[1, []], [2, []], [3, []], [4, []], [5, []], [6, []], [7, []]]);

  for (const p of MUSEUM_PAINTINGS) {
    const lv = rankIndex(p.rarity) + 1;
    if (lv < 1 || lv > 7) continue;
    const asps = (p.aspects || []).map((a) => a[0]);
    const hasWanted = asps.some((a) => wanted.has(a));
    const sameFam = asps.some((a) => ASPECTS[a]?.family === fam);
    if (hasWanted || sameFam) {
      byLv.get(lv).push({ p, score: hasWanted ? 2 : 1 });
    }
  }

  // Набираем сбалансированный пул из реальных картин (до 3-4 на редкость)
  const pool = [];
  for (let lv = 7; lv >= 1; lv--) {
    const arr = byLv.get(lv).sort((a, b) => b.score - a.score);
    for (const item of arr.slice(0, 4)) {
      pool.push(toSeetreeCard(item.p, ownsPainting(item.p.id) ? get().owned[item.p.id].n : 0));
    }
  }
  return pool.slice(0, 24);
}

const rewardCache = new Map();
const aspKey = (a) => (Array.isArray(a) ? a[0] : a);

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Одна и та же картина каталога на узел: по аспекту и редкости, стабильно от id.
export function nodeReward(node) {
  if (!node) return null;
  if (rewardCache.has(node.id)) return rewardCache.get(node.id);
  let card = null;
  if (node.rewardId) {
    const exact = museumPainting(node.rewardId);
    if (exact) card = toSeetreeCard(exact, 1);
  }
  if (!card) {
    const targetLv = Math.min(8, Math.max(1, node.rewardRarity || node.rarity || 2));
    const mainSlot = node.slots?.find((s) => s.main) || node.slots?.[0];
    const mainAsp = mainSlot ? mainSlot.aspect : null;
    const fam = node.family;
    let pool = MUSEUM_PAINTINGS.filter((p) => rankIndex(p.rarity) + 1 === targetLv);
    if (!pool.length) pool = MUSEUM_PAINTINGS.filter((p) => Math.abs(rankIndex(p.rarity) + 1 - targetLv) <= 1);
    const withAsp = mainAsp ? pool.filter((p) => (p.aspects || []).some((a) => aspKey(a) === mainAsp)) : [];
    const withFam = pool.filter((p) => (p.aspects || []).some((a) => ASPECTS[aspKey(a)]?.family === fam));
    const list = withAsp.length ? withAsp : withFam.length ? withFam : pool.length ? pool : MUSEUM_PAINTINGS;
    const ranked = list.slice().sort((a, b) => (b.likes || 0) - (a.likes || 0));
    const hard = node.tier === 3 || node.pearl || node.kind === "gate" || node.kind === "keystone" || node.kind === "divine_core";
    const top = ranked.slice(0, Math.max(6, Math.ceil(ranked.length * (hard ? 0.18 : 0.45))));
    const chosen = top[hashStr(String(node.id)) % top.length];
    card = chosen ? toSeetreeCard(chosen, 1) : null;
  }
  rewardCache.set(node.id, card);
  return card;
}

export function createRewardCard(node) {
  return nodeReward(node);
}

export const LEVEL_ROMAN = ["—", "I", "II", "III", "IV", "V"];
// Зрение сектора: очки стиля картины (economy.stylePoints), если у неё есть аспект этой семьи.
// I 1 · II 3 · III 7 · IV 15 · V 30 · VI 60 · VII 120 · VIII 300
// Пороги поясов: I центр, II первый пояс, III второй, IV печати, V божественные области.
export const SIGHT_NAME = "зрение";
const SIGHT_AT = [0, 1, 12, 36, 90, 200];

function sightMeter(score) {
  let level = 0;
  for (let i = 1; i < SIGHT_AT.length; i++) if (score >= SIGHT_AT[i]) level = i;
  const prev = SIGHT_AT[level];
  const next = SIGHT_AT[level + 1] ?? null;
  let pct;
  if (next) pct = ((score - prev) / (next - prev)) * 100;
  else pct = 62 + 26 * (1 - Math.exp(-(score - prev) / 480));
  return { level, next, pct: Math.min(88, Math.max(0, pct)) };
}

export function collectionShelf() {
  const owned = get().owned || {};
  const likes = Array.isArray(get().likes) ? get().likes : [];
  const likesAt = get().likesAt || {};
  const ids = new Set([...Object.keys(owned).filter((id) => owned[id] && owned[id].n > 0), ...likes]);
  const out = [];
  for (const id of ids) {
    const p = museumPainting(id);
    const card = toSeetreeCard(p, owned[id]?.n || 0);
    if (!card) continue;
    card.owned = !!(owned[id] && owned[id].n > 0);
    card.liked = likes.includes(id);
    card.t = (owned[id] && owned[id].t) || likesAt[id] || 0;
    card.likes = p.likes || 0;
    card.copies = owned[id]?.n || 0;
    out.push(card);
  }
  return out;
}

// Пояса древа: центр I, первый пояс II, второй III, печати IV, области V.
export function requiredSectorLevel(node) {
  if (!node) return 1;
  if (node.kind === "divine_core" || node.areaId) return 5;
  const d = Math.hypot(node.x || 0, node.y || 0);
  if (d < 400) return 1;
  if (d < 900) return 2;
  if (d < 1450) return 3;
  if (d < 2100) return 4;
  return 5;
}

// Зрение сектора копится с картин коллекции и никогда не заполняет круг до края.
export function sectorMeters() {
  const score = { elements: 0, world: 0, human: 0, spirit: 0 };
  for (const card of getOwnedCards()) {
    const seen = new Set();
    for (const a of card.aspects) {
      const fam = ASPECTS[a]?.family;
      if (fam && score[fam] != null) seen.add(fam);
    }
    const key = RAR_KEYS[Math.max(0, (card.rarity || 1) - 1)] || "common";
    const pts = stylePoints(key);
    for (const fam of seen) score[fam] += pts;
  }
  return Object.fromEntries(Object.keys(score).map((fam) => {
    const sight = sightMeter(score[fam]);
    return [fam, { score: score[fam], level: sight.level, next: sight.next, pct: sight.pct }];
  }));
}

export function sectorLevels() {
  const m = sectorMeters();
  return {
    elements: m.elements.level,
    world: m.world.level,
    human: m.human.level,
    spirit: m.spirit.level,
  };
}

export function sectorLevelOf(family) {
  return sectorLevels()[family] || 0;
}
