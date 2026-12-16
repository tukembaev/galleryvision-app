// Аспекты картин: 16 ключей в 4 семействах. Чистые функции, без DOM.
// Аспект картины — [ключ, редкость аспекта, главный 1|0]. Редкость аспекта — те же 8 ключей, что у картин.
import { RARITIES, LEGACY_RARITY, normalizeRarity, rankIndex } from "./economy.js";

const svg = (inner) => '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";

export const FAMILIES = {
  elements: { id: "elements", label: "Стихии", color: "#9c6b4a", css: "var(--asp-elements)" },
  world: { id: "world", label: "Мир", color: "#5f7d6a", css: "var(--asp-world)" },
  human: { id: "human", label: "Человек", color: "#8d6b78", css: "var(--asp-human)" },
  spirit: { id: "spirit", label: "Дух", color: "#6d6a86", css: "var(--asp-spirit)" },
};

export const ASPECTS = {
  light: { k: "light", label: "Свет", family: "elements", desc: "Сияние, день и ясный источник света.", glyph: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/>') },
  shadow: { k: "shadow", label: "Тень", family: "elements", desc: "Тьма, контраст и то, что скрыто.", glyph: svg('<path d="M14.5 4.5a7 7 0 1 0 5 11.8A7.2 7.2 0 0 1 14.5 4.5z"/>') },
  fire: { k: "fire", label: "Огонь", family: "elements", desc: "Пламя, жар и вспышка.", glyph: svg('<path d="M12 3.5c.4 2.6-1.2 3.8-1.2 6 0 1.5.8 2.4 1.2 2.4s1.2-.9 1.2-2.4c1.6.6 3.3 2.2 3.3 4.7A4.5 4.5 0 0 1 12 19a4.5 4.5 0 0 1-4.5-4.8c0-2.2 1.6-3.6 2.4-5.2C10.6 7.2 11.2 5.4 12 3.5z"/>') },
  water: { k: "water", label: "Вода", family: "elements", desc: "Волна, река, дождь и гладь.", glyph: svg('<path d="M3 8c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M3 13c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M3 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2"/>') },
  sky: { k: "sky", label: "Небо", family: "world", desc: "Небосвод, облака и простор над землёй.", glyph: svg('<path d="M7 16h10a3.2 3.2 0 0 0 .4-6.4 4.5 4.5 0 0 0-8.6-1.2A3 3 0 0 0 7 16z"/>') },
  earth: { k: "earth", label: "Земля", family: "world", desc: "Почва, камень, горы и опора.", glyph: svg('<path d="m3 17 5.2-7 3.3 4.2L15 10l6 7"/><path d="M3 19.5h18"/>') },
  nature: { k: "nature", label: "Природа", family: "world", desc: "Рост, листва, сад и живое.", glyph: svg('<path d="M12 20V10"/><path d="M12 14c-4 0-6-2.2-6-5.2C9 8 12 10 12 10s3-2 6-.2C18 11.8 16 14 12 14z"/><path d="M12 10c-1-3.2.2-5.5 2.5-6.5-1 3 .2 5 0 6.5"/>') },
  city: { k: "city", label: "Город", family: "world", desc: "Улицы, стены и огни города.", glyph: svg('<path d="M4 20V9.5L8 7v13M8 20V4h5v16M13 20v-8h7v8"/><path d="M10 8h1M10 11h1M15.5 14.5h1M17.5 14.5h1M15.5 17h1M17.5 17h1"/>') },
  face: { k: "face", label: "Лик", family: "human", desc: "Лицо, взгляд и присутствие человека.", glyph: svg('<circle cx="12" cy="12" r="7.5"/><path d="M9 10.5h.01M15 10.5h.01M9 14.5c.8 1.1 1.8 1.6 3 1.6s2.2-.5 3-1.6"/>') },
  motion: { k: "motion", label: "Движение", family: "human", desc: "Жест, шаг, танец и скорость.", glyph: svg('<path d="M4 8h8M8 8l3-3M8 8l3 3M20 16H12M16 16l-3-3M16 16l-3 3"/>') },
  time: { k: "time", label: "Время", family: "human", desc: "Час, эпоха и след прожитого.", glyph: svg('<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.2l2.6 1.6"/>') },
  memory: { k: "memory", label: "Память", family: "human", desc: "Воспоминание, хранение и возврат.", glyph: svg('<path d="M7 4.5h8.5a2 2 0 0 1 2 2V20l-4.2-2.4L9.2 20l-4.2-2.4V6.5a2 2 0 0 1 2-2z"/>') },
  myth: { k: "myth", label: "Миф", family: "spirit", desc: "Боги, герои и сказание.", glyph: svg('<path d="m12 3.5 1.7 4.2 4.5.4-3.4 2.9 1 4.4L12 13.2 8.2 15.4l1-4.4L5.8 8.1l4.5-.4z"/>') },
  dream: { k: "dream", label: "Сон", family: "spirit", desc: "Сновидение, дымка и иное.", glyph: svg('<path d="M16.5 4.8A6.8 6.8 0 1 0 18 14.2 5.2 5.2 0 0 1 16.5 4.8z"/>') },
  sacred: { k: "sacred", label: "Священное", family: "spirit", desc: "Святыня, обет и неприкосновенное.", glyph: svg('<path d="M6 20V10a6 6 0 0 1 12 0v10"/><path d="M6 20h12M12 10v10"/>') },
  silence: { k: "silence", label: "Тишина", family: "spirit", desc: "Пауза, покой и безмолвие.", glyph: svg('<circle cx="12" cy="12" r="7.5"/><path d="M8.5 12h7"/>') },
};

export const ASPECT_KEYS = Object.keys(ASPECTS);
export const aspectOf = (k) => ASPECTS[k] || null;

function listOf(painting) {
  if (!painting) return [];
  const as = painting.aspects || painting.as;
  return Array.isArray(as) ? as : [];
}

/** Ошибки курации аспектов. Пустой массив — запись годится. */
export function validateAspects(painting) {
  const errs = [];
  const as = listOf(painting);
  const pRank = rankIndex(painting && (painting.rarity || painting.r));
  if (as.length < 2 || as.length > 4) errs.push("нужно от 2 до 4 аспектов");
  const keys = [];
  let mains = 0;
  let shining = 0;
  for (const row of as) {
    if (!Array.isArray(row) || row.length < 3) { errs.push("аспект задаётся как [ключ, редкость, главный]"); continue; }
    const [k, raw, main] = row;
    if (!ASPECTS[k]) errs.push("неизвестный аспект: " + k);
    else if (keys.includes(k)) errs.push("аспект повторяется: " + k);
    else keys.push(k);
    const rarityOk = typeof raw === "string" && (RARITIES.includes(raw) || Object.prototype.hasOwnProperty.call(LEGACY_RARITY, raw));
    if (!rarityOk) errs.push("неизвестная редкость аспекта");
    const isMain = main === 1 || main === true;
    if (isMain) mains++;
    if (rarityOk) {
      const aRank = rankIndex(normalizeRarity(raw));
      if (aRank > pRank + 1) errs.push("аспект «" + (ASPECTS[k] ? ASPECTS[k].label : k) + "» выше ранга картины больше чем на 1");
      if (aRank > pRank) {
        shining++;
        if (!isMain) errs.push("сияющий аспект может быть только главным");
      }
    }
  }
  if (mains !== 1) errs.push("нужен ровно один главный аспект");
  if (shining > 1) errs.push("сияющий аспект — не больше одного");
  return errs;
}
