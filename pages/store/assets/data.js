// Heart Gallery — данные магазина. Факты (название, автор, год, музей) — реальные; цены, редкость и очки — игровые (мок).
import { CARDS as BASE } from "../../../assets/js/core/base-cards.js";
import STORE from "../../../assets/js/catalog/sources/store.js";
import { imageUrl } from "../../../assets/js/catalog/index.js";
import { RARITIES, RARITY_RULES, PACK_ODDS, PACK_SIZE, packPrice, PATH_POINTS, PATH_PRICE } from "../../../assets/js/core/economy.js";

// Редкость — игровой атрибут (шанс выпадения), а не оценка художественной ценности.
// Числа (очки стиля, цены, осколки за повтор) — из core/economy.js; здесь только подписи и цвета Store.
const RAR_LOOK = {
  common:    { label: "Обычная",     color: "#8a7a66" },
  rare:      { label: "Необычная",   color: "#2fa36b" },
  superrare: { label: "Редкая",      color: "#3b82f6" },
  mythic:    { label: "Эпическая",   color: "#a855f7" },
  legendary: { label: "Легендарная", color: "#e0a91b" },
};
export const RAR = Object.fromEntries(RARITIES.map((r) => [r, { label: RAR_LOOK[r].label, ...RARITY_RULES[r], color: RAR_LOOK[r].color }]));
export const RORDER = RARITIES;
export { PATH_POINTS, PATH_PRICE };

export const MOVES = [
  { key: "medieval", name: "Средневековое искусство", short: "Средневековье", group: "hist", period: "V–XIV вв.", desc: "Золото, иконы и символы вместо перспективы", sig: "limbourg", color: "#b08d3c" },
  { key: "renaissance", name: "Возрождение", short: "Возрождение", group: "hist", period: "XV–XVI вв.", desc: "Перспектива, анатомия и человек в центре мира", sig: "mona-lisa", color: "#a0522d" },
  { key: "baroque", name: "Барокко", short: "Барокко", group: "hist", period: "XVII в.", desc: "Драма света и тени, движение и театральность", sig: "night-watch", color: "#6b3f1d" },
  { key: "rococo", name: "Рококо", short: "Рококо", group: "hist", period: "1720–1780", desc: "Пастельные тона, лёгкость и галантные сцены", sig: "swing", color: "#d38fa0" },
  { key: "classicism", name: "Неоклассицизм", short: "Неоклассицизм", group: "hist", period: "1760–1830", desc: "Строгая линия и античные идеалы", sig: "death-marat", color: "#7c8a99" },
  { key: "romanticism", name: "Романтизм", short: "Романтизм", group: "hist", period: "1800–1850", desc: "Стихия, сильные чувства и героика", sig: "liberty", color: "#8b2e2e" },
  { key: "realism", name: "Реализм", short: "Реализм", group: "modern", period: "1840–1880", desc: "Жизнь как она есть, без прикрас", sig: "gleaners", color: "#7a6a3a" },
  { key: "impressionism", name: "Импрессионизм", short: "Импрессионизм", group: "modern", period: "1860–1890", desc: "Мгновение, свет и воздух на холсте", sig: "impression-sunrise", color: "#4f8fbf" },
  { key: "postimpressionism", name: "Постимпрессионизм", short: "Постимпрессионизм", group: "modern", period: "1886–1905", desc: "Цвет и форма как выражение чувства", sig: "starry-night", color: "#2f5fa8" },
  { key: "symbolism", name: "Символизм", short: "Символизм", group: "modern", period: "1880–1910", desc: "Сны, мифы и скрытые смыслы", sig: "kiss-klimt", color: "#b8912f" },
  { key: "fauvism", name: "Фовизм", short: "Фовизм", group: "modern", period: "1905–1910", desc: "Дикий, освобождённый цвет", sig: "hat", color: "#e0562b" },
  { key: "expressionism", name: "Экспрессионизм", short: "Экспрессионизм", group: "modern", period: "1905–1925", desc: "Внутренний мир важнее внешнего", sig: "scream", color: "#d2452f" },
  { key: "cubism", name: "Кубизм", short: "Кубизм", group: "modern", period: "1907–1920", desc: "Предмет с нескольких точек зрения сразу", sig: "gris", color: "#8c7b5a" },
  { key: "futurism", name: "Футуризм", short: "Футуризм", group: "modern", period: "1909–1916", desc: "Скорость, машины и динамика города", sig: "boccioni", color: "#c2412d" },
  { key: "surrealism", name: "Сюрреализм", short: "Сюрреализм", group: "modern", period: "1924–1950", desc: "Логика сна и подсознания", sig: "persistence", color: "#c8893a" },
  { key: "abstractionism", name: "Абстракционизм", short: "Абстракционизм", group: "modern", period: "1910–1960", desc: "Форма и цвет без изображения предмета", sig: "kandinsky", color: "#3550a0" },
  { key: "popart", name: "Поп-арт", short: "Поп-арт", group: "modern", period: "1955–1970", desc: "Массовая культура как материал искусства", sig: "soup-cans", color: "#e23b4a" },
];
export const EXTRA_MOVES = { ukiyoe: { key: "ukiyoe", name: "Укиё-э", short: "Укиё-э", period: "XVII–XIX вв.", noPath: true, color: "#2c5a8a" } };
export const MOVE = Object.fromEntries([...MOVES, ...Object.values(EXTRA_MOVES)].map((m) => [m.key, m]));

