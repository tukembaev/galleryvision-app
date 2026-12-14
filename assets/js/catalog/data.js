// Heart Gallery World / Explore — данные каталога. Только настоящие работы Метрополитен-музея (манифест museum.js, Open Access, CC0).
// Прежние мок-картины и мок-художники удалены; PAINTINGS строится из музейных записей (museum-lib.js), изображения — ссылки на images.metmuseum.org.
import { MUSEUM_PAINTINGS } from "./museum-lib.js";
import { ARTISTS as CATALOG_ARTISTS } from "./artists.js";
export const ARTISTS = Object.fromEntries(CATALOG_ARTISTS.map((a) => [a.id, [a.name, a.life]]));
// 16 стилей World; показываются только те, где есть настоящие работы (пустые — кубизм как таковой, абстракционизм, сюрреализм, поп-арт — скрыты).
const ALL_STYLES = [
  ["renaissance","Ренессанс"],["baroque","Барокко"],["rococo","Рококо"],["classicism","Классицизм"],["romanticism","Романтизм"],["realism","Реализм"],
  ["impressionism","Импрессионизм"],["postimpressionism","Постимпрессионизм"],["symbolism","Символизм"],["modern","Модерн"],["expressionism","Экспрессионизм"],
  ["cubism","Кубизм"],["abstractionism","Абстракционизм"],["surrealism","Сюрреализм"],["popart","Поп-арт"],["ukiyoe","Укиё-э"],
];
const ALL_GENRES = [
  ["depressive","Депрессивные","Тревога, одиночество и тьма — картины, после которых хочется помолчать."],
  ["cheerful","Весёлые","Праздники, танцы, солнце и улыбки — всё, что поднимает настроение."],
  ["landscape","Пейзажи","Поля, горы, леса и небо — природа глазами художников."],
  ["portrait","Портреты","Лица, взгляды и характеры — от придворных до автопортретов."],
  ["stilllife","Натюрморты","Цветы, фрукты, посуда и черепа — тихая жизнь вещей."],
  ["marine","Морские","Волны, штормы, корабли и берега."],
  ["myth","Мифология","Боги, герои и сказочные сюжеты."],
  ["city","Городские","Улицы, кафе, мосты и огни больших городов."],
  ["religious","Религиозные","Библейские сюжеты, святые и алтари."],
  ["night","Ночные","Звёзды, луна, фонари и ночные улицы."],
  ["winter","Зимние","Снег, лёд и морозные дни."],
  ["animals","Анимализм","Лошади, собаки, тигры и птицы."],
  ["abstract","Абстракция","Цвет, линия и форма без сюжета."],
  ["history","Исторические","Сражения, революции и судьбоносные события."],
];
export const PAINTINGS = MUSEUM_PAINTINGS;
export const STYLES = ALL_STYLES.filter(([s]) => PAINTINGS.some((p) => p.style === s));
export const GENRES = ALL_GENRES.filter(([g]) => PAINTINGS.some((p) => p.genres.includes(g)));
