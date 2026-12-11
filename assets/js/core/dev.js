// Режим разработчика: всё отладочное работает только при ?dev=1 (запоминается в sessionStorage "hg-dev" до конца вкладки).
// ?dev=0 выключает. Без включённого режима отладочных функций в window нет: регистрировать их — только через exposeDev().
const KEY = "hg-dev";
export function isDev() {
  try {
    const q = new URLSearchParams(location.search).get("dev");
    if (q === "1") sessionStorage.setItem(KEY, "1");
    if (q === "0") sessionStorage.removeItem(KEY);
    return sessionStorage.getItem(KEY) === "1";
  } catch (e) { return false; }
}
export const DEV = isDev();
// Положить отладочный объект в window (только в dev-режиме). Возвращает true, если положили.
export function exposeDev(name, obj) { if (!isDev()) return false; window[name] = obj; return true; }
// Выполнить отладочную функцию только в dev-режиме; иначе вернуть fallback
export function devOnly(fn, fallback) { return isDev() ? fn() : fallback; }
