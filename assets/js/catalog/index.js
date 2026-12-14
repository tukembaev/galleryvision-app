// Единый каталог Heart Gallery: картины, художники, направления, старые id и изображения.
// getPainting(id[, source]) — картина по каноническому или старому id; resolveId(oldId[, source]) — канонический id;
// byArtist(artistId), byMovement(key) — списки; imageUrl(id) — путь к настоящему изображению или null (тогда страница рисует как раньше).
// Разрешение старых id учитывает источник: city / medusa / breakfast в разных папках — разные картины (см. aliases.js).
import { PAINTINGS, SRC, ALT } from "./paintings.js";
import { ARTISTS, ARTIST } from "./artists.js";
import { MOVEMENTS, MOVEMENT, MOVEMENT_ALIASES, movementKey } from "./movements.js";
import { ALIASES, SOURCES } from "./aliases.js";
import { IMAGES, PORTRAITS } from "./images.js";
import { isMuseumId, matchedId, museumPainting, MUSEUM_PAINTINGS, metImg, metRawUrl, IMG_W } from "./museum-lib.js";

export { PAINTINGS, SRC, ALT, ARTISTS, ARTIST, MOVEMENTS, MOVEMENT, MOVEMENT_ALIASES, movementKey, ALIASES, SOURCES, IMAGES, PORTRAITS };
export const BY_ID = new Map(PAINTINGS.map((p) => [p.id, p]));

// Глобальные синонимы: старый id, который во всех источниках означает одну картину. Неоднозначные — в AMBIGUOUS.
const GLOBAL = new Map(), AMB = new Map();
for (const src of SOURCES) for (const [old, cid] of Object.entries(ALIASES[src] || {})) {
  if (AMB.has(old)) { AMB.get(old).add(cid); continue; }
  if (GLOBAL.has(old) && GLOBAL.get(old) !== cid) { AMB.set(old, new Set([GLOBAL.get(old), cid])); GLOBAL.delete(old); continue; }
  GLOBAL.set(old, cid);
}
export const AMBIGUOUS = Object.fromEntries([...AMB].map(([k, v]) => [k, [...v]]));

// resolveId(oldId, source?): с источником — строго по его таблице (затем канонический id как есть);
// без источника — канонический id как есть, иначе глобальный синоним; неоднозначный id без источника -> null.
export function resolveId(id, source) {
  if (id == null) return null; id = String(id);
  if (source) { const t = ALIASES[source]; if (t && t[id]) return t[id]; return BY_ID.has(id) ? id : null; }
  if (BY_ID.has(id)) return id;
  return GLOBAL.get(id) || null;
}
export function getPainting(id, source) { const c = resolveId(id, source); return c ? BY_ID.get(c) || null : null; }
// id картины в конкретном источнике (обратное отображение), например oldIdIn("starry-night", "store") === "starry"
export function oldIdIn(cid, source) { const p = BY_ID.get(cid); return p && p.src[source] || null; }
export const byArtist = (artistId) => PAINTINGS.filter((p) => p.artist === artistId);
export const byMovement = (key) => { const k = movementKey(key); return PAINTINGS.filter((p) => p.movement === k); };
export const hasImage = (id) => IMAGES.has(id);
// Пути — от страницы pages/<name>/index.html (все страницы на одной глубине)
// Музейные картины (id met-…) и существующие картины, совпавшие с объектами Met, — внешняя ссылка на images.metmuseum.org (файлов в проекте нет)
// id, чьё внешнее изображение не загрузилось: дальше страница показывает нейтральную заглушку
export const IMG_FAILED = new Set();
// Только настоящие музейные изображения: ссылка на images.metmuseum.org или null (тогда страница показывает нейтральную заглушку, а не процедурную картинку).
// Старый id прежнего каталога переводится в запись Met той же работы, если она есть.
// imageUrl(id, ширина = 360) — ссылка через прокси wsrv.nl (webp нужной ширины) или null (тогда страница показывает нейтральную заглушку).
export const imageUrl = (id, w = IMG_W.thumb) => { if (id == null || IMG_FAILED.has(id)) return null; const m = isMuseumId(id) ? id : matchedId(id) || resolveId(id); const p = m ? museumPainting(m) : null; return p ? metImg(p.img, w) : null; };
export { metImg, metRawUrl, IMG_W };
export { MUSEUM_PAINTINGS, museumPainting, isMuseumId };
export const portraitUrl = (artistId) => (PORTRAITS.has(artistId) ? "../../assets/img/" + artistId + ".webp" : null);
