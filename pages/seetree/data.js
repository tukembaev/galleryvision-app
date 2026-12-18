// Мок-данные Древа зрения (независимый UX/UI прототип мастерской).

const at = (deg, cx, cy, r) => {
  const a = (deg * Math.PI) / 180;
  return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)];
};

export const START = "eye";
export const INITIAL_COINS = 25000;

export const BRANCH = {
  core:     { name: "Исток",             color: "#f4efe6" },
  light:    { name: "Свет и тень",       color: "#e0a91b" },
  form:     { name: "Каркас кадра",      color: "#c4b5fd" },
  memory:   { name: "Чутьё жанра",       color: "#8fd0b0" },
  nocturne: { name: "Симфония ночи",     color: "#7dd3fc" },
  baroque:  { name: "Барочный свет",     color: "#fb923c" },
  temple:   { name: "Храм пропорций",    color: "#d8b4fe" },
  museum:   { name: "Зал шедевров",      color: "#facc15" },
};

export const KIND = {
  start:         "Исток древа",
  node:          "Узелок · Сундук",
  halo_center:   "Центр ореола · Пак",
  thematic_core: "Божественная награда",
};

// Координаты 3 основных ореолов
const L = [-420, -40], F = [420, -40], M = [0, 410];
const HR = 148;

const [lx, ly] = L, [fx, fy] = F, [mx, my] = M;
const lin  = at(0, lx, ly, HR),   lup = at(-90, lx, ly, HR),  lout = at(180, lx, ly, HR), ldn = at(90, lx, ly, HR);
const fin  = at(180, fx, fy, HR), fup = at(-90, fx, fy, HR),  fout = at(0, fx, fy, HR),   fdn = at(90, fx, fy, HR);
const minp = at(-90, mx, my, HR), ml  = at(180, mx, my, HR),  mr   = at(0, mx, my, HR),   mdn = at(90, mx, my, HR);

// Координаты 4 тематических кругов (как в PoE — с картиной внутри)
const TN = [0, -565], TB = [-830, -210], TT = [830, -210], TM = [0, 865];
const TR = 148;

const ring5 = (cx, cy, startDeg) =>
  [0, 1, 2, 3, 4].map((i) => at(startDeg + i * 72, cx, cy, TR));

const nPts = ring5(TN[0], TN[1], 90);   // noc_0 внизу (смотрит на pal)
const bPts = ring5(TB[0], TB[1], 24);   // bar_0 смотрит на левый ореол
const tPts = ring5(TT[0], TT[1], 156);  // tem_0 смотрит на правый ореол
const mPts = ring5(TM[0], TM[1], -90);  // mus_0 вверху (смотрит на нижний ореол)

export const HALOS = [
  {
    id: "halo_light",
    name: "Свет и тень",
    branch: "light",
    x: lx, y: ly,
    orbit: HR,
    discRadius: 188,
    painting: "halo_light",
    centerId: "lt",
    ringIds: ["lin", "lup", "lout", "ldn"],
    packName: "Пак «Свет и тень»",
  },
  {
    id: "halo_form",
    name: "Каркас кадра",
    branch: "form",
    x: fx, y: fy,
    orbit: HR,
    discRadius: 188,
    painting: "halo_form",
    centerId: "ft",
    ringIds: ["fin", "fup", "fout", "fdn"],
    packName: "Пак «Каркас кадра»",
  },
  {
    id: "halo_memory",
    name: "Чутьё жанра",
    branch: "memory",
    x: mx, y: my,
    orbit: HR,
    discRadius: 188,
    painting: "halo_memory",
    centerId: "genre",
    ringIds: ["min", "ml", "mr", "mdn"],
    packName: "Пак «Чутьё жанра»",
  },
];

