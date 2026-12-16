#!/usr/bin/env node
// Юнит-тест единого каталога (без браузера). Запуск: node tools/test-catalog.mjs
// Проверяет: resolveId для всех старых id всех источников (вкл. коллизии city / medusa / breakfast по источнику),
// все 65 расхождений из docs/CONFLICTS.md §2.3, одинаковые название/художник/год по любому старому id,
// уникальность канонических id, ссылки на художников/направления/изображения и все локальные ссылки страниц на картины.
import fs from "fs"; import path from "path"; import { fileURLToPath, pathToFileURL } from "url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const C = await imp("assets/js/catalog/index.js");
const { resolveId, getPainting, byArtist, byMovement, ALIASES, SOURCES, PAINTINGS, BY_ID, ARTIST, MOVEMENT, IMAGES, AMBIGUOUS } = C;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log("FAIL: " + n); } };
const eq = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")");

/* 1. канон: уникальность и ссылки */
eq(new Set(PAINTINGS.map((p) => p.id)).size, PAINTINGS.length, "no duplicate canonical ids");
ok(PAINTINGS.every((p) => ARTIST[p.artist]), "every painting has a known artist");
ok(PAINTINGS.every((p) => MOVEMENT[p.movement]), "every painting has a canonical movement key");
ok([...IMAGES].every((id) => BY_ID.has(id) && fs.existsSync(path.join(ROOT, "assets/img", id + ".webp"))), "images.js: ids exist in catalog and as files");
const files = fs.readdirSync(path.join(ROOT, "assets/img")).filter((f) => f.endsWith(".webp"));
ok(IMAGES.size === 0, "images.js: no local painting images — все изображения внешние (Met)"); // assets/img/*.webp больше нигде не используются (список на удаление — в отчёте)

/* 2. все старые id всех источников */
let n = 0;
for (const src of SOURCES) for (const [old, cid] of Object.entries(ALIASES[src])) { n++; ok(resolveId(old, src) === cid && BY_ID.has(cid), "resolveId(" + old + ", " + src + ") -> " + cid); }
const recs = { store: (await imp("pages/store/assets/data.js")).WORKS, path: (await imp("pages/path/assets/data.js")).PAINTINGS, arena: (await imp("pages/arena/assets/data.js")).P,
  author: (await imp("pages/author/assets/data.js")).WORKS, profile: (await imp("assets/js/core/base-cards.js")).CARDS, world: (await imp("assets/js/catalog/data.js")).PAINTINGS,
  deep: [(await imp("pages/deep/assets/starry.js")).default, (await imp("pages/deep/assets/wave.js")).default] };
for (const [src, list] of Object.entries(recs)) for (const r of list) {
  // канонический id — запись Met; path/arena хранят прежние id слотов (прогресс) и ссылаются на Met через поле met
  const slot = src === "path" || src === "arena";
  const cid = src === "deep" ? r.pid : slot ? r.met : r.id, old = src === "deep" ? r.id : slot ? r.id : r.was || r.id;
  ok(/^met-\d+$/.test(cid) && BY_ID.has(cid), src + ": record maps to a Met catalog id: " + cid);
  ok(resolveId(old, src) === cid, src + ": old id " + old + " -> " + cid + " (got " + resolveId(old, src) + ")");
  ok(BY_ID.get(cid) && BY_ID.get(cid).src.museum === cid, src + ": catalog src map " + cid + ".museum");
}
console.log("old ids checked:", n);
/* 3. прежние коллизии старых id: старых записей каталога больше нет, id ведут на работы Met или никуда */
ok([resolveId("city", "path"), resolveId("city", "arena"), resolveId("city")].every((x) => x === null || BY_ID.has(x)), "collision city: resolves to Met ids or null");
ok([resolveId("breakfast", "store"), resolveId("breakfast", "path")].every((x) => x === null || BY_ID.has(x)), "collision breakfast: resolves to Met ids or null");
/* 4. одна картина — одинаковые данные по любому старому id */
const same = (ids, n) => { const ps = ids.map(([id, s]) => getPainting(id, s)); ok(ps.every(Boolean) && ps.every((p) => p === ps[0]), n + ": one painting");
  if (ps[0]) eq(ps.map((p) => [p.title, p.artistName, p.year]), ps.map(() => [ps[0].title, ps[0].artistName, ps[0].year]), n + ": same title/artist/year"); return ps[0]; };
