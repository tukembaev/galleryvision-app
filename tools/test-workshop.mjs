// Юнит-тест Мастерской (без браузера). Запуск: node tools/test-workshop.mjs
// Трансмутация, Озарение ≤ VI, пауза VI→VII, запрет VIII, сундуки древа, резерв, миграция схемы.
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
const W = await import(core + "workshop.js");
const Ec = await import(core + "economy.js");
const { MUSEUM_PAINTINGS } = await import("../assets/js/catalog/index.js");

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL: " + name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")");
const seq = (...xs) => { let i = 0; return () => (i < xs.length ? xs[i++] : xs[xs.length - 1]); };
const card = (id, rarity, aspects) => ({ id, rarity, aspects });
const A = (k, r, m = 0) => [k, r, m];
const NOW = Date.UTC(2026, 5, 1);
const own = (s, id, n = 1) => { s.owned[id] = { n, vis: "private", t: 1 }; };

function boot(extra = {}) {
  const s = St.get();
  s.owned = {};
  s.coins = extra.coins || 0;
  s.shards = extra.shards || 0;
  s.xp = 0;
  s.workshop = St.freshWorkshop();
  s.log = [];
  if (extra.owned) s.owned = extra.owned;
  return s;
}

/* 1. ступени трансмутации и плата осколками */
{
  const pool = Ec.RARITIES.map((r) => card("u-" + r, r, [A("light", "common", 1), A("water", "common")]));
  boot({ shards: 5000 });
  for (const r of ["common", "uncommon", "rare", "epic", "iconic"]) {
    const s = St.get();
    const cards = Array.from({ length: W.TRANSMUTE_COUNT[r] }, (_, i) => card("in-" + r + "-" + i, r, [A("light", "common", 1), A("water", "common")]));
    for (const c of cards) own(s, c.id);
    const sh0 = s.shards;
    const res = W.performTransmute(cards, { pool, rng: seq(0.99, 0, 0), now: NOW, save: false });
    ok(res.ok && res.rarity === Ec.RARITIES[Ec.rankIndex(r) + 1] && !res.insight, "ступень " + r + " → " + res.rarity);
    eq(sh0 - s.shards, W.TRANSMUTE_SHARDS[r], "плата осколками " + r);
  }
  eq(W.performTransmute([card("x", "legendary", [A("light", "common", 1)])], { pool, save: false }).error, "в VIII нельзя", "в VIII нельзя");
  eq(W.performTransmute([card("y", "divine", [A("light", "common", 1)])], { pool, save: false }).error, "в VIII нельзя", "divine не трансмутируется");
}

/* 2. аспект из карт, Озарение не выше VI, пауза VI→VII */
{
  const weights = W.aspectWeights([
    card("a", "epic", [A("fire", "epic", 1), A("water", "common")]),
    card("b", "epic", [A("fire", "epic", 1), A("earth", "common")]),
  ]);
  ok(weights.fire > weights.water && weights.fire > weights.earth, "вес аспекта растёт от главного и редкости");
  const pool = [
    card("up-sub", "sublime", [A("light", "iconic", 1), A("water", "common")]),
    card("up-leg", "legendary", [A("light", "common", 1)]),
    card("up-epic", "epic", [A("light", "common", 1)]),
  ];
  const shine = Array.from({ length: 4 }, (_, i) => card("sh-" + i, "epic", [A("light", "iconic", 1), A("water", "common")]));
  const s = boot({ shards: 5000 });
  for (const c of shine) own(s, c.id);
  const up = W.performTransmute(shine, { pool, rng: seq(0, 0, 0), now: NOW, save: false });
  ok(up.ok && up.insight && up.rarity === "sublime" && Ec.rankIndex(up.rarity) <= Ec.rankIndex("sublime"), "Озарение с IV даёт не выше VI");
  const five = Array.from({ length: 3 }, (_, i) => card("v-" + i, "iconic", [A("light", "common", 1)]));
  for (const c of five) own(s, c.id);
  const no7 = W.performTransmute(five, { pool, rng: seq(0, 0, 0), now: NOW, save: false });
  ok(no7.ok && !no7.insight && no7.rarity === "sublime", "с V Озарение не поднимает результат до VII");
  const six = Array.from({ length: 3 }, (_, i) => card("vi-" + i, "sublime", [A("water", "common", 1)]));
  for (const c of six) own(s, c.id);
  const first = W.performTransmute(six, { pool, rng: seq(0.99, 0, 0), now: NOW, save: false });
  ok(first.ok && first.rarity === "legendary", "VI → VII без узла древа");
  const early = W.performTransmute(six.map((c, i) => card("vi2-" + i, "sublime", c.aspects)), { pool, rng: seq(0.99, 0), now: NOW + 3 * 864e5, save: false });
  eq(early.error, "ступень VII ещё недоступна", "VI → VII не чаще раза в " + W.LEGEND_GAP_DAYS + " дней");
  for (const c of six) own(s, "late-" + c.id);
  const lateCards = six.map((c) => card("late-" + c.id, "sublime", c.aspects));
  const late = W.performTransmute(lateCards, { pool, rng: seq(0.99, 0, 0), now: NOW + 7 * 864e5, save: false });
  ok(late.ok && late.rarity === "legendary", "после паузы VI → VII снова доступна");
}

