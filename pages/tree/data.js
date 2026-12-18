// Данные радиального древа зрения: 4 сектора с мини-секторами (кластерами-колёсами и подковами в стиле PoE),
// пограничные мосты, 16 аспектов (из core/aspects.js) и 6 божественных областей с уникальными узорами.
import { AREA_ART, DIVINE_PAINTING_IDS } from "./mock-art.js";
import { FAMILIES as CORE_FAMILIES } from "../../assets/js/core/aspects.js";

const rad = (deg) => (deg * Math.PI) / 180;
export const polar = (deg, r, cx = 0, cy = 0) => [
  Math.round(cx + Math.cos(rad(deg)) * r),
  Math.round(cy + Math.sin(rad(deg)) * r),
];

export const ORIGIN_R = 96;

export const FAMILIES = {
  elements: { id: "elements", name: CORE_FAMILIES.elements.label, color: "#d89b44", dirDeg: -90, aspects: ["light", "shadow", "fire", "water"] },
  world:    { id: "world",    name: CORE_FAMILIES.world.label,    color: "#6eb394", dirDeg: 0,   aspects: ["sky", "earth", "nature", "city"] },
  human:    { id: "human",    name: CORE_FAMILIES.human.label,    color: "#cf7c72", dirDeg: 90,  aspects: ["face", "motion", "time", "memory"] },
  spirit:   { id: "spirit",   name: CORE_FAMILIES.spirit.label,   color: "#a598d6", dirDeg: 180, aspects: ["myth", "dream", "sacred", "silence"] },
};

export const FAMILY_ORDER = ["elements", "world", "human", "spirit"];

export const TIER_INFO = {
  1: "Ярус I · Ларец",
  2: "Ярус II · Альбом",
  3: "Ярус III · Печать",
  cluster_pack: "Сокровищница кластера",
  gate: "Врата области",
  divine_core: "Божественное ядро",
};

const nodes = [];
const links = [];
const HALOS = [];
const MINI_GATES = [];
const DIVINE_AREAS = [];
const byIdMap = new Map();

function buildSlots(family, tier, primaryIdx, secAspects = []) {
  const fAsps = FAMILIES[family].aspects;
  const a0 = fAsps[primaryIdx % 4];
  const a1 = fAsps[(primaryIdx + 1) % 4];
  const a2 = fAsps[(primaryIdx + 2) % 4];

  if (tier === 1) {
    const slots = [{ aspect: a0, minRarity: 1, main: true }];
    if (primaryIdx % 2 === 1) slots.push({ aspect: a1, minRarity: 2, main: true });
    return slots;
  }
  if (tier === 2) {
    return [
      { aspect: a0, minRarity: 3, main: true },
      { aspect: a1, minRarity: 3, main: true },
      { aspect: secAspects[0] || a2, minRarity: 2, main: false },
    ];
  }
  const slots = [
    { aspect: a0, minRarity: 4, main: true },
    { aspect: a1, minRarity: 4, main: true },
    { aspect: a2, minRarity: 5, main: true },
    { aspect: secAspects[0] || fAsps[(primaryIdx + 3) % 4], minRarity: 3, main: false },
  ];
  if (secAspects[1]) slots.push({ aspect: secAspects[1], minRarity: 4, main: false });
  return slots;
}

function addNode(n) {
  nodes.push(n);
  byIdMap.set(n.id, n);
  return n;
}

function link(a, b, kind = "line", cx = 0, cy = 0) {
  links.push({ a, b, kind, cx, cy });
}

// Награда растёт с расстоянием от центра: I у старта, VII с внешнего кольца и дальше.
// VIII не выдаётся здесь — только божественное ядро области.
function rarityAt(x, y) {
  const d = Math.hypot(x, y);
  const t = Math.max(0, Math.min(1, (d - 200) / (1320 - 200)));
  return Math.min(7, Math.max(1, Math.round(1 + t * 6)));
}

function addPolar(id, family, tier, deg, r, name, opt = {}) {
  const [x, y] = polar(deg, r, opt.cx || 0, opt.cy || 0);
  const idx = opt.asp ?? nodes.length;
  const rarity = rarityAt(x, y);
  const coins = opt.coins ?? (tier === 1 ? 90 + Math.round(Math.max(0, r - 200) * 0.25) : tier === 2 ? 360 + Math.round(Math.max(0, r - 500) * 0.35) : 1150 + Math.round(Math.max(0, r - 1200) * 0.55));
  const slots = opt.slots || buildSlots(family, tier, idx, opt.sec || []);
  return addNode({
    id,
    family,
    tier,
    kind: opt.kind || (tier === 3 ? "keystone" : tier === 2 ? "notable" : "small"),
    x,
    y,
    name,
    rarity,
    coins,
    rewardRarity: opt.rewardRarity ?? rarity,
    slots,
    startFrom: opt.startFrom || null,
    clusterId: opt.clusterId || null,
    areaId: opt.areaId || null,
    threshold: opt.threshold || null,
    pearl: !!opt.pearl,
  });
}