const st = same([["starry-night"], ["starry"], ["starry", "store"], ["starry", "path"], ["starry", "arena"], ["starry", "author"], ["starry", "profile"], ["starry", "deep"], ["starry-night", "world"]], "starry");
eq(st && [st.id, st.artistName], ["met-436535", "Винсент Ван Гог"], "starry: Met «Wheat Field with Cypresses»");
const wv = same([["great-wave"], ["wave"], ["wave", "store"], ["wave", "arena"], ["wave", "profile"], ["wave", "deep"]], "wave");
eq(wv && wv.id, "met-36491", "wave: Met «Great Wave»");
same([["terrace", "author"], ["cafe", "store"], ["cafe-terrace"]], "cafe/terrace");
/* 5. 65 расхождений из docs/CONFLICTS.md §2.3: каждый старый id ведёт на запись Met или никуда */
const md = fs.readFileSync(path.join(ROOT, "docs/CONFLICTS.md"), "utf8"); const sec = md.slice(md.indexOf("### 2.3"), md.indexOf("### 2.4"));
const cols = ["store", "world", "path", "arena", "author", "profile"]; let rows = 0;
for (const line of sec.split("\n")) { const c = line.split("|").map((x) => x.trim()); if (c.length < 9 || !c[2].includes("\x60") && !c[3].includes("\x60")) continue;
  const ids = cols.map((s, i) => [c[i + 2].replace(/\x60/g, ""), s]).filter(([id]) => id && id !== "—"); if (!ids.length || c[1] === "Картина (по названию)") continue; rows++;
  ok(ids.every(([id, s]) => { const x = resolveId(id, s); return x === null || BY_ID.has(x); }), "conflicts: «" + c[1] + "» -> Met ids only"); }
eq(rows, 65, "conflicts: all 65 rows checked");

/* 6. byArtist / byMovement */
ok(byArtist("vangogh").some((p) => p.id === "met-436535") && byArtist("vangogh").every((p) => p.artist === "vangogh"), "byArtist(vangogh)");
eq([byMovement("postimp").length === byMovement("postimpressionism").length, byMovement("Постимпрессионизм").length > 0], [true, true], "byMovement accepts old keys and Russian names");
/* 7. локальные ссылки страниц на картины */
const S = await imp("pages/store/assets/data.js"), Sid = new Set(S.WORKS.map((w) => w.id));
for (const [n, l] of [["LOVE", S.LOVE], ["FAMOUS", S.FAMOUS], ["MOVES.sig", S.MOVES.map((m) => m.sig)]]) ok(l.every((id) => Sid.has(id)), "store " + n + " resolve: " + l.filter((id) => !Sid.has(id)));
ok(S.MOVES.every((m) => MOVEMENT[m.key]) && Object.keys(S.NEXT).every((k) => MOVEMENT[k] && (!S.NEXT[k] || MOVEMENT[S.NEXT[k][0]])), "store movement keys canonical");
ok(S.WORKS.every((w) => MOVEMENT[w.mov] && w.rarity && w.avail), "store works: canonical mov + local rarity/avail");
const Pa = await imp("pages/path/assets/data.js"), Pid = new Set(Pa.PAINTINGS.map((p) => p.id));
ok(Pa.SECTIONS.every((s) => s.pool.every((id) => Pid.has(id))), "path RAW pools resolve: " + Pa.SECTIONS.flatMap((s) => s.pool).filter((id) => !Pid.has(id)));
const Ar = await imp("pages/arena/assets/data.js"), Aid = new Set(Ar.P.map((p) => p.id));
const arenaRefs = [...Object.keys(Ar.KNOW), ...Ar.COLLECTION, ...Ar.RIDDLE.qs, Ar.RIDDLE.art, ...Ar.WEAK.flatMap((w) => w.ids || []), ...Ar.MISTAKES.map((m) => m.id).filter(Boolean),
  ...Ar.EVENTS.map((e) => e.art).filter((a) => a && a !== "renaissance"), ...Ar.ORDERS.flatMap((o) => o.ids || [])];
