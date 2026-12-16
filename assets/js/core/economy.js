// Единые правила экономики пользователя: цены, редкости, шансы паков, награды, энергия, уровень по XP, серия дней.
// Все страницы (Store, Profile, Arena, Deep, Path) берут числа только отсюда.
import { dayKey, daysBetween } from "./format.js";
import { plural } from "./format.js";

/* ---------- энергия: максимум 20, +1 каждые 30 минут, старт 18 ---------- */
export const ENERGY_MAX = 20;
export const ENERGY_EVERY_MIN = 30;
export const ENERGY_EVERY = ENERGY_EVERY_MIN * 60e3;
export const ENERGY_START = 18;

// Начислить восстановленную энергию по energyAt. Возвращает true, если состояние изменилось.
export function tickEnergy(s, now = Date.now()) {
  if (s.energy >= ENERGY_MAX) { if (s.energyAt !== now) { s.energyAt = now; } return false; }
  const k = Math.floor((now - s.energyAt) / ENERGY_EVERY);
  if (k <= 0) return false;
  s.energy = Math.min(ENERGY_MAX, s.energy + k); s.energyAt += k * ENERGY_EVERY;
  if (s.energy >= ENERGY_MAX) s.energyAt = now;
  return true;
}
// Установить энергию: если она опускается ниже максимума с полной — отсчёт восстановления начинается сейчас
export function setEnergy(s, v, now = Date.now()) {
  if (s.energy >= ENERGY_MAX && v < ENERGY_MAX) s.energyAt = now;
  s.energy = v;
}
export function spendEnergy(s, n = 1, now = Date.now()) {
  tickEnergy(s, now);
  if (s.energy < n) return false;
  setEnergy(s, s.energy - n, now); return true;
}
// Сколько мс до следующей единицы (0 — энергия полная)
export const energyNextIn = (s, now = Date.now()) => (s.energy >= ENERGY_MAX ? 0 : Math.max(0, s.energyAt + ENERGY_EVERY - now));
// Тексты правил собираются из констант (формулировки как в Profile)
export const minutesWord = (n) => plural(n, "минуту", "минуты", "минут");
export const energyRuleText = () => "Максимум " + ENERGY_MAX + ", +1 каждые " + ENERGY_EVERY_MIN + " " + minutesWord(ENERGY_EVERY_MIN);
export const energyRegenText = () => "Энергия восстанавливается каждые " + ENERGY_EVERY_MIN + " " + minutesWord(ENERGY_EVERY_MIN);

/* ---------- уровень: формула профиля, XP накопительный ---------- */
// Уровень L достигается при XP >= 25·L·(L−1)
export const xpFor = (L) => 25 * L * (L - 1);
export const levelOf = (xp) => { let L = 1; while (25 * (L + 1) * L <= xp) L++; return L; };
export function levelProgress(xp) { const L = levelOf(xp), lo = xpFor(L), hi = xpFor(L + 1); return { level: L, lo, hi, into: xp - lo, need: hi - lo, pct: Math.min(100, ((xp - lo) / (hi - lo)) * 100) }; }

/* ---------- серия дней: одна на всё приложение ---------- */
// Засчитать активность за сегодня (локальный день). Вчера был активен — серия +1; пропуск закрывается заморозками, иначе серия = 1.
export function markActive(s, now = Date.now()) {
  const today = dayKey(new Date(now));
  if (s.lastDay === today) return false;
  if (!s.lastDay) s.streak = 1;
  else {
    const gap = daysBetween(s.lastDay, today);
    if (gap <= 0) return false;
    const missed = gap - 1;
    if (missed === 0) s.streak = (s.streak || 0) + 1;
    else if ((s.freezes || 0) >= missed) { s.freezes -= missed; s.streak = (s.streak || 0) + 1; }
    else s.streak = 1;
  }
  s.lastDay = today; return true;
}

