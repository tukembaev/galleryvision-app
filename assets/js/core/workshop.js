// Мастерская: перегонка, трансмутация, Древо Эха, сундуки. Чистые функции + действия через grant()/spend().
// Все числа Мастерской — только здесь (цены паков, осколки повтора, награды уроков — в economy.js).
import { get, commit } from "./state.js";
import { grant, spend } from "./rewards.js";
import { RARITIES, normalizeRarity, rankIndex, dupShards } from "./economy.js";
import { ASPECTS, ASPECT_KEYS } from "./aspects.js";
import { dayKey, daysBetween } from "./format.js";

export const BRANCHES = ["elements", "world", "human", "spirit"];
export const NODE_COUNT = 7;
export const LOG_MAX = 200;

/* ---------- перегонка ---------- */
// Эхо за карту по редкости картины. VIII не перегоняется.
export const ECHO_OF = { common: 1, uncommon: 3, rare: 8, epic: 20, iconic: 50, sublime: 120, legendary: 300 };
// Эссенция за аспект по редкости аспекта. Главный аспект — ×MAIN_MULT.
export const ESSENCE_OF = { common: 1, uncommon: 2, rare: 4, epic: 8, iconic: 16, sublime: 32, legendary: 64, divine: 128 };
// Множитель выходов. Ступени выше — доли. Без него 1 пак/день даёт ~360 Эха за 120 дней при цене Древа ~66k.
export const ECHO_SCALE = 164;
export const ESSENCE_SCALE = 164;
export const MAIN_MULT = 2;
// Печать после перерождения: +5% ко всем выходам, копится множителем.
export const SEAL_BONUS = 0.05;
// Узел «+10% эссенций семейства» — множитель к эссенциям этого семейства.
export const ESSENCE_BONUS = 0.10;

/* ---------- трансмутация ---------- */
// Сколько карт ступени уходит в одну карту следующей. VI→VII — только узел Magnum opus, не чаще раза в 7 дней. В VIII — никогда.
export const TRANSMUTE_COUNT = { common: 5, uncommon: 5, rare: 4, epic: 4, iconic: 3, sublime: 3 };
export const TRANSMUTE_SHARDS = { common: 10, uncommon: 25, rare: 60, epic: 150, iconic: 400, sublime: 1200 };
export const CATALYST_PER_STEP = 10; // эссенция аспекта × номер ступени (I→II = 1 … VI→VII = 6)
export const MAGNUM_DAYS = 7;
export const TRANSMUTE_DISCOUNT = 0.15; // каждый узел «−15% платы» — множитель 0.85
export const INSIGHT_BASE = 0.03;
export const INSIGHT_PER = 0.02;
export const INSIGHT_CAP = 0.10;

/* ---------- древо ---------- */
export const NODE_ECHO = 150;
export const NODE_ECHO_GROWTH = 1.55;
export const NODE_ESS = 20;
export const NODE_ESS_GROWTH = 1.6;
export const APEX_ECHO = 6000;
export const APEX_ESS = 300; // каждой эссенции семейства
export const HEART_ECHO = 20000;
export const CYCLE_PRICE = 1.5; // цены следующего цикла после Перерождения

/* ---------- сундуки ---------- */
// Сундук Эха: особая карта. IV ниже гаранта «≥ V» — поднимается до V.
export const ECHO_CHEST_ODDS = { epic: 55, iconic: 30, sublime: 12, legendary: 3 };
export const ECHO_CHEST_MIN = "iconic";
export const ECHO_CHEST_FILLER = { common: 50, uncommon: 28, rare: 14, epic: 8 };
export const ECHO_CHEST_ESSENCE = 480; // на семейство за сундук; три сундука ветви закрывают «по 300» вершины даже у редкого аспекта
// Сундук Откровения (вершина): карта ≥ VI. Божественная — 20%. В Сердце — всегда.
export const REVELATION_ODDS = { sublime: 64, legendary: 16, divine: 20 };
export const REVELATION_PITY = 3; // Божественная не позже 3-го сундука без неё
export const DIVINE_DUP_ECHO = 5000; // все Божественные уже есть

