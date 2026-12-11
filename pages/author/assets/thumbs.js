import { scene } from "../../../assets/js/core/scene-art.js";
import { genArt } from "../../../assets/js/core/gen.js";
import { imageUrl } from "../../../assets/js/catalog/index.js";
const cache = {};
export function thumb(w) {
  if (cache[w.id]) return cache[w.id];
  const [k, v] = w.th.split(":"); const sk = w.was || w.id; // сид — прежний id
  // сначала настоящее изображение assets/img/<id>.webp (catalog/images.js), иначе рисуем как раньше
  const real = imageUrl(w.id);
  return (cache[w.id] = real ? real : k === "s" ? scene(v, sk, "", 320, 220) : genArt("gen:" + v + ":" + sk));
}