/* ---------- редкости: 8 ступеней. Числа — только здесь. Подписи и цвета лестницы — тоже здесь, чтобы тексты правил не расходились со страницами. ---------- */
export const RARITIES = ["common", "uncommon", "rare", "epic", "iconic", "sublime", "legendary", "divine"];
// Старые ключи (до лестницы из 8). Единственное место, где они записаны: любые сохранённые и пришедшие из источников значения пропускать через normalizeRarity.
export const LEGACY_RARITY = { common: "common", rare: "uncommon", superrare: "rare", mythic: "epic", legendary: "legendary" };
export const RARITY_FACE = {
  common: { label: "Обычная", rank: "I", n: 1, color: "#8a7a66", css: "var(--rar-common)" },
  uncommon: { label: "Необычная", rank: "II", n: 2, color: "#2fa36b", css: "var(--rar-uncommon)" },
  rare: { label: "Редкая", rank: "III", n: 3, color: "#3b82f6", css: "var(--rar-rare)" },
  epic: { label: "Эпическая", rank: "IV", n: 4, color: "#a855f7", css: "var(--rar-epic)" },
  iconic: { label: "Знаковая", rank: "V", n: 5, color: "#e11d48", css: "var(--rar-iconic)" },
  sublime: { label: "Возвышенная", rank: "VI", n: 6, color: "#8e9aaf", css: "var(--rar-sublime)" },
  legendary: { label: "Легендарная", rank: "VII", n: 7, color: "#f5c542", css: "var(--rar-legendary)" },
  divine: { label: "Божественная", rank: "VIII", n: 8, color: "#fffdf5", css: "var(--rar-divine)" },
};
// coins · shards (крафт) · dup · pts. null — канал закрыт (монеты / крафт / осколки за повтор).
export const RARITY_RULES = {
  common: { coins: 120, shards: 30, dup: 5, pts: 1 },
  uncommon: { coins: 260, shards: 70, dup: 12, pts: 3 },
  rare: { coins: 520, shards: 150, dup: 25, pts: 7 },
  epic: { coins: 1100, shards: 320, dup: 60, pts: 15 },
  iconic: { coins: 2200, shards: 650, dup: 120, pts: 30 },
  sublime: { coins: 4200, shards: 1300, dup: 240, pts: 60 },
  legendary: { coins: null, shards: 2800, dup: 500, pts: 120 },
  divine: { coins: null, shards: null, dup: null, pts: 300 },
};
// Откуда картина этой редкости может прийти. Не указанные ступени — все каналы открыты.
const CHANNEL_OPEN = { pack: true, buy: true, craft: true, workshop: true, chest: true };
export const CHANNELS = Object.fromEntries(RARITIES.map((r) => [r, { ...CHANNEL_OPEN }]));
CHANNELS.legendary = { pack: true, buy: false, craft: true, workshop: true, chest: true };
CHANNELS.divine = { pack: false, buy: false, craft: false, workshop: false, chest: true };
export const PRICE_BADGE = { legendary: "Паки и Мастерская", divine: "Только Древо Эха" };

export function normalizeRarity(r) {
  if (typeof r === "string" && RARITY_RULES[r]) return r;
  if (typeof r === "string" && LEGACY_RARITY[r]) return LEGACY_RARITY[r];
  return "common";
}
export const rankOf = (r) => RARITY_FACE[normalizeRarity(r)].n;
export const rankIndex = (r) => RARITIES.indexOf(normalizeRarity(r));
export const channels = (r) => CHANNELS[normalizeRarity(r)];
export const coinPrice = (r) => RARITY_RULES[normalizeRarity(r)].coins;
export const shardPrice = (r) => RARITY_RULES[normalizeRarity(r)].shards;
export const dupShards = (r) => RARITY_RULES[normalizeRarity(r)].dup;
export const stylePoints = (r) => RARITY_RULES[normalizeRarity(r)].pts;
export const CRAFT = Object.fromEntries(RARITIES.map((r) => [r, RARITY_RULES[r].shards]));
export const DUP = Object.fromEntries(RARITIES.map((r) => [r, RARITY_RULES[r].dup]));
const craftable = () => RARITIES.filter((r) => RARITY_RULES[r].shards != null);
export const craftRuleText = () => craftable().map((r) => RARITY_RULES[r].shards + " " + RARITY_FACE[r].label.toLowerCase()).join(" · ");
export function craftSpanText() {
  const rs = craftable(); const a = rs[0], b = rs[rs.length - 1];
  return "от " + RARITY_RULES[a].shards + " (" + RARITY_FACE[a].label.toLowerCase() + ") до " + RARITY_RULES[b].shards + " (" + RARITY_FACE[b].label.toLowerCase() + ")";
}