export const THEMATIC_CIRCLES = [
  {
    id: "th_nocturne",
    name: "Симфония ночи",
    subtitle: "Тематический круг",
    branch: "nocturne",
    x: TN[0], y: TN[1],
    orbit: TR,
    discRadius: 192,
    painting: "theme_nocturne",
    coreId: "noc_core",
    nodeIds: ["noc_0", "noc_1", "noc_2", "noc_3", "noc_4"],
    divineCard: "Луна над каналом",
  },
  {
    id: "th_baroque",
    name: "Барочный свет",
    subtitle: "Тематический круг",
    branch: "baroque",
    x: TB[0], y: TB[1],
    orbit: TR,
    discRadius: 192,
    painting: "theme_baroque",
    coreId: "bar_core",
    nodeIds: ["bar_0", "bar_1", "bar_2", "bar_3", "bar_4"],
    divineCard: "Золотой кьяроскуро",
  },
  {
    id: "th_temple",
    name: "Храм пропорций",
    subtitle: "Тематический круг",
    branch: "temple",
    x: TT[0], y: TT[1],
    orbit: TR,
    discRadius: 192,
    painting: "theme_temple",
    coreId: "tem_core",
    nodeIds: ["tem_0", "tem_1", "tem_2", "tem_3", "tem_4"],
    divineCard: "Идеальный купол",
  },
  {
    id: "th_museum",
    name: "Зал шедевров",
    subtitle: "Тематический круг",
    branch: "museum",
    x: TM[0], y: TM[1],
    orbit: TR,
    discRadius: 192,
    painting: "theme_museum",
    coreId: "mus_core",
    nodeIds: ["mus_0", "mus_1", "mus_2", "mus_3", "mus_4"],
    divineCard: "Печать куратора",
  },
];

// Упрощённый конструктор узелка-сундука
const chest = (id, branch, [x, y], name, rarity, coins, art, req, extra = {}) => ({
  id,
  kind: "node",
  branch,
  x,
  y,
  name,
  rarity,
  coins,
  art,
  reward: { type: "chest_card", label: "Сундук с картой" },
  req,
  ...extra,
});

