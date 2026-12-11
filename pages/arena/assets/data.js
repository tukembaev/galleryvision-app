import ARENA from "../../../assets/js/catalog/sources/arena.js";
import { userName } from "../../../assets/js/core/state.js";
const YOU = userName(); // имя пользователя — state.user
// Heart Gallery · Арена — мок-данные. Факты о картинах реальные (название, автор, год, музей); очки, рейтинги, друзья — вымышленные.
export const ME = { name: YOU, level: 14, rating: 1284, wins: 46, losses: 21, acc: 78, streak: 5, played: 67, best: "Башня: этаж 3 · 8/10", ratingHist: [1190, 1204, 1198, 1226, 1241, 1233, 1259, 1271, 1262, 1284] };
export const TITLES = [
  { n: "Новичок искусства", lvl: 1 }, { n: "Знаток живописи", lvl: 10 }, { n: "Искусствовед", lvl: 20 }, { n: "Хранитель музея", lvl: 35 }, { n: "Великий коллекционер", lvl: 50 },
];

/* ---------- Картины и художники ---------- */
export const ARTISTS = {
  "Кацусика Хокусай": { born: 1760, mov: "Укиё-э", color: "#2c5a8a" }, "Винсент Ван Гог": { born: 1853, mov: "Постимпрессионизм", color: "#2f5fa8" },
  "Ян Вермеер": { born: 1632, mov: "Барокко", color: "#8a6b2f" }, "Эдвард Мунк": { born: 1863, mov: "Экспрессионизм", color: "#d2452f" },
  "Леонардо да Винчи": { born: 1452, mov: "Возрождение", color: "#a0522d" }, "Клод Моне": { born: 1840, mov: "Импрессионизм", color: "#4f8fbf" },
  "Рембрандт ван Рейн": { born: 1606, mov: "Барокко", color: "#6b3f1d" }, "Густав Климт": { born: 1862, mov: "Символизм", color: "#b8912f" },
  "Сальвадор Дали": { born: 1904, mov: "Сюрреализм", color: "#c8893a" }, "Пабло Пикассо": { born: 1881, mov: "Кубизм", color: "#8c7b5a" },
  "Сандро Боттичелли": { born: 1445, mov: "Возрождение", color: "#b5543a" }, "Пьер Огюст Ренуар": { born: 1841, mov: "Импрессионизм", color: "#c9704f" },
  "Казимир Малевич": { born: 1879, mov: "Абстракционизм", color: "#333" }, "Энди Уорхол": { born: 1928, mov: "Поп-арт", color: "#e23b4a" },
  "Диего Веласкес": { born: 1599, mov: "Барокко", color: "#5b4a3a" }, "Микеланджело": { born: 1475, mov: "Возрождение", color: "#9c6b4a" },
  "Умберто Боччони": { born: 1882, mov: "Футуризм", color: "#c2412d" }, "Рафаэль Санти": { born: 1483, mov: "Возрождение", color: "#5f7fa0" },
  "Караваджо": { born: 1571, mov: "Барокко", color: "#3b2a22" }, "Артемизия Джентилески": { born: 1593, mov: "Барокко", color: "#7a2e3a" },
  "Ян ван Эйк": { born: 1390, mov: "Возрождение", color: "#4a6a4a" },
};
// art: ключ стиля иллюстрации-заглушки (assets/art.js); img: маленькое реальное изображение
// Картины вопросов — в едином каталоге (catalog/sources/arena.js, id канонические; was — прежний id, сид картинки).
export const P = ARENA;
export const BY = Object.fromEntries(P.map((p) => [p.id, p]));
export const MOVS = ["Возрождение", "Барокко", "Импрессионизм", "Постимпрессионизм", "Кубизм", "Сюрреализм", "Экспрессионизм", "Футуризм", "Абстракционизм", "Поп-арт", "Символизм", "Укиё-э"];
// Уровень знания картин у игрока (1–5)
export const KNOW = { "great-wave": 2, "starry-night": 3, "pearl-earring": 2, scream: 4, "mona-lisa": 5, "impression-sunrise": 3, "night-watch": 1, "kiss-klimt": 2, persistence: 3, "birth-venus": 2, sunflowers: 4, "moulin-galette": 1, "black-square": 3, "soup-cans": 2, "last-supper": 4, "creation-adam": 2, meninas: 1, "cafe-terrace": 3, demoiselles: 3, "school-athens": 2 };
export const LEVELS = [
  { n: 1, name: "Знакомство", desc: "Узнаёт изображение картины.", kinds: ["title"], open: "название" },
  { n: 2, name: "Автор и название", desc: "Знает художника и название.", kinds: ["author", "title"], open: "автор, название" },
  { n: 3, name: "История произведения", desc: "Знает год создания и интересные факты.", kinds: ["author", "title", "year"], open: "+ год создания" },
  { n: 4, name: "Контекст", desc: "Понимает направление и исторический контекст.", kinds: ["author", "title", "year", "movement", "museum", "portrait"], open: "+ направление, музей" },
  { n: 5, name: "Эксперт", desc: "Знает подробности, особенности и значение произведения.", kinds: ["author", "title", "year", "movement", "museum", "portrait", "workOf"], open: "все типы вопросов" },
];

