// Карточки профиля Heart Gallery: все настоящие работы Метрополитен-музея (те же карточки, что в Store).
// Сами карточки — в едином каталоге: assets/js/catalog/sources/profile.js. Изображения — ссылки на images.metmuseum.org (Open Access, CC0).
import PROFILE from "../catalog/sources/profile.js";
import { metImg, IMG_W, museumPainting } from "../catalog/museum-lib.js";
import { normalizeRarity } from "./economy.js";
const CARDS = PROFILE.map((c) => {
  const p = museumPainting(c.id);
  const rarity = p ? p.rarity : normalizeRarity(c.rarity);
  const aspects = p && p.aspects ? p.aspects : [];
  return { ...c, rarity, aspects, img: c.img ? metImg(c.img, IMG_W.card) : c.img };
});
import { BY_ID } from "../catalog/index.js";
import { MUSEUM } from "../catalog/museum.js";
import { monogram } from "./gen.js";
// оборот карточки: монограмма художника (портретов художников в проекте больше нет)
// В браузере — прежняя canvas-монограмма; в Node (тесты без DOM) — та же монограмма в SVG.
const monoSvg = (spec, name, color = "#5a3d26") => {
  const ini = String(name || "").replace(/^ок\. /, "").split(" ").filter((w) => /^[А-ЯЁA-Z]/.test(w)).map((w) => w[0]).slice(0, 2).join("");
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" viewBox="0 0 600 760"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e9d8"/><stop offset="1" stop-color="#e4d5bc"/></linearGradient></defs><rect width="600" height="760" fill="url(#b)"/><rect x="40" y="40" width="520" height="680" fill="none" stroke="' + color + '" stroke-width="3"/><rect x="54" y="54" width="492" height="652" fill="none" stroke="' + color + '"/><text x="300" y="360" text-anchor="middle" dominant-baseline="middle" font-family="Instrument Serif, Georgia, serif" font-style="italic" font-size="300" fill="' + color + '">' + esc(ini) + '</text><text x="300" y="600" text-anchor="middle" dominant-baseline="middle" font-family="Montserrat, sans-serif" font-weight="700" font-size="22" fill="' + color + '">' + esc(String(name || "").toUpperCase()) + "</text></svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};
const mono = monoSvg; // SVG-монограмма: без canvas, дёшево для 1408 карточек
for (const c of CARDS) if (typeof c.portrait === "string" && c.portrait.startsWith("gen:")) c.portrait = mono(c.portrait, c.artist);
export { CARDS };

const MV = { medieval: "Средневековое искусство", renaissance: "Ренессанс", baroque: "Барокко", rococo: "Рококо", classicism: "Классицизм", romanticism: "Романтизм",
  realism: "Реализм", impressionism: "Импрессионизм", postimpressionism: "Постимпрессионизм", symbolism: "Символизм", modern: "Модерн", expressionism: "Экспрессионизм",
  futurism: "Футуризм", ukiyoe: "Укиё-э", japonism: "Японизм" };
const G = { portrait: "Портреты", landscape: "Пейзажи", stilllife: "Натюрморты", religious: "Религиозные", marine: "Морские", animals: "Анимализм",
  city: "Городские", myth: "Мифология", history: "Исторические", winter: "Зимние", night: "Ночные", cheerful: "Весёлые", depressive: "Депрессивные" };
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const MUS = new Map(MUSEUM.map((x) => [x.id, x]));

// Профильные поля карточек: стиль, жанры, лайки и копии других коллекционеров (мок-счётчики, детерминированные по id)
export const META = Object.fromEntries(CARDS.map((c) => {
  const p = BY_ID.get(c.id), x = MUS.get(c.id), h = hash(c.id);
  const genres = ((x && x.g) || []).map((g) => G[g]).filter(Boolean);
  return [c.id, { style: (p && MV[p.movement]) || "", genres: genres.length ? genres : ["Пейзажи"], likes: 400 + (h % 2500) + (x && x.hl ? 300 : 0), copies: 50 + ((h >>> 8) % 1200) }];
}));