// Замкнутый кластер-колесо вокруг декоративного медальона (6 узлов по дуге)
function addWheelCluster(id, family, cx, cy, ringR, baseDeg, names, opt = {}) {
  const aspIdx = opt.asp ?? 0;
  const mainAsp = FAMILIES[family].aspects[aspIdx % 4];
  const ids = [];
  const count = 6;
  const notableIndices = new Set(opt.notables || [3]); // 3 = вершина колеса (baseDeg)

  for (let i = 0; i < count; i++) {
    const uid = `${id}_${i}`;
    ids.push(uid);
    const deg = baseDeg + 180 + i * 60; // 0 = вход (смотрит к центру), 3 = вершина (смотрит наружу)
    const [x, y] = polar(deg, ringR, cx, cy);
    const isNotable = notableIndices.has(i);
    const tier = isNotable ? 2 : 1;
    const rarity = rarityAt(x, y);
    addNode({
      id: uid,
      family,
      tier,
      kind: isNotable ? "notable" : "small",
      x,
      y,
      name: names[i] || `Ларец ${i + 1}`,
      rarity,
      coins: isNotable ? 460 : 160 + i * 15,
      rewardRarity: rarity,
      slots: buildSlots(family, tier, aspIdx + i, opt.sec || []),
      clusterId: id,
    });
  }

  for (let i = 0; i < count; i++) {
    link(ids[i], ids[(i + 1) % count], "arc", cx, cy);
  }
  const centerId = `${id}_pack`;
  const packRar = rarityAt(cx, cy);
  const mr = Math.round(ringR * 0.42);
  addNode({
    id: centerId,
    family,
    tier: 3,
    kind: "cluster_pack",
    x: cx,
    y: cy,
    name: opt.packName || `Сокровищница · ${names[3] || FAMILIES[family].name}`,
    rarity: packRar,
    coins: opt.packCoins || 980,
    rewardRarity: packRar,
    radius: mr,
    slots: buildSlots(family, 2, aspIdx, opt.sec || []),
    clusterId: id,
    clusterNodes: ids,
  });
  link(ids[3], centerId, "line");
  MINI_GATES.push({ id, family, x: cx, y: cy, radius: mr, aspect: mainAsp, nodeIds: ids, centerId });
  return ids; // [0: bottom, 1: leftLow, 2: leftHigh, 3: top, 4: rightHigh, 5: rightLow]
}

// Кластер-подкова (4 узла по дуге: вход -> левый/правый бок -> золотая вершина)
function addArcCluster(id, family, cx, cy, ringR, baseDeg, names, opt = {}) {
  const aspIdx = opt.asp ?? 0;
  const mainAsp = FAMILIES[family].aspects[aspIdx % 4];
  const angles = [baseDeg + 180, baseDeg - 70, baseDeg, baseDeg + 70]; // [0: вход, 1: левый, 2: вершина, 3: правый]
  const ids = [];

  angles.forEach((deg, i) => {
    const uid = `${id}_${i}`;
    ids.push(uid);
    const [x, y] = polar(deg, ringR, cx, cy);
    const isNotable = i === 2;
    const tier = isNotable ? 2 : 1;
    const rarity = rarityAt(x, y);
    addNode({
      id: uid,
      family,
      tier,
      kind: isNotable ? "notable" : "small",
      x,
      y,
      name: names[i] || `Дуга ${i + 1}`,
      rarity,
      coins: isNotable ? 440 : 150 + i * 15,
      rewardRarity: rarity,
      slots: buildSlots(family, tier, aspIdx + i, opt.sec || []),
      clusterId: id,
    });
  });

  // Плавная дуга через левый край и правый край к вершине
  link(ids[0], ids[1], "arc", cx, cy);
  link(ids[1], ids[2], "arc", cx, cy);
  link(ids[2], ids[3], "arc", cx, cy);
  link(ids[3], ids[0], "arc", cx, cy);
  const centerId = `${id}_pack`;
  const packRar = rarityAt(cx, cy);
  const mr = Math.round(ringR * 0.4);
  addNode({
    id: centerId,
    family,
    tier: 3,
    kind: "cluster_pack",
    x: cx,
    y: cy,
    name: opt.packName || `Сокровищница · ${names[2] || FAMILIES[family].name}`,
    rarity: packRar,
    coins: opt.packCoins || 760,
    rewardRarity: packRar,
    radius: mr,
    slots: buildSlots(family, 2, aspIdx, opt.sec || []),
    clusterId: id,
    clusterNodes: ids,
  });
  link(ids[2], centerId, "line");
  MINI_GATES.push({ id, family, x: cx, y: cy, radius: mr, aspect: mainAsp, nodeIds: ids, centerId });
  return ids; // [0: entry, 1: left, 2: top(notable), 3: right]
}

