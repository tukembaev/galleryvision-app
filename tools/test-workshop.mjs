// Юнит-тест Мастерской (без браузера). Запуск: node tools/test-workshop.mjs
// Выходы перегонки, запреты, ступени трансмутации, катализатор, Озарение ≤ VI, гарант Откровения, миграция схемы 4→5.
process.env.TZ = "Asia/Bishkek";
const core = "../assets/js/core/";
class FakeStorage {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const St = await import(core + "state.js");
const ls = new FakeStorage();
St._setup({ storage: ls, win: null, now: Date.UTC(2026, 5, 1) });
const Rw = await import(core + "rewards.js");
const W = await import(core + "workshop.js");
const Ec = await import(core + "economy.js");

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL: " + name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")");
const seq = (...xs) => { let i = 0; return () => (i < xs.length ? xs[i++] : xs[xs.length - 1]); };
const card = (id, rarity, aspects) => ({ id, rarity, aspects });
const A = (k, r, m = 0) => [k, r, m];
const NOW = Date.UTC(2026, 5, 1);

function boot(extra = {}) {
  const s = St.get();
  s.owned = {};
  s.coins = 0; s.shards = extra.shards || 0; s.xp = 0;
  s.workshop = St.freshWorkshop();
  s.log = [];
  if (extra.echo) s.workshop.echo = extra.echo;
  if (extra.ess) Object.assign(s.workshop.ess, extra.ess);
  if (extra.tree) s.workshop.tree = extra.tree;
  if (extra.owned) s.owned = extra.owned;
  return s;
}

