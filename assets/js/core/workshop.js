// Мастерская: трансмутация и древо сундуков. Чистые функции, ресурсы только через grant()/spend().
// Все числа мастерской — здесь. Редкости и их монетные цены I–VI — в economy.js.
import { get, commit } from "./state.js";
import { grant, spend, canAfford } from "./rewards.js";
import { RARITIES, RARITY_RULES, normalizeRarity, rankIndex, dupShards } from "./economy.js";
import { ASPECTS, ASPECT_KEYS } from "./aspects.js";
import { dayKey, shiftDay, daysBetween } from "./format.js";

export const BRANCHES = ["elements", "world", "human", "spirit"];
export const BRANCH_STEPS = 6;
export const LOG_MAX = 200;
export const MAX_ACTIVE = 3;
export const POOL_MIN = 5;

export const TRANSMUTE_COUNT = { common: 5, uncommon: 5, rare: 4, epic: 4, iconic: 3, sublime: 3 };
export const TRANSMUTE_SHARDS = { common: 10, uncommon: 25, rare: 60, epic: 150, iconic: 400, sublime: 1200 };
export const LEGEND_GAP_DAYS = 7;
export const INSIGHT_BASE = 0.03;
export const INSIGHT_PER = 0.02;
export const INSIGHT_CAP = 0.10;

// VII и VIII в правилах без монетной цены. Оценка — удвоение VI.
export const LEGENDARY_VALUE = 8400;
export const DIVINE_VALUE = 16800;
export const HEART_DUP_SHARDS = 1500;
export const HEART_PRICE = 9960;

export const PANDORA_K = 1.1;
export const PANDORA_FLOOR = 0.7;
export const PANDORA_PRICE_RATE = 0.075;
export const ANGEL_RATE = 0.45;
export const PANDORA_MERCY = 3;
export const PANDORA_N_MIN = 2;
export const PANDORA_N_MAX = 6;

const STEP_GUARANTEE = [null, "uncommon", "rare", "epic", "iconic", "sublime", "legendary"];
const STEP_PRICE = [0, 150, 310, 680, 1340, 2540, 5040];
export const SPECIFIC_ASPECT = { elements: "water", world: "earth", human: "face", spirit: "silence" };
const BIG_ASPECT = SPECIFIC_ASPECT;
const NEIGHBORS = {
  elements: ["world", "spirit", "human"],
  world: ["elements", "human", "spirit"],
  human: ["world", "spirit", "elements"],
  spirit: ["human", "elements", "world"],
};

const fam = (family) => ({ family });
const spec = (family) => ({ aspect: BIG_ASPECT[family] });

function slotsFor(family, step) {
  const f = () => fam(family);
  const s = () => spec(family);
  if (step === 1) return [f(), f(), f()];
  if (step === 2) return [f(), { ...f(), minRarity: "uncommon" }, { ...f(), main: true }];
  if (step === 3) return [f(), { ...f(), minRarity: "uncommon" }, { ...f(), minRarity: "uncommon", main: true }, s()];
  if (step === 4) return [
    { ...f(), minRarity: "rare" }, { ...f(), minRarity: "rare" },
    { ...f(), minRarity: "uncommon", main: true }, { ...f(), minRarity: "uncommon" },
    { ...s(), minRarity: "uncommon" },
  ];
  if (step === 5) return [
    { ...f(), minRarity: "epic" }, { ...f(), minRarity: "epic" },
    { ...f(), minRarity: "rare", main: true }, { ...f(), minRarity: "rare" },
    { ...s(), minRarity: "uncommon" }, { ...f(), minRarity: "uncommon" },
  ];
  return [
    { ...f(), minRarity: "iconic" }, { ...f(), minRarity: "iconic" },
    { ...f(), minRarity: "epic", main: true }, { ...f(), minRarity: "epic" },
    { ...s(), minRarity: "rare" }, { ...f(), minRarity: "rare" }, { ...f(), minRarity: "uncommon" },
  ];
}

