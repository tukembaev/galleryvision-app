// Канонические картины — из манифеста Met через museum-cards.js (без дублирования записей).
import { MUSEUM_CATALOG_PAINTINGS as PAINTINGS } from "./museum-cards.js";
export { PAINTINGS };
export const SRC = Object.fromEntries(PAINTINGS.map((p) => [p.id, p.src]));
export const ALT = {};