/* ---------- Друзья ---------- */
export const FRIENDS = [
  { id: "anna", name: "Анна К.", handle: "anna_k", level: 22, wins: 81, rating: 1412, last: "сейчас в сети", online: true, open: true, color: "#a0522d", know: [62, 90, 51, 70] },
  { id: "timur", name: "Тимур Б.", handle: "timur_b", level: 17, wins: 55, rating: 1337, last: "сейчас в сети", online: true, open: true, color: "#2f5fa8", know: [78, 66, 58, 74] },
  { id: "aigerim", name: "Айгерим Н.", handle: "aigerim", level: 26, wins: 112, rating: 1521, last: "был 12 минут назад", online: false, open: false, color: "#7c5cd6", know: [91, 80, 77, 88] },
  { id: "marat", name: "Марат С.", handle: "marat_s", level: 11, wins: 24, rating: 1148, last: "был сегодня", online: false, open: true, color: "#2fa36b", know: [48, 55, 39, 60] },
  { id: "daniil", name: "Даниил Р.", handle: "dan_r", level: 19, wins: 63, rating: 1295, last: "сейчас в сети", online: true, open: false, color: "#c2412d", know: [70, 74, 62, 66] },
  { id: "leya", name: "Лея М.", handle: "leya_m", level: 14, wins: 38, rating: 1260, last: "был вчера", online: false, open: true, color: "#d38fa0", know: [83, 49, 71, 80] },
  { id: "oleg", name: "Олег В.", handle: "oleg_v", level: 8, wins: 12, rating: 1076, last: "был 3 дня назад", online: false, open: true, color: "#8c7b5a", know: [40, 35, 44, 52] },
];
export const FDIR = [
  { id: "sofia", name: "София Т.", handle: "sofia_t", level: 18, note: "Общие друзья: Анна К., Лея М." },
  { id: "ruslan", name: "Руслан А.", handle: "ruslan", level: 13, note: "Любит барокко · 3 общие картины" },
  { id: "diana", name: "Диана Ш.", handle: "diana_sh", level: 21, note: "Сильна в импрессионизме" },
  { id: "eldar", name: "Элдар К.", handle: "eldar_k", level: 9, note: "Новичок · рядом по рейтингу" },
];
export const CMP_AXES = ["Импрессионизм", "Кубизм", "Барокко", "Возрождение"];
export const CMP_ME = [85, 72, 45, 91];
export const FEED = [
  { who: "anna", kind: "path", text: "открыла учебный путь «Импрессионизм»", time: "12 минут назад" },
  { who: "aigerim", kind: "legend", text: "получила легендарную карточку «Большая волна в Канагаве»", time: "40 минут назад" },
  { who: "timur", kind: "trial", text: "прошёл сложное испытание «Тайны барокко»", time: "2 часа назад" },
  { who: "daniil", kind: "record", text: "побил свой рекорд в бесконечном испытании: 23 ответа", time: "вчера" },
  { who: "leya", kind: "online", text: "доступна для битвы", time: "сейчас" },
];

