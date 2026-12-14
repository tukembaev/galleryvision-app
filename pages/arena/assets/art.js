// Арена: изображения картин — только настоящие работы Метрополитен-музея (p.img — ссылка на images.metmuseum.org).
// Если изображения нет — нейтральная заглушка с названием. Процедурных «нарисованных» картин больше нет.
import { monogram } from "../../../assets/js/core/gen.js";
import { imageUrl } from "../../../assets/js/catalog/index.js";
import { metImg, IMG_W } from "../../../assets/js/catalog/museum-lib.js";
import { placeholder } from "../../../assets/js/placeholder.js";
// paint(p) — адрес картинки для картины из data.js
export function paint(p) {
  if (!p) return placeholder("", 520, 650);
  if (p.img && !p.img.startsWith("gen:")) return metImg(p.img, IMG_W.thumb);
  return imageUrl(p.met || p.id) || placeholder(p.title || "", 520, 650);
}
export function avatarImg(name, color) { return monogram("ava:" + name, name, color); }
