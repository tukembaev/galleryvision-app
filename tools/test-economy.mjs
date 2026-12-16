// Юнит-тест экономики и наград (шаг 6, без браузера). Запуск: node tools/test-economy.mjs
// Проверяет: цены Store/Profile берутся из core/economy.js; grant() пишет кошелёк и журнал; покупка пака списывает верную цену;
// порог прохождения узла пути; однократность finish (finishRun); прогресс пути в Store для нового состояния; доступ к путям.
import { readFileSync } from "node:fs";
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
const Ec = await import(core + "economy.js");
const ls = new FakeStorage(); St._setup({ storage: ls, win: null });
const Rw = await import(core + "rewards.js");
const D = await import("../pages/store/assets/data.js");
const SS = await import("../pages/store/assets/state.js");
const PD = await import("../pages/path/assets/data.js");
const PS = await import("../pages/path/assets/store.js");

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL: " + name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")");
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

/* 1. цены из economy */
eq([D.PACK.intro.price, D.PACK.masters.price, D.PACK.museum.price], [200, 550, 1200], "Store: паки 200/550/1200");
for (const p of D.PACKS) eq(p.price, Ec.packPrice(p.id), "Store: цена пака " + p.id + " из economy");
for (const r of Ec.RARITIES) for (const k of ["pts", "coins", "shards", "dup"]) eq(D.RAR[r][k], Ec.RARITY_RULES[r][k], "Store: RAR." + r + "." + k + " из economy");
eq(D.RORDER, Ec.RARITIES, "Store: порядок редкостей");
eq([D.PATH_POINTS, D.PATH_PRICE], [Ec.PATH_POINTS, Ec.PATH_PRICE], "Store: правила пути из economy");
eq(Ec.packPrice(Ec.PROFILE_PACK), 550, "Profile: «Шедевры» = 550 (как в Store)");
eq(Ec.CRAFT, { common: 30, uncommon: 70, rare: 150, epic: 320, iconic: 650, sublime: 1300, legendary: 2800, divine: null }, "крафт из RARITY_RULES");
eq(Ec.DUP, { common: 5, uncommon: 12, rare: 25, epic: 60, iconic: 120, sublime: 240, legendary: 500, divine: null }, "повторы из RARITY_RULES");
eq([Ec.normalizeRarity("superrare"), Ec.normalizeRarity("mythic"), Ec.normalizeRarity("rare"), Ec.normalizeRarity("legendary")], ["rare", "epic", "rare", "legendary"], "старые ключи через LEGACY_RARITY; действующий ключ rare не сдвигается");
ok(!Ec.channels("legendary").buy && Ec.channels("legendary").pack && Ec.channels("legendary").craft && Ec.channels("legendary").workshop, "legendary: не за монеты");
ok(Ec.channels("divine").chest && !Ec.channels("divine").pack && !Ec.channels("divine").buy && !Ec.channels("divine").craft && !Ec.channels("divine").workshop, "divine: только сундук");
{
  const tiers = Ec.RARITIES.filter((r) => r !== "divine");
  const shares = [45, 24, 14, 8.5, 4.5, 2.4, 1.2];
  for (const [name, table] of Object.entries(Ec.PACK_ODDS)) {
    const sum = Ec.RARITIES.reduce((s, r) => s + (table[r] || 0), 0);
    ok(Math.abs(sum - 100) < 1e-6 && table.divine === 0, "шансы " + name + " = 100, divine 0");
  }
  for (const name of ["intro", "std"]) {
    const pc = shares.map((sh, i) => Ec.PACK_ODDS[name][tiers[i]] / sh);
    ok(pc.every((v, i) => i === 0 || v < pc[i - 1] - 1e-9), "шанс конкретной карты падает: " + name);
  }
}
{
  const rng = () => 0;
  const pity = Ec.freshPity(); pity.sinceIconic = 15;
  const rolled = Ec.rollPackRarities(Ec.PACK_ODDS.std, 5, pity, null, rng);
  ok(Ec.rankIndex(rolled[0]) >= Ec.rankIndex("iconic") && pity.sinceIconic === 0, "pity: 15 паков без Знаковой");
  const p2 = Ec.freshPity(); p2.sinceLegend = 150;
  const planned = Ec.planPackRarities(Ec.PACK_ODDS.std, 3, p2, null, rng);
  ok(planned[0] === "legendary" && p2.sinceLegend === 150, "pity: 150 паков без Легендарной, план не пишет счётчик");
  Ec.commitPity(p2, planned); eq(p2.sinceLegend, 0, "pity: Легендарная обнуляет счётчик");
}
{ const s = src("pages/profile/main.js");
  ok(s.includes("E.packPrice(E.PROFILE_PACK)") && !/PACK_PRICE = 250/.test(s) && !/CRAFT = \{ common/.test(s), "Profile: цены импортируются из economy");
  ok(!/S\.(coins|shards|xp)\s*[-+]=/.test(s), "Profile: нет прямых изменений кошелька"); }
for (const f of ["pages/store/assets/state.js", "pages/store/main.js", "pages/path/assets/store.js", "pages/arena/assets/ui.js", "pages/deep/main.js"])
  ok(!/\b(S|state|bal)\.(coins|shards|xp)\s*[-+]=/.test(src(f)), "нет прямых изменений кошелька: " + f);
/* 2. grant / spend / журнал */
{
  const s = St.get(); const c0 = s.coins, sh0 = s.shards, x0 = s.xp, l0 = s.log.length;
  const e = Rw.grant({ coins: 50, shards: 3, xp: 1000 }, "test");
  eq([s.coins - c0, s.shards - sh0, s.xp - x0], [50, 3, 1000], "grant: кошелёк");
  eq(s.level, Ec.levelOf(s.xp), "grant: уровень пересчитан через economy");
  eq(s.log.length, l0 + 1, "grant: запись в журнал"); eq([e.reason, e.coins, e.shards, e.xp], ["test", 50, 3, 1000], "grant: поля записи");
  ok(typeof s.log[s.log.length - 1].t === "number", "grant: время записи");
  const saved = JSON.parse(ls.getItem(St.KEY)); eq([saved.coins, saved.log.length], [s.coins, s.log.length], "grant: сохранено в hg:v3");
  eq(Rw.spend({ coins: s.coins + 1 }, "too much"), null, "spend: не хватает — null"); eq(s.log.length, l0 + 1, "spend: при отказе журнал не меняется");
  const c1 = s.coins; ok(Rw.spend({ coins: 10 }, "ok") && s.coins === c1 - 10 && s.log[s.log.length - 1].coins === -10, "spend: списание отрицательным значением");
  for (let i = 0; i < 260; i++) Rw.grant({ xp: 1 }, "cap"); eq(s.log.length, Rw.LOG_MAX, "журнал ограничен ~200 записями");
  Rw.grant({ coins: -1e9 }, "floor"); eq(s.coins, 0, "grant: кошелёк не уходит в минус");
}

/* 3. покупка пака в Store */
{
  const s = St.get(); Rw.grant({ coins: 5000 }, "test top-up"); const c0 = s.coins; const n0 = s.log.length;
  const r = SS.buyPack("intro"); ok(r.ok, "Store: пак куплен");
  eq(c0 - s.coins, 200, "Store: «Знакомство» списал 200");
  ok(s.log.slice(Math.max(0, n0 - 5)).some((e) => e.coins === -200 && /Store: пак/.test(e.reason)), "Store: списание в журнале");
  const c1 = s.coins; SS.buyPack("masters"); eq(c1 - s.coins, 550, "Store: «Шедевры» списал 550");
  Rw.grant({ coins: -s.coins }, "zero"); eq(SS.buyPack("intro").ok, false, "Store: без монет пак не покупается");
}

/* 4. порог прохождения */
eq([Ec.isPass({ total: 10, pass: 7, tasks: [] }, 6), Ec.isPass({ total: 10, pass: 7, tasks: [] }, 7)], [false, true], "Path: испытание ниже порога не засчитано");
eq(Ec.isPass({ quiz: [{}, {}], pass: 2 }, 1), false, "Path: урок с порогом ниже порога не засчитан");
eq([Ec.isPass({ quiz: [{}, {}] }, 0), Ec.isPass({ quiz: [] }, 0), Ec.isPass(null, 0)], [true, true, true], "Path: узлы без порога / без квиза засчитываются");

/* 5. однократность finish */
{
  St.resetAll(); const s = St.get(); const n = PD.NODES[0]; const x0 = s.xp, c0 = s.coins;
  const r1 = PS.finishRun(n.id, n.id + ":0", { score: 2, total: 2, pids: [] }, true);
  ok(r1 && r1.first, "finish: первый вызов засчитывает");
  const rw = Ec.pathReward(n.type, true); eq([s.xp - x0, s.coins - c0], [rw.xp, rw.coins], "finish: награда из economy");
  const r2 = PS.finishRun(n.id, n.id + ":0", { score: 2, total: 2, pids: [] }, true);
  eq([r2, s.xp - x0, s.coins - c0], [null, rw.xp, rw.coins], "finish: повторный вызов ничего не начисляет");
  eq(JSON.parse(ls.getItem(St.KEY)).pathProgress.lastRun, n.id + ":0", "finish: защита сохранена");
  const n1 = PD.NODES[1].id;
  const r3 = PS.finishRun(n1, n1 + ":0", { score: 0, total: 3, pids: [] }, false);
  eq([r3, s.pathProgress.attempts[n1]], [false, 1], "finish: не пройдено — попытка");
  PS.finishRun(n1, n1 + ":0", { score: 0, total: 3, pids: [] }, false);
  eq(s.pathProgress.attempts[n1], 1, "finish: повторный вызов не добавляет попытку");
}

/* 6. прогресс пути в Store для нового состояния; доступ */
{
  St.resetAll(); const p = St.pathSummary(PD.NODES);
  eq([p.done, p.total, p.started, p.seen], [0, PD.NODES.length, false, 0], "Store: новый путь — 0 из N, не начат");
  ok(p.total > 0 && p.next === PD.NODES[0].title, "Store: следующий — первый реальный узел");
  ok(!/done:\s*14/.test(src("pages/store/main.js")), "Store: заглушка done:14 удалена");
  ok(src("pages/store/main.js").includes("путь не начат"), "Store: подпись «путь не начат»");
  eq(Ec.pathAccess("cubism"), { open: true, free: true, soon: false }, "Кубизм: бесплатно и открыт");
  eq([SS.pathOpen("cubism"), SS.pathSoon("impressionism"), SS.pathReady("impressionism"), SS.pathOpen("impressionism")], [true, true, false, false], "Store: остальные пути — «Скоро»");
  eq(PS.ACCESS.open, true, "Path: доступ через pathAccess");
}

/* 7. энергия квиза и вход в испытания */
{
  const s = St.get(); s.energy = 0; s.energyAt = Date.now(); eq(Ec.spendEnergy(s, Ec.QUIZ_ENERGY), false, "Квиз: без энергии не стартует");
  s.energy = 5; ok(Ec.spendEnergy(s, Ec.QUIZ_ENERGY) && s.energy === 4, "Квиз: списан ровно 1 ⚡");
  eq(Ec.TRIAL_ENTRY_SHARDS, 0, "Arena: вход в испытание бесплатный");
  ok(!/entry: \{ shards: p\.cost/.test(src("pages/arena/assets/trials.js")), "Arena: p.cost больше не списывается");
  ok(src("pages/path/review.js").includes("spendEnergy(get(), QUIZ_ENERGY)"), "review.html: списание энергии при старте");
  ok(/DEV && i === q\.ans/.test(src("pages/path/node.js")) && /DEV && i === cur\.ans/.test(src("pages/path/review.js")), "data-ok только в dev");
}

console.log((fail ? "FAILED: " : "OK: ") + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
