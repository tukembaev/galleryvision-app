// Музейные картины из манифеста museum.js (сгенерирован tools/fetch-museum.mjs): только метаданные и ссылки на images.metmuseum.org.
// Модуль один раз превращает записи манифеста в картины формата «Галереи мира» и отдаёт ссылки на изображения.
// Никаких запросов к API во время работы: картинки грузятся браузером напрямую с сервера музея, в проекте файлов изображений нет.
import { MUSEUM, MUSEUM_BASE, MUSEUM_MATCH } from "./museum.js";
export { MUSEUM_COUNTS } from "./museum.js";
import { MOVEMENT } from "./movements.js";
import { CURATION } from "./curation.js";
import { normalizeRarity } from "../core/economy.js";
import { isDev } from "../core/dev.js";

// Направления каталога, которых нет среди 16 стилей «Галереи мира»/Explore, показываются в ближайшем стиле
export const STYLE_OF = { medieval: "renaissance", japonism: "ukiyoe", fauvism: "expressionism", futurism: "expressionism" };
const GENRE_NAME = { portrait: "портрет", landscape: "пейзаж", stilllife: "натюрморт", religious: "религиозный сюжет", marine: "морской сюжет", animals: "животные",
  city: "городской вид", myth: "мифология", history: "исторический сюжет", winter: "зима", night: "ночь", cheerful: "праздник", depressive: "меланхолия" };
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

export const isMuseumId = (id) => typeof id === "string" && id.startsWith("met-");
export const museumImageUrl = (u) => MUSEUM_BASE + u + (/\.jpe?g$/i.test(u) ? "" : ".jpg");

/* Изображения Met через публичный прокси wsrv.nl: CDN Met часто не отдаёт Access-Control-Allow-Origin,
   поэтому загрузка с crossOrigin="anonymous" (cards.js, scene-art.js) ненадёжна. wsrv отдаёт ACAO *, webp и меняет размер на лету. */
export const WSRV = "https://wsrv.nl/?url=";
export const IMG_W = { tile: 200, thumb: 360, hover: 400, card: 600, large: 960 };
const isMet = (s) => typeof s === "string" && (s.startsWith(MUSEUM_BASE) || s.startsWith(WSRV));
/** Исходный адрес на images.metmuseum.org для пути манифеста, полного URL Met или URL wsrv; иначе null */
export function metRawUrl(pathOrUrl) {
  if (typeof pathOrUrl !== "string" || !pathOrUrl) return null;
  let s = pathOrUrl;
  if (s.startsWith(WSRV)) { try { s = "https://" + decodeURIComponent(new URL(s).searchParams.get("url") || "").replace(/^https?:\/\//, ""); } catch (e) { return null; } }
  if (s.startsWith(MUSEUM_BASE)) return s;
  if (/^https?:|^data:|^blob:/.test(s)) return null;
  return museumImageUrl(s);
}
/** metImg(путь или URL Met, ширина) -> URL wsrv (webp, q=80, &we — без увеличения маленьких картинок). Не-Met адрес возвращается как есть. */
export function metImg(pathOrUrl, w = IMG_W.thumb) {
  const raw = metRawUrl(pathOrUrl);
  if (!raw) return pathOrUrl || null;
  return WSRV + raw.replace(/^https:\/\//, "") + "&w=" + Math.round(w) + "&output=webp&q=80&we";
}
export const isWsrv = (s) => typeof s === "string" && s.startsWith(WSRV);
// Запасной вариант для <img>: если wsrv не ответил, один раз пробуем исходный адрес Met без crossorigin.
if (typeof document !== "undefined") document.addEventListener("error", (e) => {
  const im = e.target;
  if (!im || im.tagName !== "IMG") return;
  const src = im.getAttribute("src") || "";
  if (!isWsrv(src) || im.dataset.metRetry) return;
  const raw = metRawUrl(src); if (!raw) return;
  im.dataset.metRetry = "1";
  e.stopImmediatePropagation();
  im.removeAttribute("crossorigin");
  im.src = raw;
}, true);

const MATCH = new Map(Object.entries(MUSEUM_MATCH || {})); // старый id каталога -> id записи Met той же работы
/** Старый id прежнего каталога -> ссылка на изображение Met той же работы (если работа есть в Met) */
export const matchedId = (cid) => MATCH.get(cid) || null;
export const matchedImageUrl = (cid) => { const m = MATCH.get(cid); const p = m ? MUSEUM.find((x) => x.id === m) : null; return p ? museumImageUrl(p.u) : null; };

// Редкость и аспекты — из curation.js. Нет записи: прежнее значение через normalizeRarity и пустые аспекты.
function curatedOf(x) {
  const c = CURATION[x.id];
  if (c && c.r) return { rarity: normalizeRarity(c.r), aspects: Array.isArray(c.as) ? c.as : [] };
  if (isDev()) console.warn("curation: нет записи для " + x.id);
  return { rarity: normalizeRarity(x.rarity), aspects: [] };
}

function toPainting(x) {
  const seed = hash(x.id);
  const style = STYLE_OF[x.m] || x.m;
  const mvName = (MOVEMENT[x.m] && MOVEMENT[x.m].name) || x.m;
  const g0 = GENRE_NAME[x.g[0]] || "";
  // size в формате «высота × ширина», чтобы aspectOf() дал настоящие пропорции изображения
  const size = "100 × " + (100 * (x.ar || 0.8)).toFixed(1).replace(".", ",");
  return {
    id: x.id, hid: seed.toString(16).padStart(8, "0").slice(0, 8) + "0004", title: x.t, artist: x.ak || "met-a-" + (hash(x.a) % 100000), artistName: x.a, life: "",
    year: x.y || (x.y0 ? String(x.y0) : ""), technique: x.p ? "Цветная ксилография" : "", size, museum: "Метрополитен-музей, Нью-Йорк", city: "Нью-Йорк",
    style, movement: x.m, genres: x.g.length ? x.g : ["landscape"],
    desc: x.a + (x.y ? ", " + x.y : "") + ". " + mvName + (g0 ? " · " + g0 : "") + ". Из открытой коллекции Метрополитен-музея (Open Access, CC0). Название — на языке оригинала.",
    seed, likes: 40 + (seed % 900) + (x.hl ? 600 : 0), added: "2026-12-14", forks: seed % 40,
    museumWork: true, img: museumImageUrl(x.u), ar: x.ar || 0.8, ...curatedOf(x),
  };
}

export const MUSEUM_PAINTINGS = MUSEUM.map(toPainting);
export const MUSEUM_BY_ID = new Map(MUSEUM_PAINTINGS.map((p) => [p.id, p]));
export const museumPainting = (id) => MUSEUM_BY_ID.get(id) || null;
/** Музейные работы художника каталога (по id художника) */
export const museumByArtist = (ak) => MUSEUM_PAINTINGS.filter((p) => ak && p.artist === ak);
