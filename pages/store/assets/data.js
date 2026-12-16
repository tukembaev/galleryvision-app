// Heart Gallery — данные магазина. Факты (название, автор, год, музей) — реальные; редкость отражает значимость работы.
import { CARDS as BASE } from "../../../assets/js/core/base-cards.js";
import STORE from "../../../assets/js/catalog/sources/store.js";
import { imageUrl, metImg, IMG_W, museumPainting } from "../../../assets/js/catalog/index.js";
import { RARITIES, RARITY_FACE, RARITY_RULES, channels, normalizeRarity, PACK_ODDS, PACK_SIZE, packPrice, PATH_POINTS, PATH_PRICE } from "../../../assets/js/core/economy.js";

// Редкость — значимость работы. Числа, подписи и цвета — из core/economy.js.
export const RAR = Object.fromEntries(RARITIES.map((r) => [r, { key: r, label: RARITY_FACE[r].label, rank: RARITY_FACE[r].rank, css: RARITY_FACE[r].css, ...RARITY_RULES[r], color: RARITY_FACE[r].color }]));
export const RORDER = RARITIES;
export { PATH_POINTS, PATH_PRICE };
export { MOVES };

let MOVES = [
  { key: "medieval", name: "Средневековое искусство", short: "Средневековье", group: "hist", period: "V–XIV вв.", desc: "Золото, иконы и символы вместо перспективы", sig: "met-436504", color: "#b08d3c" },
  { key: "renaissance", name: "Возрождение", short: "Возрождение", group: "hist", period: "XV–XVI вв.", desc: "Перспектива, анатомия и человек в центре мира", sig: "met-459080", color: "#a0522d" },
  { key: "baroque", name: "Барокко", short: "Барокко", group: "hist", period: "XVII в.", desc: "Драма света и тени, движение и театральность", sig: "met-437879", color: "#6b3f1d" },
  { key: "rococo", name: "Рококо", short: "Рококо", group: "hist", period: "1720–1780", desc: "Пастельные тона, лёгкость и галантные сцены", sig: "met-435739", color: "#d38fa0" },
  { key: "classicism", name: "Неоклассицизм", short: "Неоклассицизм", group: "hist", period: "1760–1830", desc: "Строгая линия и античные идеалы", sig: "met-436105", color: "#7c8a99" },
  { key: "romanticism", name: "Романтизм", short: "Романтизм", group: "hist", period: "1800–1850", desc: "Стихия, сильные чувства и героика", sig: "met-438417", color: "#8b2e2e" },
  { key: "realism", name: "Реализм", short: "Реализм", group: "modern", period: "1840–1880", desc: "Жизнь как она есть, без прикрас", sig: "met-436002", color: "#7a6a3a" },
  { key: "impressionism", name: "Импрессионизм", short: "Импрессионизм", group: "modern", period: "1860–1890", desc: "Мгновение, свет и воздух на холсте", sig: "met-438817", color: "#4f8fbf" },
  { key: "postimpressionism", name: "Постимпрессионизм", short: "Постимпрессионизм", group: "modern", period: "1886–1905", desc: "Цвет и форма как выражение чувства", sig: "met-436535", color: "#2f5fa8" },
  { key: "symbolism", name: "Символизм", short: "Символизм", group: "modern", period: "1880–1910", desc: "Сны, мифы и скрытые смыслы", sig: "met-437153", color: "#b8912f" },
  { key: "fauvism", name: "Фовизм", short: "Фовизм", group: "modern", period: "1905–1910", desc: "Дикий, освобождённый цвет", sig: "met-436819", color: "#e0562b" },
  { key: "expressionism", name: "Экспрессионизм", short: "Экспрессионизм", group: "modern", period: "1905–1925", desc: "Внутренний мир важнее внешнего", sig: "met-436819", color: "#d2452f" },
  { key: "cubism", name: "Кубизм", short: "Кубизм", group: "modern", period: "1907–1920", desc: "Предмет с нескольких точек зрения сразу", sig: "met-435868", color: "#8c7b5a" },
  { key: "futurism", name: "Футуризм", short: "Футуризм", group: "modern", period: "1909–1916", desc: "Скорость, машины и динамика города", sig: "met-435868", color: "#c2412d" },
  { key: "surrealism", name: "Сюрреализм", short: "Сюрреализм", group: "modern", period: "1924–1950", desc: "Логика сна и подсознания", sig: "met-437654", color: "#c8893a" },
  { key: "abstractionism", name: "Абстракционизм", short: "Абстракционизм", group: "modern", period: "1910–1960", desc: "Форма и цвет без изображения предмета", sig: "met-435882", color: "#3550a0" },
  { key: "popart", name: "Поп-арт", short: "Поп-арт", group: "modern", period: "1955–1970", desc: "Массовая культура как материал искусства", sig: "met-435882", color: "#e23b4a" },
];
export const EXTRA_MOVES = { ukiyoe: { key: "ukiyoe", name: "Укиё-э", short: "Укиё-э", period: "XVII–XIX вв.", noPath: true, color: "#2c5a8a", sig: "met-36491" } };
EXTRA_MOVES.modern = { key: "modern", name: "Модерн", short: "Модерн", period: "1890–1910", noPath: true, color: "#b8912f", sig: "met-436819" };
EXTRA_MOVES.japonism = { key: "japonism", name: "Японизм", short: "Японизм", period: "XVII–XIX вв.", noPath: true, color: "#3b6b8a", sig: "met-39664" };
const ALL_MOVES = MOVES;
// направления без настоящих работ Met скрыты
MOVES = ALL_MOVES.filter((m) => STORE.some((w) => w.mov === m.key));
export const MOVE = Object.fromEntries([...ALL_MOVES, ...Object.values(EXTRA_MOVES)].map((m) => [m.key, m]));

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
// «Любовь в искусстве»: настоящие работы Met о парах, нежности и семье (плюс сюжеты по названию)
export const LOVE = ["met-437532", "met-435826", "met-436616", "met-435739", "met-436918", "met-437826", "met-436106", "met-459090", "met-437056"];
const LOVE_RE = /\b(love|lovers|venus|cupid|wedding|kiss|embrace|bride|betroth|couple|family|mother and|madonna and child)\b/i;
// «Самые известные»: работы Met, отмеченные музеем как highlights, плюс знаковые работы из манифеста
export const FAMOUS = ["met-36491", "met-39799", "met-36490", "met-436524", "met-436528", "met-436535", "met-435868", "met-437879", "met-437881", "met-437394", "met-437869", "met-436819", "met-438817", "met-435844", "met-438821", "met-437654", "met-459131", "met-436282"];