// Историческая связь направлений: что изучать дальше
export const NEXT = {
  medieval: ["renaissance", "Джотто и Дуччо подготовили перспективу Ренессанса"],
  renaissance: ["baroque", "Караваджо довёл ренессансный свет до драмы"],
  baroque: ["rococo", "Барочная пышность стала лёгкой и камерной"],
  rococo: ["classicism", "Давид ответил на рококо строгостью античности"],
  classicism: ["romanticism", "Ученики Давида выбрали чувство вместо правила"],
  romanticism: ["realism", "Курбе отказался от героев ради обычной жизни"],
  realism: ["impressionism", "Мане и Моне вывели реализм на пленэр"],
  impressionism: ["postimpressionism", "Сезанн, Гоген и Ван Гог выросли из импрессионизма"],
  postimpressionism: ["fauvism", "Матисс взял цвет Гогена и Ван Гога ещё ярче"],
  symbolism: ["expressionism", "Мунк соединил символ и крик души"],
  fauvism: ["expressionism", "Немцы из «Моста» усилили цвет фовистов"],
  expressionism: ["abstractionism", "Кандинский шёл от экспрессии к беспредметности"],
  cubism: ["futurism", "Футуристы добавили к кубизму скорость"],
  futurism: ["abstractionism", "Динамика форм вела к чистой абстракции"],
  surrealism: ["popart", "Образы сна сменились образами рекламы"],
  abstractionism: ["popart", "Поп-арт ответил абстракции вещами из магазина"],
  popart: null, ukiyoe: null,
};

export const THEMES = [
  { key: "night", name: "Ночные шедевры", desc: "Звёзды, фонари и тьма" },
  { key: "nature", name: "Мир природы", desc: "Море, лес, сады и небо" },
  { key: "portrait", name: "Знаменитые портреты", desc: "Лица, которые узнают все" },
  { key: "revolution", name: "Революция в искусстве", desc: "Работы, что изменили правила" },
  { key: "mystery", name: "Загадочные произведения", desc: "Тайны, которые не разгаданы" },
  { key: "renaissance", name: "Возрождение", desc: "Флоренция, Рим и Северная Европа" },
  { key: "myth", name: "Мифология и религия", desc: "Боги, святые и легенды" },
  { key: "ahead", name: "Художники, опередившие время", desc: "Их поняли позже" },
];
export const THEME = Object.fromEntries(THEMES.map((t) => [t.key, t]));
export const LOVE = ["kiss-klimt", "swing", "bolt", "arnolfini", "birth-venus", "moulin-galette", "luncheon-boating", "madonna", "dance-matisse", "family", "adele", "breakfast"];
export const FAMOUS = ["mona-lisa", "starry-night", "scream", "pearl-earring", "great-wave", "kiss-klimt", "last-supper", "creation-adam", "night-watch", "persistence", "guernica", "birth-venus", "meninas", "soup-cans"];

