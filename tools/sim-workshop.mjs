// Темп Мастерской: 1 std-пак и 2 урока в день. Медиана дней до первой Божественной и до полного Древа.
// Запуск: node tools/sim-workshop.mjs
// Паки и уроки — заданный распорядок (не проверка кошелька магазина). Числа выходов и цен — assets/js/core/workshop.js.
process.env.TZ = "Asia/Bishkek";
const core = "../assets/js/core/";

export const RUNS = 61;
export const MAX_DAYS = 400;
export const PACKS_PER_DAY = 1;
export const LESSONS_PER_DAY = 2;

class FakeStorage {
  constructor() { this.m = new Map(); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}

const St = await import(core + "state.js");
St._setup({ storage: new FakeStorage(), win: null, now: Date.UTC(2026, 0, 1) });
const Ec = await import(core + "economy.js");
const W = await import(core + "workshop.js");
const { CURATION } = await import("../assets/js/catalog/curation.js");
const { NODES } = await import("../pages/path/assets/data.js");

const CARDS = Object.entries(CURATION).map(([id, c]) => ({ id, rarity: c.r, aspects: c.as }));
const BY_ID = new Map(CARDS.map((c) => [c.id, c]));
const BY_RARITY = new Map(Ec.RARITIES.map((r) => [r, []]));
for (const c of CARDS) (BY_RARITY.get(c.rarity) || BY_RARITY.get("common")).push(c);

const DAY0 = Date.UTC(2026, 0, 1);
const dayNow = (day) => DAY0 + (day - 1) * 864e5;

function median(xs) {
  const a = xs.filter((x) => x != null).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
function pct(xs, p) {
  const a = xs.filter((x) => x != null).sort((p0, q) => p0 - q);
  if (!a.length) return null;
  return a[Math.min(a.length - 1, Math.floor((a.length - 1) * p))];
}

function reset() {
  const s = St.get();
  s.owned = {};
  s.coins = 0; s.shards = 0; s.xp = 0; s.level = 1;
  s.pity = Ec.freshPity();
  s.workshop = St.freshWorkshop();
  s.log = [];
  s.pathProgress = St.freshPath();
  return s;
}

function openPack(s, rng) {
  const rarities = Ec.rollPackRarities(Ec.PACK_ODDS.std, Ec.PACK_SIZE * PACKS_PER_DAY, s.pity, null, rng);
  for (const r of rarities) {
    const bag = BY_RARITY.get(r);
    if (!bag || !bag.length) continue;
    const card = bag[Math.floor(rng() * bag.length)];
    const o = s.owned[card.id];
    if (o) {
      o.n++;
      const sh = Ec.dupShards(r) || 0;
      if (sh) importGrant(sh);
    } else s.owned[card.id] = { n: 1, vis: "private", t: 1 };
  }
}
let grantShards = null;
function importGrant(sh) { grantShards({ shards: sh }, "сим: повтор пака", { save: false }); }

function lessons(s, day) {
  for (let i = 0; i < LESSONS_PER_DAY; i++) {
    const done = Object.keys(s.pathProgress.done).length;
    const node = NODES[done] || NODES[NODES.length - 1];
    const first = !s.pathProgress.done[node.id];
    const rw = Ec.pathReward(node.type, first);
    grantShards(rw, "сим: урок", { save: false });
    if (first) s.pathProgress.done[node.id] = { at: dayNow(day) };
  }
}

function settle(s, rng, now) {
  let divine = null;
  let heart = false;
  for (let guard = 0; guard < 48; guard++) {
    let moved = false;
    for (const id of Object.keys(s.owned)) {
      const card = BY_ID.get(id);
      const o = s.owned[id];
      if (!card || !o || o.n <= 1) continue;
      if (W.performDistill(card, { save: false }).ok) moved = true;
    }
    for (const fam of W.BRANCHES) {
      const slot = W.nextSlot(s.workshop.tree, fam);
      if (slot == null) continue;
      if (W.performBuy(fam, slot, { save: false }).ok) moved = true;
    }
    if (!heart && W.heartOpen(s.workshop.tree) && W.performBuy(null, "heart", { save: false }).heart) { heart = true; moved = true; }
    while (s.workshop.chests.length) {
      const res = W.openNextChest(CARDS, { rng, now, save: false });
      if (res.divine) divine = true;
      moved = true;
    }
    if (heart || !moved) break;
  }
  return { divine, heart };
}

function run(seed) {
  const s = reset();
  const rng = W.makeRng(seed);
  let divineDay = null, treeDay = null;
  for (let day = 1; day <= MAX_DAYS && (divineDay == null || treeDay == null); day++) {
    lessons(s, day);
    openPack(s, rng);
    const r = settle(s, rng, dayNow(day));
    if (divineDay == null && r.divine) divineDay = day;
    if (treeDay == null && r.heart) treeDay = day;
  }
  return { divineDay, treeDay };
}

const Rw = await import(core + "rewards.js");
grantShards = Rw.grant;

const divine = [], tree = [];
for (let i = 0; i < RUNS; i++) {
  const r = run(1000 + i * 17);
  divine.push(r.divineDay);
  tree.push(r.treeDay);
}
const fmt = (xs) => median(xs) + " (p25 " + pct(xs, 0.25) + " · p75 " + pct(xs, 0.75) + ", без события " + xs.filter((x) => x == null).length + ")";
console.log("прогонов " + RUNS + " · паков/день " + PACKS_PER_DAY + " · уроков/день " + LESSONS_PER_DAY);
console.log("медиана дней до 1-й Божественной: " + fmt(divine));
console.log("медиана дней до полного Древа: " + fmt(tree));
console.log("масштаб выходов ×" + W.ECHO_SCALE + " · эссенции сундука " + W.ECHO_CHEST_ESSENCE + " · Сердце " + W.HEART_ECHO + " Эха");
