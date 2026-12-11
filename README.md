# Gallery Vision (Heart Gallery) — единое приложение

Чистый HTML + CSS + ванильный JS (ES-модули). Без фреймворков, сборщиков и npm.
Внешние зависимости по CDN: motion (лендинг), three.js (profile, store), Google Fonts.

## Как запустить

Страницы используют ES-модули, а браузер не грузит модули по file://.
**Двойной клик по index.html (file://) не поддерживается.**

Запуск: двойной клик по start.command (macOS) или из терминала:

    ./start.command

Скрипт ищет свободный порт от 8000, поднимает python3 -m http.server в папке приложения и открывает index.html.
На Linux/Windows достаточно любого статического сервера в корне, например: python3 -m http.server 8000

Маршрутизация — только через .html и query-параметры (?tab=, ?id=, ?art= и т. д.).

## Структура

    index.html            лендинг
    hub.html              список ссылок на все страницы и их варианты с параметрами (служебная, не в навигации)
    start.command         локальный сервер + открытие index.html
    README.md  DECISIONS.md  CHANGELOG.md
    assets/
      css/tokens.css      общие CSS-переменные :root (подключаются ПЕРЕД стилями страницы)
      css/cards.css       стили карточек и паков (profile, store)
      css/painting-modal.css  стили общей модалки картины «Подробнее» (1:1 из модалки магазина)
      js/cards.js         общий компонент карточки (store, profile): постеры, 3D-вертушка, паки, шрифты названий по направлениям
      js/painting-modal.js    общая модалка картины: openPainting(id | данные) — покупка за монеты / осколки, крафт, «Глубокое изучение», друзья
      css/landing.css     стили лендинга
      js/landing.js       скрипт лендинга
      js/core/gen.js          генератор мок-картин и монограмм (arena, author, deep, leaderboard, store)
      js/core/ui.js           помощники DOM/тосты/модалка/иконки (author, leaderboard; deep и arena — частично через обёртки)
      js/core/art.js          общая часть рисовальщика мок-картин (world, explore, path — через свои art.js)
      js/core/scene-art.js    сцены «Звёздной ночи» / «Волны» (author, deep)
      js/core/base-cards.js   28 базовых карточек (profile, store)
      js/core/state.js        единое состояние пользователя, ключ localStorage "hg:v3" (см. docs/MIGRATION.md)
      js/core/economy.js      все цены и правила: редкости, паки, крафт, повторы, заморозки, пути (pathAccess), награды, энергия, уровень, серия
      js/core/rewards.js      grant() / spend() — единственный способ менять монеты, осколки и XP; журнал state.log
      css/nav.css         меню «Разделы» (общее для всех страниц)
      js/core/nav.js          меню «Разделы»: <div data-navmenu="ключ" data-nav-mode="replace|left|float">
      js/core/links.js        LINKS (сообщество, X, Telegram, LinkedIn, report), тост «Скоро», pageHref/authorHref
      js/core/dev.js          isDev(): dev-функции только при ?dev=1
      js/core/format.js       dayKey() — локальный день, plural
      js/core/header.js       серия дней в шапках из состояния
      js/catalog/index.js     единый каталог: getPainting(id[, источник]), resolveId(старый id[, источник]), byArtist, byMovement, imageUrl
      js/catalog/paintings.js 269 канонических картин (180 World из data.js + 89 вне World), src — id в источниках, alt — расхождения
      js/catalog/data.js      источник World: 180 картин и художников (world, explore)
      js/catalog/artists.js movements.js aliases.js   художники, 20 ключей направлений, все старые id по источникам
      js/catalog/images.js    какие картины имеют assets/img/<id>.webp (генерирует tools/build-images.mjs)
      js/catalog/sources/     записи картин страниц store, profile, path, arena, author (поля как были, id канонические)
      img/                картины (<канонический id>.webp) и портреты (<id художника>.webp), img/landing/ — лендинг
    pages/
      explore/ world/ profile/ store/ arena/ leaderboard/ deep/ author/
      path/               index.html, node.html, review.html, collection.html + assets/
    docs/                 INVENTORY.md, CONFLICTS.md, DUPLICATES.md (шаг 1), MIGRATION.md (шаг 4–5), IMAGES_NEEDED.md, CONTENT_ISSUES.md (шаг 5)
    tools/check-paths.mjs статическая проверка относительных путей
    tools/test-state.mjs  юнит-тест состояния: node tools/test-state.mjs
    tools/test-catalog.mjs юнит-тест каталога: node tools/test-catalog.mjs
    tools/test-economy.mjs юнит-тест экономики и наград: node tools/test-economy.mjs
    tools/link-graph.mjs  граф ссылок: любая страница → любая ≤ 2 кликов, битых нет
    tools/test-nav.mjs    юнит-тест меню, ссылок, dev-режима и проверок шага 8 (без битв, общая карточка, общая модалка)
    tools/build-images.mjs карта изображений: запускать после добавления assets/img/<id>.webp

В папках страниц осталось только своё: main.js, style.css, свои данные и модули. Общие модули импортируются из ../../assets/js/... Строки-пути к картинкам в данных («../../assets/img/…») браузер резолвит от документа: все страницы лежат на одной глубине pages/<имя>/.
Порядок CSS на странице: Google Fonts → assets/css/tokens.css → CSS страницы (локальные значения переменных перекрывают общие).

Шаг 8: клик по любой картине (Store, Profile, Explore, Author, World, Deep; в коллекции Path — «Подробнее о картине») открывает одну модалку из assets/js/painting-modal.js. В Explore и Author больше нет боковой панели, в World нет отдельной страницы картины (?p=<id> открывает модалку).
В Author во вкладке «Древо» три вида: Хронодерево, Вертикальное (растёт при прокрутке внутри контейнера), Лента времени; ?tree=vertical|timeline|chrono.

## Состояние пользователя

Всё, что пользователь накопил (монеты, осколки, энергия, XP, серия, карточки, лайки, прогресс пути, deep, author, store), хранится в одном ключе localStorage "hg:v3" (assets/js/core/state.js). При первом запуске данные переносятся из старых ключей hg-* (они не удаляются). Сброс всего: удалить ключ "hg:v3" в DevTools.

## Каталог картин

Одна картина — один канонический id (id World; нет в World — Store, затем Path). Старые id страниц — в catalog/aliases.js, разрешаются с учётом источника: city, medusa и breakfast в разных папках означают разные картины (DECISIONS.md, C2).
Чтобы добавить настоящее изображение: положить assets/img/<id>.webp и выполнить node tools/build-images.mjs — страницы сами возьмут файл вместо рисунка.

## Проверка путей

    node tools/check-paths.mjs

Разбирает html/css/js, резолвит относительные import / dynamic import / href / src / url() / строки-ссылки и сообщает о несуществующих файлах.
Известные пропуски, которые были и в исходнике, перечислены в самом скрипте и в DECISIONS.md.

## Dev-режим

Добавьте ?dev=1 к адресу любой страницы (запоминается на вкладку; ?dev=0 выключает): появляются store.dev() (+1000 монет), devUnlock в Path, window.__hg / __store. Без ?dev=1 этих функций на window нет.

## Ссылки-заглушки

Соцсети и «Сообщество» берутся из assets/js/core/links.js (LINKS). Пустое значение — клик показывает «Скоро».

## Что дальше

Открытые вопросы — в DECISIONS.md. Дубликаты и конфликты — в docs/.
