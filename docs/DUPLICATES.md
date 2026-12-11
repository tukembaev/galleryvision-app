# DUPLICATES — дубликаты и близкие копии файлов

> Шаг 1: только анализ. Источник: `galleryvision/` (read-only). Идентичность проверена по **md5** всех 171 файла (без `.DS_Store`); сходство «похожих» файлов — построчным сравнением (`difflib`, доля общих строк). Строки считаются по `\n` (на 1 больше, чем `wc -l`).

## 1. Побайтово идентичные файлы (md5): 14 групп, 18 «лишних» файлов, 1 333 844 байт (≈ 1,27 МБ)

| # | md5 | Размер | Копий | Файлы |
|---|---|---:|---:|---|
| 1 | `74ebf17b…` | 10 275 | 5 | `arena/assets/gen.js`, `author/assets/gen.js`, `deep/assets/gen.js`, `leaderboard/assets/gen.js`, `store/assets/gen.js` |
| 2 | `79e4ef9b…` | 270 784 | 3 | `path/assets/img/starry.webp`, `profile/assets/img/starry.webp`, `store/assets/img/starry.webp` |
| 3 | `874109e8…` | 79 306 | 2 | `path/assets/img/sunrise.webp`, `profile/assets/img/sunrise.webp` |
| 4 | `2fe43617…` | 21 596 | 2 | `profile/assets/img/vermeer.webp`, `store/assets/img/vermeer.webp` |
| 5 | `5d5a5cef…` | 87 602 | 2 | `profile/assets/img/vangogh.webp`, `store/assets/img/vangogh.webp` |
| 6 | `ac3cda5f…` | 5 135 | 2 | `author/assets/ui.js`, `leaderboard/assets/ui.js` |
| 7 | `7b591bb1…` | 117 376 | 2 | `profile/assets/img/pearl.webp`, `store/assets/img/pearl.webp` |
| 8 | `35727b26…` | 29 548 | 2 | `profile/assets/collection.js`, `store/assets/base-cards.js` |
| 9 | `ba922358…` | 99 996 | 2 | `author/assets/img/starry.webp`, `deep/assets/img/starry.webp` |
| 10 | `5f75c172…` | 107 768 | 2 | `path/assets/img/scream.webp`, `profile/assets/img/scream.webp` |
| 11 | `89ff0be4…` | 65 110 | 2 | `explore/assets/data.js`, `world/assets/data.js` |
| 12 | `14fef995…` | 93 908 | 2 | `path/assets/img/blacksquare.webp`, `profile/assets/img/blacksquare.webp` |
| 13 | `e148fe6b…` | 17 115 | 2 | `author/assets/art.js`, `deep/assets/art.js` |
| 14 | `83525326…` | 26 716 | 2 | `profile/assets/cards.css`, `store/assets/cards.css` |

Итого по типам: код/CSS — 6 групп (gen.js ×5, ui.js, collection/base-cards, data.js, art.js, cards.css), 9 «лишних» файлов, 184 724 Б (≈ 0,18 МБ); изображения — 8 групп (starry ×3, starry author=deep, sunrise, vermeer, vangogh, pearl, scream, blacksquare), 9 лишних файлов, 1 149 120 Б (≈ 1,10 МБ). Схлопнуть можно только их (правило 2 разрешает убирать побайтово идентичные дубликаты).

## 2. Проверка гипотез из задания

| Гипотеза | Вердикт | Что показал md5 |
|---|---|---|
| **gen.js — 5 копий** | **подтверждена** | arena = author = deep = leaderboard = store, 10 275 Б, 93 строки; экспорт `genArt`, `monogram` |
| **ui.js: author = leaderboard** | **подтверждена** | md5 `ac3cda5f`, 5 135 Б, 37 строк |
| **ui.js: у arena, deep, path — свои** | **подтверждена** (с уточнением: deep — почти подмножество author/leaderboard) | arena 79 строк / 8 908 Б; deep 33 / 4 074 Б; path 107 / 12 031 Б — все md5 различны. См. `3.1 |
| **art.js: author = deep** | **подтверждена** | md5 `e148fe6b`, 17 115 Б, 71 строка |
| **art.js: у world, explore, path, arena — свои** | **подтверждена** (с уточнением: world, explore, path — почти копии друг друга, 97–99 %; arena — совсем другой файл) | md5 все четыре различны. См. `3.2 |
| **cards.css: profile = store** | **подтверждена** | md5 `83525326`, 26 716 Б, 591 строка |
| **profile/assets/collection.js = store/assets/base-cards.js** | **подтверждена** | md5 `35727b26`, 29 548 Б, `CARDS` ×28 + `META` ×28 |
| **explore/assets/data.js = world/assets/data.js** | **подтверждена** | md5 `89ff0be4`, 65 110 Б, 248 строк (`ARTISTS` 109, `PAINTINGS` 180, `STYLES` 16, `GENRES` 14) |
| «14 групп побайтово одинаковых файлов» | **подтверждено** | ровно 14 групп; из них 6 — код/CSS (пп. 1, 6, 8, 11, 13, 14), 8 — webp |