const yearNum = (y) => { const m = String(y).match(/\d{4}/); return m ? +m[0] : 0; };
export function epochOf(y) { const n = yearNum(y); return n < 1400 ? "Средние века" : n < 1600 ? "Ренессанс" : n < 1800 ? "XVII–XVIII века" : n < 1900 ? "XIX век" : "XX век"; }
export const EPOCHS = ["Средние века", "Ренессанс", "XVII–XVIII века", "XIX век", "XX век"];

// Описание карточек — в едином каталоге (catalog/sources/store.js; 28 базовых дополняются полями из sources/profile.js).
// Игровые поля Store остаются здесь: id -> [редкость, доступность: store — в магазине, pack — только в паках, soon — временно недоступна].
const LOCAL = {
  "pearl-earring": ["common", "store"],
  scream: ["rare", "store"],
  "starry-night": ["superrare", "store"],
  "mona-lisa": ["mythic", "store"],
  "great-wave": ["legendary", "pack"],
  "birth-venus": ["mythic", "store"],
  "night-watch": ["legendary", "pack"],
  milkmaid: ["rare", "store"],
  meninas: ["legendary", "pack"],
  "wanderer-fog": ["superrare", "store"],
  liberty: ["mythic", "store"],
  "ninth-wave": ["superrare", "store"],
  "impression-sunrise": ["rare", "store"],
  "moulin-galette": ["rare", "store"],
  sunflowers: ["superrare", "store"],
  "cafe-terrace": ["rare", "store"],
  "grande-jatte": ["superrare", "store"],
  "kiss-klimt": ["legendary", "store"],
  "hunters-snow": ["rare", "soon"],
  haulers: ["superrare", "store"],
  "morning-pine": ["common", "store"],
  "third-may": ["mythic", "store"],
  "raft-medusa": ["superrare", "store"],
  "fighting-temeraire": ["rare", "soon"],
  arnolfini: ["superrare", "store"],
  "creation-adam": ["legendary", "pack"],
  "garden-delights": ["mythic", "store"],
  "black-square": ["common", "store"],
  limbourg: ["legendary", "pack"],
  trinity: ["mythic", "store"],
  duccio: ["mythic", "store"],
  giotto: ["superrare", "store"],
  cimabue: ["rare", "store"],
  "last-supper": ["legendary", "store"],
  "school-athens": ["legendary", "pack"],
  "lady-ermine": ["superrare", "store"],
  "calling-matthew": ["mythic", "store"],
  swing: ["legendary", "pack"],
  cythera: ["mythic", "store"],
  breakfast: ["mythic", "store"],
  "blue-boy": ["superrare", "store"],
  bolt: ["rare", "store"],
  "death-marat": ["legendary", "pack"],
  "oath-horatii": ["mythic", "store"],
  "grande-odalisque": ["mythic", "store"],
  "napoleon-alps": ["superrare", "store"],
  riviere: ["rare", "store"],
  "rain-steam": ["legendary", "pack"],
  gleaners: ["legendary", "pack"],
  studio: ["mythic", "store"],
  troika: ["mythic", "store"],
  dejeuner: ["rare", "soon"],
  "burial-ornans": ["superrare", "store"],
  "bar-folies": ["legendary", "pack"],
  absinthe: ["mythic", "store"],
  "luncheon-boating": ["mythic", "store"],
  "paris-rain": ["superrare", "store"],
  waterlilies: ["rare", "store"],
  parasol: ["common", "store"],
  dancers: ["rare", "store"],
  "boulevard-montmartre": ["common", "store"],
  "card-players": ["superrare", "store"],
  "where-from": ["mythic", "store"],
  "bedroom-arles": ["rare", "store"],
  ear: ["legendary", "pack"],
  "demon-seated": ["mythic", "store"],
  "isle-dead": ["mythic", "store"],
  cyclops: ["superrare", "store"],
  adele: ["rare", "store"],
  hat: ["legendary", "pack"],
  "dance-matisse": ["mythic", "store"],
  collioure: ["mythic", "store"],
  machine: ["superrare", "store"],
  redroom: ["rare", "store"],
  madonna: ["legendary", "pack"],
  "street-berlin": ["mythic", "store"],
  bluehorse: ["mythic", "store"],
  family: ["superrare", "store"],
  gris: ["rare", "store"],
  demoiselles: ["legendary", "pack"],
  guernica: ["mythic", "store"],
  musicians: ["mythic", "store"],
  vollard: ["superrare", "store"],
  braque: ["common", "store"],
  boccioni: ["rare", "store"],
  farewells: ["legendary", "pack"],
  tabarin: ["mythic", "store"],
  galli: ["mythic", "store"],
  russolo: ["superrare", "store"],
  balla: ["common", "store"],
  persistence: ["legendary", "store"],
  treachery: ["mythic", "store"],
  "elephant-celebes": ["mythic", "store"],
  bee: ["superrare", "store"],
  elephants: ["rare", "store"],
  "son-of-man": ["rare", "store"],
  kandinsky: ["superrare", "store"],
  "mondrian-crb": ["mythic", "store"],
  "yellow-red-blue": ["mythic", "store"],
  pollock: ["legendary", "pack"],
  whiteonwhite: ["rare", "store"],
  marilyn: ["legendary", "pack"],
  "soup-cans": ["superrare", "store"],
  splash: ["mythic", "store"],
  hamilton: ["mythic", "store"],
  whaam: ["rare", "store"],
  drowning: ["common", "store"]
};
const BASE_BY = Object.fromEntries(BASE.map((c) => [c.id, c]));
const works = STORE.map((r) => { const w = r.base ? { ...BASE_BY[r.id], ...r, story: r.story ?? BASE_BY[r.id].text } : { ...r }; delete w.base; return w; });
for (const w of works) { const [rarity, avail] = LOCAL[w.id]; w.rarity = rarity; w.epoch = epochOf(w.year); w.yearN = yearNum(w.year); w.pts = RAR[w.rarity].pts; w.price = RAR[w.rarity].coins; w.shardPrice = RAR[w.rarity].shards; w.avail = avail; }
// Изображение: сначала настоящее assets/img/<id>.webp (карта catalog/images.js), иначе прежняя заглушка gen.js
for (const w of works) { const real = imageUrl(w.id); if (real) w.img = real; }
export const WORKS = works;
export const BY_ID = Object.fromEntries(works.map((w) => [w.id, w]));
export const ARTISTS = [...new Set(works.map((w) => w.artist))].sort((a, b) => a.localeCompare(b, "ru"));
export const COUNTRIES = [...new Set(works.map((w) => w.country))].sort((a, b) => a.localeCompare(b, "ru"));
export const MOVE_TOTAL = Object.fromEntries(Object.keys(MOVE).map((k) => [k, works.filter((w) => w.mov === k).reduce((s, w) => s + w.pts, 0)]));