function buildNodes() {
  const list = [];
  for (const family of BRANCHES) {
    for (let step = 1; step <= BRANCH_STEPS; step++) {
      list.push({
        id: family + "-" + step,
        family,
        step,
        price: STEP_PRICE[step],
        guarantee: STEP_GUARANTEE[step],
        slots: slotsFor(family, step),
      });
    }
  }
  list.push({
    id: "heart",
    family: null,
    step: 0,
    price: HEART_PRICE,
    guarantee: "divine",
    slots: BRANCHES.map((family) => ({ family, minRarity: "sublime", main: true })),
  });
  return list;
}

export const NODES = buildNodes();
const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
export const nodeById = (id) => NODE_BY_ID[id] || null;

export function rarityValue(r) {
  const key = normalizeRarity(r);
  const coins = RARITY_RULES[key] && RARITY_RULES[key].coins;
  if (coins != null) return coins;
  if (key === "legendary") return LEGENDARY_VALUE;
  if (key === "divine") return DIVINE_VALUE;
  return 0;
}
export const minInputValue = (node) => (node.slots || []).reduce((s, c) => s + (dupShards(c.minRarity || "common") || 0), 0);
export function priceRatio(node) {
  const reward = rarityValue(node.guarantee);
  if (!reward) return 0;
  return (node.price + minInputValue(node)) / reward;
}
export function nodeBalance(node) {
  return { price: node.price, input: minInputValue(node), reward: rarityValue(node.guarantee), ratio: priceRatio(node) };
}
export function catalogCovers(node, paintings) {
  return assign(node.slots, paintings).ok;
}

export function angelPrice(rarity) {
  const i = rankIndex(rarity);
  if (i < 0 || i >= RARITIES.length - 1) return null;
  return Math.round(ANGEL_RATE * (rarityValue(RARITIES[i + 1]) - rarityValue(rarity)));
}
export const pandoraPrice = (rarity) => Math.round(PANDORA_PRICE_RATE * rarityValue(rarity));

export const mainAspect = (p) => {
  const row = (p && p.aspects || []).find((a) => a && (a[2] === 1 || a[2] === true));
  return row ? row[0] : null;
};
export const isShining = (p) => {
  if (!p) return false;
  const pr = rankIndex(p.rarity);
  return (p.aspects || []).some((a) => a && rankIndex(a[1]) > pr);
};
export const familyOf = (aspect) => (ASPECTS[aspect] ? ASPECTS[aspect].family : null);
export const familyAspects = (family) => ASPECT_KEYS.filter((k) => ASPECTS[k].family === family);

export function insightChance(cards) {
  const n = (cards || []).filter(isShining).length;
  return Math.min(INSIGHT_CAP, INSIGHT_BASE + INSIGHT_PER * n);
}
export function insightRarity(from) {
  const up = rankIndex(from) + 2;
  if (up < 0 || up >= rankIndex("legendary")) return null;
  return RARITIES[up];
}
export const transmuteStep = (rarity) => rankIndex(rarity) + 1;
export function legendReady(lastAt, now) {
  if (!lastAt) return true;
  return daysBetween(dayKey(lastAt), dayKey(now)) >= LEGEND_GAP_DAYS;
}
export function legendWaitMs(lastAt, now = Date.now()) {
  if (!lastAt) return 0;
  const unlockKey = shiftDay(dayKey(lastAt), LEGEND_GAP_DAYS);
  const [y, m, d] = unlockKey.split("-").map(Number);
  return Math.max(0, new Date(y, m - 1, d, 0, 0, 0, 0).getTime() - now);
}
export function aspectWeights(cards) {
  const w = {};
  for (const c of cards || []) for (const row of c.aspects || []) if (row && ASPECTS[row[0]]) w[row[0]] = (w[row[0]] || 0) + 1;
  return w;
}

export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rollWeighted(table, rng) {
  const entries = Object.entries(table).filter(([, w]) => w > 0);
  let total = 0;
  for (const [, w] of entries) total += w;
  let x = rng() * total;
  for (const [k, w] of entries) { x -= w; if (x <= 0) return k; }
  return entries[entries.length - 1][0];
}