Дополнительно **найдено сверх списка задания:** одинаковые webp-изображения (8 групп, см. таблицу), а также четыре **неиспользуемых** крупных webp в `store/assets/` (не дубликаты по md5, но те же картины в большем размере, см. CONFLICTS.md `2.4).

## 3. Похожие, но различающиеся файлы

«Общих строк» — число совпавших строк при построчном сравнении; «−N +M» — строк удалено/добавлено при переходе от первого файла ко второму.

### 3.1 `ui.js` (5 копий, 4 варианта)

| Пара | Общих строк | Итог сравнения |
|---|---:|---|
| author = leaderboard | 37 из 37 | идентичны |
| deep ↔ author | 33 из 33 (deep) | **deep — строгое подмножество author**: в author добавлено 4 строки (−0 +4) — путь SVG-иконок `trophy, crown, swords, lock, down, gem, target, globe, medal, search, gift, swap, frame, chart, minus, compass…` (`author/assets/ui.js:9-12`). Экспорты у обоих: `$ $$ el sleep fmt esc ic coin countUp toast confetti modal ava lsGet lsSet` |
| arena ↔ deep | 19 | arena = 79 строк, +`state, rw, renderBal, gain, art, pic, shuffle, ring, setRing, meter, levelLadder, kBadge, pillTabs, subTabs, secH, artistAva`, импортирует `./art.js` и `./data.js`; нет `esc/lsGet/lsSet` |
| arena ↔ author | 19 | то же (−60 +18) |
| path ↔ остальные | 2–3 | совсем другой файл: шапка пути (`headerHTML, mountHeader, mountDev, ICON`…), 107 строк, другие `toast/confetti` |

### 3.2 `art.js` (6 файлов, 4 варианта)

| Пара | Общих строк | Итог сравнения |
|---|---:|---|
| author = deep | 71 из 71 | идентичны (`WAVE_RATIO, paintWave, baseCanvas, layerShots, scene`; подтягивают `assets/img/starry.webp`, `:28`) |
| world ↔ explore | 115 из 115 | explore = world + 4 строки: комментарий-шапка и новая функция `paintCanvas()` (то же рисование, но возвращает `canvas` без кэша dataURL); остальное идентично (−1 +5) |
| explore ↔ path | 119 из 119 | **отличается одной строкой**: `getContext("2d", { willReadFrequently: true })` в path (`path/assets/art.js:35`) против `getContext("2d")` в explore (−1 +1) |
| world ↔ path | 114 | −2 +6, то же + `paintCanvas` |
| arena ↔ world / explore / path | 3–4 | **разные файлы**: arena = 87 строк, экспорт `paint, avatarImg` (карточки арены/аватары); world/explore/path — `aspectOf, paint, (paintCanvas), drawGlobe` |
| deep/author ↔ world, arena | 5–6 | разные (сцены «Звёздной ночи», «Большой волны» и слои) |

Итого: «семейство world» = world / explore / path (одна база, три минимальные правки; можно слить с флагом/доп. экспортом, но это уже изменение кода — не шаг 1); «семейство deep» = author = deep; arena — отдельно.

### 3.3 `cards.js` — profile ↔ store (близкие, 97 %)

profile: 1 371 строка / 66 982 Б; store: 1 392 / 68 933 Б; общих строк 1 345; −26 +47. Отличия:
- **подписи редкости** (`:18,25,32`): profile «Редкая / Сверх-редкая / Мифическая», store «Необычная / Редкая / Эпическая» (см. CONFLICTS.md `1.4);
- `makePackFrontCanvas(cardImgs, opt = {})` в store принимает `{title, count, sub, line}` (заголовок, число карточек и подпись пака — переменные), в profile — жёстко «ШЕДЕВРЫ / ×5 / Masterpieces / 5 КАРТИН»; в store функция ещё и экспортируется (`export {…, makePackFrontCanvas}`, `:886`);
- `openPackFlow(built, {…})`: store принимает ещё `subtitle, sub, line, results, doneLabel, beforeOpen, …`, обёртку `tryOpen()`, `flippedN`, авто-переворот оставшихся карточек по клику «Итоги»; profile — только `{packName, onDone}` (`:956` / `:960-1007`);
- комментарии-шапки обвязки («для профиля» / «для магазина и профиля»).
Вывод: store-версия — надмножество (профиль можно перевести на неё без потери функций, но подписи редкости изменятся).