/* 3. решатель слотов */
{
  const conds = [{ family: "elements" }, { family: "elements" }];
  const one = [card("x", "common", [A("light", "common", 1)])];
  const miss = W.assign(conds, one);
  ok(!miss.ok && miss.missing.length === 1, "невозможное заполнение отвергается");
  const two = [one[0], card("y", "common", [A("water", "common", 1)])];
  const hit = W.assign(conds, two);
  ok(hit.ok && hit.assignment[0] !== hit.assignment[1] && new Set(hit.assignment).size === 2, "одна карта не закрывает два слота");
  ok(!W.assign([{ aspect: "water" }], [card("z", "common", [A("earth", "common", 1)])]).ok, "чужой аспект не подходит");
}

/* 4. сундуки: цена, слоты, резерв, прогресс, лимит */
{
  const s = boot({ coins: 5000, shards: 100 });
  const inputs = ["a", "b", "c"].map((id) => card(id, "common", [A("light", "common", 1), A("water", "common")]));
  const reward = card("rew", "uncommon", [A("light", "common", 1)]);
  const pool = [...inputs, reward];
  for (const c of inputs) own(s, c.id);
  eq(W.buyChest("elements-2").error, "закрыт", "второй узел закрыт, пока первый не открыт");
  const free = W.buyChest("elements-1");
  ok(free.ok && free.price === 0 && s.coins === 5000, "первый сундук бесплатный");
  eq(W.buyChest("elements-1").error, "уже активен", "тот же узел нельзя купить, пока экземпляр открыт");
  eq(W.canOpen(0, { pool }).error, "слоты не заполнены", "нельзя открыть пустые слоты");
  ok(W.placeCard(0, 0, "a", "light", { pool }).ok, "карта встаёт в слот");
  eq(W.reservedCount("a"), 1, "карта в слоте зарезервирована");
  const blocked = Array.from({ length: 5 }, (_, i) => card(i ? "t" + i : "a", "common", [A("light", "common", 1)]));
  for (const c of blocked) if (c.id !== "a") own(s, c.id);
  eq(W.performTransmute(blocked, { pool: [reward], rng: seq(0.99, 0), save: false }).error, "не хватает копий", "резерв вычитается из трансмутации");
  ok(W.removeCard(0, 0).ok && W.reservedCount("a") === 0, "снятие возвращает карту");
  ok(W.placeCard(0, 0, "a", "earth", { pool }).error === "карта не подходит", "аспект выбирает игрок");
  for (let i = 0; i < 3; i++) ok(W.placeCard(0, i, inputs[i].id, "light", { pool }).last === true, "последняя копия отмечается");
  const opened = W.openChest(0, { pool, rng: seq(0), now: NOW, save: false });
  ok(opened.ok && opened.rarity === "uncommon" && Ec.rankIndex(opened.rarity) >= Ec.rankIndex(opened.guarantee), "награда не ниже гарантии");
  eq(s.workshop.nodes["elements-1"], 1, "узел засчитан");
  ok(!s.owned.a && s.owned.rew && s.owned.rew.n === 1, "карты слотов потрачены, награда новая");
  eq(W.nodeStatus("elements-2").phase, "available", "следующий узел ветки открылся");
  const again = W.buyChest("elements-1");
  ok(again.ok && again.price === 150 && s.coins === 4850, "очищенный узел покупается снова");
  for (let i = 0; i < 3; i++) own(s, inputs[i].id, 2);
  own(s, "rew", 1);
  for (let i = 0; i < 3; i++) W.placeCard(0, i, inputs[i].id, "light", { pool });
  const dup = W.openChest(0, { pool, rng: seq(0), now: NOW, save: false });
  ok(dup.ok && dup.dup && dup.dupShards === Ec.dupShards("uncommon"), "если картина уже есть — осколки повтора");
}

