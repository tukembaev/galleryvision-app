// Меню разделов: точная копия блока .pm из pages/arena/index.html (кнопка .cmdk + панель .pm-pop). Стили — assets/css/nav.css.
// Разметка страницы: <div data-navmenu="arena"></div> (+ data-nav-mode). Модуль сам подставляет меню при подключении;
// для динамических шапок (Path) вызывается mountNav() вручную.
import { PAGES, pageHref } from "./links.js";

// Порядок пунктов — по заданию. b — название, small — подпись (подписи прежние; у «Главной» — «Heart Gallery»)
export const NAV_ITEMS = [
  { key: "home", name: "Главная", sub: "Heart Gallery" },
  { key: "path", name: "Учебный путь", sub: "Изучайте картины" },
  { key: "arena", name: "Арена", sub: "Испытания и тренировка" },
  { key: "deep", name: "Глубокое изучение", sub: "История одной картины" },
  { key: "author", name: "Автор", sub: "Музей художника" },
  { key: "world", name: "Галерея мира", sub: "Лента коллекций" },
  { key: "explore", name: "Обзор", sub: "Поиск карточек" },
  { key: "store", name: "Магазин", sub: "Картины, паки, пути" },
  { key: "workshop", name: "Мастерская", sub: "Сундуки и трансмутация" },
  { key: "profile", name: "Профиль", sub: "Коллекция и статистика" },
];
const ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>';

export function navHTML(current) {
  const cur = NAV_ITEMS.find((i) => i.key === current);
  return '<div class="pm">' +
    '<button class="cmdk" id="proj-btn" type="button" aria-haspopup="true" aria-expanded="false">' + ICON + '<span class="lbl">' + (cur ? cur.name : "Разделы") + "</span><kbd>Разделы</kbd></button>" +
    '<nav class="pm-pop" id="proj-menu" hidden aria-label="Разделы Heart Gallery">' +
    NAV_ITEMS.map((i) => '<a' + (i.key === current ? ' class="cur" aria-current="page"' : "") + ' href="' + pageHref(i.key) + '"><b>' + i.name + "</b><small>" + i.sub + "</small></a>").join("") +
    "</nav></div>";
}

function wire(root) {
  const btn = root.querySelector("#proj-btn"), menu = root.querySelector("#proj-menu");
  const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); });
  document.addEventListener("click", (e) => { if (!root.contains(e.target) || e.target.closest("a")) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
}

// Подставить меню вместо каждого <div data-navmenu="…">. Режимы: replace (по умолчанию — вместо блока), left (рядом с логотипом слева:
// предыдущий элемент и меню оборачиваются в .pm-left), float (фиксированно сверху справа), inline (внутри контейнера как есть).
export function mountNav(scope = typeof document !== "undefined" ? document : null) {
  if (!scope) return;
  scope.querySelectorAll("[data-navmenu]").forEach((ph) => {
    const current = ph.dataset.navmenu, mode = ph.dataset.navMode || "replace";
    const t = document.createElement("template"); t.innerHTML = navHTML(current); const pm = t.content.firstElementChild;
    if (mode === "float") pm.classList.add("pm-float");
    if (mode === "left") {
      const prev = ph.previousElementSibling; const wrap = document.createElement("div"); wrap.className = "pm-left";
      prev.replaceWith(wrap); wrap.append(prev, pm); ph.remove();
    } else ph.replaceWith(pm);
    wire(pm);
  });
}
if (typeof document !== "undefined") mountNav();
export { PAGES };