export const nodes = [
  // Исток
  {
    id: "eye",
    kind: "start",
    branch: "core",
    x: 0,
    y: 0,
    name: "Первый взгляд",
    rarity: 1,
    coins: 0,
    art: 0,
    reward: { type: "start", label: "Открыто изначально" },
    req: { cards: 0, cardRarity: 1, aspects: [] },
  },

  // === ВЕТВЬ: СВЕТ И ТЕНЬ ===
  chest("l1",   "light", [-108, -12], "Тёплый край",   1, 120,  2, { cards: 2, cardRarity: 1, aspects: ["Свет"] }),
  chest("l2",   "light", [-196, -26], "Полутон",       2, 240,  5, { cards: 3, cardRarity: 2, aspects: ["Свет", "Тень"] }),
  chest("lin",  "light", lin,         "Блик",          2, 310,  1, { cards: 4, cardRarity: 2, aspects: ["Свет", "Контраст"] }, { haloId: "halo_light" }),
  chest("lup",  "light", lup,         "Рефлекс",       3, 460,  2, { cards: 4, cardRarity: 3, aspects: ["Свет", "Цвет"] },     { haloId: "halo_light" }),
  chest("lout", "light", lout,        "Падающая тень", 4, 620,  5, { cards: 5, cardRarity: 3, aspects: ["Тень", "Объём"] },    { haloId: "halo_light" }),
  chest("ldn",  "light", ldn,         "Контур света",  3, 480,  1, { cards: 4, cardRarity: 3, aspects: ["Свет", "Силуэт"] },   { haloId: "halo_light" }),
  {
    id: "lt",
    kind: "halo_center",
    branch: "light",
    x: lx,
    y: ly,
    name: "Свет и тень",
    rarity: 5,
    coins: 0,
    art: 8,
    haloId: "halo_light",
    reward: { type: "pack", label: "Пак «Свет и тень»" },
    req: { cards: 0, cardRarity: 5, aspects: ["Все 4 узелка ореола"] },
  },

  // === ВЕТВЬ: КАРКАС КАДРА ===
  chest("f1",   "form", [108, -12], "Ось кадра",  1, 120, 3, { cards: 2, cardRarity: 1, aspects: ["Линия"] }),
  chest("f2",   "form", [196, -26], "Ритм пауз",  2, 240, 6, { cards: 3, cardRarity: 2, aspects: ["Ритм", "Форма"] }),
  chest("fin",  "form", fin,        "Край кадра", 2, 310, 3, { cards: 4, cardRarity: 2, aspects: ["Форма", "Рамка"] },      { haloId: "halo_form" }),
  chest("fup",  "form", fup,        "Диагональ",  3, 460, 6, { cards: 4, cardRarity: 3, aspects: ["Динамика", "Линия"] },  { haloId: "halo_form" }),
  chest("fout", "form", fout,       "Равновесие", 4, 620, 3, { cards: 5, cardRarity: 3, aspects: ["Баланс", "Пустота"] },  { haloId: "halo_form" }),
  chest("fdn",  "form", fdn,        "Масса тона", 3, 480, 6, { cards: 4, cardRarity: 3, aspects: ["Форма", "Масса"] },     { haloId: "halo_form" }),
  {
    id: "ft",
    kind: "halo_center",
    branch: "form",
    x: fx,
    y: fy,
    name: "Каркас кадра",
    rarity: 5,
    coins: 0,
    art: 8,
    haloId: "halo_form",
    reward: { type: "pack", label: "Пак «Каркас кадра»" },
    req: { cards: 0, cardRarity: 5, aspects: ["Все 4 узелка ореола"] },
  },

  // === ВЕТВЬ: ЧУТЬЁ ЖАНРА ===
  chest("m1",  "memory", [0, 96],  "Слой времени", 1, 130, 4, { cards: 2, cardRarity: 1, aspects: ["Память"] }),
  chest("m2",  "memory", [0, 180], "Мастерская",   2, 250, 7, { cards: 3, cardRarity: 2, aspects: ["Память", "Школа"] }),
  chest("min", "memory", minp,     "Эпоха",        2, 320, 4, { cards: 4, cardRarity: 2, aspects: ["Память", "Почерк"] },   { haloId: "halo_memory" }),
  chest("ml",  "memory", ml,       "Портрет",      3, 470, 4, { cards: 4, cardRarity: 3, aspects: ["Взгляд", "Характер"] }, { haloId: "halo_memory" }),
  chest("mr",  "memory", mr,       "Пейзаж",       3, 470, 10,{ cards: 4, cardRarity: 3, aspects: ["Горизонт", "Воздух"] }, { haloId: "halo_memory" }),
  chest("mdn", "memory", mdn,      "Натюрморт",    4, 640, 7, { cards: 5, cardRarity: 3, aspects: ["Предмет", "Фактура"] }, { haloId: "halo_memory" }),
  {
    id: "genre",
    kind: "halo_center",
    branch: "memory",
    x: mx,
    y: my,
    name: "Чутьё жанра",
    rarity: 5,
    coins: 0,
    art: 8,
    haloId: "halo_memory",
    reward: { type: "pack", label: "Пак «Чутьё жанра»" },
    req: { cards: 0, cardRarity: 5, aspects: ["Все 4 узелка ореола"] },
  },

  // === МОСТЫ МЕЖДУ ВЕТВЯМИ (разные пути к открытию) ===
  chest("pal",    "core",   [0, -255],    "Живая палитра",   3, 420, 11, { cards: 4, cardRarity: 3, aspects: ["Цвет", "Свет", "Форма"] }),
  chest("ml_br",  "memory", [-265, 225],  "Тень портрета",   3, 440, 4,  { cards: 4, cardRarity: 3, aspects: ["Тень", "Взгляд"] }),
  chest("mr_br",  "memory", [265, 225],   "Ритм горизонта",  3, 440, 10, { cards: 4, cardRarity: 3, aspects: ["Ритм", "Горизонт"] }),
  chest("b_br",   "baroque",[-635, -110], "Порог барокко",   4, 680, 5,  { cards: 5, cardRarity: 4, aspects: ["Тень", "Драма"] }),
  chest("t_br",   "temple", [635, -110],  "Порог пропорций", 4, 680, 6,  { cards: 5, cardRarity: 4, aspects: ["Форма", "Симметрия"] }),
  chest("m_br",   "museum", [0, 638],     "Арка зала",       4, 690, 7,  { cards: 5, cardRarity: 4, aspects: ["Память", "Раритет"] }),

  // === ТЕМАТИЧЕСКИЙ КРУГ 1: СИМФОНИЯ НОЧИ ===
  chest("noc_0", "nocturne", nPts[0], "Лунная гладь",    4, 720,  10, { cards: 5, cardRarity: 4, aspects: ["Ночь", "Отражение"] },              { thematicId: "th_nocturne" }),
  chest("noc_1", "nocturne", nPts[1], "Холодный блик",   5, 980,  10, { cards: 6, cardRarity: 4, aspects: ["Ночь", "Свет", "Серебро"] },         { thematicId: "th_nocturne" }),
  chest("noc_2", "nocturne", nPts[2], "Глубина неба",    6, 1350, 10, { cards: 7, cardRarity: 5, aspects: ["Ночь", "Воздух", "Тишина"] },        { thematicId: "th_nocturne" }),
  chest("noc_3", "nocturne", nPts[3], "Туман на воде",   6, 1380, 5,  { cards: 7, cardRarity: 5, aspects: ["Ночь", "Полутон", "Вода"] },         { thematicId: "th_nocturne" }),
  chest("noc_4", "nocturne", nPts[4], "Звёздный штрих",  7, 1850, 10, { cards: 8, cardRarity: 6, aspects: ["Ночь", "Свет", "Ритм", "Тайна"] },   { thematicId: "th_nocturne" }),
  {
    id: "noc_core",
    kind: "thematic_core",
    branch: "nocturne",
    x: TN[0],
    y: TN[1],
    name: "Луна над каналом",
    rarity: 8,
    coins: 0,
    art: 9,
    thematicId: "th_nocturne",
    reward: { type: "divine_card", label: "Божественная карта «Луна над каналом»" },
    req: { cards: 0, cardRarity: 8, aspects: ["Все 5 узлов круга"] },
  },

  // === ТЕМАТИЧЕСКИЙ КРУГ 2: БАРОЧНЫЙ СВЕТ ===
  chest("bar_0", "baroque", bPts[0], "Искра во тьме",    4, 740,  5,  { cards: 5, cardRarity: 4, aspects: ["Тень", "Пламя"] },                  { thematicId: "th_baroque" }),
  chest("bar_1", "baroque", bPts[1], "Бархат драпировки",5, 1020, 11, { cards: 6, cardRarity: 4, aspects: ["Тень", "Цвет", "Фактура"] },        { thematicId: "th_baroque" }),
  chest("bar_2", "baroque", bPts[2], "Золотой акцент",  6, 1360, 1,  { cards: 7, cardRarity: 5, aspects: ["Свет", "Золото", "Контраст"] },     { thematicId: "th_baroque" }),
  chest("bar_3", "baroque", bPts[3], "Театральный жест",6, 1420, 5,  { cards: 7, cardRarity: 5, aspects: ["Драма", "Силуэт", "Объём"] },       { thematicId: "th_baroque" }),
  chest("bar_4", "baroque", bPts[4], "Свод кьяроскуро", 7, 1900, 11, { cards: 8, cardRarity: 6, aspects: ["Свет", "Тень", "Драма", "Золото"] },  { thematicId: "th_baroque" }),
  {
    id: "bar_core",
    kind: "thematic_core",
    branch: "baroque",
    x: TB[0],
    y: TB[1],
    name: "Золотой кьяроскуро",
    rarity: 8,
    coins: 0,
    art: 9,
    thematicId: "th_baroque",
    reward: { type: "divine_card", label: "Божественная карта «Золотой кьяроскуро»" },
    req: { cards: 0, cardRarity: 8, aspects: ["Все 5 узлов круга"] },
  },

  // === ТЕМАТИЧЕСКИЙ КРУГ 3: ХРАМ ПРОПОРЦИЙ ===
  chest("tem_0", "temple", tPts[0], "Каменная ось",     4, 740,  3, { cards: 5, cardRarity: 4, aspects: ["Линия", "Камень"] },                { thematicId: "th_temple" }),
  chest("tem_1", "temple", tPts[1], "Модуль колонны",   5, 1020, 6, { cards: 6, cardRarity: 4, aspects: ["Форма", "Ритм", "Симметрия"] },     { thematicId: "th_temple" }),
  chest("tem_2", "temple", tPts[2], "Свод перспективы", 6, 1360, 3, { cards: 7, cardRarity: 5, aspects: ["Перспектива", "Баланс", "Масса"] }, { thematicId: "th_temple" }),
  chest("tem_3", "temple", tPts[3], "Число Фибоначчи",  6, 1420, 6, { cards: 7, cardRarity: 5, aspects: ["Спираль", "Пропорция", "Форма"] },  { thematicId: "th_temple" }),
  chest("tem_4", "temple", tPts[4], "Ключ архитектора", 7, 1900, 6, { cards: 8, cardRarity: 6, aspects: ["Форма", "Баланс", "Ритм", "Свод"] },{ thematicId: "th_temple" }),
  {
    id: "tem_core",
    kind: "thematic_core",
    branch: "temple",
    x: TT[0],
    y: TT[1],
    name: "Идеальный купол",
    rarity: 8,
    coins: 0,
    art: 9,
    thematicId: "th_temple",
    reward: { type: "divine_card", label: "Божественная карта «Идеальный купол»" },
    req: { cards: 0, cardRarity: 8, aspects: ["Все 5 узлов круга"] },
  },

  // === ТЕМАТИЧЕСКИЙ КРУГ 4: ЗАЛ ШЕДЕВРОВ ===
  chest("mus_0", "museum", mPts[0], "Позолота рамы",    4, 760,  7, { cards: 5, cardRarity: 4, aspects: ["Память", "Золото"] },                  { thematicId: "th_museum" }),
  chest("mus_1", "museum", mPts[1], "Подпись мастера",  5, 1050, 4, { cards: 6, cardRarity: 4, aspects: ["Школа", "Почерк", "Век"] },          { thematicId: "th_museum" }),
  chest("mus_2", "museum", mPts[2], "Кракелюр лака",    6, 1400, 7, { cards: 7, cardRarity: 5, aspects: ["Время", "Фактура", "Память"] },      { thematicId: "th_museum" }),
  chest("mus_3", "museum", mPts[3], "Редкий провенанс", 6, 1450, 11,{ cards: 7, cardRarity: 5, aspects: ["Раритет", "Жанр", "Школа"] },        { thematicId: "th_museum" }),
  chest("mus_4", "museum", mPts[4], "Тайна коллекции",  7, 1950, 1, { cards: 8, cardRarity: 6, aspects: ["Память", "Раритет", "Стиль", "Шедевр"] }, { thematicId: "th_museum" }),
  {
    id: "mus_core",
    kind: "thematic_core",
    branch: "museum",
    x: TM[0],
    y: TM[1],
    name: "Печать куратора",
    rarity: 8,
    coins: 0,
    art: 9,
    thematicId: "th_museum",
    reward: { type: "divine_card", label: "Божественная карта «Печать куратора»" },
    req: { cards: 0, cardRarity: 8, aspects: ["Все 5 узлов круга"] },
  },
];