function hasCopy(owned, id) { return !!(owned && owned[id] && owned[id].n > 0); }
export function pickPainting(pool, rarity, main, owned, rng) {
  let bag = (pool || []).filter((p) => p && normalizeRarity(p.rarity) === rarity && (!main || mainAspect(p) === main));
  if (!bag.length && main) bag = (pool || []).filter((p) => p && normalizeRarity(p.rarity) === rarity);
  if (!bag.length) return null;
  const fresh = bag.filter((p) => !hasCopy(owned, p.id));
  const use = fresh.length ? fresh : bag;
  return { card: use[Math.floor(rng() * use.length)], dup: fresh.length === 0 };
}

export function aspectFits(card, cond, aspectKey) {
  if (!card || !cond || !aspectKey) return false;
  const row = (card.aspects || []).find((a) => a && a[0] === aspectKey);
  if (!row) return false;
  if (cond.aspect && cond.aspect !== aspectKey) return false;
  if (cond.family && familyOf(aspectKey) !== cond.family) return false;
  if (cond.minRarity && rankIndex(card.rarity) < rankIndex(cond.minRarity)) return false;
  if (cond.main && !(row[2] === 1 || row[2] === true)) return false;
  return true;
}
export function coverAspects(card, cond) {
  const keys = [];
  for (const row of card && card.aspects || []) {
    if (row && row[0] && aspectFits(card, cond, row[0]) && !keys.includes(row[0])) keys.push(row[0]);
  }
  return keys;
}
export function assign(slots, cards) {
  const n = (slots || []).length;
  const list = cards || [];
  const adj = list.map((card) => {
    const hit = [];
    for (let s = 0; s < n; s++) if (coverAspects(card, slots[s]).length) hit.push(s);
    return hit;
  });
  const match = Array(n).fill(-1);
  const dfs = (ci, seen) => {
    for (const s of adj[ci]) {
      if (seen[s]) continue;
      seen[s] = 1;
      if (match[s] === -1 || dfs(match[s], seen)) { match[s] = ci; return true; }
    }
    return false;
  };
  for (let i = 0; i < list.length; i++) dfs(i, Array(n).fill(0));
  const missing = [];
  for (let s = 0; s < n; s++) if (match[s] < 0) missing.push(s);
  return { ok: missing.length === 0, assignment: match, missing };
}

function hasFamily(p, family) {
  return (p.aspects || []).some((a) => a && familyOf(a[0]) === family);
}
export function nodePool(paintings, node) {
  const rarity = node.guarantee;
  const all = (paintings || []).filter((p) => p && normalizeRarity(p.rarity) === rarity);
  if (!node.family) return all;
  const fams = [node.family];
  const take = () => all.filter((p) => fams.some((f) => hasFamily(p, f)));
  let bag = take();
  for (const nb of NEIGHBORS[node.family] || []) {
    if (bag.length >= POOL_MIN) break;
    fams.push(nb);
    bag = take();
  }
  return bag.length >= POOL_MIN ? bag : all;
}
export function angelPool(paintings, node) {
  const next = RARITIES[rankIndex(node.guarantee) + 1];
  if (!next) return [];
  return nodePool(paintings, { ...node, guarantee: next });
}
export function angelOffers(paintings, owned) {
  return (paintings || [])
    .filter((p) => p && normalizeRarity(p.rarity) === "divine" && !hasCopy(owned, p.id))
    .slice()
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
    .slice(0, 3);
}

/* ---------- Пандора: два исхода, среднее k×ценность, медиана ниже гарантии ---------- */
const VALUES = RARITIES.map((r) => rarityValue(r));
const PLANS = {};