const SECTOR_THEMES = {
  elements: {
    starts: ["Искра рассвета", "Отражение капли"],
    innerRing: ["Ясный край", "Тёплый уголь", "Влага тумана"],
    c1L: ["Луч зари", "Блик на стали", "Мини-врата Света", "Отсвет"],
    c1C: ["Точка фокуса", "Глухой мрак", "Рефлекс", "Ореол Кьяроскуро", "Золотой луч", "Пепел"],
    c1R: ["Тёплая дымка", "Пыльца зноя", "Мини-врата Огня", "Уголь"],
    midRing: ["Северный ветер", "Жар полудня", "Чистая гладь", "Солёный прибой"],
    c2OL: ["Край тени", "Срез сумрака", "Порог Ночи", "Дымный блик"],
    c2CL: ["Очаг", "Искра кузницы", "Горнило цвета", "Золотой пепел", "Алый отблеск", "Пламя маяка"],
    c2CR: ["Тихий залив", "Прозрачная волна", "Ореол Прилива", "Штормовой вал", "Брызги", "Отлив"],
    c2OR: ["Гребень света", "Зеркало неба", "Порог Зари", "Лёгкий бриз"],
    outRing: ["Багровый зенит", "Край заката", "Вершина волны", "Янтарная пыль", "Серебряный дождь"],
    c3L: ["Солнечный склон", "Край луча", "Врата Рассвета", "Золотой край"],
    c3C: ["Поток огня", "Кристалл воды", "Сердце Стихий", "Зеркало зноя"],
    c3R: ["Прибой глубин", "Туман утра", "Врата Океана", "Пена прилива"],
    keystones: ["Печать Солнца", "Печать Первоогня", "Печать Океана"],
  },
  world: {
    starts: ["Горизонт утра", "Камень мостовой"],
    innerRing: ["Кучевые облака", "Крона ветвей", "Старый квартал"],
    c1L: ["Высокий ветер", "Линия холма", "Мини-врата Неба", "Край облака"],
    c1C: ["Тропа сада", "Глина", "Терраса", "Ореол Земли", "Пашня", "Шпиль"],
    c1R: ["Тихая улица", "Свод моста", "Мини-врата Города", "Фонарь"],
    midRing: ["Глиняный склон", "Линия хребта", "Арочный пролёт", "Черепичный свод"],
    c2OL: ["Сквозняк", "Крыло птицы", "Порог Простора", "Чистый воздух"],
    c2CL: ["Корни дуба", "Лесная тропа", "Живая крона", "Зелёный склон", "Родник", "Мхи"],
    c2CR: ["Старая площадь", "Колоннада", "Каменный рынок", "Купол башни", "Витрина", "Брусчатка"],
    c2OR: ["Балкон", "Набережная", "Порог Арки", "Шум улиц"],
    outRing: ["Дикий перевал", "Край долины", "Дальний горизонт", "Стеклянный купол", "Мост акведука"],
    c3L: ["Дальняя вершина", "Горный воздух", "Врата Небосвода", "Туман хребта"],
    c3C: ["Заповедный лес", "Старый камень", "Душа Природы", "Тихий сад"],
    c3R: ["Башня часов", "Главный проспект", "Врата Столицы", "Крыши заката"],
    keystones: ["Печать Неба", "Печать Земли", "Печать Города"],
  },
  human: {
    starts: ["Живой взгляд", "След в альбоме"],
    innerRing: ["Профиль в тени", "Жест кисти", "Запах письма"],
    c1L: ["Черта лица", "Лёгкий наклон", "Мини-врата Лика", "Свет глаз"],
    c1C: ["Шаг танцора", "Ритм драпировки", "Поворот", "Ореол Порыва", "Взмах", "Эхо жеста"],
    c1R: ["Тик маятника", "Лист дневника", "Мини-врата Времени", "Воск"],
    midRing: ["Живая складка", "Дыхание позы", "Отпечаток", "Память зала"],
    c2OL: ["Спокойный взгляд", "Тон кожи", "Порог Портрета", "Мягкий контур"],
    c2CL: ["Вихрь танца", "Прыжок", "Динамика порыва", "Живой силуэт", "Шаг по сцене", "Лента"],
    c2CR: ["Песочные часы", "Старая дата", "Ореол Хроники", "Эпоха", "Почерк", "Утрата"],
    c2OR: ["Забытый ключ", "Альбом", "Порог Памяти", "Чернила"],
    outRing: ["Портрет у окна", "Слой кракелюра", "Линия судьбы", "Архив мастерской", "Дальняя эпоха"],
    c3L: ["Ясный профиль", "Чистый взгляд", "Врата Образа", "Тень ресниц"],
    c3C: ["Свободный жест", "Бег времени", "Живое Сердце", "Ритм шага"],
    c3R: ["Выцветший лист", "Старая рамка", "Врата Прошлого", "Тихий след"],
    keystones: ["Печать Лика", "Печать Движения", "Печать Памяти"],
  },
  spirit: {
    starts: ["Шёпот мифа", "Тихий порог"],
    innerRing: ["Нить легенды", "Порог снов", "Немая пауза"],
    c1L: ["Зов героя", "Тень пророка", "Мини-врата Мифа", "Знак судьбы"],
    c1C: ["Мираж", "Сон на пороге", "Видение", "Ореол Алтаря", "Кадило", "Обет"],
    c1R: ["Отзвук колокола", "Безмолвие", "Мини-врата Тишины", "Пауза"],
    midRing: ["Нимб купола", "Зеркало сна", "Тайный знак", "Тихая келья"],
    c2OL: ["Крылья Икара", "Нить Ариадны", "Порог Сказания", "Звёздный миф"],
    c2CL: ["Голубой сон", "Сад миражей", "Созвездие сна", "Ночной полёт", "Лунный блик", "Туман сна"],
    c2CR: ["Золотой нимб", "Тихий алтарь", "Святой обет", "Свеча в капелле", "Фреска", "Молитва"],
    c2OR: ["Снежное поле", "Окно в тишину", "Порог Покоя", "Шёпот ночи"],
    outRing: ["Символ ладьи", "Дыхание ночи", "Храм безмолвия", "Врата тайны", "Звёздный свод"],
    c3L: ["Отголосок мифа", "Серебряный сон", "Врата Видения", "Дальний образ"],
    c3C: ["Свет алтаря", "Глубокий покой", "Дух Творения", "Лунный мир"],
    c3R: ["Чистое небо сна", "Немой хор", "Врата Безмолвия", "Тень свечи"],
    keystones: ["Печать Мифа", "Печать Сновидения", "Печать Священного"],
  },
};

