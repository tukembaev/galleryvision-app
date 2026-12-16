// Стартовая курация: редкость = прежняя лестница из 5, переведённая через LEGACY_RARITY. Аспекты пустые.
// Запуск: node tools/build-curation-seed.mjs
import { writeFileSync } from "node:fs";
import { MUSEUM } from "../assets/js/catalog/museum.js";
import { LEGACY_RARITY } from "../assets/js/core/economy.js";

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// Индекс прежней лестницы (0…4) → новое значение. Порядок значений LEGACY_RARITY совпадает с прежним порядком ступеней.
const NEW = Object.values(LEGACY_RARITY);
function oldRarity(x) {
  const h = hash(x.id + ":rar") % 1000;
  const t = x.hl ? [560, 800, 930, 985] : [780, 930, 985, 998];
  const i = h < t[0] ? 0 : h < t[1] ? 1 : h < t[2] ? 2 : h < t[3] ? 3 : 4;
  return NEW[i];
}

const lines = MUSEUM.map((x) => '  "' + x.id + '": { r: "' + oldRarity(x) + '", as: [] }');
const body = "// Сгенерировано tools/build-curation-seed.mjs. Редкость — прежняя через LEGACY_RARITY, аспекты пустые. Следующий промпт заполнит аспекты и поправит редкости.\nexport const CURATION = {\n" + lines.join(",\n") + "\n};\n";
writeFileSync(new URL("../assets/js/catalog/curation.js", import.meta.url), body);
console.log("curation.js: " + MUSEUM.length + " записей");