/* ---------- Главная ---------- */
export const EVENTS = [
  { id: "impr", title: "Неделя импрессионизма", desc: "Все вопросы — о Моне, Ренуаре и Дега. Очки недели удваиваются.", end: "ещё 3 дня", part: 1284, prog: 6, max: 10, reward: "Пак «Импрессионизм»", art: "impression-sunrise" },
  { id: "vg", title: "Испытание по картинам Ван Гога", desc: "12 вопросов о цвете, письмах и жизни в Арле.", end: "ещё 5 дней", part: 842, prog: 0, max: 12, reward: "Значок «Жёлтый дом»", art: "starry-night" },
  { id: "g20", title: "Угадай 20 великих произведений", desc: "Одна попытка в день, чем быстрее — тем больше очков.", end: "ещё 9 дней", part: 2310, prog: 11, max: 20, reward: "400 монет", art: "great-wave" },
  { id: "ren", title: "Турнир знатоков Возрождения", desc: "Сетка на 16 игроков, матчи по 10 вопросов.", end: "старт в субботу", part: 16, prog: 0, max: 4, reward: "Легендарная карточка", art: "renaissance" },
];
export const RECENT = [
  { kind: "win", title: "Победа над Анной К.", meta: "7 : 5 · +18 к рейтингу", time: "сегодня, 21:40" },
  { kind: "trial", title: "Испытание «Эпоха Возрождения» — этаж 3", meta: "8 из 10 · 40 монет, 1 осколок", time: "сегодня, 19:12" },
  { kind: "loss", title: "Поражение от Руслана А.", meta: "4 : 6 · −11 к рейтингу", time: "вчера, 23:05" },
  { kind: "record", title: "Новый рекорд: 60 секунд, авторы", meta: "14 верных · прошлый рекорд 11", time: "вчера, 18:30" },
  { kind: "win", title: "Победа в вызове коллекционера (Тимур Б.)", meta: "520 : 430 очков · +80 опыта", time: "2 дня назад" },
];
const LB_NAMES = ["Aigerim", "Dina_R", "kolya.art", "Anna K.", "marta_v", "Timur B.", "sasha_e", YOU, "Leya M.", "Dan_R", "olga.k", "Marat S."];
export function leaderboard(tab, mov) {
  const seed = { friends: 0, week: 3, month: 5, all: 8, mov: 2 }[tab] || 0; const rows = [];
  const base = tab === "friends" ? ["Aigerim", "Anna K.", "Timur B.", YOU, "Dan_R", "Leya M.", "Marat S.", "Oleg V."] : LB_NAMES.map((_, i) => LB_NAMES[(i + seed) % LB_NAMES.length]);
  const uniq = [...new Set(base)];
  const me = uniq.indexOf(YOU) < 0 ? uniq.splice(Math.min(6, uniq.length), 0, YOU) : 0;
  const top = { friends: 1521, week: 940, month: 2860, all: 18420, mov: 612 }[tab] || 1000;
  uniq.slice(0, 8).forEach((n, i) => rows.push({ n, v: Math.round(top * (1 - i * (tab === "friends" ? 0.045 : 0.07)) + ((n.length * 7 + seed * 3) % 11)), me: n === YOU, d: ((i * 5 + seed) % 7) - 3 }));
  if (tab === "mov") rows.forEach((r) => (r.v = Math.round(r.v * (0.9 + (mov.length % 5) * 0.03))));
  return rows;
}
export const RIDDLE = { art: "starry-night", day: "№ 346", qs: ["great-wave", "starry-night"], friends: [{ id: "anna", s: 3 }, { id: "timur", s: 2 }, { id: "aigerim", s: 3 }, { id: "marat", s: 1 }] };
export const HALLS = [
  { n: "Средние века и Ранний Ренессанс", mov: "до 1500", done: 5, of: 5, state: "done" }, { n: "Высокое Возрождение", mov: "1500–1550", done: 7, of: 8, state: "done" },
  { n: "Барокко и золотой век", mov: "XVII век", done: 4, of: 9, state: "cur" }, { n: "Импрессионизм", mov: "1860–1890", done: 0, of: 8, state: "lock" },
  { n: "Модернизм", mov: "1905–1940", done: 0, of: 10, state: "lock" }, { n: "Современность", mov: "после 1945", done: 0, of: 6, state: "lock" },
];
export const WEAK = [
  { what: "Даты в барокко", pct: 38, ids: ["night-watch", "meninas", "pearl-earring"] }, { what: "Музеи импрессионизма", pct: 46, ids: ["moulin-galette", "impression-sunrise"] },
  { what: "Кто автор: Возрождение", pct: 52, ids: ["birth-venus", "creation-adam", "school-athens"] }, { what: "Постимпрессионизм", pct: 64, ids: ["cafe-terrace", "starry-night"] },
];