export const nodeId = (family, slot) => (slot === "heart" ? "heart" : family + "-" + slot);
export function nodeKind(family, k) {
  const chest = k === 3 || k === 5 || k === 7;
  const bonus = family === "spirit" && k === 7 ? "magnum" : k % 2 === 1 ? "essence" : "discount";
  return { bonus, chest };
}
export const cycleMult = (cycle) => Math.pow(CYCLE_PRICE, cycle || 0);
export const sealMult = (seals) => Math.pow(1 + SEAL_BONUS, seals || 0);
export const essenceMult = (nodes) => Math.pow(1 + ESSENCE_BONUS, nodes || 0);
export const discountMult = (nodes) => Math.pow(1 - TRANSMUTE_DISCOUNT, nodes || 0);

export function nodeCost(slot, cycle = 0) {
  const m = cycleMult(cycle);
  if (slot === "heart") return { echo: Math.round(HEART_ECHO * m), ess: 0, essEach: 0 };
  if (slot === "apex") return { echo: Math.round(APEX_ECHO * m), essEach: Math.round(APEX_ESS * m), ess: 0 };
  return {
    echo: Math.round(NODE_ECHO * Math.pow(NODE_ECHO_GROWTH, slot - 1) * m),
    ess: Math.round(NODE_ESS * Math.pow(NODE_ESS_GROWTH, slot - 1) * m),
    essEach: 0,
  };
}

export function treeMods(w) {
  const essenceNodes = { elements: 0, world: 0, human: 0, spirit: 0 };
  let discount = 0;
  const tree = (w && w.tree) || {};
  for (const fam of BRANCHES) for (let k = 1; k <= NODE_COUNT; k++) {
    if (!tree[nodeId(fam, k)]) continue;
    const kind = nodeKind(fam, k);
    if (kind.bonus === "essence") essenceNodes[fam]++;
    if (kind.bonus === "discount") discount++;
  }
  return { seals: (w && w.seals) || 0, essenceNodes, discount, cycle: (w && w.cycle) || 0, magnum: !!tree[nodeId("spirit", 7)] };
}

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

export function distillYield(painting, mods = {}) {
  if (!painting || normalizeRarity(painting.rarity) === "divine") return null;
  const r = normalizeRarity(painting.rarity);
  const seal = sealMult(mods.seals);
  const echo = Math.round((ECHO_OF[r] || 0) * ECHO_SCALE * seal);
  const ess = {};
  for (const row of painting.aspects || []) {
    if (!row || !ASPECTS[row[0]]) continue;
    const base = (ESSENCE_OF[normalizeRarity(row[1])] || 0) * ESSENCE_SCALE * (row[2] === 1 || row[2] === true ? MAIN_MULT : 1);
    const mult = seal * essenceMult(mods.essenceNodes && mods.essenceNodes[familyOf(row[0])]);
    ess[row[0]] = (ess[row[0]] || 0) + Math.round(base * mult);
  }
  return { echo, ess };
}
// null — можно перегнать. Иначе причина отказа.
export function distillError(painting, copies, { sacrificeLast = false } = {}) {
  if (!painting) return "нет картины";
  if (normalizeRarity(painting.rarity) === "divine") return "divine";
  if (!(copies > 0)) return "нет копии";
  if (copies <= 1 && !sacrificeLast) return "последняя копия";
  return null;
}

