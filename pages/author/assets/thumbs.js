import { imageUrl } from "../../../assets/js/catalog/index.js";
import { placeholder } from "../../../assets/js/placeholder.js";
const cache = {};
// Миниатюра работы — настоящее изображение Метрополитен-музея; если ссылки нет — нейтральная заглушка с названием.
export function thumb(w) {
  if (!w) return placeholder("", 320, 220);
  if (cache[w.id]) return cache[w.id];
  return (cache[w.id] = imageUrl(w.id) || placeholder(w.t, 320, 220));
}
// Картинка по id работы каталога (для блоков «тогда и сейчас» и связанных художников)
export function picOf(id, title = "") { return (id && imageUrl(id)) || placeholder(title, 520, 260); }