/* ---------- Паки ---------- */
const ODDS = PACK_ODDS; // шансы — core/economy.js
const P = (o) => ({ count: PACK_SIZE, odds: ODDS.std, guarantee: null, ...o, price: packPrice(o.id) }); // цена — core/economy.js
export const PACK_CATS = [
  { key: "standard", name: "Стандартные", desc: "Картины из всей коллекции" },
  { key: "moves", name: "По направлениям", desc: "Очки стиля в одно направление" },
  { key: "artists", name: "Художники", desc: "Только работы одного мастера" },
  { key: "themes", name: "Тематические", desc: "Сюжеты и настроения" },
  { key: "seasonal", name: "Сезонные", desc: "Возвращаются каждый год" },
];
export const PACKS = [
  P({ id: "intro", cat: "standard", name: "Знакомство", sub: "First look", count: 3, odds: ODDS.intro, desc: "Три картины из всей коллекции — недорогой старт.", theme: "Вся коллекция", pool: () => true }),
  P({ id: "masters", cat: "standard", name: "Шедевры", sub: "Masterpieces", desc: "Пять картин и шансы выше обычного.", theme: "Вся коллекция", guarantee: "superrare", pool: () => true }),
  P({ id: "museum", cat: "standard", name: "Музейная коллекция", sub: "Museum edition", odds: ODDS.premium, desc: "Премиальный пак: лучшие шансы на Эпическую и Легендарную.", theme: "Вся коллекция", guarantee: "mythic", pool: () => true }),
  ...["impressionism", "cubism", "renaissance", "surrealism", "baroque"].map((m) => P({ id: "m-" + m, cat: "moves", mov: m, name: MOVE[m].name, sub: "Movement", desc: "Все картины пака дают очки стиля в направление «" + MOVE[m].name + "».", theme: MOVE[m].name + " · " + MOVE[m].period, guarantee: "rare", pool: (w) => w.mov === m })),
  ...[["vangogh", "Ван Гог", "Винсент Ван Гог"], ["picasso", "Пикассо", "Пабло Пикассо"], ["leonardo", "Леонардо", "Леонардо да Винчи"], ["monet", "Моне", "Клод Моне"], ["dali", "Дали", "Сальвадор Дали"]]
    .map(([id, n, full]) => P({ id: "a-" + id, cat: "artists", name: n, sub: "Artist", count: 3, odds: ODDS.themed, desc: "Три работы: " + full + ".", theme: full, pool: (w) => w.artist === full })),
  P({ id: "t-mystery", cat: "themes", name: "Тайны и загадки", sub: "Mysteries", odds: ODDS.themed, desc: "Картины с неразгаданными историями.", theme: "Загадки", guarantee: "rare", pool: (w) => w.themes.includes("mystery") }),
  P({ id: "t-love", cat: "themes", name: "Любовь в искусстве", sub: "Love", odds: ODDS.themed, desc: "Пары, объятия, нежность и драма.", theme: "Любовь", guarantee: "rare", pool: (w) => LOVE.includes(w.id) }),
  P({ id: "t-myth", cat: "themes", name: "Мифы и легенды", sub: "Myths", odds: ODDS.themed, desc: "Боги, святые и герои.", theme: "Мифология и религия", guarantee: "rare", pool: (w) => w.themes.includes("myth") }),
  P({ id: "t-night", cat: "themes", name: "Ночные пейзажи", sub: "Nocturnes", odds: ODDS.themed, desc: "Звёзды, фонари и темнота.", theme: "Ночь", guarantee: "rare", pool: (w) => w.themes.includes("night") }),
  P({ id: "t-portrait", cat: "themes", name: "Портреты великих", sub: "Portraits", odds: ODDS.themed, desc: "Лица, которые знает весь мир.", theme: "Портрет", guarantee: "rare", pool: (w) => w.themes.includes("portrait") }),
  P({ id: "t-famous", cat: "themes", name: "Самые известные картины мира", sub: "Icons", odds: ODDS.premium, desc: "Только самые узнаваемые работы.", theme: "Иконы искусства", guarantee: "superrare", pool: (w) => FAMOUS.includes(w.id) }),
  P({ id: "s-autumn", cat: "seasonal", name: "Осенняя коллекция", sub: "Autumn", odds: ODDS.themed, desc: "Тёплые пейзажи и золото листвы.", theme: "Природа", season: "Сентябрь — ноябрь", pool: (w) => w.themes.includes("nature") && ["impressionism", "realism", "postimpressionism", "romanticism"].includes(w.mov) }),
  P({ id: "s-xmas", cat: "seasonal", name: "Рождественский выпуск", sub: "Winter", odds: ODDS.themed, desc: "Зима, свет и праздник.", theme: "Зима и Рождество", season: "Декабрь — январь", guarantee: "rare", pool: (w) => ["hunters-snow", "troika", "limbourg", "trinity", "duccio", "cimabue", "giotto", "last-supper", "creation-adam", "night-watch", "starry-night", "boulevard-montmartre", "cafe-terrace"].includes(w.id) }),
  P({ id: "s-ren", cat: "seasonal", name: "Неделя Ренессанса", sub: "Renaissance week", odds: ODDS.premium, desc: "Возрождение с повышенными шансами.", theme: "Возрождение", season: "Каждый апрель", guarantee: "superrare", pool: (w) => w.mov === "renaissance" }),
  P({ id: "s-vg", cat: "seasonal", name: "Месяц Ван Гога", sub: "Van Gogh month", odds: ODDS.themed, count: 3, desc: "Пак ко дню рождения Ван Гога (30 марта).", theme: "Винсент Ван Гог", season: "Каждый март", pool: (w) => w.artist === "Винсент Ван Гог" }),
];
export const PACK = Object.fromEntries(PACKS.map((p) => [p.id, p]));
export const packPool = (p) => WORKS.filter((w) => w.avail !== "soon" && p.pool(w));
// Сезонный пак «в сезоне» сейчас (по месяцу); остальные показываются как «вернётся»
export function seasonOn(p, d = new Date()) { const m = d.getMonth(); return { "s-autumn": m >= 8 && m <= 10, "s-xmas": m === 11 || m === 0, "s-ren": m === 3, "s-vg": m === 2 }[p.id] ?? true; }