function buildSector(fam, baseDeg) {
  const th = SECTOR_THEMES[fam];
  const p = fam.slice(0, 2);

  // 1. Старт (r = 215 -> r = 350)
  addPolar(`${p}_s1`, fam, 1, baseDeg - 18, 215, th.starts[0], { startFrom: fam, asp: 0, coins: 90 });
  addPolar(`${p}_s2`, fam, 1, baseDeg + 18, 215, th.starts[1], { startFrom: fam, asp: 3, coins: 90 });
  link(`${p}_s1`, `${p}_s2`, "arc", 0, 0);

  addPolar(`${p}_a1`, fam, 1, baseDeg - 26, 350, th.innerRing[0], { asp: 0 });
  addPolar(`${p}_a2`, fam, 1, baseDeg,      350, th.innerRing[1], { asp: 1 });
  addPolar(`${p}_a3`, fam, 1, baseDeg + 26, 350, th.innerRing[2], { asp: 3 });
  link(`${p}_s1`, `${p}_a1`); link(`${p}_s1`, `${p}_a2`);
  link(`${p}_s2`, `${p}_a2`); link(`${p}_s2`, `${p}_a3`);
  link(`${p}_a1`, `${p}_a2`, "arc", 0, 0);
  link(`${p}_a2`, `${p}_a3`, "arc", 0, 0);

  // 2. Пояс I — 3 мини-сектора (левая подкова, центральное колесо, правая подкова)
  const [c1Lx, c1Ly] = polar(baseDeg - 28, 560);
  const c1L = addArcCluster(`${p}_c1l`, fam, c1Lx, c1Ly, 80, baseDeg - 28, th.c1L, { asp: 0 });
  link(`${p}_a1`, c1L[0]);

  const [c1Cx, c1Cy] = polar(baseDeg, 575);
  const c1C = addWheelCluster(`${p}_c1c`, fam, c1Cx, c1Cy, 94, baseDeg, th.c1C, { asp: 1, notables: [3], sec: [FAMILIES[fam].aspects[2]] });
  link(`${p}_a2`, c1C[0]);

  const [c1Rx, c1Ry] = polar(baseDeg + 28, 560);
  const c1R = addArcCluster(`${p}_c1r`, fam, c1Rx, c1Ry, 80, baseDeg + 28, th.c1R, { asp: 2 });
  link(`${p}_a3`, c1R[0]);

  // 3. Средняя кольцевая магистраль (r = 810, дуги вокруг (0,0))
  addPolar(`${p}_m1`, fam, 1, baseDeg - 30, 810, th.midRing[0], { asp: 0 });
  addPolar(`${p}_m2`, fam, 1, baseDeg - 12, 810, th.midRing[1], { asp: 1 });
  addPolar(`${p}_m3`, fam, 1, baseDeg + 12, 810, th.midRing[2], { asp: 2 });
  addPolar(`${p}_m4`, fam, 1, baseDeg + 30, 810, th.midRing[3], { asp: 3 });

  link(`${p}_m1`, `${p}_m2`, "arc", 0, 0);
  link(`${p}_m2`, `${p}_m3`, "arc", 0, 0);
  link(`${p}_m3`, `${p}_m4`, "arc", 0, 0);

  link(c1L[2], `${p}_m1`);
  link(c1C[2], `${p}_m2`);
  link(c1C[4], `${p}_m3`);
  link(c1R[2], `${p}_m4`);

  // 4. Пояс II — 4 мини-сектора (2 внешне-боковые подковы + 2 крупных колеса)
  const [c2OLx, c2OLy] = polar(baseDeg - 34, 1025);
  const c2OL = addArcCluster(`${p}_c2ol`, fam, c2OLx, c2OLy, 76, baseDeg - 34, th.c2OL, { asp: 1 });
  link(`${p}_m1`, c2OL[0]);

  const [c2CLx, c2CLy] = polar(baseDeg - 15, 1080);
  const c2CL = addWheelCluster(`${p}_c2cl`, fam, c2CLx, c2CLy, 102, baseDeg - 15, th.c2CL, { asp: 2, notables: [2, 4] });
  link(`${p}_m2`, c2CL[0]);

  const [c2CRx, c2CRy] = polar(baseDeg + 15, 1080);
  const c2CR = addWheelCluster(`${p}_c2cr`, fam, c2CRx, c2CRy, 102, baseDeg + 15, th.c2CR, { asp: 3, notables: [2, 4] });
  link(`${p}_m3`, c2CR[0]);

  const [c2ORx, c2ORy] = polar(baseDeg + 34, 1025);
  const c2OR = addArcCluster(`${p}_c2or`, fam, c2ORx, c2ORy, 76, baseDeg + 34, th.c2OR, { asp: 0 });
  link(`${p}_m4`, c2OR[0]);

  // 5. Внешняя кольцевая магистраль (r = 1365, дуги вокруг (0,0))
  addPolar(`${p}_o1`, fam, 1, baseDeg - 32, 1365, th.outRing[0], { asp: 0 });
  addPolar(`${p}_o2`, fam, 1, baseDeg - 16, 1365, th.outRing[1], { asp: 1 });
  addPolar(`${p}_o3`, fam, 2, baseDeg,      1365, th.outRing[2], { asp: 2 });
  addPolar(`${p}_o4`, fam, 1, baseDeg + 16, 1365, th.outRing[3], { asp: 3 });
  addPolar(`${p}_o5`, fam, 1, baseDeg + 32, 1365, th.outRing[4], { asp: 0 });

  link(`${p}_o1`, `${p}_o2`, "arc", 0, 0);
  link(`${p}_o2`, `${p}_o3`, "arc", 0, 0);
  link(`${p}_o3`, `${p}_o4`, "arc", 0, 0);
  link(`${p}_o4`, `${p}_o5`, "arc", 0, 0);

  link(c2OL[2], `${p}_o1`);
  link(c2CL[3], `${p}_o2`);
  link(c2CL[4], `${p}_o3`);
  link(c2CR[2], `${p}_o3`);
  link(c2CR[3], `${p}_o4`);
  link(c2OR[2], `${p}_o5`);

  // 6. Пояс III — 3 внешних мини-сектора + 3 Печати (Keystones)
  const [c3Lx, c3Ly] = polar(baseDeg - 26, 1555);
  const c3L = addArcCluster(`${p}_c3l`, fam, c3Lx, c3Ly, 78, baseDeg - 26, th.c3L, { asp: 0 });
  link(`${p}_o1`, c3L[0]);

  const [c3Cx, c3Cy] = polar(baseDeg, 1555);
  const c3C = addArcCluster(`${p}_c3c`, fam, c3Cx, c3Cy, 82, baseDeg, th.c3C, { asp: 2 });
  link(`${p}_o3`, c3C[0]);

  const [c3Rx, c3Ry] = polar(baseDeg + 26, 1555);
  const c3R = addArcCluster(`${p}_c3r`, fam, c3Rx, c3Ry, 78, baseDeg + 26, th.c3R, { asp: 3 });
  link(`${p}_o5`, c3R[0]);

  addPolar(`${p}_k1`, fam, 3, baseDeg - 26, 1775, th.keystones[0], { asp: 0, sec: ["sacred", "time"], coins: 1460 });
  addPolar(`${p}_k2`, fam, 3, baseDeg,      1785, th.keystones[1], { asp: 1, sec: ["myth", "dream"], coins: 1540 });
  addPolar(`${p}_k3`, fam, 3, baseDeg + 26, 1775, th.keystones[2], { asp: 3, sec: ["sky", "silence"], coins: 1380 });

  link(c3L[2], `${p}_k1`);
  link(c3C[2], `${p}_k2`);
  link(c3R[2], `${p}_k3`);

  return { mL: `${p}_m1`, mR: `${p}_m4`, oL: `${p}_o1`, oR: `${p}_o5` };
}