export const links = [
  // Путь света и левый ореол
  ["eye", "l1"], ["l1", "l2"], ["l2", "lin"],
  ["lin", "lup"], ["lup", "lout"], ["lout", "ldn"], ["ldn", "lin"],
  ["lt", "lin"], ["lt", "lup"], ["lt", "lout"], ["lt", "ldn"],

  // Путь формы и правый ореол
  ["eye", "f1"], ["f1", "f2"], ["f2", "fin"],
  ["fin", "fup"], ["fup", "fout"], ["fout", "fdn"], ["fdn", "fin"],
  ["ft", "fin"], ["ft", "fup"], ["ft", "fout"], ["ft", "fdn"],

  // Путь жанра и нижний ореол
  ["eye", "m1"], ["m1", "m2"], ["m2", "min"],
  ["min", "ml"], ["ml", "mdn"], ["mdn", "mr"], ["mr", "min"],
  ["genre", "min"], ["genre", "ml"], ["genre", "mr"], ["genre", "mdn"],

  // Перекрёстные мосты (несколько путей к узелкам)
  ["lup", "pal"], ["pal", "fup"],
  ["ldn", "ml_br"], ["ml_br", "ml"],
  ["fdn", "mr_br"], ["mr_br", "mr"],

  // Мосты к тематическим кругам
  ["pal", "noc_0"],
  ["lout", "b_br"], ["b_br", "bar_0"],
  ["fout", "t_br"], ["t_br", "tem_0"],
  ["mdn", "m_br"], ["m_br", "mus_0"],

  // Кольца и ядра тематических кругов
  ["noc_0", "noc_1"], ["noc_1", "noc_2"], ["noc_2", "noc_3"], ["noc_3", "noc_4"], ["noc_4", "noc_0"],
  ["noc_core", "noc_0"], ["noc_core", "noc_1"], ["noc_core", "noc_2"], ["noc_core", "noc_3"], ["noc_core", "noc_4"],

  ["bar_0", "bar_1"], ["bar_1", "bar_2"], ["bar_2", "bar_3"], ["bar_3", "bar_4"], ["bar_4", "bar_0"],
  ["bar_core", "bar_0"], ["bar_core", "bar_1"], ["bar_core", "bar_2"], ["bar_core", "bar_3"], ["bar_core", "bar_4"],

  ["tem_0", "tem_1"], ["tem_1", "tem_2"], ["tem_2", "tem_3"], ["tem_3", "tem_4"], ["tem_4", "tem_0"],
  ["tem_core", "tem_0"], ["tem_core", "tem_1"], ["tem_core", "tem_2"], ["tem_core", "tem_3"], ["tem_core", "tem_4"],

  ["mus_0", "mus_1"], ["mus_1", "mus_2"], ["mus_2", "mus_3"], ["mus_3", "mus_4"], ["mus_4", "mus_0"],
  ["mus_core", "mus_0"], ["mus_core", "mus_1"], ["mus_core", "mus_2"], ["mus_core", "mus_3"], ["mus_core", "mus_4"],
];
