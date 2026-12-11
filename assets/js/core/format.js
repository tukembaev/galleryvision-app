// Даты и форматирование, общие для всех страниц.
// dayKey() — ЛОКАЛЬНЫЙ календарный день пользователя (getFullYear/getMonth/getDate), а не UTC (toISOString).
const pad = (n) => String(n).padStart(2, "0");
export function dayKey(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d);
  return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
}
// Ключ дня, сдвинутый на n календарных дней (n < 0 — в прошлое)
export function shiftDay(key, n) { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d + n)); }
// Сколько календарных дней от a до b (ключи dayKey); не зависит от перехода на летнее время
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split("-").map(Number), [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
}
export const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