function buildPandoraPlans() {
  for (let g = 1; g < RARITIES.length; g++) {
    const rarity = RARITIES[g];
    const V = VALUES[g];
    const target = PANDORA_K * V;
    const floor = PANDORA_FLOOR * V;
    PLANS[rarity] = {};
    let prevP = 1;
    for (let n = PANDORA_N_MIN; n <= PANDORA_N_MAX; n++) {
      let low = -1;
      for (let r = 0; r < 8; r++) if (n * VALUES[r] < V - 1e-6) low = r;
      if (low < 0) continue;
      const natural = n * VALUES[low];
      const lowShards = Math.max(0, floor - natural);
      const A = natural + lowShards;
      if (A >= V - 1e-6) continue;
      let best = null;
      for (let H = g; H < 8; H++) {
        for (let k = 1; k <= n; k++) {
          const B = (n - k) * VALUES[low] + k * VALUES[H];
          if (B < 2 * V - 1e-6) continue;
          const p = (target - A) / (B - A);
          if (!(p > 0.01 && p < 0.48 && p < prevP - 1e-6)) continue;
          if (!best || p > best.p) best = { H, k, B, p };
        }
      }
      if (!best) continue;
      const lowIdx = Array(n).fill(low);
      const jackIdx = Array(n).fill(low);
      for (let i = 0; i < best.k; i++) jackIdx[i] = best.H;
      const mercyIdx = lowIdx.slice();
      mercyIdx[0] = g;
      const mercySum = mercyIdx.reduce((s, i) => s + VALUES[i], 0);
      PLANS[rarity][n] = {
        p: best.p,
        low: indicesBundle(lowIdx, A),
        jack: indicesBundle(jackIdx, best.B),
        mercy: indicesBundle(mercyIdx, mercySum),
      };
      prevP = best.p;
    }
  }
}
function indicesBundle(indices, accounted) {
  const natural = indices.reduce((s, i) => s + VALUES[i], 0);
  const shards = Math.max(0, Math.round(accounted - natural));
  return { rarities: indices.map((i) => RARITIES[i]), shards, total: natural + shards };
}
buildPandoraPlans();

export function pandoraOptions(rarity) {
  const row = PLANS[normalizeRarity(rarity)];
  if (!row) return [];
  return Object.keys(row).map(Number).sort((a, b) => a - b);
}
export function pandoraQuote(rarity, n, mercyCount = 0) {
  const plan = PLANS[normalizeRarity(rarity)] && PLANS[normalizeRarity(rarity)][n];
  if (!plan) return null;
  const V = rarityValue(rarity);
  if ((mercyCount || 0) >= PANDORA_MERCY) {
    const t = plan.mercy.total;
    return {
      n, price: pandoraPrice(rarity), k: PANDORA_K, mercy: true,
      jackpot: t >= 2 * V - 1e-6 ? 1 : 0,
      fair: 1,
      median: t,
      worst: t,
      floor: PANDORA_FLOOR * V,
      mean: t,
    };
  }
  return {
    n, price: pandoraPrice(rarity), k: PANDORA_K, mercy: false,
    jackpot: plan.p,
    fair: plan.p,
    median: plan.low.total,
    worst: plan.low.total,
    floor: PANDORA_FLOOR * V,
    mean: (1 - plan.p) * plan.low.total + plan.p * plan.jack.total,
  };
}
export function rollPandora(rarity, n, rng = Math.random, mercyCount = 0) {
  const plan = PLANS[normalizeRarity(rarity)] && PLANS[normalizeRarity(rarity)][n];
  if (!plan) return { ok: false, error: "нет такой ставки" };
  const V = rarityValue(rarity);
  const mercy = (mercyCount || 0) >= PANDORA_MERCY;
  const pack = mercy ? plan.mercy : (rng() < plan.p ? plan.jack : plan.low);
  const below = pack.total < V - 1e-6;
  return {
    ok: true,
    rarities: pack.rarities.slice(),
    shards: pack.shards,
    total: pack.total,
    jackpot: pack.total >= 2 * V - 1e-6,
    below,
    mercy,
    mercyNext: below ? (mercyCount || 0) + 1 : 0,
  };
}

function ws(s) { return s.workshop; }
function pushLog(w, row) {
  if (!Array.isArray(w.log)) w.log = [];
  w.log.push({ t: Date.now(), ...row });
  if (w.log.length > LOG_MAX) w.log.splice(0, w.log.length - LOG_MAX);
}
function finish(save) { if (save !== false) commit(); }
function takeOne(owned, id) {
  const o = owned[id];
  if (!o || !(o.n > 0)) return false;
  o.n -= 1;
  if (o.n <= 0) delete owned[id];
  return true;
}
function giveOne(owned, card, now) {
  const o = owned[card.id];
  if (o) { o.n = (o.n || 0) + 1; return false; }
  owned[card.id] = { n: 1, vis: "private", t: now };
  return true;
}

