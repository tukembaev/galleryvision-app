// Изображения пути: только настоящие работы Метрополитен-музея (p.src — ссылка на images.metmuseum.org).
// Если изображения нет или оно не загрузилось — нейтральная заглушка с названием (placeholder), без процедурных картин.
import { aspectOf } from "./art.js";
import { placeholder } from "../../../assets/js/placeholder.js";
import { metImg, IMG_W } from "../../../assets/js/catalog/museum-lib.js";
export function picUrl(p, side = 360) {
  if (p && p.src) return metImg(p.src, side >= 560 ? IMG_W.card : IMG_W.thumb);
  return placeholder(p ? p.t : "", 360, 450);
}
export { aspectOf };
