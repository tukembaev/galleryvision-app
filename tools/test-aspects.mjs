// Юнит-тест аспектов. Запуск: node tools/test-aspects.mjs
import { ASPECTS, ASPECT_KEYS, FAMILIES, validateAspects } from "../assets/js/core/aspects.js";

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL: " + name); } };

ok(ASPECT_KEYS.length === 16, "16 аспектов");
ok(Object.keys(FAMILIES).length === 4, "4 семейства");
ok(ASPECT_KEYS.every((k) => ASPECTS[k].glyph.includes("<svg") && ASPECTS[k].desc && FAMILIES[ASPECTS[k].family]), "глиф, описание, семейство");

const good = { rarity: "rare", aspects: [["light", "uncommon", 1], ["water", "rare", 0], ["memory", "common", 0]] };
ok(validateAspects(good).length === 0, "годная тройка: сияющий только главный, ранг ≤ картины + 1");

const plus = { rarity: "common", aspects: [["earth", "uncommon", 1], ["sky", "common", 0]] };
ok(validateAspects(plus).length === 0, "обычная картина может иметь необычный главный аспект");

const over = { rarity: "common", aspects: [["earth", "rare", 1], ["sky", "common", 0]] };
ok(validateAspects(over).some((e) => /больше чем на 1/.test(e)), "обычная не может иметь редкий аспект");

const legend = { rarity: "legendary", aspects: [["myth", "divine", 1], ["silence", "legendary", 0]] };
ok(validateAspects(legend).length === 0, "легендарная может иметь божественный главный аспект");

const twoShine = { rarity: "epic", aspects: [["fire", "iconic", 1], ["dream", "iconic", 0]] };
ok(validateAspects(twoShine).some((e) => /только главным/.test(e)) && validateAspects(twoShine).some((e) => /не больше одного/.test(e)), "сияющий — один и только главный");

const dup = { rarity: "epic", aspects: [["face", "epic", 1], ["face", "rare", 0]] };
ok(validateAspects(dup).some((e) => /повторяется/.test(e)), "без повторов");

const none = { rarity: "rare", aspects: [["time", "rare", 0], ["city", "common", 0]] };
ok(validateAspects(none).some((e) => /ровно один/.test(e)), "ровно один главный");

const few = { rarity: "rare", aspects: [["nature", "rare", 1]] };
ok(validateAspects(few).some((e) => /от 2 до 4/.test(e)), "минимум два аспекта");

const badKey = { rarity: "rare", aspects: [["nope", "rare", 1], ["light", "common", 0]] };
ok(validateAspects(badKey).some((e) => /неизвестный аспект/.test(e)), "неизвестный ключ");

const { MUSEUM } = await import("../assets/js/catalog/museum.js");
const { CURATION } = await import("../assets/js/catalog/curation.js");
let bad = 0;
for (const x of MUSEUM) {
  const e = validateAspects({ rarity: CURATION[x.id].r, aspects: CURATION[x.id].as });
  if (e.length) { bad++; if (bad <= 3) console.log(x.id + ": " + e.join("; ")); }
}
ok(bad === 0 && MUSEUM.every((x) => CURATION[x.id] && CURATION[x.id].as.length >= 2), "каталог: validateAspects без ошибок");

console.log((fail ? "FAILED" : "OK") + ": " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