/* 5. не больше трёх активных, автоподбор не затирает ручной слот */
{
  const s = boot({ coins: 1000 });
  ok(W.buyChest("elements-1").ok && W.buyChest("world-1").ok && W.buyChest("human-1").ok, "три сундука активны");
  eq(W.buyChest("spirit-1").error, "уже три активных сундука", "четвёртый сундук не покупается");
  const pool = [
    card("m", "rare", [A("light", "rare", 1)]),
    card("e1", "common", [A("water", "common", 1)]),
    card("e2", "common", [A("shadow", "common", 1)]),
  ];
  own(s, "m", 2); own(s, "e1", 2); own(s, "e2", 2);
  ok(W.placeCard(0, 0, "m", "light", { pool }).ok, "ручной слот занят");
  const fill = W.autoFill(0, { pool });
  ok(fill.ok && fill.filled === 3 && s.workshop.active[0].slots[0].id === "m", "автоподбор сохраняет ручную раскладку");
}

/* 6. Сердце: божественная или осколки, если все уже есть */
{
  const s = boot({ coins: 20000 });
  eq(W.nodeStatus("heart").phase, "closed", "Сердце закрыто, пока вершины не открыты");
  for (const f of W.BRANCHES) s.workshop.nodes[f + "-6"] = 1;
  eq(W.nodeStatus("heart").phase, "available", "Сердце доступно после четырёх вершин");
  const famMain = { elements: "light", world: "earth", human: "face", spirit: "silence" };
  const pool = W.BRANCHES.map((f) => card("in-" + f, "sublime", [A(famMain[f], "sublime", 1), A("water", "common")]));
  pool.push(card("div-new", "divine", [A("silence", "divine", 1)]));
  ok(W.buyChest("heart").ok, "Сердце покупается");
  W.BRANCHES.forEach((f, i) => { own(s, "in-" + f); ok(W.placeCard(0, i, "in-" + f, famMain[f], { pool }).ok, "слот Сердца " + f); });
  const got = W.openChest(0, { pool, rng: seq(0), now: NOW, save: false });
  ok(got.ok && got.card && got.card.id === "div-new" && got.rarity === "divine", "Сердце даёт недостающую VIII");
  for (const f of W.BRANCHES) { s.workshop.nodes[f + "-6"] = 1; own(s, "in-" + f); }
  own(s, "div-new");
  ok(W.buyChest("heart").ok, "Сердце покупается снова");
  W.BRANCHES.forEach((f, i) => W.placeCard(0, i, "in-" + f, famMain[f], { pool }));
  const sh0 = s.shards;
  const fallback = W.openChest(0, { pool, rng: seq(0), now: NOW, save: false });
  ok(fallback.ok && !fallback.card && fallback.dupShards === W.HEART_DUP_SHARDS && s.shards - sh0 === W.HEART_DUP_SHARDS, "все VIII собраны — осколки");
}