const secRefs = {};
for (const fam of FAMILY_ORDER) {
  secRefs[fam] = buildSector(fam, FAMILIES[fam].dirDeg);
}

/* ============================================================================
   4 ПОГРАНИЧНЫХ МОСТА НА СРЕДНЕМ И ВНЕШНЕМ КОЛЬЦАХ (соединяют сектора по кругу)
   ========================================================================== */
{
  const bridges = [
    { id: "br_ew", fam: "elements", famR: "world",    deg: -45, name: "Мост Зари",       pearlName: "Жемчужина рассвета", a1: "light",  a2: "sky",    l: secRefs.elements, r: secRefs.world },
    { id: "br_wh", fam: "world",    famR: "human",    deg:  45, name: "Мост Набережной", pearlName: "Жемчужина города",   a1: "city",   a2: "face",   l: secRefs.world,    r: secRefs.human },
    { id: "br_hs", fam: "human",    famR: "spirit",   deg: 135, name: "Мост Предания",   pearlName: "Жемчужина хроники",  a1: "memory", a2: "myth",   l: secRefs.human,    r: secRefs.spirit },
    { id: "br_se", fam: "spirit",   famR: "elements", deg: -135,name: "Мост Ночи",       pearlName: "Жемчужина сумерек",  a1: "dream",  a2: "shadow", l: secRefs.spirit,   r: secRefs.elements },
  ];

  for (const b of bridges) {
    // Мост на средней магистрали (r = 810) + ответвление-жемчужина
    addPolar(b.id, b.fam, 2, b.deg, 810, b.name, {
      coins: 520,
      slots: [
        { aspect: b.a1, minRarity: 3, main: true },
        { aspect: b.a2, minRarity: 3, main: true },
        { aspect: "time", minRarity: 2, main: false },
      ],
    });
    link(b.l.mR, b.id, "arc", 0, 0);
    link(b.id, b.r.mL, "arc", 0, 0);

    const pearlId = `${b.id}_p`;
    addPolar(pearlId, b.famR, 2, b.deg, 965, b.pearlName, {
      coins: 740,
      pearl: true,
      slots: [
        { aspect: b.a2, minRarity: 4, main: true },
        { aspect: b.a1, minRarity: 3, main: false },
        { aspect: "sacred", minRarity: 3, main: false },
      ],
    });
    link(b.id, pearlId);

    // Мост на внешней магистрали (r = 1365) — замыкает большое внешнее кольцо PoE
    const outId = `${b.id}_out`;
    addPolar(outId, b.famR, 2, b.deg, 1365, `${b.name} · Внешний`, {
      coins: 780,
      slots: [
        { aspect: b.a1, minRarity: 4, main: true },
        { aspect: b.a2, minRarity: 4, main: true },
        { aspect: "silence", minRarity: 3, main: false },
      ],
    });
    link(b.l.oR, outId, "arc", 0, 0);
    link(outId, b.r.oL, "arc", 0, 0);
  }
}