export function reservedCount(id, w = ws(get())) {
  let n = 0;
  for (const chest of (w && w.active) || []) {
    for (const slot of chest.slots || []) if (slot && slot.id === id) n++;
  }
  return n;
}

export function tutorialFree(w) {
  const cleared = Object.values((w && w.nodes) || {}).reduce((s, n) => s + (n || 0), 0);
  return cleared === 0 && !((w && w.active) || []).length;
}
export function chestPrice(node, w) {
  if (!node) return 0;
  if (node.step === 1 && tutorialFree(w)) return 0;
  return node.price;
}
function unlocked(node, w) {
  const nodes = (w && w.nodes) || {};
  if (node.id === "heart") return BRANCHES.every((f) => (nodes[f + "-" + BRANCH_STEPS] || 0) >= 1);
  if (node.step <= 1) return true;
  return (nodes[node.family + "-" + (node.step - 1)] || 0) >= 1;
}
export function nodeStatus(id, w = ws(get())) {
  const node = nodeById(id);
  if (!node) return null;
  const active = (w && w.active) || [];
  const idx = active.findIndex((a) => a && a.node === id);
  const need = node.slots.length;
  const filled = idx >= 0 ? (active[idx].slots || []).filter(Boolean).length : 0;
  const cleared = (w && w.nodes && w.nodes[id]) || 0;
  let phase = "closed";
  if (idx >= 0) phase = filled >= need ? "ready" : "progress";
  else if (unlocked(node, w)) phase = "available";
  return { id, phase, cleared, filled, need, activeIndex: idx, price: chestPrice(node, w) };
}

export function performTransmute(cards, { pool = [], rng = Math.random, now = Date.now(), save = true } = {}) {
  const list = cards || [];
  if (!list.length) return { ok: false, error: "нет карт" };
  const rarity = normalizeRarity(list[0].rarity);
  if (list.some((c) => normalizeRarity(c.rarity) !== rarity)) return { ok: false, error: "разная редкость" };
  const need = TRANSMUTE_COUNT[rarity];
  if (!need) return { ok: false, error: rarity === "legendary" || rarity === "divine" ? "в VIII нельзя" : "ступень закрыта" };
  if (list.length !== need) return { ok: false, error: "нужно " + need };
  const s = get();
  const w = ws(s);
  if (rarity === "sublime" && !legendReady(w.legendAt || 0, now)) return { ok: false, error: "ступень VII ещё недоступна" };
  const next = RARITIES[rankIndex(rarity) + 1];
  if (!next || next === "divine") return { ok: false, error: "в VIII нельзя" };
  const counts = {};
  for (const c of list) counts[c.id] = (counts[c.id] || 0) + 1;
  for (const [id, n] of Object.entries(counts)) {
    const have = (s.owned[id] && s.owned[id].n) || 0;
    if (have - reservedCount(id, w) < n) return { ok: false, error: "не хватает копий" };
  }
  const up = insightRarity(rarity);
  const insight = !!(up && rng() < insightChance(list));
  const resultRarity = insight ? up : next;
  const weights = aspectWeights(list);
  if (!Object.keys(weights).length) return { ok: false, error: "нет аспектов" };
  const main = rollWeighted(weights, rng);
  const picked = pickPainting(pool, resultRarity, main, s.owned, rng);
  if (!picked) return { ok: false, error: "нет картины этой ступени" };
  const shards = TRANSMUTE_SHARDS[rarity];
  if (!spend({ shards }, "Мастерская: трансмутация", { save: false })) return { ok: false, error: "не хватает ресурсов" };
  for (const c of list) takeOne(s.owned, c.id);
  const isNew = giveOne(s.owned, picked.card, now);
  let dupShardsGot = 0;
  if (!isNew) {
    dupShardsGot = dupShards(picked.card.rarity) || 0;
    if (dupShardsGot) grant({ shards: dupShardsGot }, "Мастерская: повтор трансмутации", { save: false });
  }
  if (rarity === "sublime") w.legendAt = now;
  pushLog(w, { kind: "transmute", from: rarity, to: resultRarity, insight, id: picked.card.id, dup: !isNew });
  finish(save);
  return { ok: true, rarity: resultRarity, insight, main, card: picked.card, dup: !isNew, shards, dupShards: dupShardsGot };
}

