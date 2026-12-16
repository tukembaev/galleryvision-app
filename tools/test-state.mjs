// Юнит-тест единого состояния (без браузера). Запуск: node tools/test-state.mjs
// Проверяет: значения по умолчанию, update/subscribe, событие storage (другая вкладка), миграцию со старых ключей
// (старые ключи остаются), view(), kvGet/kvSet, правило энергии, уровень, dayKey (локальный день vs UTC около полуночи), серию;
// шаг 5: схема 4 — списки по каноническим id каталога, перевод hg:v3 схемы 3 со старых id (в т. ч. коллизии medusa / city), markStudied.
process.env.TZ = "Asia/Bishkek";
const core = "../assets/js/core/";
const St = await import(core + "state.js");
const Ec = await import(core + "economy.js");
const Fm = await import(core + "format.js");

class FakeStorage {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
class FakeWin { constructor() { this.l = []; } addEventListener(t, f) { if (t === "storage") this.l.push(f); } removeEventListener(t, f) { this.l = this.l.filter((x) => x !== f); } fire(e) { this.l.forEach((f) => f(e)); } }

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log("FAIL: " + name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")");
const NOW = Date.UTC(2026, 11, 11, 9, 0, 0);

/* 1. значения по умолчанию */
{
  const ls = new FakeStorage(); const s = St._setup({ storage: ls, win: null, now: NOW });
  eq([s.v, s.coins, s.shards, s.xp, s.streak, s.energy, s.freezes], [5, 1240, 85, 1130, 0, 18, 0], "defaults: wallet (схема 5)");
  eq(s.level, Ec.levelOf(1130), "defaults: level from XP"); eq(s.level, 7, "defaults: level 7 for 1130 XP (порог 7-го уровня — 1050)");
  ok(ls.getItem(St.KEY) !== null, "defaults: written under hg:v3");
  const common = St.PROFILE_START_OWNED.filter((id) => St.STORE_START_OWNED.includes(id)).length;
  eq(Object.keys(s.owned).length, 17 + 19 - common, "defaults: owned union size");
  eq(s.owned["met-436819"].n, 3, "defaults: copies = max"); ok(!s.owned.sunrise && !s.owned.pearl && !!s.owned["met-436819"], "defaults: canonical ids only"); ok(s.owned["met-437430"].vis === "private", "defaults: vis for store-only cards");
  eq(s.likes.length, 9, "defaults: likes profile 6 ∪ world 6 (great-wave и kiss-klimt теперь один id)"); ok(s.likes.includes("met-459080") && s.saved === undefined, "defaults: likes canonical, no saved");
  eq([s.meta.migratedFrom.length, s.store, s.profile], [0, null, null], "defaults: nothing migrated, page parts seeded lazily");
}
/* 2. update / subscribe / view / storage-событие */
{
  const ls = new FakeStorage(); const win = new FakeWin(); St._setup({ storage: ls, win, now: NOW });
  const seen = []; const un = St.subscribe((s, m) => seen.push([s.coins, !!(m && m.remote)]));
  St.update((s) => { s.coins += 10; });
  eq(seen, [[1250, false]], "subscribe: local update");
  eq(JSON.parse(ls.getItem(St.KEY)).coins, 1250, "update: persisted");
  St.update(() => {}); eq(seen.length, 1, "update without change: no event");
  const v = St.view("arena", { coins: "coins", energy: "energy" }, { emax: () => Ec.ENERGY_MAX }, {});
  v.coins = 1300; v.best = 7; v.emax = 99;
  await Promise.resolve(); await Promise.resolve();
  eq([St.get().coins, St.get().arena.best, v.emax], [1300, 7, 20], "view: root field, sub-object field, computed read-only");
  eq(JSON.parse(ls.getItem(St.KEY)).coins, 1300, "view: auto-persist");
  const other = JSON.parse(ls.getItem(St.KEY)); other.coins = 777; other.streak = 9;
  win.fire({ key: St.KEY, newValue: JSON.stringify(other) });
  eq([St.get().coins, St.get().streak, seen[seen.length - 1][1]], [777, 9, true], "storage event: other tab change applied, remote=true");
  win.fire({ key: "something", newValue: "{}" }); eq(St.get().coins, 777, "storage event: other keys ignored");
  un();
  // kv-ключи deep/author
  eq(St.kvGet("hg-deep-bal", null), { coins: 777, shards: 85, xp: 1130 }, "kvGet: deep balance = root wallet");
  const n0 = seen.length; St.kvSet("hg-deep-bal", { coins: 777, shards: 85, xp: 1130 }); eq(seen.length, n0, "kvSet: same value — no commit");
  St.kvSet("hg-deep-bal", { coins: 800, shards: 85, xp: 1140 }); eq([St.get().coins, St.get().xp], [800, 1140], "kvSet: writes root wallet");
  St.kvSet("hg-author-fav-vangogh", true); eq(St.get().author.fav.vangogh, true, "kvSet: author fav");
  eq(St.kvGet("hg-deep-read-wave", { ch: [] }), { ch: [] }, "kvGet: default when absent");
  ok(!St.isKv("hg-just") && !St.isKv("other"), "isKv: UI/session keys are not state");
}
/* 3. миграция со старых ключей */
{
  const old = {
    "hg-profile-v1": JSON.stringify({ coins: 2000, shards: 99, energy: 5, energyAt: NOW - 61 * 60e3, streak: 4, giftNext: 0, freezes: 1, xp: 1500,
      claimed: [150], badges: ["Титул «Ценитель»"], cards: { pearl: { n: 1, vis: "public", t: 100 }, kiss: { n: 2, vis: "private", t: 50 } },
      pulls: [{ id: "pearl", t: 100, src: "Пак", dup: 0 }], likes: ["mona", "kiss"], styles: [{ name: "Барокко", done: 6 }], since: 1 }),
    "hg-store-v2": JSON.stringify({ v: 2, coins: 5000, shards: 300, owned: { pearl: { n: 3, t: 10 }, guernica: { n: 1, t: 20 } }, pts: { cubism: 40, postimp: 12 },
      paths: { cubism: { t: 5 }, abstract: { t: 6 } }, hist: [{ t: 1, kind: "buy", text: "x" }], packs: 4, shardsEarned: 35, noteSeen: true, ach: { path1: 5 }, achInit: true }),
    "hg-path-v1": JSON.stringify({ v: 1, done: { s01n01: { at: 1, last: 2, score: 5, total: 5, count: 1 } }, attempts: { s01n02: 1 }, xp: 55, coins: 130,
      seen: { threemus: { first: 7, hist: [] } }, boxes: { threemus: { box: 2, due: 9 } }, unlockAll: false, log: [{ t: 1 }], days: { "2026-12-09": 1, "2026-12-10": 2 } }),
    "hg-deep-bal": JSON.stringify({ coins: 999, shards: 1, xp: 10 }),
    "hg-world-likes-v1": JSON.stringify([{ id: "great-wave", t: 3 }, { id: "nighthawks", t: 4 }]),
    "hg-explore-collection": JSON.stringify(["starry-night", "starry-night", "kiss-klimt"]),
    "hg-deep-read-wave": JSON.stringify({ ch: ["c1", "c2"], layers: true, done: false }),
    "hg-deep-mine": JSON.stringify([{ id: "m1", text: "инсайт" }]), "hg-deep-votes": JSON.stringify({ waveb1: true }), "hg-deep-mode": JSON.stringify("community"),
    "hg-author-fav-vangogh": "true", "hg-author-add-starry": "1",
  };
  const ls = new FakeStorage(old); const s = St._setup({ storage: ls, win: null, now: NOW });
  eq([s.coins, s.shards, s.xp, s.streak, s.freezes], [2000, 99, 1500, 4, 1], "migration: profile wallet is primary");
  eq(s.energy, 7, "migration: energy regenerated from energyAt (5 + 2 за 61 мин)");
  eq(s.owned["met-437879"], { n: 3, vis: "public", t: 10 }, "migration: owned merge (max copies, earliest time, profile visibility)");
  ok(!!s.owned["met-435868"] && !!s.owned["met-436819"] && Object.keys(s.owned).length === 3, "migration: owned union profile ∪ store, canonical ids");
  eq(s.likes, ["met-459080", "met-436819", "met-36491", "nighthawks", "met-436535"], "migration: likes = profile ∪ world ∪ explore (canonical, dedup)"); eq(s.likesAt["met-36491"], 3, "migration: like time kept");
  eq([s.saved, s.likesAt["met-436535"]], [undefined, NOW], "migration: explore button → likes, saved removed");
  eq(s.profile.pulls[0].id, "met-437879", "migration: profile pulls → canonical");
  eq([Object.keys(s.pathProgress.done), s.pathProgress.boxes["met-435874"].box, s.pathProgress.legacy], [["s01n01"], 2, { xp: 55, coins: 130 }], "migration: path progress (painting keys canonical: threemus → musicians)");
  eq([s.lastDay, s.studied["met-435874"]], ["2026-12-10", 7], "migration: lastDay and studied from path");
  eq([s.store.packs, s.store.pts.cubism, s.store.pts.postimpressionism, !!s.store.paths.abstractionism, s.store.achInit], [4, 40, 12, true, true], "migration: store part (movement keys postimp/abstract → canonical)");
  eq([s.profile.claimed, s.profile.styles.length], [[150], 1], "migration: profile part");
  eq([s.deep.read.wave.ch.length, s.deep.mine.length, s.deep.votes.waveb1, s.deep.mode], [2, 1, true, "community"], "migration: deep");
  eq([s.author.fav.vangogh, s.author.add["met-436535"]], [true, 1], "migration: author (works by canonical id)");
  for (const [k, v] of Object.entries(old)) ok(ls.getItem(k) === v, "migration: old key kept unchanged: " + k);
  ok(s.meta.migratedFrom.length === Object.keys(old).length + 1 && s.meta.migratedFrom.includes("schema-3-ids"), "migration: migratedFrom lists all " + Object.keys(old).length + " keys + schema-3-ids");
  // повторный запуск — миграция не повторяется
  St.update((x) => { x.coins = 1; }); const s2 = St._setup({ storage: ls, win: null, now: NOW + 1000 }); eq(s2.coins, 1, "second run: hg:v3 used, no re-migration");
  // без профиля: максимум из store и deep
  const ls2 = new FakeStorage({ "hg-store-v2": old["hg-store-v2"], "hg-deep-bal": old["hg-deep-bal"] }); const s3 = St._setup({ storage: ls2, win: null, now: NOW });
  eq([s3.coins, s3.shards, s3.xp], [5000, 300, 10], "migration without profile: max(store, deep), xp from deep");
}
/* 3b. hg:v3 схемы 3 (шаг 4) -> схема 4: старые id -> канонические, коллизии по источнику */
{
  const v3 = St.defaults(NOW); v3.v = 3;
  v3.owned = { pearl: { n: 2, vis: "public", t: 1 }, medusa: { n: 1, vis: "private", t: 2 }, musicians: { n: 1, vis: "private", t: 3 } };
  v3.likes = ["mona", "medusa", "starry-night", "great-wave"]; v3.likesAt = { "starry-night": 5, "great-wave": 6 };
  v3.saved = ["kiss-klimt", "starry-night"];
  v3.studied = { threemus: 5, city: 6 }; v3.pathProgress.seen = { city: { first: 6, hist: [] } }; v3.pathProgress.boxes = { city: { box: 1, due: 1 } };
  v3.store = { pts: { postimp: 5, abstract: 2, neoclassicism: 1 }, paths: { postimp: { t: 1 } }, hist: [], packs: 0, shardsEarned: 0, noteSeen: false, ach: {}, achInit: false };
  v3.author.add = { selfear: 1 };
  const ls = new FakeStorage({ [St.KEY]: JSON.stringify(v3) }); const s = St._setup({ storage: ls, win: null, now: NOW });
  eq(s.v, 5, "v3→v5: schema bumped");
  eq(Object.keys(s.owned).sort(), ["medusa", "met-435844", "met-437879"], "v3→v4: owned → Met ids (неизвестный medusa остаётся как есть)");
  eq(s.likes, ["met-459080", "medusa", "met-436535", "met-36491", "met-436819"], "v3→v4: likes → Met ids; explore saved merged");
  eq([s.likesAt["met-436535"], s.likesAt["met-436819"], s.saved], [5, NOW, undefined], "v3→v4: like times kept, saved removed");
  eq(s.studied, { "met-435874": 5, city: 6 }, "v3→v4: studied (path city = Леже → leger-city)");
  eq([Object.keys(s.pathProgress.seen), Object.keys(s.pathProgress.boxes)], [["city"], ["city"]], "v3→v4: path seen/boxes");
  eq(s.store.pts, { postimpressionism: 5, abstractionism: 2, classicism: 1 }, "v3→v4: store movement keys");
  eq(s.author.add, { "met-436532": 1 }, "v3→v4: author selfear → ear");
  eq(JSON.parse(ls.getItem(St.KEY)).v, 5, "v3→v5: written back as schema 5");
  // лайк картины World с id medusa (Караваджо) остаётся medusa
  const w3 = St.defaults(NOW); w3.v = 3; w3.likes = ["medusa"]; w3.likesAt = { medusa: 9 };
  const s2 = St._setup({ storage: new FakeStorage({ [St.KEY]: JSON.stringify(w3) }), win: null, now: NOW });
  eq(s2.likes, ["medusa"], "v3→v4: неизвестный старый id остаётся как есть");
  // markStudied
  ok(St.markStudied(["starry-night"], 77) && s2.studied["starry-night"] === 77 && !St.markStudied("starry-night", 88), "markStudied: once, canonical id");
}
/* 4. энергия */
{
  const s = { energy: 10, energyAt: 0 };
  ok(Ec.tickEnergy(s, 95 * 60e3) && s.energy === 13 && s.energyAt === 90 * 60e3, "energy: +1 per 30 min, remainder kept");
  ok(!Ec.tickEnergy(s, 100 * 60e3) && s.energy === 13, "energy: no tick before next 30 min");
  Ec.tickEnergy(s, 100 * 3600e3); eq([s.energy, s.energyAt], [20, 100 * 3600e3], "energy: capped at 20");
  Ec.setEnergy(s, 19, 5); eq(s.energyAt, 5, "energy: dropping from full starts regen now");
  ok(Ec.spendEnergy(s, 2, 6) && s.energy === 17, "energy: spend"); ok(!Ec.spendEnergy(s, 30, 7), "energy: not enough");
  eq(Ec.energyRuleText(), "Максимум 20, +1 каждые 30 минут", "energy: caption from constants");
  eq([Ec.levelOf(0), Ec.levelOf(49), Ec.levelOf(50), Ec.levelOf(1130), Ec.xpFor(6), Ec.xpFor(7)], [1, 1, 2, 7, 750, 1050], "level formula");
}
/* 5. dayKey: локальный день (Asia/Bishkek, UTC+6) против UTC около полуночи; серия */
{
  const t = new Date(Date.UTC(2026, 11, 11, 19, 30)); // 01:30 12 декабря по Бишкеку
  eq([Fm.dayKey(t), t.toISOString().slice(0, 10)], ["2026-12-12", "2026-12-11"], "dayKey: local day differs from UTC after local midnight");
  eq(Fm.dayKey(new Date(Date.UTC(2026, 11, 11, 17, 59))), "2026-12-11", "dayKey: 23:59 local is still the same day");
  eq([Fm.shiftDay("2026-03-01", -1), Fm.daysBetween("2026-12-30", "2027-01-02")], ["2026-02-28", 3], "shiftDay / daysBetween");
  const s = { streak: 3, lastDay: "2026-12-11", freezes: 1 };
  ok(!Ec.markActive(s, t.getTime() - 3 * 3600e3), "streak: same local day — no change"); // 22:30 11-го
  ok(Ec.markActive(s, t.getTime()) && s.streak === 4 && s.lastDay === "2026-12-12", "streak: next local day +1 (even though UTC date is the same)");
  Ec.markActive(s, t.getTime() + 2 * 864e5); eq([s.streak, s.freezes], [5, 0], "streak: one missed day covered by a freeze");
  Ec.markActive(s, t.getTime() + 5 * 864e5); eq(s.streak, 1, "streak: gap without freezes resets to 1");
}
/* 6. старые ключи редкости в сохранённом состоянии */
{
  const raw = St.defaults(NOW); raw.v = 4;
  raw.profile = { pulls: [{ id: "met-1", t: 1, src: "old", dup: 0, rarity: "mythic" }] };
  raw.store = { hist: [{ t: 1, kind: "pack", text: "old", rarity: "superrare" }] };
  const s = St._setup({ storage: new FakeStorage({ [St.KEY]: JSON.stringify(raw) }), win: null, now: NOW });
  eq(s.profile.pulls[0].rarity, "epic", "legacy: mythic в pulls → epic");
  eq(s.store.hist[0].rarity, "rare", "legacy: superrare в hist → rare");
  eq([s.pity.sinceIconic, s.pity.sinceLegend], [0, 0], "pity: счётчики по умолчанию");
}
console.log((fail ? "FAILED" : "OK") + ": " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
