# INVENTORY — инвентаризация прототипов Gallery Vision (Heart Gallery)

> Шаг 1: только чтение. Источник: `/workspace/gv-src/galleryvision/` (не изменялся; сверка md5-манифеста до/после — в итоговом отчёте шага). Дата снимка: 2026-12-11. Ссылки вида `файл:строка` — строки исходника.

## Сводка

Всего файлов: **171** (без `.DS_Store`): 73 webp, 67 js, 16 css, 14 html (13 страниц + корневой лаунчер `index.html`), 1 `start.command`. Страниц-прототипов: **13** (по одной в 9 папках + 4 в `heart-gallery-path`) плюс корневой лаунчер.

| Папка | Файлов | Размер | webp, шт | webp, размер | Страниц |
|---|---:|---:|---:|---:|---:|
| heart-gallery | 7 | 624.9 КБ | 4 | 586.7 КБ | 1 |
| heart-gallery-explore | 5 | 147.1 КБ | 0 | 0.0 КБ | 1 |
| heart-gallery-world | 5 | 155.3 КБ | 0 | 0.0 КБ | 1 |
| heart-gallery-profile | 59 | 4.33 МБ | 53 | 4.14 МБ | 1 |
| heart-gallery-store | 17 | 1.90 МБ | 8 | 1.60 МБ | 1 |
| heart-gallery-path | 23 | 734.0 КБ | 4 | 538.8 КБ | 4 |
| heart-gallery-arena | 16 | 267.8 КБ | 2 | 54.2 КБ | 1 |
| heart-gallery-leaderboard | 11 | 119.3 КБ | 0 | 0.0 КБ | 1 |
| heart-gallery-deep | 13 | 266.5 КБ | 1 | 97.7 КБ | 1 |
| heart-gallery-author | 13 | 228.2 КБ | 1 | 97.7 КБ | 1 |
| (корень) index.html + start.command | 2 | 3.6 КБ | 0 | 0 | 1 (лаунчер) |
| **Итого** | **171** | **8.72 МБ** | **73** | **7.09 МБ** | 13 + лаунчер |

Условные обозначения: «История браузера» = использование History API (`pushState`/`replaceState`/`popstate`), которое по правилу 4 нужно будет заменить/убрать при сборке. «`window.__ready`» — флаг готовности страницы (полезен для скриншот-тестов). Размеры считаются по байтам файлов; «строк» — число строк по `\n`.

## Корень

`index.html` (3,4 КБ, стили внутри `<style>`) — лаунчер из **9** карточек: `./heart-gallery/`, `-explore`, `-profile`, `-store`, `-world`, `-path`, `-arena`, `-leaderboard`, `-deep` (строки 85–137 исходника, все ведут на `…/index.html`). **`heart-gallery-author` в лаунчере отсутствует.** Шрифты — системные, CDN нет, localStorage нет, JS нет. `start.command` (276 Б): bash, `cd` в свою папку, ищет свободный порт начиная с 8000 через `lsof`, открывает браузер (`open`, macOS) и запускает `python3 -m http.server $PORT`.

## heart-gallery

Лендинг «Heart Gallery»: hero, «Как это работает», возможности, интерактивный разбор картины «Большая волна» по слоям (scroll-driven, библиотека motion), пути, CTA.

**Страницы (.html):** `index.html`

**JS-модули (1):**

| Файл | Строк | Размер |
|---|---:|---:|
| `main.js` | 126 | 6.3 КБ |

**CSS (1):** `style.css` (253 стр., 18.0 КБ)

**Изображения:** 4 шт., 586.7 КБ — `assets/full.webp` и `layer1–3.webp` (слои разбора), подключаются в `index.html:113-116`

`assets/full.webp` 205.9 КБ, `assets/layer1.webp` 116.8 КБ, `assets/layer2.webp` 115.7 КБ, `assets/layer3.webp` 148.3 КБ

**Внешние ресурсы (CDN):**
- `https://cdn.jsdelivr.net/npm/motion@11.18.2/+esm` — ES-импорт в `main.js:2` (единственное использование motion во всей серии)
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist 300..700, Geist Mono 400;500, Instrument Serif ital (`index.html:10`)

**localStorage / sessionStorage:**
- нет (ни `localStorage`, ни `sessionStorage`)

