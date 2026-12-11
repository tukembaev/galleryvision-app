// Счётчики шапки из единого состояния: серия дней (чипы во всех шапках). Разметка и классы не меняются —
// меняется только число внутри существующего элемента. Обновляется при загрузке и при любом изменении состояния (в т. ч. с другой вкладки).
import { get, subscribe, userName, userLetter } from "./state.js";
import { plural } from "./format.js";

const setLastText = (el, v) => { for (let i = el.childNodes.length - 1; i >= 0; i--) { const n = el.childNodes[i]; if (n.nodeType === 3) { n.data = String(v); return; } } };
// Аватар и имя пользователя — из state.user (во всех шапках)
export function fillUser() {
  const name = userName(), letter = userLetter(name);
  document.querySelectorAll(".site-header .avatar-sm, .site-header .avatar").forEach((a) => { a.textContent = letter; a.title = name; });
}
export function fillHeader(s = get()) {
  fillUser();
  const n = s.streak || 0;
  const chipN = document.getElementById("streak-chip-n");
  if (chipN) chipN.textContent = n;
  else { const chip = document.getElementById("streak-chip"); const sp = chip && chip.querySelector(":scope > span:last-child"); if (sp) sp.textContent = n; }
  document.querySelectorAll("a.streak-chip").forEach((a) => { setLastText(a, n); if (a.title && a.title.startsWith("Серия")) a.title = "Серия: " + n + " " + plural(n, "день", "дня", "дней"); });
  document.querySelectorAll('.flame[title="Серия дней подряд"]').forEach((f) => setLastText(f, n));
}
let bound = false;
export function bindHeader() { if (bound) return; bound = true; fillHeader(); subscribe((s) => fillHeader(s)); }