export function buyChest(nodeId, { save = true } = {}) {
  const node = nodeById(nodeId);
  if (!node) return { ok: false, error: "нет узла" };
  const s = get();
  const w = ws(s);
  if (!Array.isArray(w.active)) w.active = [];
  if (!w.nodes || typeof w.nodes !== "object") w.nodes = {};
  if (w.active.length >= MAX_ACTIVE) return { ok: false, error: "уже три активных сундука" };
  if (w.active.some((a) => a && a.node === node.id)) return { ok: false, error: "уже активен" };
  if (!unlocked(node, w)) return { ok: false, error: "закрыт" };
  const price = chestPrice(node, w);
  if (price > 0 && !spend({ coins: price }, "Мастерская: сундук " + node.id, { save: false })) return { ok: false, error: "не хватает монет" };
  w.active.push({ node: node.id, slots: Array(node.slots.length).fill(null) });
  pushLog(w, { kind: "buy", node: node.id, price });
  finish(save);
  return { ok: true, index: w.active.length - 1, price };
}

function cardById(pool, id) {
  for (const p of pool || []) if (p && p.id === id) return p;
  return null;
}

export function placeCard(chestIdx, slotIdx, cardId, aspectKey, { pool = [], save = true } = {}) {
  const s = get();
  const w = ws(s);
  const chest = w.active && w.active[chestIdx];
  const node = chest && nodeById(chest.node);
  if (!chest || !node) return { ok: false, error: "нет сундука" };
  if (slotIdx < 0 || slotIdx >= node.slots.length) return { ok: false, error: "нет слота" };
  if (chest.slots[slotIdx]) return { ok: false, error: "слот занят" };
  const card = cardById(pool, cardId);
  if (!card) return { ok: false, error: "нет карты" };
  if (!aspectFits(card, node.slots[slotIdx], aspectKey)) return { ok: false, error: "карта не подходит" };
  const have = (s.owned[cardId] && s.owned[cardId].n) || 0;
  if (have - reservedCount(cardId, w) < 1) return { ok: false, error: "не хватает копий" };
  const last = have - reservedCount(cardId, w) <= 1;
  chest.slots[slotIdx] = { id: cardId, aspect: aspectKey };
  finish(save);
  return { ok: true, last };
}
export function removeCard(chestIdx, slotIdx, { save = true } = {}) {
  const w = ws(get());
  const chest = w.active && w.active[chestIdx];
  if (!chest || !chest.slots || !chest.slots[slotIdx]) return { ok: false, error: "пусто" };
  chest.slots[slotIdx] = null;
  finish(save);
  return { ok: true };
}

export function autoFill(chestIdx, { pool = [], save = true } = {}) {
  const s = get();
  const w = ws(s);
  const chest = w.active && w.active[chestIdx];
  const node = chest && nodeById(chest.node);
  if (!chest || !node) return { ok: false, error: "нет сундука" };
  const count = {};
  for (const p of pool) for (const a of p.aspects || []) if (a && a[0]) count[a[0]] = (count[a[0]] || 0) + 1;
  const slots = chest.slots.slice();
  const empty = [];
  slots.forEach((sl, i) => { if (!sl) empty.push(i); });
  const cands = [];
  for (const [id, o] of Object.entries(s.owned || {})) {
    const card = cardById(pool, id);
    if (!card) continue;
    const free = (o.n || 0) - reservedCount(id, w);
    const extra = free > 1 || ((o.n || 0) > 1 && free > 0);
    for (let i = 0; i < free; i++) cands.push({ card, extra: extra && i < Math.max(0, (o.n || 0) - 1 - (reservedCount(id, w))) });
  }
  cands.sort((a, b) => {
    if (a.extra !== b.extra) return a.extra ? -1 : 1;
    const d = rankIndex(a.card.rarity) - rankIndex(b.card.rarity);
    if (d) return d;
    return (dupShards(a.card.rarity) || 0) - (dupShards(b.card.rarity) || 0);
  });
  empty.sort((i, j) => {
    const ci = cands.filter((c) => coverAspects(c.card, node.slots[i]).length).length;
    const cj = cands.filter((c) => coverAspects(c.card, node.slots[j]).length).length;
    return ci - cj;
  });
  const taken = new Set();
  let placed = 0;
  for (const si of empty) {
    let pick = -1;
    let aspect = null;
    for (let ci = 0; ci < cands.length; ci++) {
      if (taken.has(ci)) continue;
      const keys = coverAspects(cands[ci].card, node.slots[si]);
      if (!keys.length) continue;
      keys.sort((a, b) => (count[b] || 0) - (count[a] || 0));
      pick = ci;
      aspect = keys[0];
      break;
    }
    if (pick < 0) continue;
    taken.add(pick);
    slots[si] = { id: cands[pick].card.id, aspect };
    placed++;
  }
  chest.slots = slots;
  finish(save);
  return { ok: true, placed, filled: slots.filter(Boolean).length };
}