/* 7. каталог покрывает узлы, пул не короче минимума, баланс 55–75% */
{
  for (const node of W.NODES) {
    const pool = W.nodePool(MUSEUM_PAINTINGS, node);
    ok(pool.length >= W.POOL_MIN, "пул " + node.id + " = " + pool.length);
    ok(W.catalogCovers(node, MUSEUM_PAINTINGS), "каталог покрывает " + node.id);
    const b = W.nodeBalance(node);
    ok(b.ratio >= 0.55 && b.ratio <= 0.75, "баланс " + node.id + " " + Math.round(b.ratio * 1000) / 10 + "%");
    if (node.step === 6) {
      const hard = node.slots.filter((sl) => sl.minRarity && Ec.rankIndex(sl.minRarity) >= Ec.rankIndex("iconic")).length;
      ok(hard >= 2, "вершина требует не меньше двух карт V+");
    }
  }
  const spec = new Set(Object.values(W.SPECIFIC_ASPECT));
  ok(!W.NODES.some((n) => n.slots.some((sl) => sl.aspect && !spec.has(sl.aspect))), "конкретный аспект только у больших пулов");
}

/* 8. Пандора: 100000 бросков на каждую пару, пол, медиана, милость; ангел выше гарантии */
{
  const SIMS = 100000;
  const expectN = {
    uncommon: [2],
    rare: [2, 3, 4],
    epic: [2, 3, 4, 5, 6],
    iconic: [2, 3, 4, 5, 6],
    sublime: [2, 3, 4, 5, 6],
    legendary: [2, 3, 4, 5, 6],
    divine: [2, 3, 4, 5, 6],
  };
  for (const g of Object.keys(expectN)) {
    const opts = W.pandoraOptions(g);
    eq(opts, expectN[g], "допустимые N для " + g);
    const V = W.rarityValue(g);
    const price = W.pandoraPrice(g);
    const angel = W.angelPrice(g);
    ok(price <= (angel == null ? Infinity : angel), "цена Пандоры не выше ангельской: " + g);
    const net = W.PANDORA_K * V - price;
    ok(net >= V && net <= V * 1.05, "ожидание после цены " + g);
    let prev = 1;
    for (const n of opts) {
      const q1 = W.pandoraQuote(g, n, 0);
      const q2 = W.pandoraQuote(g, n, 0);
      eq(q1, q2, "шансы не перебрасываются " + g + " N=" + n);
      ok(q1.jackpot < prev, "джекпот падает с N: " + g + " " + n);
      prev = q1.jackpot;
      ok(q1.median < V && q1.worst >= W.PANDORA_FLOOR * V - 1e-6, "цитата медианы и пола " + g + " N=" + n);
      const rng = W.makeRng(17 + n * 13 + g.length * 100);
      let sum = 0;
      let floorBreak = 0;
      const totals = new Array(SIMS);
      for (let i = 0; i < SIMS; i++) {
        const roll = W.rollPandora(g, n, rng, 0);
        totals[i] = roll.total;
        sum += roll.total;
        if (!roll.ok || roll.total < W.PANDORA_FLOOR * V - 1e-6) floorBreak++;
      }
      const mean = sum / SIMS;
      ok(Math.abs(mean / (W.PANDORA_K * V) - 1) <= 0.02, "среднее " + g + " N=" + n + " = " + mean.toFixed(1));
      totals.sort((a, b) => a - b);
      ok(totals[(SIMS >> 1) - 1] < V, "медиана ниже гарантии " + g + " N=" + n);
      ok(!floorBreak, "пол 70% держится " + g + " N=" + n);
    }
  }
  ok(W.angelPrice("divine") == null, "у VIII нет ангельской цены");
  let mercy = 0;
  for (let i = 0; i < 3; i++) {
    const low = W.rollPandora("epic", 4, () => 0.99, mercy);
    ok(low.below && low.total < W.rarityValue("epic") && !low.mercy, "исход ниже гарантии " + (i + 1));
    mercy = low.mercyNext;
  }
  ok(mercy === W.PANDORA_MERCY, "три слабых исхода подряд поднимают милость");
  const saved = W.rollPandora("epic", 4, () => 0.99, mercy);
  ok(saved.mercy && !saved.below && saved.mercyNext === 0 && saved.rarities.some((r) => Ec.rankIndex(r) >= Ec.rankIndex("epic")), "четвёртый исход — милость, карта не ниже гарантии");

  const s = boot({ coins: 5000 });
  const inputs = ["pa", "pb", "pc"].map((id) => card(id, "common", [A("light", "common", 1)]));
  const pool = [...inputs, card("up-rare", "rare", [A("light", "common", 1)]), card("up-unc", "uncommon", [A("light", "common", 1)])];
  for (const c of inputs) own(s, c.id, 2);
  const before = s.owned.pa.n;
  ok(W.buyChest("elements-1").ok, "сундук для ангела");
  for (let i = 0; i < 3; i++) ok(W.placeCard(0, i, inputs[i].id, "light", { pool }).ok, "слот ангела " + i);
  ok(s.owned.pa.n === before, "карты не тратятся, пока исход не подтверждён");
  const ang = W.openChest(0, { pool, fate: "angel", rng: seq(0), now: NOW, save: false });
  ok(ang.ok && Ec.rankIndex(ang.rarity) > Ec.rankIndex(ang.guarantee), "ангельский исход строго выше гарантии");
  for (const f of W.BRANCHES) s.workshop.nodes[f + "-6"] = 1;
  s.coins = 20000;
  const famMain = { elements: "light", world: "earth", human: "face", spirit: "silence" };
  const heartPool = W.BRANCHES.map((f) => card("ha-" + f, "sublime", [A(famMain[f], "sublime", 1)]));
  ok(W.buyChest("heart").ok, "Сердце для запрета ангела");
  W.BRANCHES.forEach((f, i) => { own(s, "ha-" + f); W.placeCard(0, i, "ha-" + f, famMain[f], { pool: heartPool }); });
  eq(W.openChest(0, { pool: heartPool, fate: "angel", now: NOW, save: false }).error, "путь закрыт", "у Сердца нет ангельского пути");
}