/* 1. выходы перегонки */
{
  eq(W.ECHO_OF, { common: 1, uncommon: 3, rare: 8, epic: 20, iconic: 50, sublime: 120, legendary: 300 }, "Эхо по ступеням I…VII");
  eq(W.ESSENCE_OF, { common: 1, uncommon: 2, rare: 4, epic: 8, iconic: 16, sublime: 32, legendary: 64, divine: 128 }, "эссенция по редкости аспекта");
  const y = W.distillYield(card("c", "rare", [A("light", "rare", 1), A("water", "common")]));
  eq(y, { echo: 8 * W.ECHO_SCALE, ess: { light: 8 * W.ESSENCE_SCALE, water: W.ESSENCE_SCALE } }, "перегонка: Эхо ступени, главный аспект ×2, масштаб выходов");
  const bonus = W.distillYield(card("c", "rare", [A("light", "rare", 1), A("sky", "common")]), { seals: 1, essenceNodes: { elements: 1, world: 0, human: 0, spirit: 0 } });
  eq(bonus.echo, Math.round(8 * W.ECHO_SCALE * 1.05), "Печать ×1.05 к Эху");
  eq(bonus.ess.light, Math.round(8 * W.ESSENCE_SCALE * 1.05 * 1.1), "узел семейства ×1.10 и Печать — множители эссенции");
  eq(bonus.ess.sky, Math.round(W.ESSENCE_SCALE * 1.05), "чужое семейство без бонуса узла");
  eq(W.distillYield(card("d", "divine", [A("light", "divine", 1)])), null, "divine не даёт выхода");
}
/* 2. запреты */
{
  const s = boot({ owned: { a: { n: 1, vis: "private", t: 1 }, b: { n: 2, vis: "private", t: 1 }, d: { n: 4, vis: "private", t: 1 } } });
  const common = card("a", "common", [A("light", "common", 1), A("water", "common")]);
  eq(W.performDistill(common).error, "последняя копия", "последняя копия не перегоняется");
  eq(s.owned.a.n, 1, "отказ не тратит копию");
  ok(W.performDistill(common, { sacrificeLast: true, save: false }).ok && !s.owned.a, "явный флаг снимает последнюю копию");
  const dup = card("b", "common", [A("fire", "common", 1), A("earth", "common")]);
  const got = W.performDistill(dup, { save: false });
  eq([got.echo, s.owned.b.n, s.workshop.echo], [W.ECHO_SCALE, 1, W.ECHO_SCALE * 2], "лишняя копия: Эхо начислено, одна копия осталась");
  eq(s.log[s.log.length - 1].echo, W.ECHO_SCALE, "Эхо пишется в state.log");
  eq(W.performDistill(card("d", "divine", [A("myth", "divine", 1)]), { sacrificeLast: true, save: false }).error, "divine", "divine не перегоняется даже с флагом");
  eq(s.owned.d.n, 4, "divine остаётся в коллекции");
}
/* 3. все ступени трансмутации */
{
  const pool = [];
  for (const r of Ec.RARITIES) pool.push(card("u-" + r, r, [A("light", r === "common" ? "common" : "uncommon", 1), A("water", "common")]));
  const mk = (r, n) => Array.from({ length: n }, (_, i) => card("in-" + r + "-" + i, r, [A("light", "common", 1), A("water", "common")]));
  boot({ shards: 5000, owned: {} });
  for (const r of ["common", "uncommon", "rare", "epic", "iconic"]) {
    const s = St.get();
    const cards = mk(r, W.TRANSMUTE_COUNT[r]);
    for (const c of cards) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
    const sh0 = s.shards;
    const res = W.performTransmute(cards, { pool, rng: seq(0.99, 0, 0), now: NOW, save: false });
    ok(res.ok && res.rarity === Ec.RARITIES[Ec.rankIndex(r) + 1] && !res.insight, "ступень " + r + " → " + res.rarity);
    eq(sh0 - s.shards, W.TRANSMUTE_SHARDS[r], "плата осколками " + r);
  }
  const s = St.get();
  s.workshop.tree = {};
  const sub = mk("sublime", 3);
  for (const c of sub) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  eq(W.performTransmute(sub, { pool, rng: seq(0), now: NOW, save: false }).error, "нужен Magnum opus", "VI→VII без Magnum opus");
  s.workshop.tree[W.nodeId("spirit", 7)] = true;
  const up = W.performTransmute(sub, { pool, rng: seq(0, 0), now: NOW, save: false });
  ok(up.ok && up.rarity === "legendary", "VI→VII после Magnum opus");
  const sub2 = mk("sublime", 3).map((c, i) => ({ ...c, id: "sub2-" + i }));
  for (const c of sub2) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  eq(W.performTransmute(sub2, { pool, rng: seq(0), now: NOW + 3 * 864e5, save: false }).error, "Magnum opus на перезарядке", "VI→VII не чаще раза в 7 дней");
  ok(W.performTransmute(sub2, { pool, rng: seq(0, 0), now: NOW + 7 * 864e5, save: false }).ok, "VI→VII снова через 7 дней");
  const leg = mk("legendary", 3);
  eq(W.performTransmute(leg, { pool, save: false }).error, "в VIII нельзя", "в VIII трансмутации нет");
}
/* 4. катализатор и веса аспектов */
{
  const s = boot({ shards: 100, ess: { water: 10, light: 0 } });
  const cards = Array.from({ length: 5 }, (_, i) => card("cat-" + i, "common", i === 4 ? [A("water", "common", 1)] : [A("light", "common", 1), A("earth", "common")]));
  for (const c of cards) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  const pool = [
    card("out-light", "uncommon", [A("light", "common", 1), A("earth", "common")]),
    card("out-water", "uncommon", [A("water", "common", 1), A("earth", "common")]),
  ];
  const byCat = W.performTransmute(cards, { pool, catalyst: "water", rng: seq(0.99, 0), now: NOW, save: false });
  eq([byCat.ok, byCat.main, byCat.card.id, s.workshop.ess.water], [true, "water", "out-water", 0], "катализатор: 10×ступень и заданный главный аспект");
  const again = Array.from({ length: 5 }, (_, i) => card("w-" + i, "common", i === 4 ? [A("water", "common", 1)] : [A("light", "common", 1)]));
  for (const c of again) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  s.shards = 100;
  const weighted = W.performTransmute(again, { pool, rng: seq(0.99, 0, 0), now: NOW, save: false });
  eq([weighted.main, weighted.card.id], ["light", "out-light"], "без катализатора вес берёт частый аспект");
  const rareW = Array.from({ length: 5 }, (_, i) => card("r-" + i, "common", i === 4 ? [A("water", "common", 1)] : [A("light", "common", 1)]));
  for (const c of rareW) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  s.owned["out-light"].n = 1;
  const tail = W.performTransmute(rareW, { pool, rng: seq(0.99, 0.99, 0), now: NOW, save: false });
  eq(tail.main, "water", "вес может выпасть и редкому аспекту");
}
/* 5. Озарение не выше VI */
{
  const s = boot({ shards: 5000 });
  const shine = (id) => card(id, "epic", [A("light", "iconic", 1), A("water", "common")]);
  const cards = Array.from({ length: 4 }, (_, i) => shine("sh-" + i));
  for (const c of cards) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  eq(W.insightChance(cards), 0.10, "Озарение: 3% + 2% за сияющий, потолок 10%");
  const pool = [
    card("ico", "iconic", [A("light", "common", 1)]),
    card("sub", "sublime", [A("light", "common", 1)]),
    card("leg", "legendary", [A("light", "common", 1)]),
  ];
  const hit = W.performTransmute(cards, { pool, rng: seq(0, 0, 0), now: NOW, save: false });
  eq([hit.insight, hit.rarity, hit.card.id], [true, "sublime", "sub"], "Озарение с IV даёт VI, не выше");
  const hi = Array.from({ length: 3 }, (_, i) => card("hi-" + i, "iconic", [A("light", "sublime", 1), A("water", "common")]));
  for (const c of hi) s.owned[c.id] = { n: 1, vis: "private", t: 1 };
  const no = W.performTransmute(hi, { pool, rng: seq(0, 0), now: NOW, save: false });
  eq([no.insight, no.rarity], [false, "sublime"], "с V Озарение не даёт VII");
  eq(W.insightRarity("sublime"), null, "с VI Озарение не даёт VIII");
}
/* 6. гарант Откровения */
{
  const s = boot();
  const pool = [
    card("sub", "sublime", [A("light", "common", 1)]),
    card("leg", "legendary", [A("light", "common", 1)]),
    card("div-a", "divine", [A("myth", "divine", 1)]),
    card("div-b", "divine", [A("water", "divine", 1)]),
  ];
  const zero = () => 0;
  for (let i = 0; i < 2; i++) {
    s.workshop.chests.push({ kind: "revelation", family: "spirit", node: "spirit-apex" });
    const r = W.openNextChest(pool, { rng: zero, now: NOW, save: false });
    ok(!r.divine && r.rarity === "sublime" && s.workshop.pity.rev === i + 1, "Откровение без Божественной копит гарант (" + (i + 1) + ")");
  }
  s.workshop.chests.push({ kind: "revelation", family: "human", node: "human-apex" });
  const third = W.openNextChest(pool, { rng: zero, now: NOW, save: false });
  ok(third.divine && third.card.rarity === "divine" && s.workshop.pity.rev === 0, "третье Откровение без Божественной — гарант");
  s.workshop.chests.push({ kind: "revelation", family: null, node: "heart" });
  const heart = W.openNextChest(pool, { rng: zero, now: NOW, save: false });
  ok(heart.divine && heart.card.id !== third.card.id, "Сердце даёт Божественную, которой ещё нет");
  s.owned["div-a"].n = 1; s.owned["div-b"].n = 1;
  s.workshop.chests.push({ kind: "revelation", family: null, node: "heart" });
  const echo0 = s.workshop.echo;
  const done = W.openNextChest(pool, { rng: zero, now: NOW, save: false });
  eq([done.divine, done.echo, s.workshop.echo - echo0], [false, 5000, 5000], "все Божественные есть — 5000 Эха");
  eq(W.rollEchoFeatured(zero), "iconic", "Сундук Эха: выпавшая IV поднимается до ≥ V");
}
/* 7. миграция 4 → 5 */
{
  const raw = St.defaults(NOW);
  raw.v = 4;
  delete raw.workshop;
  raw.coins = 42;
  raw.shards = 7;
  raw.owned = { "met-keep": { n: 2, vis: "public", t: 5 } };
  raw.custom = "stay";
  const s = St._setup({ storage: new FakeStorage({ [St.KEY]: JSON.stringify(raw) }), win: null, now: NOW });
  eq(s.v, 5, "схема 4 загружается как 5");
  eq([s.coins, s.shards, s.owned["met-keep"].n, s.owned["met-keep"].vis, s.custom], [42, 7, 2, "public", "stay"], "миграция не теряет кошелёк, коллекцию и прочие поля");
  eq([s.workshop.echo, s.workshop.cycle, s.workshop.seals, s.workshop.lastMagnum, s.workshop.pity.rev], [0, 0, 0, 0, 0], "пустая Мастерская");
  ok(s.workshop.ess.light === 0 && Object.keys(s.workshop.ess).length === 16 && Array.isArray(s.workshop.chests) && Array.isArray(s.workshop.log), "ess, сундуки и журнал на месте");
  const partial = St.defaults(NOW);
  partial.v = 4;
  partial.workshop = { echo: 15 };
  const s2 = St._setup({ storage: new FakeStorage({ [St.KEY]: JSON.stringify(partial) }), win: null, now: NOW });
  eq(s2.workshop.echo, 15, "уже накопленное Эхо схемы 4 сохраняется");
  ok(s2.workshop.ess.shadow === 0 && s2.workshop.pity.rev === 0, "недостающие поля Мастерской дописываются");
}

console.log((fail ? "FAILED" : "OK") + ": " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