/* ---------- Достижения ---------- */
export const ACH = [
  { id: "path1", name: "Первый путь", desc: "Откройте первый учебный путь", test: (s, x) => x.paths >= 1, prog: (s, x) => [x.paths, 1] },
  { id: "imp10", name: "Свет и воздух", desc: "10 работ импрессионизма", test: (s, x) => x.byMov.impressionism >= 10, prog: (s, x) => [x.byMov.impressionism || 0, 10] },
  { id: "mov5", name: "Широкий взгляд", desc: "Картины 5 направлений", test: (s, x) => x.movs >= 5, prog: (s, x) => [x.movs, 5] },
  { id: "leg1", name: "Первая легенда", desc: "Получите Легендарную картину", test: (s, x) => x.leg >= 1, prog: (s, x) => [x.leg, 1] },
  { id: "artist", name: "Полный набор", desc: "Все работы одного художника", test: (s, x) => x.fullArtist, prog: (s, x) => [x.bestArtist[0], x.bestArtist[1]] },
  { id: "path5", name: "Пять дорог", desc: "Откройте 5 учебных путей", test: (s, x) => x.paths >= 5, prog: (s, x) => [x.paths, 5] },
  { id: "epoch3", name: "Сквозь века", desc: "Картины трёх эпох", test: (s, x) => x.epochs >= 3, prog: (s, x) => [x.epochs, 3] },
  { id: "c25", name: "Коллекционер", desc: "25 картин в коллекции", test: (s, x) => x.owned >= 25, prog: (s, x) => [x.owned, 25] },
  { id: "pack10", name: "Распаковщик", desc: "Откройте 10 паков", test: (s, x) => (s.packs || 0) >= 10, prog: (s) => [s.packs || 0, 10] },
  { id: "sh500", name: "Ничего не пропадает", desc: "Получите 500 осколков за повторы", test: (s) => (s.shardsEarned || 0) >= 500, prog: (s) => [s.shardsEarned || 0, 500] },
];