/* ---------- Битвы ---------- */
export const BHIST = [
  { opp: "Анна К.", mode: "Вызов", me: 7, op: 5, d: 18, t: "сегодня" }, { opp: "Руслан А.", mode: "Рейтинг", me: 4, op: 6, d: -11, t: "вчера" },
  { opp: "Тимур Б.", mode: "Вызов", me: 520, op: 430, d: 0, t: "2 дня назад", pts: true }, { opp: "kolya.art", mode: "Рейтинг", me: 8, op: 6, d: 14, t: "3 дня назад" }, { opp: "Dina_R", mode: "Рейтинг", me: 6, op: 6, d: 1, t: "4 дня назад" },
];
export const TASKS = [["author", "Автор"], ["title", "Название"], ["year", "Год"], ["movement", "Направление"], ["museum", "Музей"]];
export const FRIEND_SET = [["scream", "year"], ["mona-lisa", "author"], ["sunflowers", "museum"], ["kiss-klimt", "movement"], ["persistence", "title"]];
export const HINTS = [{ l: 1, name: "Уровень 1", how: "Напишите ответ сами", pts: 100 }, { l: 2, name: "Уровень 2", how: "6 вариантов", pts: 60 }, { l: 3, name: "Уровень 3", how: "3 варианта", pts: 30 }];