/* 9. миграция 4 и 5 → 6, старые поля на месте */
{
  const raw = St.defaults(NOW);
  raw.v = 4;
  delete raw.workshop;
  raw.coins = 42;
  raw.shards = 7;
  raw.owned = { "met-keep": { n: 2, vis: "public", t: 5 } };
  const s = St._setup({ storage: new FakeStorage({ [St.KEY]: JSON.stringify(raw) }), win: null, now: NOW });
  eq(s.v, 6, "схема 4 загружается как 6");
  eq([s.coins, s.shards, s.owned["met-keep"].n], [42, 7, 2], "миграция не теряет кошелёк и коллекцию");
  eq(s.workshop.echo, 0, "старое поле echo сохраняется пустым");
  ok(s.workshop.nodes && !Object.keys(s.workshop.nodes).length && Array.isArray(s.workshop.active), "nodes и active добавлены");
  const partial = St.defaults(NOW);
  partial.v = 5;
  partial.workshop = { echo: 15, ess: { light: 3 }, lastMagnum: 99, tree: { x: 1 }, chests: [1], cycle: 2, seals: 3, pity: { rev: 4 } };
  const s2 = St._setup({ storage: new FakeStorage({ [St.KEY]: JSON.stringify(partial) }), win: null, now: NOW });
  eq([s2.v, s2.workshop.echo, s2.workshop.ess.light], [6, 15, 3], "схема 5 сохраняет echo и ess");
  ok(Array.isArray(s2.workshop.active) && s2.workshop.nodes, "схеме 5 дописываются nodes и active");
  eq([s2.workshop.pandoraMercy, s2.workshop.legendAt, s2.workshop.lastMagnum], [0, 99, 99], "милость с нуля, пауза VII копируется, старое поле остаётся");
  eq([s2.workshop.cycle, s2.workshop.seals, s2.workshop.pity.rev], [2, 3, 4], "старые поля цикла не удаляются");
}

console.log((fail ? "FAILED" : "OK") + ": " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