export function canOpen(chestIdx, arg = {}, poolArg) {
  const opts = arg && (Object.prototype.hasOwnProperty.call(arg, "pool") || arg.workshop) ? arg : null;
  const w = opts ? (opts.workshop || ws(get())) : (arg && (arg.active || arg.nodes) ? arg : ws(get()));
  const pool = opts ? (opts.pool || []) : (poolArg || []);
  const chest = w.active && w.active[chestIdx];
  const node = chest && nodeById(chest.node);
  if (!chest || !node) return { ok: false, error: "нет сундука" };
  const seen = {};
  for (let i = 0; i < node.slots.length; i++) {
    const sl = chest.slots[i];
    if (!sl || !sl.id) return { ok: false, error: "слоты не заполнены" };
    const card = pool.length ? cardById(pool, sl.id) : { id: sl.id, rarity: "common", aspects: [[sl.aspect, "common", 1]] };
    if (pool.length && !aspectFits(card, node.slots[i], sl.aspect)) return { ok: false, error: "слоты не заполнены" };
    seen[sl.id] = (seen[sl.id] || 0) + 1;
  }
  const owned = get().owned || {};
  for (const [id, n] of Object.entries(seen)) if (((owned[id] && owned[id].n) || 0) < n) return { ok: false, error: "не хватает копий" };
  return { ok: true };
}

function shadowOwned(owned) {
  const o = {};
  for (const [id, rec] of Object.entries(owned || {})) o[id] = { n: rec && rec.n || 0 };
  return o;
}
function takePick(bag, rarity, owned, rng) {
  const picked = pickPainting(bag, rarity, null, owned, rng);
  if (!picked) return null;
  if (!owned[picked.card.id]) owned[picked.card.id] = { n: 0 };
  owned[picked.card.id].n += 1;
  return picked.card;
}
function bagOf(pool, rarity, family) {
  const ofR = (pool || []).filter((p) => p && normalizeRarity(p.rarity) === rarity);
  if (!family) return ofR;
  const famBag = ofR.filter((p) => hasFamily(p, family));
  return famBag.length ? famBag : ofR;
}

