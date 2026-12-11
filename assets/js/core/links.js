// Внешние адреса и ссылки между страницами. Пустой адрес = «Скоро» (тост страницы).
// Заполните адрес — и ссылка на всех страницах станет рабочей и откроется в новой вкладке.
export const LINKS = {
  community: "", // Сообщество (Telegram-чат)
  x: "",         // Heart Gallery в X
  telegram: "",  // Heart Gallery в Telegram
  linkedin: "",  // Heart Gallery в LinkedIn
  report: "",    // Форма «Сообщите нам об ошибке»
};
export const SOON_TEXT = "Скоро";

// Пути внутри приложения (от корня приложения). Единственный список страниц для меню и ссылок.
export const PAGES = {
  home: "index.html", path: "pages/path/index.html", arena: "pages/arena/index.html", deep: "pages/deep/index.html",
  author: "pages/author/index.html", world: "pages/world/index.html", explore: "pages/explore/index.html",
  leaderboard: "pages/leaderboard/index.html", store: "pages/store/index.html", profile: "pages/profile/index.html",
};
// Относительный префикс от текущего документа до корня приложения ("" на лендинге, "../../" на pages/<имя>/)
export function rootPrefix() {
  if (typeof location === "undefined") return "";
  const appRoot = new URL("../../../", import.meta.url).pathname;
  const dir = location.pathname.replace(/[^/]*$/, "");
  if (!dir.startsWith(appRoot)) return appRoot;
  const depth = dir.slice(appRoot.length).split("/").filter(Boolean).length;
  return "../".repeat(depth);
}
export const pageHref = (key, query = "") => rootPrefix() + PAGES[key] + (query ? "?" + query : "");
// Страница автора: pages/author/index.html?artist=<id> (параметр artist читает pages/author/main.js)
export const authorHref = (artistId) => pageHref("author", artistId ? "artist=" + encodeURIComponent(artistId) : "");

// Привязка ссылок вида <a data-link="x">: адрес из LINKS; пустой — тост «Скоро» через toast страницы.
// Ссылки с data-act обрабатывает страница сама (адрес подставляется, если задан).
let clickBound = false;
export function bindLinks(toast, root = document) {
  root.querySelectorAll("a[data-link]").forEach((a) => {
    const url = LINKS[a.dataset.link] || "";
    if (url) { a.setAttribute("href", url); a.target = "_blank"; a.rel = "noopener noreferrer"; } else a.setAttribute("href", "#");
  });
  if (clickBound) return; clickBound = true;
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-link]"); if (!a || LINKS[a.dataset.link]) return;
    e.preventDefault(); if (!a.dataset.act && toast) toast(SOON_TEXT);
  });
}