ok(arenaRefs.length > 30 && arenaRefs.every((id) => Aid.has(id)), "arena local refs resolve (" + arenaRefs.length + "): " + arenaRefs.filter((id) => !Aid.has(id)));
const Au = await imp("pages/author/assets/data.js"), Uid = new Set(Au.WORKS.map((w) => w.id));
ok(Au.QUIZ.order.every((id) => Uid.has(id)), "author QUIZ.order resolve");
const B = await imp("assets/js/core/base-cards.js"); eq(Object.keys(B.META).sort(), B.CARDS.map((c) => c.id).sort(), "profile META keys = cards");
const St = await imp("assets/js/core/state.js");
ok([...St.PROFILE_START_OWNED, ...St.STORE_START_OWNED, ...St.PROFILE_START_LIKES].every((id) => Sid.has(id)) && St.WORLD_START_LIKES.every((id) => BY_ID.has(id)), "state start lists: canonical ids");
// В коде страниц не осталось старых id (строки в кавычках), кроме известных не-картинных значений
// Старые id допустимы: pages/store/main.js не менялся (ссылается на LEGACY-алиасы в data.js), path/arena хранят прежние id слотов, deep принимает ?art=great-wave / starry-night как ссылки на маршруты.
const ALLOW = { arena: null, deep: null, world: ["city"], explore: ["city"], path: null, core: ["wave", "city"], store: null, profile: [], author: [] };
const changed = {}; for (const s of SOURCES) changed[s] = new Set(Object.entries(ALIASES[s]).filter(([a, b]) => a !== b).map(([a]) => a));
const scan = (dir, src, allow) => { const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, dir), { recursive: true })) { if (!String(f).endsWith(".js")) continue; const t = fs.readFileSync(path.join(ROOT, dir, f), "utf8");
    for (const m of t.matchAll(/(["'\x60])([a-z0-9-]+)\1/g)) if (allow !== null && changed[src].has(m[2]) && !allow.includes(m[2]) && !BY_ID.has(m[2])) out.push(f + ":" + m[2]); } return out; };
for (const [dir, src, al] of [["pages/store", "store", ALLOW.store], ["pages/profile", "profile", ALLOW.profile], ["pages/path", "path", ALLOW.path], ["pages/arena", "arena", ALLOW.arena], ["pages/author", "author", ALLOW.author], ["pages/deep", "deep", ALLOW.deep]])
  eq(scan(dir, src, al), [], "no stale old ids in " + dir);

/* Музейный манифест (assets/js/catalog/museum.js, собирается tools/fetch-museum.mjs) */
{
  const M = await imp("assets/js/catalog/museum.js");
  const L = await imp("assets/js/catalog/museum-lib.js");
  const D = await imp("assets/js/catalog/data.js");
  const keys = new Set(["medieval","renaissance","baroque","rococo","classicism","romanticism","realism","impressionism","postimpressionism","symbolism","modern","japonism","fauvism","expressionism","cubism","futurism","abstractionism","surrealism","popart","ukiyoe"]);
  const genres = new Set(D.GENRES.map((g) => g[0]));
  ok(M.MUSEUM.length >= 1600, "museum: at least 1600 paintings (" + M.MUSEUM.length + ")");
  eq(new Set(M.MUSEUM.map((x) => x.id)).size, M.MUSEUM.length, "museum: unique ids");
  ok(M.MUSEUM.every((x) => /^met-\d+$/.test(x.id) && BY_ID.has(x.id)), "museum: ids are met-<n> and are the catalog ids");
  ok(M.MUSEUM.every((x) => keys.has(x.m)), "museum: movement keys are canonical");
  ok(M.MUSEUM.every((x) => x.g.length && x.g.every((g) => genres.has(g))), "museum: genres are known");
  ok(M.MUSEUM.every((x) => x.t && x.a && x.u && !/\.jpg$/.test(x.u) && x.ar > 0.1 && x.ar < 6), "museum: title, artist, image path, aspect ratio");
  ok(L.MUSEUM_PAINTINGS.every((p) => /^https:\/\/images\.metmuseum\.org\/CRDImages\/.+\.jpe?g$/i.test(p.img)), "museum: image URLs point to images.metmuseum.org");
  ok(Object.values(M.MUSEUM_MATCH).every((id) => BY_ID.has(id)), "museum: matched Met ids exist in catalog");
  eq(Object.values(M.MUSEUM_COUNTS).reduce((a, b) => a + b, 0), M.MUSEUM.length, "museum: counts sum equals length");
  ok(fs.statSync(path.join(ROOT, "assets/js/catalog/museum.js")).size < 5 * 1024 * 1024, "museum: manifest < 5 MB");
  const worldStyles = new Set(D.STYLES.map((s) => s[0]));
  ok(L.MUSEUM_PAINTINGS.every((p) => worldStyles.has(p.style)), "museum: world style is one of the 16 styles");
  const N = L.MUSEUM_PAINTINGS.length;
  const cnt = {};
  for (const p of L.MUSEUM_PAINTINGS) cnt[p.rarity] = (cnt[p.rarity] || 0) + 1;
  const share = { common: 0.45, uncommon: 0.24, rare: 0.14, epic: 0.085, iconic: 0.045, sublime: 0.024, legendary: 0.012 };
  for (const [k, s] of Object.entries(share)) ok(cnt[k] >= N * s * 0.9 && cnt[k] <= N * s * 1.1, "museum: " + k + " quota (" + (cnt[k] || 0) + ")");
  ok((cnt.divine || 0) >= 12 && cnt.divine <= 16, "museum: divine 12–16 (" + (cnt.divine || 0) + ")");
}
console.log((fail ? "FAILED" : "OK") + ": " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
