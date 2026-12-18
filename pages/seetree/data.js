// Мок древа зрения. Только эта страница. Очко тратит клик, исток бесплатный.
const at = (deg, cx, cy, r) => {
  const a = (deg * Math.PI) / 180;
  return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)];
};

const L = [-320, -36], F = [320, -36], M = [0, 292];
const LR = 92, MR = 86;

export const POINTS = 7;
export const START = "eye";

export const BRANCH = {
  core: { name: "Исток", color: "#f4efe6" },
  light: { name: "Свет", color: "#e0a91b" },
  form: { name: "Форма", color: "#c4b5fd" },
  memory: { name: "Память", color: "#8fd0b0" },
};

export const KIND = {
  start: "Исток",
  small: "Малый узел",
  notable: "Значимый узел",
  keystone: "Краеугольный камень",
};

const [lx, ly] = L, [fx, fy] = F, [mx, my] = M;
const lin = at(10, lx, ly, LR);
const ldn = at(100, lx, ly, LR);
const lout = at(190, lx, ly, LR);
const lup = at(-75, lx, ly, LR);
const fin = at(170, fx, fy, LR);
const fdn = at(80, fx, fy, LR);
const fout = at(-10, fx, fy, LR);
const fup = at(255, fx, fy, LR);
const min = at(-90, mx, my, MR);
const ml = at(180, mx, my, MR);
const mr = at(0, mx, my, MR);
const mdn = at(90, mx, my, MR);

export const nodes = [
  { id: "eye", kind: "start", branch: "core", x: 0, y: 0, name: "Первый взгляд", stats: ["Исток древа. Очко зрения не тратится."] },

  { id: "l1", kind: "small", branch: "light", x: -86, y: -8, name: "Тёплый край", stats: ["+6% внимания к освещённому краю"] },
  { id: "l2", kind: "small", branch: "light", x: -158, y: -14, name: "Полутон", stats: ["Мягкие переходы читаются быстрее"] },
  { id: "lin", kind: "small", branch: "light", x: lin[0], y: lin[1], name: "Блик", stats: ["+4% осколков за работы со светом"] },
  { id: "ldn", kind: "small", branch: "light", x: ldn[0], y: ldn[1], name: "Контур света", stats: ["Силуэт отделяется от фона"] },
  { id: "lout", kind: "small", branch: "light", x: lout[0], y: lout[1], name: "Падающая тень", stats: ["+8% к чтению объёма"] },
  { id: "lup", kind: "small", branch: "light", x: lup[0], y: lup[1], name: "Рефлекс", stats: ["Цвет в тени больше не теряется"] },
  { id: "lt", kind: "notable", branch: "light", x: lx, y: ly, orbit: LR, name: "Свет и тень", stats: ["Контраст виден сразу", "+15% осколков за кьяроскуро"] },
  { id: "shade", kind: "keystone", branch: "light", x: -508, y: -104, name: "Тенепись", stats: ["Форма держится на тени, не на контуре", "Светлые пастельные квизы дают вдвое меньше монет"] },

  { id: "f1", kind: "small", branch: "form", x: 86, y: -8, name: "Ось", stats: ["Горизонт и вертикаль замечаются первыми"] },
  { id: "f2", kind: "small", branch: "form", x: 158, y: -14, name: "Ритм", stats: ["+6% к вопросам о повторе и паузе"] },
  { id: "fin", kind: "small", branch: "form", x: fin[0], y: fin[1], name: "Край кадра", stats: ["Обрез перестаёт быть случайным"] },
  { id: "fdn", kind: "small", branch: "form", x: fdn[0], y: fdn[1], name: "Масса", stats: ["Тяжёлое и лёгкое в кадре видны сразу"] },
  { id: "fout", kind: "small", branch: "form", x: fout[0], y: fout[1], name: "Равновесие", stats: ["Пустые поля читаются как часть картины"] },
  { id: "fup", kind: "small", branch: "form", x: fup[0], y: fup[1], name: "Диагональ", stats: ["+8% внимания к движению внутрь кадра"] },
  { id: "ft", kind: "notable", branch: "form", x: fx, y: fy, orbit: LR, name: "Каркас кадра", stats: ["Сначала сетка, потом сюжет", "Композиционный квиз короче на один вопрос"] },
  { id: "ratio", kind: "keystone", branch: "form", x: 508, y: -104, name: "Золотое сечение", stats: ["Кадр раскладывается сам", "Бонус за свободный жест пропадает"] },

  { id: "pal", kind: "small", branch: "core", x: 0, y: -168, name: "Палитра", stats: ["Три главных цвета называются сразу"] },

  { id: "m1", kind: "small", branch: "memory", x: 0, y: 78, name: "Слой времени", stats: ["+5% к вопросам об эпохе"] },
  { id: "m2", kind: "small", branch: "memory", x: 0, y: 156, name: "Школа", stats: ["Мастерская и круг художника не путаются"] },
  { id: "min", kind: "small", branch: "memory", x: min[0], y: min[1], name: "Эпоха", stats: ["Век картины читается по почерку, не по подписи"] },
  { id: "ml", kind: "small", branch: "memory", x: ml[0], y: ml[1], name: "Портрет", stats: ["+10% монет за квизы о человеке"] },
  { id: "mr", kind: "small", branch: "memory", x: mr[0], y: mr[1], name: "Пейзаж", stats: ["+10% монет за квизы о месте"] },
  { id: "mdn", kind: "small", branch: "memory", x: mdn[0], y: mdn[1], name: "Натюрморт", stats: ["Предметы в кадре читаются как буквы"] },
  { id: "genre", kind: "notable", branch: "memory", x: mx, y: my, orbit: MR, name: "Чутьё жанра", stats: ["Жанр подсказывает, куда смотреть", "Открывает полку стиля в обзоре"] },
  { id: "museum", kind: "keystone", branch: "memory", x: 0, y: 488, name: "Музейный глаз", stats: ["Редкость видна с порога", "Обычные работы не дают осколков"] },
];

export const links = [
  ["eye", "l1"], ["l1", "l2"], ["l2", "lin"], ["lin", "lt"],
  ["lt", "lup"], ["lt", "lout"], ["lt", "ldn"],
  ["lup", "lin"], ["lup", "lout"], ["lout", "ldn"], ["ldn", "lin"], ["lout", "shade"],
  ["eye", "f1"], ["f1", "f2"], ["f2", "fin"], ["fin", "ft"],
  ["ft", "fup"], ["ft", "fout"], ["ft", "fdn"],
  ["fup", "fin"], ["fup", "fout"], ["fout", "fdn"], ["fdn", "fin"], ["fout", "ratio"],
  ["lup", "pal"], ["pal", "fup"],
  ["eye", "m1"], ["m1", "m2"], ["m2", "min"], ["min", "genre"],
  ["genre", "ml"], ["genre", "mr"], ["genre", "mdn"],
  ["min", "ml"], ["ml", "mdn"], ["mdn", "mr"], ["mr", "min"], ["mdn", "museum"],
  ["ldn", "ml"], ["fdn", "mr"],
];