/* ---------- паки: шансы, жалость, цены ---------- */
export const PACK_SIZE = 5;
const odds = (a, b, c, d, e, f, g) => ({ common: a, uncommon: b, rare: c, epic: d, iconic: e, sublime: f, legendary: g, divine: 0 });
export const PACK_ODDS = {
  intro: odds(68, 22, 7, 2.2, 0.6, 0.17, 0.03),
  std: odds(56.5, 24, 11.3, 5.1, 2.1, 0.75, 0.25),
  themed: odds(48, 26, 14, 7, 3.3, 1.2, 0.5),
  premium: odds(36.5, 28, 18, 10, 4.8, 2, 0.7),
};
// Паки подряд без порога. 15 без карты ≥ Знаковой — следующая карта ≥ Знаковой. 150 без Легендарной — следующая Легендарная.
export const PITY_PACKS = { iconic: 15, legendary: 150 };
export const freshPity = () => ({ sinceIconic: 0, sinceLegend: 0 });
export function rollRarity(oddsTable, rng = Math.random) {
  let x = rng() * 100;
  for (const k of RARITIES) {
    if (!CHANNELS[k].pack) continue;
    x -= oddsTable[k] || 0;
    if (x <= 0) return k;
  }
  return "common";
}
export function rollAtLeast(oddsTable, min, rng = Math.random) {
  const i0 = rankIndex(min);
  const keys = RARITIES.filter((k, i) => i >= i0 && CHANNELS[k].pack && (oddsTable[k] || 0) > 0);
  if (!keys.length) return normalizeRarity(min);
  let x = rng() * keys.reduce((s, k) => s + oddsTable[k], 0);
  for (const k of keys) { x -= oddsTable[k]; if (x <= 0) return k; }
  return keys[keys.length - 1];
}
/** Редкости одного пака. pity не меняется — счётчик закрывает commitPity по тем картам, которые игрок реально получил. */
export function planPackRarities(oddsTable, count, pity, guarantee = null, rng = Math.random) {
  const p = pity || freshPity();
  const out = [];
  let used = false;
  const legDue = (p.sinceLegend || 0) >= PITY_PACKS.legendary;
  const icoDue = (p.sinceIconic || 0) >= PITY_PACKS.iconic;
  for (let i = 0; i < count; i++) {
    if (!used && legDue) { out.push("legendary"); used = true; continue; }
    if (!used && icoDue) { out.push(rollAtLeast(oddsTable, "iconic", rng)); used = true; continue; }
    out.push(rollRarity(oddsTable, rng));
  }
  if (guarantee) {
    const g = rankIndex(guarantee);
    if (!out.some((r) => rankIndex(r) >= g)) {
      const up = RARITIES.find((k, i) => i >= g && CHANNELS[k].pack && (oddsTable[k] || 0) > 0) || RARITIES[g];
      out[out.length - 1] = up;
    }
  }
  return out;
}
export function commitPity(pity, rarities) {
  const hit = (min) => (rarities || []).some((r) => rankIndex(r) >= rankIndex(min));
  pity.sinceIconic = hit("iconic") ? 0 : (pity.sinceIconic || 0) + 1;
  pity.sinceLegend = hit("legendary") ? 0 : (pity.sinceLegend || 0) + 1;
  return pity;
}
/** Ролл редкостей пака и шаг счётчиков жалости. Общий для Магазина и Профиля. */
export function rollPackRarities(oddsTable, count, pity, guarantee = null, rng = Math.random) {
  const out = planPackRarities(oddsTable, count, pity, guarantee, rng);
  commitPity(pity, out);
  return out;
}
const packWord = (n) => plural(Math.abs(n), "пак", "пака", "паков");
export function pityText(pity) {
  const p = pity || freshPity();
  const line = (have, need, ready, wait) => { const n = need - (have || 0); return n <= 0 ? ready : wait + " " + n + " " + packWord(n); };
  return "Гарантия · " + line(p.sinceIconic, PITY_PACKS.iconic, "следующая карта — Знаковая или выше", "Знаковая или выше через")
    + " · " + line(p.sinceLegend, PITY_PACKS.legendary, "следующая карта — Легендарная", "Легендарная через");
}
export const PACK_PRICES = {
  intro: 200, masters: 550, museum: 1200, movement: 650, artist: 480,
  "t-mystery": 600, "t-love": 600, "t-myth": 600, "t-night": 600, "t-portrait": 600, "t-famous": 900,
  "s-autumn": 600, "s-xmas": 700, "s-ren": 800, "s-vg": 520,
};
export const packPrice = (id) => (id in PACK_PRICES ? PACK_PRICES[id] : id.startsWith("m-") ? PACK_PRICES.movement : id.startsWith("a-") ? PACK_PRICES.artist : undefined);
// Пак «Шедевры» в Profile — тот же пак, что в Store (masters): одна цена и одни шансы
export const PROFILE_PACK = "masters";

/* ---------- серия: заморозки и пополнение энергии (Profile) ---------- */
export const FREEZE_PRICE = 200, FREEZE_MAX = 2, REFILL_PRICE = 120;

/* ---------- учебные пути ---------- */
export const PATH_POINTS = 100, PATH_PRICE = 500;
// Программы с готовыми уроками. Кубизм бесплатный и открыт всегда; остальные направления — «Скоро».
export const PATH_PROGRAMS = { cubism: { free: true } }; // уроки кубизма — pages/path
export function pathAccess(m) { const p = PATH_PROGRAMS[m]; return p ? { open: true, free: !!p.free, soon: false } : { open: false, free: false, soon: true }; }

/* ---------- награды ---------- */
export const PATH_REWARD = { lesson: { first: { xp: 15, coins: 10 }, again: { xp: 5, coins: 2 } }, challenge: { first: { xp: 40, coins: 30 }, again: { xp: 5, coins: 2 } } };
export const pathReward = (type, first) => PATH_REWARD[type === "challenge" ? "challenge" : "lesson"][first ? "first" : "again"];
export const REVIEW_XP = 2; // верный ответ в повторении
export const QUIZ_ENERGY = 1; // старт квиза-повторения (Profile «Квиз · −1 ⚡» → review.html)
export const DEEP_REWARD = { xp: 15, coins: 5, bonus: { xp: 60, shards: 3, coins: 40 } };
export const TRIAL_ENTRY_SHARDS = 0; // вход в платные испытания Arena — бесплатно (энергия списывается как раньше)

/* ---------- прохождение узла пути ---------- */
// Есть порог (испытание) — засчитывается только score >= pass. Нет порога или нет вопросов (урок) — засчитывается.
export function isPass(data, score) {
  const q = data && (data.total ?? (data.tasks || data.quiz || []).length);
  if (!data || !q) return true;
  return typeof data.pass === "number" ? score >= data.pass : true;
}
