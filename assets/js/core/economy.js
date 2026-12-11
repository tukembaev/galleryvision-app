// Единые правила экономики пользователя: цены, редкости, шансы паков, награды, энергия, уровень по XP, серия дней.
// Все страницы (Store, Profile, Arena, Deep, Path) берут числа только отсюда. Очки рейтинга Leaderboard — отдельно, в pages/leaderboard.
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

/* ---------- редкости: цены и правила (значения Store, шаг 6) ---------- */
// Ключи общие для Store и Profile; подписи («Необычная»/«Редкая»…) остаются на страницах.
export const RARITIES = ["common", "rare", "superrare", "mythic", "legendary"];
export const RARITY_RULES = {
  common: { pts: 1, coins: 120, shards: 30, dup: 5 },
  rare: { pts: 3, coins: 260, shards: 70, dup: 12 },
  superrare: { pts: 7, coins: 520, shards: 150, dup: 25 },
  mythic: { pts: 20, coins: 1100, shards: 320, dup: 60 },
  legendary: { pts: 50, coins: 2400, shards: 700, dup: 150 },
};
export const coinPrice = (r) => RARITY_RULES[r].coins; // покупка картины за монеты
export const shardPrice = (r) => RARITY_RULES[r].shards; // покупка / крафт за осколки
export const dupShards = (r) => RARITY_RULES[r].dup; // повтор превращается в осколки
export const stylePoints = (r) => RARITY_RULES[r].pts; // очки стиля Store (не рейтинг Leaderboard)
export const CRAFT = Object.fromEntries(RARITIES.map((r) => [r, RARITY_RULES[r].shards]));
export const DUP = Object.fromEntries(RARITIES.map((r) => [r, RARITY_RULES[r].dup]));

/* ---------- паки: шансы и цены ---------- */
export const PACK_SIZE = 5;
export const PACK_ODDS = {
  intro: { common: 60, rare: 28, superrare: 9, mythic: 2.5, legendary: 0.5 },
  std: { common: 45, rare: 30, superrare: 16, mythic: 7, legendary: 2 },
  premium: { common: 20, rare: 32, superrare: 28, mythic: 14, legendary: 6 },
  themed: { common: 38, rare: 30, superrare: 20, mythic: 9, legendary: 3 },
};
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
