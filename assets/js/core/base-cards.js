// Карточки Heart Gallery (28 базовых, они же первые карточки Store). Сами карточки — в едином каталоге:
// assets/js/catalog/sources/profile.js (id канонические). Изображения — assets/img/<id>.webp (общественное достояние, Wikimedia Commons).
import CARDS from "../catalog/sources/profile.js";
export { CARDS };

// Профильные поля карточек: стиль, жанры, лайки и копии других коллекционеров (мок-счётчики)
export const META = {
  "pearl-earring": { style: "Барокко", genres: ["Портреты"], likes: 1284, copies: 342 },
  scream: { style: "Экспрессионизм", genres: ["Депрессивные"], likes: 1931, copies: 512 },
  "starry-night": { style: "Постимпрессионизм", genres: ["Ночные", "Пейзажи"], likes: 2410, copies: 801 },
  "mona-lisa": { style: "Ренессанс", genres: ["Портреты"], likes: 2875, copies: 640 },
  "great-wave": { style: "Укиё-э", genres: ["Морские"], likes: 2215, copies: 155 },
  "birth-venus": { style: "Ренессанс", genres: ["Мифология", "Морские"], likes: 1540, copies: 270 },
  "night-watch": { style: "Барокко", genres: ["Портреты", "Исторические"], likes: 1102, copies: 96 },
  milkmaid: { style: "Барокко", genres: ["Портреты"], likes: 864, copies: 410 },
  meninas: { style: "Барокко", genres: ["Портреты"], likes: 990, copies: 88 },
  "wanderer-fog": { style: "Романтизм", genres: ["Пейзажи"], likes: 1420, copies: 260 },
  liberty: { style: "Романтизм", genres: ["Исторические"], likes: 1175, copies: 140 },
  "ninth-wave": { style: "Романтизм", genres: ["Морские"], likes: 1688, copies: 233 },
  "impression-sunrise": { style: "Импрессионизм", genres: ["Морские", "Городские"], likes: 920, copies: 515 },
  "moulin-galette": { style: "Импрессионизм", genres: ["Весёлые", "Городские"], likes: 760, copies: 470 },
  sunflowers: { style: "Постимпрессионизм", genres: ["Натюрморты", "Весёлые"], likes: 1530, copies: 300 },
  "cafe-terrace": { style: "Постимпрессионизм", genres: ["Ночные", "Городские"], likes: 1366, copies: 488 },
  "grande-jatte": { style: "Постимпрессионизм", genres: ["Весёлые", "Пейзажи"], likes: 701, copies: 210 },
  "kiss-klimt": { style: "Модерн", genres: ["Портреты"], likes: 1990, copies: 120 },
  "hunters-snow": { style: "Ренессанс", genres: ["Зимние", "Пейзажи"], likes: 845, copies: 560 },
  haulers: { style: "Реализм", genres: ["Депрессивные"], likes: 1010, copies: 205 },
  "morning-pine": { style: "Реализм", genres: ["Пейзажи", "Анимализм"], likes: 1222, copies: 930 },
  "third-may": { style: "Романтизм", genres: ["Исторические", "Ночные"], likes: 655, copies: 98 },
  "raft-medusa": { style: "Романтизм", genres: ["Морские", "Депрессивные"], likes: 590, copies: 176 },
  "fighting-temeraire": { style: "Романтизм", genres: ["Морские"], likes: 480, copies: 402 },
  arnolfini: { style: "Ренессанс", genres: ["Портреты"], likes: 615, copies: 190 },
  "creation-adam": { style: "Ренессанс", genres: ["Религиозные"], likes: 1760, copies: 71 },
  "garden-delights": { style: "Ренессанс", genres: ["Религиозные"], likes: 1048, copies: 64 },
  "black-square": { style: "Абстракционизм", genres: ["Абстракция"], likes: 1333, copies: 1210 },
};