/* ============================================================================
   12 БОЖЕСТВЕННЫХ ОБЛАСТЕЙ (по 3 в каждом секторе на r = 2520, шаг 30°, уникальные узоры)
   ========================================================================== */
const AREA_SPECS = [
  // Сектор 1: Стихии (-120°, -90°, -60°)
  {
    id: "area_wave",
    name: "Большая волна в Канагаве",
    artist: "Кацусика Хокусай",
    artKey: "wave",
    deg: -120,
    family: "elements",
    aspects: ["water", "sky", "motion", "myth"],
    threshold: { elements: 10, spirit: 6 },
    divineCard: "Большая волна в Канагаве",
    nodeNames: ["Пена гребня", "Синий берлин", "Лодки в ущелье", "Дальняя Фудзи", "Штормовой штрих", "Дыхание бездны", "Точка опоры", "Ритм стихии", "Око бури"],
  },
  {
    id: "area_venus",
    name: "Музыканты",
    artist: "Караваджо",
    artKey: "venus",
    deg: -90,
    family: "elements",
    aspects: ["light", "shadow", "fire", "face"],
    threshold: { elements: 14 },
    divineCard: "Музыканты",
    nodeNames: ["Лютнист", "Светотень", "Виноград", "Лист нот", "Взгляд юноши", "Драпировка", "Гармония рук", "Полумрак зала", "Тихая струна"],
  },
  {
    id: "area_starry",
    name: "Пшеничное поле с кипарисами",
    artist: "Винсент Ван Гог",
    artKey: "starry",
    deg: -60,
    family: "elements",
    aspects: ["light", "sky", "nature", "dream"],
    threshold: { elements: 10, world: 6 },
    divineCard: "Пшеничное поле с кипарисами",
    nodeNames: ["Кипарис ввысь", "Золотое поле", "Синий вихрь", "Белое облако", "Ветер колосьев", "Очертание гор", "Живой мазок", "Солнечный зной", "Небосвод"],
  },
  // Сектор 2: Мир (-30°, 0°, +30°)
  {
    id: "area_fog",
    name: "Вид Толедо",
    artist: "Эль Греко",
    artKey: "fog",
    deg: -30,
    family: "world",
    aspects: ["city", "earth", "sky", "light"],
    threshold: { world: 10, elements: 6 },
    divineCard: "Вид Толедо",
    nodeNames: ["Грозовая туча", "Каменный мост", "Шпиль собора", "Зелёный склон", "Излучина реки", "Силуэт башни", "Вспышка неба", "Древний холм", "Покой вершины"],
  },
  {
    id: "area_lilies",
    name: "Жатва",
    artist: "Питер Брейгель",
    artKey: "lilies",
    deg: 0,
    family: "world",
    aspects: ["earth", "nature", "sky", "time"],
    threshold: { world: 14 },
    divineCard: "Жатва",
    nodeNames: ["Золотая рожь", "Тень груши", "Тропа жнецов", "Полдень долины", "Дальняя церковь", "Отдых в траве", "Тёплый горизонт", "Сноп колосьев", "Земной круг"],
  },
  {
    id: "area_circus",
    name: "Парад цирка",
    artist: "Жорж Сёра",
    artKey: "circus",
    deg: 30,
    family: "world",
    aspects: ["city", "motion", "light", "face"],
    threshold: { world: 10, human: 6 },
    divineCard: "Парад цирка",
    nodeNames: ["Огни рампы", "Зрители", "Силуэт трубы", "Тени площади", "Вечерний шум", "Ритм точек", "Грани света", "Сцена улицы", "Занавес"],
  },
  // Сектор 3: Человек (+60°, +90°, +120°)
  {
    id: "area_pearl",
    name: "Девушка с кувшином воды",
    artist: "Ян Вермеер",
    artKey: "pearl",
    deg: 60,
    family: "human",
    aspects: ["face", "water", "light", "silence"],
    threshold: { human: 10, world: 6 },
    divineCard: "Девушка с кувшином воды",
    nodeNames: ["Витражное окно", "Медный кувшин", "Синяя ткань", "Мягкий контур", "Утренний луч", "Немая пауза", "Белый ворот", "Карта на стене", "Живое молчание"],
  },
  {
    id: "area_aristotle",
    name: "Аристотель перед бюстом Гомера",
    artist: "Рембрандт",
    artKey: "aristotle",
    deg: 90,
    family: "human",
    aspects: ["face", "memory", "time", "shadow"],
    threshold: { human: 14 },
    divineCard: "Аристотель перед бюстом Гомера",
    nodeNames: ["Золотая цепь", "Тень плаща", "Мраморный взгляд", "Тёплая рука", "Память веков", "Глубина мысли", "Свет на челе", "Тихий зал", "След эпохи"],
  },
  {
    id: "area_pareja",
    name: "Хуан де Пареха",
    artist: "Диего Веласкес",
    artKey: "pareja",
    deg: 120,
    family: "human",
    aspects: ["face", "silence", "motion", "memory"],
    threshold: { human: 10, spirit: 6 },
    divineCard: "Хуан де Пареха",
    nodeNames: ["Прямой взгляд", "Белый воротник", "Тёмный бархат", "Осанка", "Свободный штрих", "Гордость жеста", "Живой тон", "Теплота тени", "Присутствие"],
  },
  // Сектор 4: Дух (+150°, +180°, +210°)
  {
    id: "area_socrates",
    name: "Смерть Сократа",
    artist: "Жак-Луи Давид",
    artKey: "socrates",
    deg: 150,
    family: "spirit",
    aspects: ["memory", "myth", "face", "silence"],
    threshold: { spirit: 10, human: 6 },
    divineCard: "Смерть Сократа",
    nodeNames: ["Поднятая рука", "Чаша", "Каменный свод", "Тень учеников", "Холодный свет", "Твёрдость духа", "Прощание", "Шаг к вечности", "Безмолвие"],
  },
  {
    id: "area_madonna",
    name: "Мадонна с младенцем",
    artist: "Дуччо ди Буонинсенья",
    artKey: "madonna",
    deg: 180,
    family: "spirit",
    aspects: ["sacred", "silence", "dream", "myth"],
    threshold: { spirit: 14 },
    divineCard: "Мадонна с младенцем",
    nodeNames: ["Золотой фон", "Синий плащ", "Тонкий нимб", "Тихий взгляд", "Древняя доска", "Молитва", "Нежность жеста", "Вечный свет", "Святыня"],
  },
  {
    id: "area_eyck",
    name: "Распятие и Страшный суд",
    artist: "Ян ван Эйк",
    artKey: "eyck",
    deg: 210,
    family: "spirit",
    aspects: ["sacred", "dream", "myth", "shadow"],
    threshold: { spirit: 10, elements: 6 },
    divineCard: "Распятие и Страшный суд",
    nodeNames: ["Небесный хор", "Золотые крылья", "Дальний град", "Алые одеяния", "Меч истины", "Зеркало мира", "Тайный смысл", "Свод вечности", "Откровение"],
  },
];

