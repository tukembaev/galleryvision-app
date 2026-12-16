// Юнит-тест шага 7 (без браузера): меню, ссылки, пользователь, dev-режим. Запуск: node tools/test-nav.mjs
import fs from "node:fs";
process.env.TZ = "Asia/Bishkek";
const core = "../assets/js/core/";
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log("FAIL: " + n); } };
const eq = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")");
const src = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
class FakeStorage { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }

/* 1. меню: порядок и названия, активный пункт, пути существуют */
const Nav = await import(core + "nav.js"); const L = await import(core + "links.js");
eq(Nav.NAV_ITEMS.map((i) => i.name), ["Главная", "Учебный путь", "Арена", "Глубокое изучение", "Автор", "Галерея мира", "Обзор", "Магазин", "Мастерская", "Профиль"], "меню: пункты и порядок");
for (const i of Nav.NAV_ITEMS) ok(fs.existsSync(new URL("../" + L.PAGES[i.key], import.meta.url)), "меню: страница существует " + i.key);
const html = Nav.navHTML("arena");
ok((html.match(/class="cur"/g) || []).length === 1 && /class="cur" aria-current="page" href="[^"]*pages\/arena\/index.html"/.test(html), "меню: подсвечен ровно один пункт — текущий");
ok(/<div class="pm"><button class="cmdk" id="proj-btn"/.test(html) && /<nav class="pm-pop" id="proj-menu" hidden aria-label="Разделы Heart Gallery">/.test(html) && /<b>Арена<\/b><small>Испытания и тренировка<\/small>/.test(html), "меню: разметка как в Arena (.pm / .cmdk / .pm-pop, <b> + <small>)");
const css = src("assets/css/nav.css");
for (const rule of [".pm-pop a:hover{background:var(--bg-hover)}", ".pm-pop a.cur{background:var(--bg-soft)}", ".pm-pop b{font-size:13px;font-weight:500}"]) ok(css.includes(rule), "nav.css: правило 1:1 " + rule);
for (const p of ["arena", "author", "deep"]) { const s = src("pages/" + p + "/style.css"); ok(!/\.pm-pop|^\.pm\{|^\.cmdk\{/m.test(s), p + ": своя копия CSS меню удалена"); ok(src("pages/" + p + "/index.html").includes('data-navmenu="' + p + '"'), p + ": меню из core/nav.js"); }
for (const [p, k] of [["explore", "explore"], ["world", "world"], ["profile", "profile"], ["store", "store"], ["workshop", "workshop"]]) ok(src("pages/" + p + "/index.html").includes('data-navmenu="' + k + '"') && src("pages/" + p + "/index.html").includes("core/nav.js"), p + ": меню добавлено");
ok(src("index.html").includes('data-navmenu="home"') && src("pages/path/assets/ui.js").includes('data-navmenu="path"'), "лендинг и Path: меню добавлено");

/* 2. Автор */
ok(L.authorHref("vangogh").endsWith("pages/author/index.html?artist=vangogh"), "authorHref: формат pages/author/index.html?artist=<id>");
ok(/q\.get\("artist"\)/.test(src("pages/author/main.js")), "Author читает параметр artist");
for (const f of ["assets/js/painting-modal.js", "pages/deep/main.js", "pages/path/node.js"]) ok(src(f).includes("authorHref("), "ссылка на Автора: " + f); // World: ссылка на автора — в общей модалке картины (шаг 8)
const { ARTISTS: CAT } = await import(core + "../catalog/artists.js"); const { ARTISTS: PA } = await import("../pages/path/assets/data.js");
const ids = new Set(CAT.map((a) => a.id)); eq(Object.keys(PA).filter((k) => !ids.has(k)), [], "Path: все художники узлов есть в каталоге (id для ?artist=)");
ok(ids.has("vangogh") && ids.has("hokusai"), "Deep: vangogh и hokusai есть в каталоге");

/* 3. Пользователь */
globalThis.localStorage = new FakeStorage(); const St = await import(core + "state.js"); St._setup({ storage: new FakeStorage(), win: null });
eq([St.userName(), St.userLetter()], ["lilrain", "L"], "user: lilrain / L");
St.setUserName("Ариф"); eq([St.userName(), St.userLetter()], ["Ариф", "А"], "user: буква берётся от имени"); St.setUserName("lilrain");
ok(!/Ариф Тукембаев/.test(src("pages/world/index.html")) && src("pages/world/index.html").includes('title="lilrain">L<'), "World: хардкод «А» / «Ариф Тукембаев» убран");
for (const f of ["pages/arena/assets/data.js", "pages/arena/assets/home.js", "pages/arena/assets/trials.js", "pages/deep/assets/community.js"]) ok(!/["']lilrain["']/.test(src(f)), "имя из state: " + f);
ok(src("assets/js/core/header.js").includes("fillUser"), "header.js: аватар из state");

/* 4. ссылки */
ok(Object.keys(L.LINKS).every((k) => typeof L.LINKS[k] === "string"), "links.js: адреса — строки"); ok(L.SOON_TEXT === "Скоро", "links.js: тост «Скоро»");
for (const f of ["pages/explore/index.html", "pages/world/index.html", "pages/profile/index.html", "pages/world/main.js"]) ok(!/href="#"/.test(src(f)), "нет href=\"#\": " + f);

/* 5. dev-режим */
globalThis.sessionStorage = new FakeStorage(); globalThis.location = { search: "" };
let Dev = await import(core + "dev.js?a"); eq([Dev.isDev(), Dev.exposeDev("__x", {}), globalThis.window?.__x], [false, false, undefined], "dev: без ?dev=1 выключен");
globalThis.location = { search: "?dev=1" }; ok(Dev.isDev() && sessionStorage.getItem("hg-dev") === "1", "dev: ?dev=1 включает и запоминает");
globalThis.location = { search: "" }; ok(Dev.isDev(), "dev: помнит в sessionStorage"); globalThis.location = { search: "?dev=0" }; ok(!Dev.isDev() && sessionStorage.getItem("hg-dev") === null, "dev: ?dev=0 выключает");
globalThis.window = {}; globalThis.location = { search: "?dev=1" }; ok(Dev.exposeDev("__hg", { a: 1 }) && window.__hg.a === 1, "dev: exposeDev кладёт в window только в dev"); globalThis.location = { search: "?dev=0" }; delete window.__hg; Dev.isDev(); ok(!Dev.exposeDev("__hg", {}) && !("__hg" in window), "dev: без dev в window ничего нет");
for (const f of ["pages/profile/main.js", "pages/explore/main.js", "pages/store/main.js"]) ok(!/window\.__(hg|store)\s*=/.test(src(f)) && src(f).includes("exposeDev("), "window.__hg/__store только через exposeDev: " + f);
{ // Store dev() и Path devUnlock без dev ничего не делают
  St.resetAll(); const SS = await import("../pages/store/assets/state.js"); const PS = await import("../pages/path/assets/store.js"); const s = St.get();
  const c0 = s.coins; SS.dev("coins"); eq(s.coins, c0, "Store dev(): без ?dev=1 монеты не меняются");
  PS.devUnlock(true); ok(!s.pathProgress.unlockAll, "Path devUnlock: без dev ничего не делает");
  s.pathProgress.unlockAll = true; const PD = await import("../pages/path/assets/data.js"); eq(PS.status(PD.NODES[5]), "locked", "Path: сохранённый unlockAll без dev не открывает узлы"); s.pathProgress.unlockAll = false;
  globalThis.location = { search: "?dev=1" }; Dev.isDev(); const c1 = s.coins; SS.dev("coins"); eq(s.coins, c1 + 1000, "Store dev(): с ?dev=1 +1000 монет"); PS.devUnlock(true); ok(s.pathProgress.unlockAll && PS.status(PD.NODES[5]) === "available", "Path devUnlock: с ?dev=1 работает"); PS.devUnlock(false);
}
ok(src("pages/path/assets/ui.js").includes('export { isDev }') && !/function isDev/.test(src("pages/path/assets/ui.js")), "Path: isDev из core/dev.js");

/* 6. шаг 8: без битв, общий компонент карточки, общая модалка картины */
{
  const exists = (p) => fs.existsSync(new URL("../" + p, import.meta.url));
  ok(!exists("pages/arena/assets/battles.js") && !/battles|Битв|битв/.test(src("pages/arena/main.js") + src("pages/arena/index.html") + src("hub.html") + src("assets/js/core/nav.js")), "шаг 8: битвы убраны (arena, hub, меню)");
  ok(!exists("pages/store/assets/cards.js") && !exists("pages/profile/assets/cards.js") && src("pages/store/main.js").includes("../../assets/js/cards.js") && src("pages/profile/main.js").includes("../../assets/js/cards.js"), "шаг 8: один общий assets/js/cards.js для Store и Profile");
  const cards = src("assets/js/cards.js"), build = cards.slice(cards.indexOf("export async function buildCard"), cards.indexOf("const stills = new Map()"));
  ok(!/HEART/.test(build), "шаг 8: на карточке нет HEART / HEART GALLERY");
  const C = await import("../assets/js/catalog/index.js"), keys = C.MOVEMENTS.map((m) => m.key);
  const fontsBlock = cards.slice(cards.indexOf("export const TITLE_FONTS = {"), cards.indexOf("const DEFAULT_TITLE_FONT"));
  ok(keys.length === 20 && keys.every((k) => new RegExp("\\b" + k + ": \\{ fam: ").test(fontsBlock)), "шаг 8: у каждого из 20 направлений свой шрифт названия");
  const fams = [...fontsBlock.matchAll(/fam: "([^"]+)"/g)].map((m) => m[1]);
  ok(new Set(fams).size === fams.length, "шаг 8: шрифты названий не повторяются");
  for (const p of ["store", "profile", "workshop"]) ok(src("pages/" + p + "/index.html").includes("family=Ruslan+Display"), "шаг 8: шрифты названий подключены: " + p);
  for (const p of ["store", "profile", "explore", "author", "world", "deep", "workshop"]) { ok(src("pages/" + p + "/index.html").includes("assets/css/painting-modal.css"), "шаг 8: стили модалки: " + p); ok(src("pages/" + p + "/main.js").includes("assets/js/painting-modal.js"), "шаг 8: модалка картины: " + p); }
  ok(src("assets/js/painting-modal.js").includes('pageHref("workshop")') && !src("assets/js/painting-modal.js").includes('data-link="workshop"'), "workshop: в модалке реальная ссылка вместо заглушки");
  ok(!/id="panel"/.test(src("pages/explore/index.html")) && !exists("pages/author/assets/panel.js") && !/renderDetail/.test(src("pages/world/main.js")), "шаг 8: боковые панели и страница картины убраны");
  ok(!/id="modal"/.test(src("pages/store/index.html") + src("pages/profile/index.html")), "шаг 8: свои модалки Store / Profile заменены общей");
  ok(!/rays-spin|halo-pulse/.test(src("assets/css/cards.css")) && !/particles: \{/.test(cards), "шаг 8: без лучей и частиц у эпических / легендарных");
}

console.log((fail ? "FAILED: " : "OK: ") + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