export function insightChance(cards) {
  const n = (cards || []).filter(isShining).length;
  return Math.min(INSIGHT_CAP, INSIGHT_BASE + INSIGHT_PER * n);
}
// +1 ступень к результату. null — Озарение не может сработать (дало бы VII или VIII).
export function insightRarity(from) {
  const up = rankIndex(from) + 2;
  if (up < 0 || up >= rankIndex("legendary")) return null;
  return RARITIES[up];
}
export const transmuteStep = (rarity) => rankIndex(rarity) + 1;
export function magnumReady(lastMagnum, now) {
  if (!lastMagnum) return true;
  return daysBetween(dayKey(lastMagnum), dayKey(now)) >= MAGNUM_DAYS;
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
export function rollEchoFeatured(rng) {
  const r = rollWeighted(ECHO_CHEST_ODDS, rng);
  return rankIndex(r) < rankIndex(ECHO_CHEST_MIN) ? ECHO_CHEST_MIN : r;
}

// Списать amount эссенций семейства с самых больших запасов. null — не хватает.
export function planEssenceSpend(ess, family, amount) {
  const keys = familyAspects(family);
  const left = {};
  for (const k of keys) left[k] = (ess && ess[k]) || 0;
  if (keys.reduce((s, k) => s + left[k], 0) < amount) return null;
  const plan = {};
  let need = amount;
  while (need > 0) {
    let best = null;
    for (const k of keys) if (left[k] > 0 && (best == null || left[k] > left[best])) best = k;
    if (best == null) return null;
    const take = Math.min(left[best], need);
    plan[best] = (plan[best] || 0) + take;
    left[best] -= take;
    need -= take;
  }
  return plan;
}
// Вершина: по essEach каждой эссенции семейства.
export function planEachEssence(ess, family, each) {
  if (!(each > 0)) return {};
  const keys = familyAspects(family);
  if (keys.some((k) => ((ess && ess[k]) || 0) < each)) return null;
  return Object.fromEntries(keys.map((k) => [k, each]));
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

export function performDistill(painting, { sacrificeLast = false, save = true } = {}) {
  const s = get();
  const o = s.owned && s.owned[painting && painting.id];
  const err = distillError(painting, o ? o.n : 0, { sacrificeLast });
  if (err) return { ok: false, error: err };
  const y = distillYield(painting, treeMods(ws(s)));
  if (!takeOne(s.owned, painting.id)) return { ok: false, error: "нет копии" };
  if (y.echo || Object.keys(y.ess).length) grant({ echo: y.echo, ess: y.ess }, "Мастерская: перегонка", { save: false });
  pushLog(ws(s), { kind: "distill", id: painting.id, echo: y.echo, ess: y.ess });
  finish(save);
  return { ok: true, ...y };
}

// Карты одной редкости → одна следующей. rng — () => [0,1). pool — картины каталога.
export function performTransmute(cards, { pool = [], rng = Math.random, now = Date.now(), catalyst = null, save = true } = {}) {
  const list = cards || [];
  if (!list.length) return { ok: false, error: "нет карт" };
  const rarity = normalizeRarity(list[0].rarity);
  if (list.some((c) => normalizeRarity(c.rarity) !== rarity)) return { ok: false, error: "разная редкость" };
  const need = TRANSMUTE_COUNT[rarity];
  if (!need) return { ok: false, error: rarity === "legendary" || rarity === "divine" ? "в VIII нельзя" : "ступень закрыта" };
  if (list.length !== need) return { ok: false, error: "нужно " + need };
  const s = get();
  const w = ws(s);
  const mods = treeMods(w);
  if (rarity === "sublime") {
    if (!mods.magnum) return { ok: false, error: "нужен Magnum opus" };
    if (!magnumReady(w.lastMagnum, now)) return { ok: false, error: "Magnum opus на перезарядке" };
  }
  const next = RARITIES[rankIndex(rarity) + 1];
  if (!next || next === "divine") return { ok: false, error: "в VIII нельзя" };
  const counts = {};
  for (const c of list) counts[c.id] = (counts[c.id] || 0) + 1;
  for (const [id, n] of Object.entries(counts)) if (!s.owned[id] || s.owned[id].n < n) return { ok: false, error: "не хватает копий" };
  const up = insightRarity(rarity);
  const chance = insightChance(list);
  const insight = !!(up && rng() < chance);
  const resultRarity = insight ? up : next;
  let main = catalyst || null;
  if (!main) {
    const weights = aspectWeights(list);
    if (!Object.keys(weights).length) return { ok: false, error: "нет аспектов" };
    main = rollWeighted(weights, rng);
  } else if (!ASPECTS[catalyst]) return { ok: false, error: "неизвестный катализатор" };
  const picked = pickPainting(pool, resultRarity, main, s.owned, rng);
  if (!picked) return { ok: false, error: "нет картины этой ступени" };
  const shards = Math.round(TRANSMUTE_SHARDS[rarity] * discountMult(mods.discount));
  const step = transmuteStep(rarity);
  const cost = { shards };
  if (catalyst) cost.ess = { [catalyst]: CATALYST_PER_STEP * step };
  if (!spend(cost, "Мастерская: трансмутация", { save: false })) return { ok: false, error: "не хватает ресурсов" };
  for (const c of list) takeOne(s.owned, c.id);
  const isNew = giveOne(s.owned, picked.card, now);
  let dupShardsGot = 0;
  if (!isNew) {
    dupShardsGot = dupShards(picked.card.rarity) || 0;
    if (dupShardsGot) grant({ shards: dupShardsGot }, "Мастерская: повтор трансмутации", { save: false });
  }
  if (rarity === "sublime") w.lastMagnum = now;
  pushLog(w, { kind: "transmute", from: rarity, to: resultRarity, insight, id: picked.card.id, dup: !isNew });
  finish(save);
  return { ok: true, rarity: resultRarity, insight, main, card: picked.card, dup: !isNew, shards, catalyst: catalyst ? CATALYST_PER_STEP * step : 0, dupShards: dupShardsGot };
}

export function nextSlot(tree, family) {
  const t = tree || {};
  for (let k = 1; k <= NODE_COUNT; k++) if (!t[nodeId(family, k)]) return k;
  if (!t[nodeId(family, "apex")]) return "apex";
  return null;
}
export function heartOpen(tree) {
  return BRANCHES.every((f) => tree && tree[nodeId(f, "apex")]);
}

function pricePlan(w, family, slot) {
  const cost = nodeCost(slot, w.cycle || 0);
  let ess = null;
  if (slot === "apex") ess = planEachEssence(w.ess, family, cost.essEach);
  else if (cost.ess) ess = planEssenceSpend(w.ess, family, cost.ess);
  else ess = {};
  return { cost, ess };
}

export function performBuy(family, slot, { save = true, autoRebirth = true } = {}) {
  const s = get();
  const w = ws(s);
  if (slot === "heart") {
    if (w.tree.heart) return { ok: false, error: "уже открыто" };
    if (!heartOpen(w.tree)) return { ok: false, error: "нужны четыре вершины" };
    const cost = nodeCost("heart", w.cycle || 0);
    if (!spend({ echo: cost.echo }, "Мастерская: Сердце", { save: false })) return { ok: false, error: "не хватает Эха" };
    w.tree.heart = true;
    w.chests.push({ kind: "revelation", family: null, node: "heart" });
    pushLog(w, { kind: "node", node: "heart" });
    const reborn = autoRebirth ? rebirth(false) : { ok: false };
    finish(save);
    return { ok: true, heart: true, chest: "revelation", reborn: reborn.ok, echo: cost.echo };
  }
  if (!BRANCHES.includes(family)) return { ok: false, error: "нет ветви" };
  const id = nodeId(family, slot);
  if (w.tree[id]) return { ok: false, error: "уже открыто" };
  if (nextSlot(w.tree, family) !== slot) return { ok: false, error: "рано" };
  const { cost, ess } = pricePlan(w, family, slot);
  if (!ess) return { ok: false, error: "не хватает эссенций" };
  const pay = { echo: cost.echo };
  if (Object.keys(ess).length) pay.ess = ess;
  if (!spend(pay, "Мастерская: узел " + id, { save: false })) return { ok: false, error: "не хватает Эха" };
  w.tree[id] = true;
  const kind = slot === "apex" ? null : nodeKind(family, slot);
  let chest = null;
  if (slot === "apex") { w.chests.push({ kind: "revelation", family, node: id }); chest = "revelation"; }
  else if (kind.chest) { w.chests.push({ kind: "echo", family, node: id }); chest = "echo"; }
  pushLog(w, { kind: "node", node: id, chest });
  finish(save);
  return { ok: true, node: id, chest, echo: cost.echo, ess };
}

// Древо сбрасывается, Печать +1, цены следующего цикла ×1.5. Эхо и эссенции остаются.
export function rebirth(save = true) {
  const w = ws(get());
  if (!w.tree.heart) return { ok: false, error: "нужно Сердце" };
  w.tree = {};
  w.seals = (w.seals || 0) + 1;
  w.cycle = (w.cycle || 0) + 1;
  pushLog(w, { kind: "rebirth", seals: w.seals, cycle: w.cycle });
  finish(save);
  return { ok: true, seals: w.seals, cycle: w.cycle };
}

function spreadEssence(family, total) {
  const keys = familyAspects(family);
  const plan = {};
  if (!keys.length || !(total > 0)) return plan;
  const base = Math.floor(total / keys.length);
  let extra = total - base * keys.length;
  for (const k of keys) { plan[k] = base + (extra > 0 ? 1 : 0); if (extra > 0) extra--; }
  return plan;
}

export function openNextChest(pool, { rng = Math.random, now = Date.now(), save = true, index = 0 } = {}) {
  const s = get();
  const w = ws(s);
  const arr = w.chests || [];
  const i = Number.isInteger(index) && index >= 0 && index < arr.length ? index : 0;
  const chest = arr[i];
  if (!chest) return { ok: false, error: "нет сундука" };
  arr.splice(i, 1);
  const mods = treeMods(w);
  const seal = sealMult(mods.seals);
  if (chest.kind === "echo") return openEcho(s, w, chest, pool, rng, now, seal, save);
  return openRevelation(s, w, chest, pool, rng, now, seal, save);
}

function openEcho(s, w, chest, pool, rng, now, seal, save) {
  const featuredR = rollEchoFeatured(rng);
  const slots = [featuredR, rollWeighted(ECHO_CHEST_FILLER, rng), rollWeighted(ECHO_CHEST_FILLER, rng)];
  const cards = [];
  for (const r of slots) {
    const picked = pickPainting(pool, r, null, s.owned, rng);
    if (!picked) continue;
    const isNew = giveOne(s.owned, picked.card, now);
    let shards = 0;
    if (!isNew) {
      shards = dupShards(picked.card.rarity) || 0;
      if (shards) grant({ shards }, "Мастерская: повтор из сундука", { save: false });
    }
    cards.push({ card: picked.card, dup: !isNew, shards, featured: cards.length === 0 });
  }
  const ess = spreadEssence(chest.family, Math.round(ECHO_CHEST_ESSENCE * seal));
  if (Object.keys(ess).length) grant({ ess }, "Мастерская: Сундук Эха", { save: false });
  pushLog(w, { kind: "chest", chest: "echo", family: chest.family, ids: cards.map((c) => c.card.id) });
  finish(save);
  return { ok: true, chest: "echo", cards, ess, featured: featuredR };
}

function openRevelation(s, w, chest, pool, rng, now, seal, save) {
  const forced = chest.node === "heart" || (w.pity.rev || 0) >= REVELATION_PITY - 1;
  const rarity = forced ? "divine" : rollWeighted(REVELATION_ODDS, rng);
  let card = null, dup = false, echo = 0, divine = false;
  if (rarity === "divine") {
    const fresh = (pool || []).filter((p) => p && normalizeRarity(p.rarity) === "divine" && !hasCopy(s.owned, p.id));
    w.pity.rev = 0;
    if (!fresh.length) {
      echo = Math.round(DIVINE_DUP_ECHO * seal);
      if (echo) grant({ echo }, "Мастерская: все Божественные уже есть", { save: false });
    } else {
      card = fresh[Math.floor(rng() * fresh.length)];
      giveOne(s.owned, card, now);
      divine = true;
    }
  } else {
    w.pity.rev = (w.pity.rev || 0) + 1;
    const picked = pickPainting(pool, rarity, null, s.owned, rng);
    if (picked) {
      const isNew = giveOne(s.owned, picked.card, now);
      dup = !isNew;
      card = picked.card;
      if (dup) {
        const shards = dupShards(card.rarity) || 0;
        if (shards) grant({ shards }, "Мастерская: повтор из Откровения", { save: false });
      }
    }
  }
  pushLog(w, { kind: "chest", chest: "revelation", node: chest.node, id: card && card.id, divine, echo });
  finish(save);
  return { ok: true, chest: "revelation", rarity, card, dup, divine, echo, pity: w.pity.rev };
}