const yearNum = (y) => { const m = String(y).match(/\d{4}/); return m ? +m[0] : 0; };
export function epochOf(y) { const n = yearNum(y); return n < 1400 ? "Средние века" : n < 1600 ? "Ренессанс" : n < 1800 ? "XVII–XVIII века" : n < 1900 ? "XIX век" : "XX век"; }
export const EPOCHS = ["Средние века", "Ренессанс", "XVII–XVIII века", "XIX век", "XX век"];

// Описание карточек — в едином каталоге (catalog/sources/store.js; 28 базовых дополняются полями из sources/profile.js).
// Игровые поля Store остаются здесь: id -> [редкость, доступность: store — в магазине, pack — только в паках, soon — временно недоступна].
// Карточки — все работы Метрополитен-музея из единого каталога (catalog/sources/store.js). Редкость — детерминированная музейная (museum-lib.js).
const works = STORE.map((r) => ({ ...r, img: r.img ? metImg(r.img, IMG_W.card) : r.img })); // через wsrv.nl, 600 px — и миниатюры, и лица карточек
const availFor = (r) => { const ch = channels(r); if (!ch.buy && ch.chest && !ch.pack) return "chest"; if (!ch.buy) return "pack"; return "store"; };
for (const w of works) {
  const mp = museumPainting(w.id);
  w.rarity = mp ? mp.rarity : normalizeRarity(w.rarity);
  w.aspects = mp && mp.aspects ? mp.aspects : [];
  const face = RAR[w.rarity] || RAR.common;
  w.epoch = epochOf(w.year); w.yearN = yearNum(w.year); w.pts = face.pts; w.price = face.coins; w.shardPrice = face.shards; w.avail = availFor(w.rarity);
}
// Доступность отдельных работ, на которые ссылается интерфейс магазина (предложения, набор «Голландский золотой век»)
for (const id of ["met-437879", "met-437881", "met-437394"]) { const w = works.find((x) => x.id === id); if (w && channels(w.rarity).buy) w.avail = "store"; }
export const WORKS = works;
export const BY_ID = Object.fromEntries(works.map((w) => [w.id, w]));
// Прежние id мок-каталога, которые ещё записаны в коде страницы магазина (избранное, предложения, стартовая коллекция):
// показываем вместо них настоящие работы Met — ту же работу, если она есть в Met, иначе близкую по направлению/сюжету.
export const LEGACY = {
  "pearl-earring": "met-437879", milkmaid: "met-437881", "night-watch": "met-437394", scream: "met-436819", "starry-night": "met-436535",
  "mona-lisa": "met-459080", "great-wave": "met-36491", wave: "met-36491", "birth-venus": "met-436918", meninas: "met-437869",
  "wanderer-fog": "met-438417", liberty: "met-438814", "ninth-wave": "met-437854", "impression-sunrise": "met-436947", sunrise: "met-436947",
  "moulin-galette": "met-438817", sunflowers: "met-436524", "cafe-terrace": "met-436532", terrace: "met-436532", "grande-jatte": "met-437654",
  "kiss-klimt": "met-436819", kiss: "met-436819", "hunters-snow": "met-435809", haulers: "met-436095", "morning-pine": "met-437549",
  "third-may": "met-436545", "raft-medusa": "met-435908", "fighting-temeraire": "met-437854", arnolfini: "met-459052", "creation-adam": "met-458971",
  "garden-delights": "met-436037", "black-square": "met-435882", limbourg: "met-459007", trinity: "met-436504", duccio: "met-438754",
  giotto: "met-436504", cimabue: "met-459136", "last-supper": "met-459131", "school-athens": "met-435728", athens: "met-435728",
  "lady-ermine": "met-435896", "calling-matthew": "met-435844", matthew: "met-435844", swing: "met-435739", cythera: "met-437926",
  breakfast: "met-435888", "blue-boy": "met-436323", bolt: "met-436579", "death-marat": "met-436105", "oath-horatii": "met-436106",
  "grande-odalisque": "met-459106", "napoleon-alps": "met-438818", riviere: "met-436851", "rain-steam": "met-437854", gleaners: "met-437097",
  studio: "met-436002", troika: "met-438820", dejeuner: "met-436944", "burial-ornans": "met-438820", "bar-folies": "met-436964",
  absinthe: "met-436121", "luncheon-boating": "met-438815", "paris-rain": "met-437299", waterlilies: "met-437430", parasol: "met-459110",
  dancers: "met-459112", "boulevard-montmartre": "met-437299", "card-players": "met-435868", "where-from": "met-438821", "bedroom-arles": "met-436533",
  ear: "met-436532", selfear: "met-436532", "demon-seated": "met-437153", "isle-dead": "met-634108", cyclops: "met-437344", adele: "met-436819",
  persistence: "met-437654", guernica: "met-435868", "soup-cans": "met-435882", whaam: "met-437835", gris: "met-435876", vollard: "met-435876",
  braque: "met-459092", demoiselles: "met-435868", musicians: "met-435844", bee: "met-438822", elephants: "met-438822", "son-of-man": "met-437835",
  treachery: "met-435882", kandinsky: "met-436819", boccioni: "met-437654", monet: "met-436947", picasso: "met-435868", leonardo: "met-459080", dali: "met-437654",
  starry: "met-436535", pearl: "met-437879", mona: "met-459080", nightwatch: "met-437394", venus: "met-436918",
};
for (const [old, id] of Object.entries(LEGACY)) if (BY_ID[id] && !BY_ID[old]) BY_ID[old] = BY_ID[id];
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
  P({ id: "masters", cat: "standard", name: "Шедевры", sub: "Masterpieces", desc: "Пять картин и шансы выше обычного.", theme: "Вся коллекция", guarantee: "rare", pool: () => true }),
  P({ id: "museum", cat: "standard", name: "Музейная коллекция", sub: "Museum edition", odds: ODDS.premium, desc: "Премиальный пак: лучшие шансы на Эпическую и Легендарную.", theme: "Вся коллекция", guarantee: "epic", pool: () => true }),
  ...["impressionism", "postimpressionism", "renaissance", "ukiyoe", "baroque"].map((m) => P({ id: "m-" + m, cat: "moves", mov: m, name: MOVE[m].name, sub: "Movement", desc: "Все картины пака дают очки стиля в направление «" + MOVE[m].name + "».", theme: MOVE[m].name + " · " + MOVE[m].period, guarantee: "uncommon", pool: (w) => w.mov === m })),
  ...[["vangogh", "Ван Гог", "Винсент Ван Гог"], ["cezanne", "Сезанн", "Поль Сезанн"], ["hals", "Франс Хальс", "Франс Хальс"], ["monet", "Дега", "Эдгар Дега"], ["hokusai", "Хокусай", "Кацусика Хокусай"]]
    .map(([id, n, full]) => P({ id: "a-" + id, cat: "artists", name: n, sub: "Artist", count: 3, odds: ODDS.themed, desc: "Три работы: " + full + ".", theme: full, pool: (w) => w.artist === full })),
  P({ id: "t-mystery", cat: "themes", name: "Тайны и загадки", sub: "Mysteries", odds: ODDS.themed, desc: "Картины с неразгаданными историями.", theme: "Загадки", guarantee: "uncommon", pool: (w) => w.themes.includes("mystery") }),
  P({ id: "t-love", cat: "themes", name: "Любовь в искусстве", sub: "Love", odds: ODDS.themed, desc: "Пары, объятия, нежность и драма.", theme: "Любовь", guarantee: "uncommon", pool: (w) => LOVE.includes(w.id) || LOVE_RE.test(w.title) }),
  P({ id: "t-myth", cat: "themes", name: "Мифы и легенды", sub: "Myths", odds: ODDS.themed, desc: "Боги, святые и герои.", theme: "Мифология и религия", guarantee: "uncommon", pool: (w) => w.themes.includes("myth") }),
  P({ id: "t-night", cat: "themes", name: "Ночные пейзажи", sub: "Nocturnes", odds: ODDS.themed, desc: "Звёзды, фонари и темнота.", theme: "Ночь", guarantee: "uncommon", pool: (w) => w.themes.includes("night") }),
  P({ id: "t-portrait", cat: "themes", name: "Портреты великих", sub: "Portraits", odds: ODDS.themed, desc: "Лица, которые знает весь мир.", theme: "Портрет", guarantee: "uncommon", pool: (w) => w.themes.includes("portrait") }),
  P({ id: "t-famous", cat: "themes", name: "Самые известные картины мира", sub: "Icons", odds: ODDS.premium, desc: "Только самые узнаваемые работы.", theme: "Иконы искусства", guarantee: "rare", pool: (w) => FAMOUS.includes(w.id) || w.hl }),
  P({ id: "s-autumn", cat: "seasonal", name: "Осенняя коллекция", sub: "Autumn", odds: ODDS.themed, desc: "Тёплые пейзажи и золото листвы.", theme: "Природа", season: "Сентябрь — ноябрь", pool: (w) => w.themes.includes("nature") && ["impressionism", "realism", "postimpressionism", "romanticism"].includes(w.mov) }),
  P({ id: "s-xmas", cat: "seasonal", name: "Рождественский выпуск", sub: "Winter", odds: ODDS.themed, desc: "Зима, свет и праздник.", theme: "Зима и Рождество", season: "Декабрь — январь", guarantee: "uncommon", pool: (w) => /winter|snow|christmas|nativity|adoration of the shepherds/i.test(w.title) || w.genres && w.genres.includes("winter") }),
  P({ id: "s-ren", cat: "seasonal", name: "Неделя Ренессанса", sub: "Renaissance week", odds: ODDS.premium, desc: "Возрождение с повышенными шансами.", theme: "Возрождение", season: "Каждый апрель", guarantee: "rare", pool: (w) => w.mov === "renaissance" }),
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