### 3.4 Одинаковые имена — разное содержимое

| Имя | Копий | Идентичность |
|---|---:|---|
| `data.js` | 8 | store (321 строка / 68 702 Б), world = explore (248 / 65 110, идентичны), path (150 / 30 522), arena (200 / 31 935), author (98 / 20 907), deep (17 / 1 653), leaderboard (≈ 16 130 Б) — **семь разных наборов**: не связаны, общих строк 0–12 (store↔arena 7, store↔path 12, store↔world 1) |
| `main.js` | 10 | все разные (profile ↔ store 8 % общих строк, world ↔ explore 6 %) |
| `style.css` | 9 | все разные; см. `3.5 |
| `index.html` | 11 (13 страниц) | все разные; близки arena ↔ deep (66 % общих строк), author ↔ leaderboard (83 %) — общая шапка/меню «Разделы» |
| `quiz.js` | 2 | arena (154 строки) ↔ path (108) — общих 5 строк: разные движки квизов (`runQuiz/buildQs` против `lesson/challenge`) |
| `collection.js` | 2 | profile (данные 28 карточек = store `base-cards.js`) ↔ path (`collection.js` — скрипт страницы коллекции): **не связаны** |
| `cards.js` | 2 | близки на 97 % (`3.3`) |
| `cards.css` | 2 | идентичны (п. 14) |
| `ui.js` / `art.js` / `gen.js` | 5 / 6 / 5 | см. `3.1, 3.2 и п. 1 |
| `starry.webp` | 7 | **6 разных файлов** (4 размера: 42,7 / 100 / 270,8 / 470,7 КБ) + 1 повтор в path/profile/store (см. CONFLICTS.md `2.4) |
| `pearl.webp` | 4 | 3 разных (arena 12,8 КБ; profile = store 117 КБ; store `assets/` 260 КБ) |
| `vangogh.webp`, `vermeer.webp` | по 3 | profile = store `img/`; store `assets/` — крупнее, не используется |

### 3.5 CSS: общая база без побайтовых совпадений

| Пара | Общих строк | Комментарий |
|---|---:|---|
| leaderboard ↔ author | 141 из 294 / 324 | общий каркас (токены, шапка, `pm-pop`, кнопки, модалки, тосты) |
| deep ↔ author | 138 | то же |
| arena ↔ author / deep | 136 | то же; arena дополнена своими блоками (448 строк, 59 КБ) |
| world ↔ explore | 24 | разные страницы с одним брендингом — разные файлы по строению |
| world / profile / path `base.css` ↔ arena | 18–38 | общие только токены `:root` и ресет |
| profile `cards.css` ↔ store `store.css` | 5 | разные задачи (`cards.css` — карточки/упаковка, `store.css` — страница магазина) |

Вывод: четыре файла (arena, author, deep, leaderboard) — один «диалект» с ~136–141 общими строками базы (≈ 30–46 % каждого файла); остальные — свои. Объединение возможно только как выделение общего CSS и дописывание остатков, что **нарушило бы правило «CSS 1:1»** — поэтому здесь это лишь констатация.

## 4. Сводка для планирования слияния

- **Можно безопасно схлопнуть (md5-идентичны):** gen.js (5→1), ui.js author=leaderboard (2→1), art.js author=deep (2→1), cards.css profile=store (2→1), collection.js = base-cards.js (2→1; имя файла придётся выбрать), world=explore data.js (2→1), 8 групп webp (−9 файлов).
- **Почти копии (потребуют решения, не побайтово):** world / explore / path art.js (1–6 строк разницы); deep ⊂ author ui.js (+4 строки иконок); profile ↔ store cards.js (97 %, store — надмножество).
- **Отдельные реализации:** ui.js arena / path; art.js arena; quiz.js (arena vs path); все data.js (кроме world=explore); main.js; все style.css.