/* ---------- Испытания ---------- */
export const DAILY = [
  { id: "d1", title: "Угадай 10 картин", desc: "Узнайте картины по изображению", n: 10, kinds: ["title"], rw: { coins: 30, shards: 1, xp: 40 }, done: true },
  { id: "d2", title: "Определи авторов", desc: "5 произведений — 5 художников", n: 5, kinds: ["author"], rw: { coins: 25, shards: 0, xp: 30 }, done: true },
  { id: "d3", title: "Найди 3 картины Возрождения", desc: "Выберите из шести работ", n: 3, kinds: ["movement"], rw: { coins: 30, shards: 1, xp: 35 }, done: false },
  { id: "d4", title: "Художники по году рождения", desc: "Расставьте пятерых по порядку", n: 5, kinds: ["order"], rw: { coins: 20, shards: 0, xp: 30 }, done: false },
  { id: "d5", title: "Тест на импрессионизм", desc: "8 вопросов о свете и воздухе", n: 8, kinds: ["author", "year", "museum"], rw: { coins: 40, shards: 2, xp: 50 }, done: false },
];
export const PAID = [
  { id: "baroque", title: "Тайны барокко", diff: "Сложное", dn: 3, q: 15, stages: [{ n: 5, rw: "30 монет" }, { n: 5, rw: "50 монет, 2 осколка" }, { n: 5, rw: "150 монет + пак «Шедевры»" }], lives: 3, cost: 20, energy: 2, reward: "150 монет", extra: "Пак «Шедевры»", pool: ["pearl-earring", "night-watch", "meninas", "calling-matthew", "prodigal-son", "judith"] },
  { id: "impr", title: "Свет и воздух", diff: "Среднее", dn: 2, q: 10, stages: [{ n: 5, rw: "20 монет" }, { n: 5, rw: "90 монет" }], lives: 3, cost: 10, energy: 1, reward: "90 монет", extra: "Значок «Пленэр»", pool: ["impression-sunrise", "moulin-galette", "sunflowers", "cafe-terrace", "starry-night"] },
  { id: "ren", title: "Легенды Возрождения", diff: "Сложное", dn: 3, q: 15, stages: [{ n: 5, rw: "40 монет" }, { n: 5, rw: "60 монет, 3 осколка" }, { n: 5, rw: "200 монет + пак «Музейная коллекция»" }], lives: 2, cost: 25, energy: 2, reward: "200 монет", extra: "Пак «Музейная коллекция»", pool: ["mona-lisa", "birth-venus", "creation-adam", "last-supper", "school-athens", "arnolfini"] },
];
export const TOWERS = {
  works: { name: "Знаменитых произведений", reward: "Редкая карточка + коллекционный значок «Хранитель башни»", floors: [["Знакомство с искусством", 5, "done"], ["Великие художники", 7, "done"], ["Эпоха Возрождения", 10, "cur"], ["Тайны барокко", 12, "lock"], ["Испытание мастера", 15, "lock"]] },
  artists: { name: "Художников", reward: "Пак «Художники» + значок", floors: [["Голландский золотой век", 6, "done"], ["Импрессионисты", 8, "cur"], ["Мастера Ренессанса", 10, "lock"], ["Авангард XX века", 12, "lock"], ["Испытание мастера", 15, "lock"]] },
  movs: { name: "Направлений", reward: "Пак по выбору + значок", floors: [["Что такое стиль", 5, "done"], ["От Возрождения к барокко", 8, "done"], ["Рождение модернизма", 10, "cur"], ["Кубизм и футуризм", 12, "lock"], ["Испытание мастера", 15, "lock"]] },
  epochs: { name: "Эпох", reward: "Легендарная карточка эпохи", floors: [["Средние века", 5, "cur"], ["Ренессанс", 8, "lock"], ["XVII–XVIII века", 10, "lock"], ["XIX век", 12, "lock"], ["XX век", 15, "lock"]] },
  museums: { name: "Музейных шедевров", reward: "Редкая карточка + значок «Хранитель»", floors: [["Лувр", 6, "done"], ["Прадо", 8, "done"], ["Уффици", 10, "done"], ["Рейксмюсеум", 12, "cur"], ["Эрмитаж", 15, "lock"]] },
};
export const TIMED = [
  { id: "t60", title: "Угадай авторов", sec: 60, desc: "Максимум правильных ответов за минуту", rec: 11, fr: "Айгерим — 16", kind: "author" },
  { id: "t90", title: "Найди направление", sec: 90, desc: "Определяйте стиль картин", rec: 9, fr: "Анна К. — 12", kind: "movement" },
  { id: "t120", title: "Сопоставь художников", sec: 120, desc: "Соедините художников и произведения", rec: 6, fr: "Тимур Б. — 7", kind: "match" },
];
export const SPECIAL = [
  { id: "week", title: "Испытание недели", desc: "10 вопросов о портретах XVII века", tag: "7 дней", rw: "Пак «Портреты великих»", cost: 0 },
  { id: "legend", title: "Легендарная картина", desc: "Всё о «Большой волне в Канагаве»", tag: "Эксклюзив", rw: "Эксклюзивная рамка карточки", cost: 15 },
  { id: "m50", title: "Марафон 50 вопросов", desc: "Длинная серия по всем эпохам", tag: "Выносливость", rw: "300 монет + значок", cost: 30 },
  { id: "artist", title: "Испытание художника", desc: "Сегодня: Клод Моне", tag: "Художник", rw: "2 осколка + 60 опыта", cost: 0 },
  { id: "quest", title: "Музейный квест", desc: "Пройдите зал за залом", tag: "Квест", rw: "Редкая карточка", cost: 10 },
];
export const ENDLESS_REC = { me: 17, list: [["Айгерим", 31], ["Даниил Р.", 23], ["Анна К.", 19], [YOU, 17]] };