function resolveReward(node, fate, n, pickId, pool, owned, rng, mercyCount) {
  if (fate === "plain") {
    if (node.id === "heart") {
      const fresh = (pool || []).filter((p) => p && normalizeRarity(p.rarity) === "divine" && !hasCopy(owned, p.id));
      if (!fresh.length) return { ok: true, cards: [], shards: HEART_DUP_SHARDS, heartFallback: true, rarity: "divine" };
      const card = fresh[Math.floor(rng() * fresh.length)];
      return { ok: true, cards: [card], shards: 0, rarity: "divine" };
    }
    const bag = nodePool(pool, node);
    const picked = pickPainting(bag, node.guarantee, null, owned, rng);
    if (!picked) return { ok: false, error: "нет картины этой ступени" };
    return { ok: true, cards: [picked.card], shards: 0, rarity: node.guarantee };
  }
  if (fate === "angel") {
    if (node.id === "heart" || node.guarantee === "divine") return { ok: false, error: "путь закрыт" };
    const price = angelPrice(node.guarantee);
    if (node.guarantee === "legendary") {
      const card = angelOffers(pool, owned).find((c) => c.id === pickId);
      if (!card) return { ok: false, error: "выберите картину" };
      return { ok: true, cards: [card], shards: 0, price, rarity: "divine" };
    }
    const next = RARITIES[rankIndex(node.guarantee) + 1];
    const picked = pickPainting(angelPool(pool, node), next, null, owned, rng);
    if (!picked) return { ok: false, error: "нет картины этой ступени" };
    return { ok: true, cards: [picked.card], shards: 0, price, rarity: next };
  }
  if (fate === "pandora") {
    const roll = rollPandora(node.guarantee, n, rng, mercyCount);
    if (!roll.ok) return roll;
    const shadow = shadowOwned(owned);
    const cards = [];
    for (const r of roll.rarities) {
      const card = takePick(bagOf(pool, r, node.family), r, shadow, rng);
      if (!card) return { ok: false, error: "нет картины этой ступени" };
      cards.push(card);
    }
    return { ok: true, cards, shards: roll.shards, roll, price: pandoraPrice(node.guarantee), rarity: node.guarantee };
  }
  return { ok: false, error: "нет пути" };
}

export function openChest(chestIdx, { rng = Math.random, pool = [], fate = "plain", n = 3, pickId = null, save = true, now = Date.now() } = {}) {
  const s = get();
  const w = ws(s);
  const chest = w.active && w.active[chestIdx];
  const node = chest && nodeById(chest.node);
  if (!chest || !node) return { ok: false, error: "нет сундука" };
  const gate = canOpen(chestIdx, { pool, workshop: w });
  if (!gate.ok) return { ok: false, error: gate.error === "слоты не заполнены" ? "слоты не собраны" : gate.error };
  const useN = pandoraOptions(node.guarantee).includes(n) ? n : (pandoraOptions(node.guarantee).includes(3) ? 3 : pandoraOptions(node.guarantee)[0]);
  const reward = resolveReward(node, fate, fate === "pandora" ? useN : n, pickId, pool, s.owned, rng, w.pandoraMercy || 0);
  if (!reward.ok) return reward;
  const price = reward.price || 0;
  if (price > 0 && !canAfford({ coins: price }, s)) return { ok: false, error: "не хватает монет" };
  if (price > 0 && !spend({ coins: price }, "Мастерская: " + fate, { save: false })) return { ok: false, error: "не хватает монет" };
  for (const sl of chest.slots) if (sl && sl.id) takeOne(s.owned, sl.id);
  const got = [];
  let dupShardsGot = 0;
  for (const card of reward.cards || []) {
    const isNew = giveOne(s.owned, card, now);
    let shards = 0;
    if (!isNew) {
      shards = dupShards(card.rarity) || 0;
      dupShardsGot += shards;
    }
    got.push({ card, dup: !isNew, shards });
  }
  const floorShards = reward.shards || 0;
  const payShards = floorShards + dupShardsGot;
  if (payShards) grant({ shards: payShards }, "Мастерская: исход сундука", { save: false });
  w.nodes[node.id] = (w.nodes[node.id] || 0) + 1;
  w.active.splice(chestIdx, 1);
  if (fate === "pandora" && reward.roll) w.pandoraMercy = reward.roll.mercyNext;
  pushLog(w, { kind: "open", node: node.id, fate, ids: got.map((g) => g.card.id), shards: payShards });
  finish(save);
  const minR = reward.rarity;
  return {
    ok: true,
    fate,
    node: node.id,
    rarity: minR,
    cards: got,
    card: got[0] ? got[0].card : null,
    dup: got[0] ? got[0].dup : !!reward.heartFallback,
    shards: payShards,
    floorShards,
    heartFallback: !!reward.heartFallback,
    jackpot: !!(reward.roll && reward.roll.jackpot),
    mercy: !!(reward.roll && reward.roll.mercy),
    price,
    guarantee: node.guarantee,
    dupShards: reward.heartFallback ? HEART_DUP_SHARDS : (got[0] && got[0].dup ? got[0].shards : 0),
  };
}