**Query-параметры / hash:**
- query-параметров нет; только якоря: `#top`, `#how`, `#features`, `#analysis`, `#paths`, `#cta` (`index.html:17-19,32,195-196`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- нет: ссылок на другие папки в странице нет (все `href` — внутренние якоря). На лендинг ссылаются почти все остальные папки (см. ниже).

**Заметки:**
- Меню разделов (`#proj-menu`) нет. `window.__ready` нет.

## heart-gallery-explore

«Обзор»: карта стилей/картин (canvas, pan/zoom, режимы раскладки), поиск, подборки, детальная панель картины. Использует тот же каталог, что и world (`assets/data.js` побайтово совпадает).

**Страницы (.html):** `index.html`

**JS-модули (3):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/art.js` | 120 | 13.2 КБ |
| `assets/data.js` | 248 | 63.6 КБ |
| `main.js` | 651 | 45.3 КБ |

**CSS (1):** `style.css` (179 стр., 15.5 КБ)

**Изображения:** нет (картины рисуются в canvas из `assets/art.js` (процедурные «мок»-изображения))

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond ital 500 (`index.html`)

**localStorage / sessionStorage:**
- `hg-explore-collection` — JSON-массив id картин, добавленных в коллекцию (`main.js:482-483,512`)

**Query-параметры / hash:**
- `?p=<id картины из world/PAINTINGS>` — открыть карточку (`main.js:646-647`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- `../heart-gallery/index.html` (`index.html:19`)
- `../heart-gallery-profile/index.html?tab=stats` (`index.html:28`, чип серии), `?tab=overview` (`index.html:29`, аватар)
- `../heart-gallery-world/index.html` (`index.html:48`, `main.js:411`) и `../heart-gallery-world/index.html?p=<id>` (`main.js:495`), `?shelf=<slug>` (`main.js:411`)

**Заметки:**
- Нет `#proj-menu`. `window.__ready` и `window.__hg` (отладочный объект: `view/items/real/select`…) — `main.js:649-650`.
- В шапке жёстко прописаны серия «3» (`index.html:28`) и аватар `lilrain` (`index.html:29`).

## heart-gallery-world

«Галерея мира»: лента коллекций/полок, каталог 180 картин, поиск, фильтры по стилю/жанру, глобус, детальная страница картины, лайки.

**Страницы (.html):** `index.html`

**JS-модули (3):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/art.js` | 116 | 12.9 КБ |
| `assets/data.js` | 248 | 63.6 КБ |
| `main.js` | 448 | 50.4 КБ |

**CSS (1):** `style.css` (269 стр., 25.1 КБ)

**Изображения:** нет (картины рисуются в canvas (`assets/art.js`))

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond 500 (`index.html`)

**localStorage / sessionStorage:**
- `hg-world-likes-v1` — JSON-массив id лайкнутых картин (`main.js:38-51`; при первом запуске засевается мок-данными)

**Query-параметры / hash:**
- `?p=<id>` — детальная страница (`main.js:312,435`)
- `?q=<текст>`, `?shelf=<slug>` — список/полка (`main.js:229,313`)
- `?sort=` (по умолчанию `liked`), `?f=` (`all`), `?t=` — сортировка и фильтры (`main.js:233`)
- навигация: `history.replaceState` (`main.js:273`), `popstate` (`main.js:322`), `navigate(u.href)` (`main.js:414,419`) — **История браузера**

**Ссылки на другие папки (`../heart-gallery-*`):**
- нет: исходящих `../heart-gallery-*` нет (логотип `index.html:17` ведёт на свой `index.html`). На world ссылаются explore, deep, path, store.

**Заметки:**
- Нет `#proj-menu`, нет ссылок в другие проекты. Пользователь в шапке: «Ариф Тукембаев» (`index.html:24`), серия «1» (`index.html:23`).

## heart-gallery-profile

«Профиль»: обзор, карточки (28 карточек коллекции, 3D-карточки на three.js), понравившиеся, статистика; кошелёк, энергия, серия, ежедневный подарок, открытие 3D-пака.

**Страницы (.html):** `index.html`

**JS-модули (3):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/cards.js` | 1371 | 65.4 КБ |
| `assets/collection.js` | 177 | 28.9 КБ |
| `main.js` | 525 | 44.3 КБ |

**CSS (2):** `assets/cards.css` (591 стр., 26.1 КБ), `style.css` (293 стр., 22.5 КБ)

**Изображения:** 53 шт., 4.14 МБ — 53 webp в `assets/img/` (карточки, портреты художников); 4 побайтово совпадают с path (starry, sunrise, scream, blacksquare), 4 — со store (pearl, starry, vangogh, vermeer)

**Внешние ресурсы (CDN):**
- `https://cdn.jsdelivr.net/npm/three@0.185.0/build/three.module.js` и `…/three@0.185.0/examples/jsm/` — importmap (`index.html:13`), используется в `assets/cards.js:5-6`
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond 500, Montserrat 600;700;800, Noto Serif JP 600 (`index.html:10`)

**localStorage / sessionStorage:**
- `hg-profile-v1` — всё состояние профиля (монеты, осколки, энергия, серия, XP, коллекция, лайки, прогресс стилей) (`main.js:6,65-66`)

**Query-параметры / hash:**
- `?tab=overview|cards|liked|stats` + алиасы `boards→cards, streak→stats, libraries→overview, credited→overview` (`main.js:104-114`)
- `?vis=` (`all`), `?sort=` (`new`), `?view=` (`grid`) (`main.js:112-114`)
- **История браузера**: `pushState`/`replaceState` (`main.js:124`), `popstate` (`main.js:127`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- нет: исходящих `../heart-gallery-*` нет. Логотип — `index.html?tab=overview` (`index.html:19`).

**Заметки:**
- Нет `#proj-menu`. `window.__hg = {state, reset}` (`main.js:524`) — dev-сброс; `window.__ready` (`main.js:522`).
- При загрузке показывает «Проверяем сессию…» (в `index.html`), контент `#app` скрыт до готовности.

## heart-gallery-store

«Магазин»: вкладки Картины / Паки / Пути; экономика (монеты, осколки, очки стиля по направлениям); каталог 107 работ; 23 пака; 3D-открытие пака (three.js); достижения.

**Страницы (.html):** `index.html`

**JS-модули (6):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/base-cards.js` | 177 | 28.9 КБ |
| `assets/cards.js` | 1392 | 67.3 КБ |
| `assets/data.js` | 321 | 67.1 КБ |
| `assets/gen.js` | 93 | 10.0 КБ |
| `assets/state.js` | 87 | 7.1 КБ |
| `main.js` | 600 | 64.7 КБ |

**CSS (2):** `assets/cards.css` (591 стр., 26.1 КБ), `assets/store.css` (399 стр., 32.4 КБ)

**Изображения:** 8 шт., 1.60 МБ — 8 webp: 4 в `assets/img/` (используются) + 4 в `assets/` (`pearl/starry/vangogh/vermeer.webp` — большие версии, **ни одной ссылки на них нет**)

`assets/img/pearl.webp` 114.6 КБ, `assets/img/starry.webp` 264.4 КБ, `assets/img/vangogh.webp` 85.5 КБ, `assets/img/vermeer.webp` 21.1 КБ, `assets/pearl.webp` 254.4 КБ, `assets/starry.webp` 459.7 КБ, `assets/vangogh.webp` 376.5 КБ, `assets/vermeer.webp` 64.3 КБ

**Внешние ресурсы (CDN):**
- `three@0.185.0` через importmap (`index.html:12`), как в profile
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Montserrat 600;700;800, Noto Serif JP 600 (`index.html:9`)

**localStorage / sessionStorage:**
- `hg-store-v2` — состояние магазина, `{v:2, coins, shards, owned, pts, paths, hist, packs, ach…}` (`assets/state.js:3,15-16`)
- читает (только чтение) `hg-path-v1` из path — прогресс учебного пути по кубизму (`main.js:453-457`)

**Query-параметры / hash:**
- `?tab=paintings|packs|paths` (`main.js:97,594-597`; табы `index.html:26-28`)
- `?dev=1` — dev-панель (`main.js:10,550-556`)
- **История браузера**: `replaceState` (`main.js:97`), `popstate` (`main.js:597`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- `../heart-gallery/index.html` (`index.html:17`)
- `../heart-gallery-profile/index.html`, `../heart-gallery-explore/index.html`, `../heart-gallery-path/index.html` (футер, `index.html:63`)
- **динамический импорт чужого кода:** `import("../heart-gallery-path/assets/data.js")` (`main.js:456`); ссылка `../heart-gallery-path/index.html` (`main.js:464`)

**Заметки:**
- Нет `#proj-menu` (навигация — футер `index.html:60-64`).
- Dev: `window.__store` (`main.js:598`), `window.__lastPack` (`main.js:432`), `window.__ready` (`main.js:599`); панель «Сбросить всё», «+1 000 монет», «+300 осколков», «+25 очков стиля» (`main.js:553-554,586-587`).
- Единственная связь через данные (код+localStorage) с path: store импортирует `path/assets/data.js` и читает `hg-path-v1`.

## heart-gallery-path

Учебный путь «Кубизм»: карта 14 разделов / 120 узлов (`index.html`), страница узла-урока/испытания (`node.html`), повторение по Лейтнеру (`review.html`), коллекция изученных картин (`collection.html`). Общие `assets/` + отдельные css на страницу.

**Страницы (.html):** `index.html`, `node.html`, `review.html`, `collection.html`

**JS-модули (10):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/art.js` | 120 | 13.2 КБ |
| `assets/data.js` | 150 | 29.8 КБ |
| `assets/pic.js` | 59 | 6.9 КБ |
| `assets/quiz.js` | 108 | 12.8 КБ |
| `assets/store.js` | 72 | 5.2 КБ |
| `assets/ui.js` | 107 | 11.7 КБ |
| `collection.js` | 69 | 10.4 КБ |
| `main.js` | 154 | 14.5 КБ |
| `node.js` | 173 | 19.0 КБ |
| `review.js` | 92 | 12.3 КБ |

**CSS (5):** `assets/base.css` (141 стр., 11.3 КБ), `collection.css` (69 стр., 5.7 КБ), `node.css` (213 стр., 15.9 КБ), `review.css` (81 стр., 6.4 КБ), `style.css` (163 стр., 13.1 КБ)

**Изображения:** 4 шт., 538.8 КБ — 4 webp в `assets/img/` (starry, sunrise, scream, blacksquare — идентичны profile); остальные 38 картин пути рисуются в canvas (`assets/art.js`/`pic.js`)

`assets/img/blacksquare.webp` 91.7 КБ, `assets/img/scream.webp` 105.2 КБ, `assets/img/starry.webp` 264.4 КБ, `assets/img/sunrise.webp` 77.4 КБ

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond ital 500 (`index.html:9`, `node.html:9` …)
- (motion/three не используются)

**localStorage / sessionStorage:**
- `hg-path-v1` (localStorage) — `{v:1, done, attempts, xp, coins:120, seen, boxes, unlockAll, log, days}` (`assets/store.js:3,7,9-10`)
- sessionStorage: `hg-just` (результат только что пройденного узла, `node.js:88`, `main.js:12-13`), `hg-coll-f` (фильтры коллекции, `collection.js:9-10,35`), `hg-dev` и `hg-dev-open` (dev-панель, `assets/ui.js:87-97`)

**Query-параметры / hash:**
- `node.html?id=<s01n01…s14n07>` — узел (120 id; `node.js:9`). Без валидного `id` узел не строится
- `?dev=1|0` на любой странице — dev-панель (`assets/ui.js:87`)
- `index.html#current` — прокрутка к текущему узлу (`main.js:151`, `assets/ui.js:34-35`)
- history API в path **не используется**

**Ссылки на другие папки (`../heart-gallery-*`):**
- `../heart-gallery/index.html` (`assets/ui.js:33`, `assets/data.js:147`)
- `PROJECTS` (`assets/data.js:146-148`): Главная, Магазин, Мир, Профиль, Обзор — 5 ссылок (arena, leaderboard, deep, author в меню **нет**)
- внутренние: `index.html`, `review.html`, `collection.html`, `node.html`, `node.js:159 location.href="index.html"`

**Заметки:**
- Меню `#proj-menu` есть, но другой разметки (`div.proj-menu[role=menu]`, генерируется в `assets/ui.js:44-45`), а не `nav.pm-pop`.
- Dev-панель `details#dev` с кнопками: открыть все узлы, пройти текущий, пройти до раздела, +1 день к повторению, сбросить прогресс (`assets/ui.js:88-109`). `window.__ready` — `main.js:152`, `node.js:18,30`, `review.js:27`, `collection.js:68`.
- Серия считается из `S.days` (`store.js:33`): на чистом localStorage = 0.

## heart-gallery-arena

«Арена»: Главная, Друзья, Битвы, Испытания, Тренировка (`tab`). Квизы, дуэли, башня знаний, ежедневные задания; всё на мок-данных, состояние только в памяти.

**Страницы (.html):** `index.html`

**JS-модули (12):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/art.js` | 87 | 10.5 КБ |
| `assets/battles.js` | 129 | 16.6 КБ |
| `assets/data.js` | 200 | 31.2 КБ |
| `assets/flows.js` | 26 | 3.3 КБ |
| `assets/friends.js` | 60 | 6.8 КБ |
| `assets/gen.js` | 93 | 10.0 КБ |
| `assets/home.js` | 118 | 15.3 КБ |
| `assets/quiz.js` | 154 | 14.5 КБ |
| `assets/train.js` | 165 | 19.2 КБ |
| `assets/trials.js` | 65 | 11.9 КБ |
| `assets/ui.js` | 79 | 8.7 КБ |
| `main.js` | 40 | 2.5 КБ |

**CSS (1):** `style.css` (448 стр., 57.8 КБ)

**Изображения:** 2 шт., 54.2 КБ — 2 webp (`starry.webp` 420×336, `pearl.webp` 420×497) — уменьшенные версии, отличаются от profile/store/deep

`assets/img/pearl.webp` 12.5 КБ, `assets/img/starry.webp` 41.7 КБ

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond 500, Montserrat 600;700;800, Noto Serif JP 600 (`index.html`)

**localStorage / sessionStorage:**
- **нет** — состояние (`coins:1240, shards:42, energy:7/10, xp:640`) живёт в объекте `state` в памяти (`assets/ui.js:13`) и сбрасывается при перезагрузке

**Query-параметры / hash:**
- `?tab=home|friends|battles|trials|train` (`main.js:9-12`)
- произвольные доп. параметры, передаваемые через `go(tab,{…})`: `card`, `cmp`, `f`, `mode` (`main.js:11,16`; чтение в `assets/*.js`)
- **История браузера**: `pushState` (`main.js:16`), `popstate` (`main.js:25`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- меню `#proj-menu` (`index.html:15-27`): Heart Gallery, Магазин, Мир, Профиль, Обзор, Учебные пути, Лидерборд, Глубокое изучение (автора — нет)
- шапка `index.html:31-32`: Магазин, Профиль
- `assets/friends.js:11-12`: `../heart-gallery-profile/index.html` и `?tab=overview`

**Заметки:**
- Нет ссылки на author. `window.__ready` нет.

## heart-gallery-leaderboard

«Лидерборд»: 3 режима (`collectors/connoisseurs/champions`), 11 вкладок: моя позиция, топ-3, мир, друзья, лига, знатоки, битвы, направления, художники, статистика, достижения; модалка правил начисления.

**Страницы (.html):** `index.html`

**JS-модули (9):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/badges.js` | 56 | 7.0 КБ |
| `assets/data.js` | 155 | 15.8 КБ |
| `assets/gen.js` | 93 | 10.0 КБ |
| `assets/more.js` | 89 | 13.4 КБ |
| `assets/parts.js` | 24 | 2.6 КБ |
| `assets/rules.js` | 16 | 1.9 КБ |
| `assets/ui.js` | 37 | 5.0 КБ |
| `assets/views.js` | 102 | 13.9 КБ |
| `main.js` | 51 | 5.1 КБ |

**CSS (1):** `style.css` (294 стр., 40.8 КБ)

**Изображения:** нет (изображений нет — всё SVG/CSS/canvas через `assets/gen.js`)

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond 500, Montserrat 600;700;800 (`index.html`)

**localStorage / sessionStorage:**
- **нет** — хелперы `lsGet/lsSet` объявлены (`assets/ui.js:35-36`), но нигде не вызываются

**Query-параметры / hash:**
- `?tab=my|top|world|friends|league|knowledge|battles|movements|artists|stats|achievements` (`main.js:9-12`)
- `?mode=collectors|connoisseurs|champions` (`assets/data.js:9`), `?cat=collection|knowledge|explorer|battle|weekly` (`assets/data.js:17`, только для tab=world)
- **История браузера**: `history.replaceState` (`main.js:35`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- меню `#proj-menu` (`index.html:15-26`): Heart Gallery, Магазин, Мир, Профиль, Обзор, Учебные пути, Арена, Глубокое изучение (автора — нет)
- шапка `index.html:31-32`: Магазин, Профиль
- `../heart-gallery-profile/index.html` (`assets/views.js:80,94`), `../heart-gallery-arena/index.html?tab=battles` (`assets/views.js:89,94`, `assets/more.js:44`)

**Заметки:**
- В архиве нет литерала `<\/script>` в `index.html` (проверено `grep -F '<\/'` по всем html/js) — гипотеза из предыдущих сессий **не подтверждается** для этой версии исходника.

## heart-gallery-deep

«Глубокое изучение» картины: 10 глав, разбор по слоям (`starry`, `wave`), режимы «Основа» / «Community+» с инсайтами пользователей, «Связанные истории».

**Страницы (.html):** `index.html`

**JS-модули (10):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/art.js` | 71 | 16.7 КБ |
| `assets/community.js` | 70 | 11.5 КБ |
| `assets/data.js` | 17 | 1.6 КБ |
| `assets/gen.js` | 93 | 10.0 КБ |
| `assets/render.js` | 57 | 9.8 КБ |
| `assets/starry.js` | 87 | 30.3 КБ |
| `assets/story.js` | 79 | 5.9 КБ |
| `assets/ui.js` | 33 | 4.0 КБ |
| `assets/wave.js` | 79 | 23.8 КБ |
| `main.js` | 142 | 13.2 КБ |

**CSS (1):** `style.css` (348 стр., 38.2 КБ)

**Изображения:** 1 шт., 97.7 КБ — `assets/img/starry.webp` 720×575 (идентичен author; отличается от других «starry»)

`assets/img/starry.webp` 97.7 КБ

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond 500, Montserrat 600;700;800 (`index.html`)

**localStorage / sessionStorage:**
- `hg-deep-bal` — `{coins:1240, shards:42, xp:640}` (`main.js:21,29`)
- `hg-deep-read-<starry|wave>` — прочитанные главы (`main.js:22-23,73,75,107`)
- `hg-deep-mine`, `hg-deep-votes`, `hg-deep-mode` — свои инсайты, голоса, режим (`assets/community.js:32-36,67,69`)

**Query-параметры / hash:**
- `?art=starry|wave` (`main.js:9-10`)
- `?mode=community|base` (`assets/community.js:35`)
- внутренние ссылки `index.html?art=<id>` (`assets/render.js`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- меню `#proj-menu` (`index.html:16-28`): Heart Gallery, Магазин, Мир, Профиль, Обзор, Учебные пути, Арена, Лидерборд (автора — нет)
- «связанные истории»: `../heart-gallery-world/`, `-explore/`, `-path/`, `-store/` (`assets/starry.js:82-84`, `assets/wave.js:74-76`) — без параметров

**Заметки:**
- Литерал `<\/script>` в `index.html` отсутствует (проверено).

## heart-gallery-author

Страница художника (Ван Гог): hero, биография по периодам, Chronotree, периоды, 34 работы, карта, факты, связи, Artist Challenge, «Коллекция автора». **В корневой index.html не упомянута и не имеет входящих ссылок из других папок.**

**Страницы (.html):** `index.html`

**JS-модули (10):**

| Файл | Строк | Размер |
|---|---:|---:|
| `assets/art.js` | 71 | 16.7 КБ |
| `assets/challenge.js` | 36 | 4.3 КБ |
| `assets/data.js` | 98 | 20.4 КБ |
| `assets/gen.js` | 93 | 10.0 КБ |
| `assets/panel.js` | 36 | 3.6 КБ |
| `assets/sections.js` | 99 | 15.1 КБ |
| `assets/thumbs.js` | 9 | 0.3 КБ |
| `assets/tree.js` | 66 | 9.3 КБ |
| `assets/ui.js` | 37 | 5.0 КБ |
| `main.js` | 65 | 5.6 КБ |

**CSS (1):** `style.css` (324 стр., 36.3 КБ)

**Изображения:** 1 шт., 97.7 КБ — `assets/img/starry.webp` 720×575 (идентичен deep)

`assets/img/starry.webp` 97.7 КБ

**Внешние ресурсы (CDN):**
- Google Fonts (CSS2, fonts.googleapis.com + fonts.gstatic.com): Geist, Geist Mono, Instrument Serif, Cormorant Garamond 500, Montserrat 600;700;800 (`index.html`)

**localStorage / sessionStorage:**
- `hg-author-fav-<artistId>` — избранный автор (`main.js:17,22,35`)
- `hg-author-add-<workId>` — «добавлено в коллекцию (демо)» (`assets/panel.js:17,24`)

**Query-параметры / hash:**
- `?artist=<id>` (`main.js:16-17`; доступен только `vangogh`, иначе тост «демо-данных пока нет», `main.js:63`)
- `?tab=bio|tree|periods|works|map|facts|more|chal|coll` либо `#<tab>` (`main.js:18,61`)
- **История браузера**: `history.replaceState` (`main.js:55`)

**Ссылки на другие папки (`../heart-gallery-*`):**
- меню `#proj-menu` (`index.html:15-27`): все 10 разделов, включая себя
- шапка `index.html:32-33`: Магазин, Профиль

**Заметки:**
- **Неработающая ссылка в рантайме:** у работы `starry` задано `link: true` (`assets/data.js:41`), а `assets/panel.js:15-16` делает `location.href = w.link` → переход на относительный URL `true` (404). Остальные работы `link` не имеют (показывают тост).
- Единственная папка, куда ведут ссылки только из неё самой (входящих нет).

## Сводка по связям между папками

**Матрица исходящих ссылок** (✓ — есть хотя бы одна ссылка в HTML/JS):

| из ↓ / в → | landing | explore | world | profile | store | path | arena | leaderboard | deep | author |
|---|---|---|---|---|---|---|---|---|---|---|
| landing | — |  |  |  |  |  |  |  |  |  |
| explore | ✓ |  | ✓ | ✓ |  |  |  |  |  |  |
| world |  |  |  |  |  |  |  |  |  |  |
| profile |  |  |  |  |  |  |  |  |  |  |
| store | ✓ | ✓ |  | ✓ |  | ✓ |  |  |  |  |
| path | ✓ | ✓ | ✓ | ✓ | ✓ |  |  |  |  |  |
| arena | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ | ✓ |  |
| leaderboard | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |  | ✓ |  |
| deep | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |  |
| author | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |

Тупики (нет ни одной исходящей ссылки): **landing, world, profile**. Нет ни одной входящей: **author** (и из лаунчера тоже).

**Проверка целостности ссылок.** Все статические ссылки `../heart-gallery-*/…` (HTML и строки JS, ~100 штук) указывают на существующие файлы — битых по пути **нет**. Динамические ссылки: `world/index.html?p=<id>` (`explore/main.js:495`) — id берутся из общего с world каталога, корректны. Нашлась **одна** рантайм-ошибка: `author `link: true` → `location.href = true` (см. раздел author). Ссылки без параметров вида `world/index.html` из «связанных историй» deep ведут на главную world, а не на конкретную картину/художника (семантически «грубые»).

**Чужой код/данные между папками:** `store/main.js:456` динамически импортирует `../heart-gallery-path/assets/data.js`; `store/main.js:457` читает localStorage-ключ `hg-path-v1` (общий origin при сборке в одну папку и так даст общий доступ). Других межпапочных импортов нет — все остальные `import` относительные внутри папки.

**Использование History API (правило 4):** arena (`pushState`+`popstate`), profile (`pushState`+`replaceState`+`popstate`), store (`replaceState`+`popstate`), world (`replaceState`+`popstate`+`navigate`), leaderboard (`replaceState`), author (`replaceState`). Без History API: landing, explore, path, deep.

**Ключи storage — общий список:** localStorage: `hg-explore-collection`, `hg-world-likes-v1`, `hg-profile-v1`, `hg-store-v2`, `hg-path-v1`, `hg-deep-bal`, `hg-deep-read-<art>`, `hg-deep-mine`, `hg-deep-votes`, `hg-deep-mode`, `hg-author-fav-<id>`, `hg-author-add-<id>`; sessionStorage: `hg-just`, `hg-coll-f`, `hg-dev`, `hg-dev-open`. Коллизий имён ключей между папками нет (префиксы разные); нет и **общего** состояния (монеты/осколки/XP хранятся в трёх разных местах: profile, store, path — см. CONFLICTS.md).