const AREA_PATTERNS = [
  {
    nodes: [
      { d: 0,    r: 235, kind: "gate" },
      { d: 44,   r: 215, kind: "small" },
      { d: 92,   r: 245, kind: "notable" },
      { d: 145,  r: 195, kind: "small" },
      { d: 198,  r: 250, kind: "keystone" },
      { d: -42,  r: 200, kind: "small" },
      { d: -96,  r: 240, kind: "notable" },
      { d: -145, r: 150, kind: "keystone" },
      { d: 70,   r: 130, kind: "keystone" },
    ],
    edges: [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[1,8],[8,4]],
  },
  {
    nodes: [
      { d: 0,    r: 230, kind: "gate" },
      { d: 52,   r: 240, kind: "notable" },
      { d: 112,  r: 200, kind: "small" },
      { d: 168,  r: 245, kind: "keystone" },
      { d: -54,  r: 240, kind: "notable" },
      { d: -115, r: 190, kind: "small" },
      { d: -165, r: 140, kind: "keystone" },
      { d: 35,   r: 135, kind: "small" },
      { d: -35,  r: 132, kind: "keystone" },
    ],
    edges: [[0,1],[1,2],[2,3],[0,4],[4,5],[5,6],[0,7],[7,8],[8,6]],
  },
  {
    nodes: [
      { d: 0,   r: 240, kind: "gate" },
      { d: 48,  r: 190, kind: "small" },
      { d: 98,  r: 245, kind: "notable" },
      { d: 152, r: 175, kind: "keystone" },
      { d: 210, r: 235, kind: "notable" },
      { d: 264, r: 168, kind: "small" },
      { d: 314, r: 225, kind: "notable" },
      { d: 128, r: 112, kind: "small" },
      { d: 238, r: 122, kind: "keystone" },
    ],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[2,7],[4,8]],
  },
  {
    nodes: [
      { d: 0,    r: 225, kind: "gate" },
      { d: 40,   r: 162, kind: "small" },
      { d: 88,   r: 230, kind: "notable" },
      { d: 142,  r: 220, kind: "small" },
      { d: 185,  r: 145, kind: "keystone" },
      { d: -48,  r: 225, kind: "small" },
      { d: -102, r: 180, kind: "notable" },
      { d: -148, r: 245, kind: "keystone" },
      { d: -85,  r: 265, kind: "small" },
    ],
    edges: [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[5,8],[8,7]],
  },
  {
    nodes: [
      { d: 0,    r: 235, kind: "gate" },
      { d: 55,   r: 220, kind: "notable" },
      { d: 118,  r: 245, kind: "small" },
      { d: 180,  r: 215, kind: "keystone" },
      { d: -50,  r: 200, kind: "small" },
      { d: -105, r: 240, kind: "notable" },
      { d: -158, r: 168, kind: "small" },
      { d: 85,   r: 132, kind: "keystone" },
      { d: -75,  r: 128, kind: "keystone" },
    ],
    edges: [[0,1],[1,2],[2,3],[3,6],[0,4],[4,5],[5,6],[1,7],[4,8]],
  },
  {
    nodes: [
      { d: 0,    r: 235, kind: "gate" },
      { d: 42,   r: 255, kind: "small" },
      { d: 84,   r: 175, kind: "notable" },
      { d: 132,  r: 245, kind: "keystone" },
      { d: 184,  r: 185, kind: "small" },
      { d: -45,  r: 180, kind: "small" },
      { d: -95,  r: 245, kind: "notable" },
      { d: -146, r: 190, kind: "keystone" },
      { d: 112,  r: 118, kind: "keystone" },
    ],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,7],[0,5],[5,6],[6,7],[2,8]],
  },
];