/* ---------- Тренировка ---------- */
export const MATCH_MODES = [
  { id: "pa", n: "Картина ↔ автор" }, { id: "pt", n: "Картина ↔ название" }, { id: "ay", n: "Автор ↔ год рождения" },
  { id: "am", n: "Автор ↔ направление" }, { id: "py", n: "Картина ↔ год" }, { id: "aw", n: "Художник ↔ произведение" },
];
// Продажи: публичные аукционные результаты (цена с учётом комиссии)
export const PRICES = [
  { art: "portrait", id: "salvator", title: "Спаситель мира", artist: "Леонардо да Винчи", what: "Историческая цена продажи на аукционе", where: "Christie's, Нью-Йорк, ноябрь 2017", ans: 450.3, opts: [120.5, 215.0, 450.3, 790.0] },
  { art: "portrait", id: "gachet", title: "Портрет доктора Гаше", artist: "Винсент Ван Гог", what: "Историческая цена продажи на аукционе", where: "Christie's, Нью-Йорк, май 1990", ans: 82.5, opts: [18.0, 82.5, 135.0, 210.0] },
  { art: "scream", id: "pscream", title: "Крик (пастель, 1895)", artist: "Эдвард Мунк", what: "Историческая цена продажи на аукционе", where: "Sotheby's, Нью-Йорк, май 2012", ans: 119.9, opts: [42.0, 119.9, 260.0, 380.0] },
];
export const ORDERS = [
  { t: "Расставьте художников по году рождения", items: [["Леонардо да Винчи", 1452], ["Ян Вермеер", 1632], ["Клод Моне", 1840], ["Винсент Ван Гог", 1853], ["Пабло Пикассо", 1881]] },
  { t: "Расставьте картины по году создания", items: [["Портрет четы Арнольфини", 1434], ["Ночной дозор", 1642], ["Большая волна в Канагаве", 1831], ["Звёздная ночь", 1889], ["Чёрный квадрат", 1915]] },
  { t: "Расставьте направления по времени возникновения", items: [["Возрождение", 1400], ["Барокко", 1600], ["Импрессионизм", 1870], ["Кубизм", 1907], ["Поп-арт", 1955]] },
];
export const FINDS = [
  { t: "Выбери все картины эпохи барокко", mov: "Барокко", ids: ["pearl-earring", "great-wave", "night-watch", "starry-night", "meninas", "impression-sunrise"] },
  { t: "Выбери все работы импрессионистов", mov: "Импрессионизм", ids: ["impression-sunrise", "moulin-galette", "persistence", "scream", "demoiselles", "mona-lisa"] },
  { t: "Выбери все картины Возрождения", mov: "Возрождение", ids: ["mona-lisa", "birth-venus", "creation-adam", "kiss-klimt", "soup-cans", "last-supper"] },
];
export const MISTAKES = [
  { id: "night-watch", note: "Год: 1642 · вы ответили 1648" }, { id: "meninas", note: "Музей: Прадо · вы ответили Лувр" },
  { id: "moulin-galette", note: "Направление: импрессионизм" }, { id: "kiss-klimt", note: "Автор: Климт · вы ответили Шиле" },
];
export const COLLECTION = ["great-wave", "starry-night", "pearl-earring", "scream", "mona-lisa", "impression-sunrise", "night-watch", "kiss-klimt", "persistence", "birth-venus", "sunflowers", "moulin-galette"];

/* ---------- Экономика ---------- */
export const ECON = [
  ["Тренировка", "Опыт", "без риска"], ["Ежедневные задания", "Монеты, опыт", "серия дней"], ["Случайная битва", "Монеты, рейтинг, опыт", "рейтинг — это знания"],
  ["Битва с другом", "Опыт, достижения", "реванш бесплатно"], ["Обычное испытание", "Монеты, осколки", "вход известен заранее"], ["Сложное испытание", "Пак, картина, осколки", "промежуточные награды"],
  ["Башня знаний", "Большая награда", "этаж за этажом"], ["Особые события", "Эксклюзивные награды", "возвращаются позже"],
];
export const LOOP = ["Изучил картину", "Повысил уровень", "Проверил себя", "Победил", "Награда", "Новые картины"];