AREA_SPECS.forEach((spec, areaIdx) => {
  const [ax, ay] = polar(spec.deg, 2520);
  const outerR = 240, innerR = 128, discRadius = 310;
  const gateDeg = spec.deg + 180;
  const pat = AREA_PATTERNS[areaIdx % AREA_PATTERNS.length];

  const areaNodeIds = [];
  pat.nodes.forEach((pt, i) => {
    const id = `${spec.id}_n${i}`;
    areaNodeIds.push(id);
    const d = gateDeg + pt.d;
    const isGate = pt.kind === "gate";
    const a0 = spec.aspects[i % 4];
    const a1 = spec.aspects[(i + 1) % 4];
    const a2 = spec.aspects[(i + 2) % 4];
    addPolar(id, spec.family, 3, d, pt.r, isGate ? `Врата: ${spec.name}` : (spec.nodeNames[i] || `${spec.name} ${i + 1}`), {
      cx: ax,
      cy: ay,
      kind: pt.kind,
      coins: isGate ? 850 : pt.kind === "keystone" ? 1520 : pt.kind === "notable" ? 1120 : 680,
      areaId: spec.id,
      threshold: isGate ? spec.threshold : null,
      slots: pt.kind === "small"
        ? [{ aspect: a0, minRarity: 3, main: true }, { aspect: a1, minRarity: 3, main: false }]
        : [
            { aspect: a0, minRarity: 4, main: true },
            { aspect: a1, minRarity: 4, main: true },
            { aspect: a2, minRarity: 4, main: false },
            ...(isGate ? [] : [{ aspect: spec.aspects[(i + 3) % 4], minRarity: 5, main: false }]),
          ],
    });
  });

  const coreId = `${spec.id}_core`;
  addNode({
    id: coreId,
    family: spec.family,
    tier: "divine_core",
    kind: "divine_core",
    x: ax,
    y: ay,
    name: spec.divineCard,
    rarity: 8,
    coins: 0,
    rewardRarity: 8,
    rewardId: DIVINE_PAINTING_IDS[spec.artKey],
    rewardTitle: spec.divineCard,
    rewardImg: AREA_ART[spec.artKey],
    slots: [],
    areaId: spec.id,
  });

  for (const [ia, ib] of pat.edges) {
    link(areaNodeIds[ia], areaNodeIds[ib], "line");
  }

  DIVINE_AREAS.push({
    id: spec.id,
    name: spec.name,
    artist: spec.artist,
    artKey: spec.artKey,
    family: spec.family,
    x: ax,
    y: ay,
    discRadius,
    outerR,
    innerR,
    gateId: areaNodeIds[0],
    coreId,
    nodeIds: areaNodeIds,
    aspects: spec.aspects,
    threshold: spec.threshold,
    divineCard: spec.divineCard,
  });
});

// Счётчики всего узлов по семьям (в основном древе)
export const FAMILY_TOTALS = Object.fromEntries(
  FAMILY_ORDER.map((fam) => [fam, nodes.filter((n) => n.family === fam && !n.areaId).length])
);

export { nodes, links, HALOS, MINI_GATES, DIVINE_AREAS };
