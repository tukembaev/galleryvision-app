# CHANGELOG

## Шаг 8 — без битв, лидерборд, общая модалка картины, древо, карточки

Добавлено
- assets/js/painting-modal.js + assets/css/painting-modal.css — общая модалка «Подробнее» (разметка и стили 1:1 из магазина) на всех страницах; внутри: «Глубокое изучение» (замок без карточки), покупка за монеты и за осколки, «Скрафтить», ряд аватарок друзей под «Очками стиля», ссылка на автора.
- assets/js/cards.js — один общий компонент карточки вместо двух копий; шрифт названия по направлению (20 шрифтов Google Fonts с кириллицей, TITLE_FONTS).
- pages/author/assets/tree-modes.js — виды древа: Хронодерево, Вертикальное (растёт при прокрутке), Лента времени.
- tools/test-nav.mjs: проверки шага 8.

Изменено
- Arena: вкладка «Битвы», турниры, соперник в квизе, «Вызвать друга», победы/поражения убраны (данные, тексты, экономика, hub, меню). Остались Главная, Друзья, Испытания, Тренировка (с «Сопоставлением»).
- Leaderboard: две вкладки («Рейтинг» с фильтром Коллекция / Знания / Неделя и «Друзья»), одна компактная таблица.
- Explore, Author: боковая панель картины заменена модалкой; World: страница картины (?p=) заменена модалкой; Deep: «Связанные работы этого периода» кликабельны; Profile: своя модалка заменена общей; Path, коллекция: кнопка «Подробнее о картине».
- Profile «Карточки»: статичные карточки во всю высоту (без 3D-вращения), «В ряд: 3–6» вместо режима «Список»; «Обзор → Недавно из паков»: 5 в ряд, статичные, «Посмотреть ещё» (недоступна), подписи тёмным цветом.
- Карточки: без «HEART» / «HEART GALLERY»; у эпических и легендарных — мягкое свечение вместо лучей и частиц; подписи под карточками тёмным цветом. Подписи редкостей в Profile — как в Store.
- Arena «Друзья»: исправлен ReferenceError (userName не был импортирован ещё в исходной базе).

Удалено
- pages/arena/assets/battles.js; pages/leaderboard/assets/views.js, more.js, rules.js, badges.js, parts.js; pages/store/assets/cards.js, pages/profile/assets/cards.js; pages/author/assets/panel.js.

## Шаг 7 — навигация, пользователь, ссылки, dev-режим

Добавлено
- assets/js/core/nav.js, assets/css/nav.css — общее меню «Разделы» (копия #proj-menu Arena) на всех страницах.
- assets/js/core/links.js — LINKS, тост «Скоро», authorHref/pageHref; assets/js/core/dev.js — isDev() (?dev=1).
- state.js: userName / userLetter / setUserName; header.js: fillUser().
- tools/link-graph.mjs, tools/test-nav.mjs; check-paths проверяет href/src в JS и запрещает href="#" и heart-gallery-*.

Изменено
- Копии меню на Arena / Leaderboard / Deep / Author заменены общим; старые правила .pm / .cmdk / .pm-pop удалены из их style.css.
- Ссылки на Автора: World, Deep, Path (?artist=<id>).
- Имя «lilrain» и буква «L» из состояния вместо «А» / «Ариф Тукембаев» и других расхождений.
- Все href="#" берут адрес из core/links.js; пустой → тост «Скоро».
- Dev-функции (store dev()/reset(), path devUnlock…, window.__hg, __store) доступны только с ?dev=1.
- Схема состояния не менялась (SCHEMA 4).

## Шаг 6 — экономика, награды и баги (2026-12-11)

Добавлено
- assets/js/core/rewards.js — grant() / spend() / history(); журнал state.log (последние 200 записей).
- core/economy.js — редкости, шансы и цены паков, крафт, повторы, заморозки, пополнение энергии, правила путей (pathAccess), награды Path/Deep/повторения, вход в испытания Arena, isPass().
- core/state.js — pathSummary(nodes) и реэкспорт pathAccess; поля log и pathProgress.lastRun (без смены схемы).
- tools/test-economy.mjs — юнит-тест экономики (95 проверок).

Изменено
- Store и Profile берут цены и правила из economy: Profile «Шедевры» 250 → 550, крафт 30/90/250/500/900 → 30/70/150/320/700, повтор 5/10/25/50/100 → 5/12/25/60/150, веса пака → std Store.
- Все изменения кошелька в Path, Deep, Arena, Profile, Store идут через rewards.js.
- Store: путь по кубизму — реальный прогресс из состояния («0 из 120 · путь не начат» для нового), кубизм бесплатный и открыт всегда, остальные направления — «Скоро».
- Profile «Квиз · −1 ⚡» ведёт на pages/path/review.html; 1 ⚡ списывается при старте повторения, без энергии — тост.
- Arena: вход в платные испытания бесплатный («Бесплатно»), награды — через rewards.js.

Исправлено
- Path: порог прохождения проверяется через isPass(); награда начисляется один раз на проход в finish() (защита в pathProgress.lastRun), а не при каждой отрисовке результата.
- Store: удалена заглушка прогресса пути { done: 14 … }.

## Шаг 5 — единый каталог картин, художников и направлений (2026-12-11)

Добавлено
- assets/js/catalog/: index.js (getPainting, resolveId, byArtist, byMovement, imageUrl, oldIdIn), paintings.js (269 картин: 180 World из data.js + 89 вне World; src, alt), artists.js (133), movements.js (20 ключей + соответствия), aliases.js (418 старых id по 7 источникам), images.js (сгенерирован), sources/{store,profile,path,arena,author}.js — записи страниц без потерь полей.
- tools/build-images.mjs — карта изображений и docs/IMAGES_NEEDED.md; tools/test-catalog.mjs — юнит-тест каталога.
- docs/IMAGES_NEEDED.md (241 картина без изображения), docs/CONTENT_ISSUES.md (36 расхождений + 4 замечания).

Изменено
- Store, Profile, Path, Arena, Author берут записи картин из catalog/sources; локально остались только свои данные (редкость/доступность Store, узлы Path, вопросы Arena, главы Deep, META Profile, био Author), все ссылки — каноническими id. Старые id в коде страниц заменены (списки, наборы, стартовые коллекции, вопросы, KNOW, PORTRAIT, FEAT_SETS…).
- Store: ключи направлений neoclassicism/postimp/abstract → classicism/postimpressionism/abstractionism (подписи прежние). Карточки Store — настоящее изображение, если файл есть.
- core/base-cards.js — CARDS из catalog/sources/profile.js, META по каноническим id.
- core/state.js — схема 4 (ключ прежний "hg:v3"): owned / likes / studied по каноническим id; migrateIds() переводит схему 3 и данные старых ключей; markStudied(); поле saved удалено (Explore пишет в likes).
- Path отмечает studied при прохождении узла, Deep — когда прочитаны все главы. Deep принимает ?art=starry-night / great-wave (и прежние starry / wave); World и Explore — старые id в ?p=.
- Сначала настоящее изображение, потом рисунок: world/explore/path art.js, path pic.js, arena art.js, author thumbs.js, scene-art.js.
- tools/test-state.mjs — схема 4 и перевод id (79 проверок).

Переименовано / удалено
- assets/img: 21 файл переименован в канонические id (pearl → pearl-earring, starry → starry-night, wave → great-wave, medusa → raft-medusa…).
- Удалены дубликаты изображений: assets/img/deep/starry.webp, pages/arena/assets/img/ (2), pages/store/assets/*.webp (4, без ссылок).
- Из pages/store/assets/data.js убраны таблицы A, BX, W, GEN, SHORT (перенесены в catalog/sources/store.js в готовом виде).

## Шаг 4 — единое состояние пользователя (2026-12-11)

Добавлено
- assets/js/core/state.js — один объект под ключом localStorage "hg:v3" (поле версии v: 3). API: get(), update(fn), save(), subscribe(fn), view() — окно для старого кода страниц, kvGet/kvSet — старые ключи deep/author. Событие storage → подписчики получают meta.remote (другие вкладки обновляются сразу).
- Миграция со старых ключей при первом запуске (старые ключи не удаляются) — docs/MIGRATION.md.
- assets/js/core/economy.js — энергия (максимум 20, +1 каждые 30 минут, старт 18), уровень по XP (формула профиля), серия дней (markActive), тексты правил из констант.
- assets/js/core/format.js — dayKey() (локальный календарный день), shiftDay, daysBetween, plural.
- assets/js/core/header.js — серия дней в чипах шапок из состояния (разметка та же, меняется только число).
- tools/test-state.mjs — юнит-тест (65 проверок).

Изменено
- profile: кошелёк, энергия, серия, XP, карточки, лайки — из состояния; своё — state.profile; подписи «Максимум 20, +1 каждые 30 минут…» и «Энергия восстанавливается каждые 30 минут» собираются из констант.
- arena: state = view() на общем состоянии (ничего не сбрасывается после перезагрузки); уровень и шкала XP — по формуле core.
- store: монеты, осколки, карточки — общие; своё — state.store; прогресс пути читается из state.pathProgress.
- path: прогресс — state.pathProgress, опыт и монеты — общий кошелёк; toISOString().slice(0,10) → dayKey(); серия — общая.
- deep, author: hg-deep-*, hg-author-* через lsGet/lsSet → в состоянии; уровень и шкала XP deep — по формуле core.
- leaderboard: STREAK и уровень строки «Ты» — из состояния; тост «Серия: N дней подряд».
- explore: «В коллекцию» → state.saved; world: лайки → state.likes.
- Чипы серии (arena, author, deep, leaderboard, profile, explore, world) — из состояния.

Не менялось: цены и экономика наград (шаг 6), каталог и id картин (шаг 5), учебный контент, разметка и классы шапок.

## Шаг 3 — общие модули и стили (2026-12-11)

Решения по вопросам шага 2 (подробно в DECISIONS.md)
- History API оставлен, записан как исключение из правила 4.
- author/assets/data.js:41: у «Звёздной ночи» link: true → "../deep/index.html?art=starry".
- author/assets/tree.js:56: '#tz+' → '[id="tz+"]'. Зум древа работает, ошибки в консоли нет. Остаток main.js (панель, клики, заголовок) теперь выполняется.
- Картинки store переехали в общий assets/img/, все 53 используемых файла на месте.
- Лендинг остаётся в assets/{css,js,img}/landing.
- <link rel="icon" href="data:,"> на 6 страницах без иконки: убирает 404 на /favicon.ico.

Добавлено
- assets/js/core/gen.js (была в arena, author, deep, leaderboard, store).
- assets/js/core/ui.js (author = leaderboard). deep/assets/ui.js стал обёрткой (export * + свои I/ic), arena/assets/ui.js берёт $, $, sleep, el, fmt, coin и shard из core.
- assets/js/core/base-cards.js (profile/assets/collection.js = store/assets/base-cards.js).
- assets/js/core/scene-art.js (author/assets/art.js = deep/assets/art.js).
- assets/js/core/art.js: общая часть art.js для world, explore и path (cache, rng, PAL, shade, aspectOf, drawGlobe). paint()/paintCanvas() остались в страницах.
- assets/js/catalog/data.js (explore/assets/data.js = world/assets/data.js).
- assets/css/cards.css (profile = store).
- assets/css/tokens.css: 24 общих :root-переменных. Подключается перед CSS страницы на всех 13 страницах.
- assets/img/: 53 картины и портрета плюс assets/img/deep/starry.webp.
- Одна строка Google Fonts на всех 13 страницах: Geist 300..700, Geist Mono 400;500, Instrument Serif ital 0;1, Cormorant Garamond ital,wght 0,500;1,500, Montserrat 600;700;800, Noto Serif JP 600 (preconnect сохранены).

Удалено (дубли)
- gen.js ×5, ui.js ×2 (author, leaderboard), art.js ×2 (author, deep), data.js ×2 (explore, world), collection.js и base-cards.js, cards.css ×2.
- Картинки: store/assets/img ×4, path/assets/img ×4, author и deep img/starry ×2; profile/assets/img (53) перенесены в assets/img. Пустые папки img удалены.
- Из :root в style.css, base.css, store.css, cards.css и landing.css убраны переменные, вынесенные в tokens.css.
- Размер приложения: 9 265 708 → 7 928 540 байт (−1 306 КБ, с учётом выросших docs), файлов 182 → 162.

Проверки
- tools/check-paths.mjs: 0 ненайденных (пути в общих модулях резолвятся от страницы pages/<имя>/; список известных пропусков пуст).
- node --check: 61 JS-файл без ошибок. Исходная galleryvision/ не изменена (md5).
- Сравнение DOM и стилей со копией шага 2 прервано по просьбе владельца после 70 из 89 вариантов. Видимое отличие только одно — курсив Cormorant (DECISIONS Q1).

Не менялось
- Данные (кроме link у starry и путей к картинкам), localStorage, игровая логика, тексты, CSS-правила (кроме выноса переменных).

## Шаг 2 — каркас и перенос страниц 1:1 (2026-12-11)

Добавлено
- Структура приложения: index.html (лендинг), hub.html, start.command, README.md, DECISIONS.md, assets/{css,js/core,js/catalog,img}, pages/*, docs/, tools/.
- pages/{explore,world,profile,store,arena,leaderboard,deep,author,path} — перенос папок heart-gallery-* целиком.
- Лендинг: style.css -> assets/css/landing.css, main.js -> assets/js/landing.js, webp -> assets/img/landing/.
- hub.html — список всех страниц и вариантов с параметрами (?dev=1 помечены как dev).
- tools/check-paths.mjs — статический проверщик путей.

Изменено (только пути, поведение не менялось)
- Правок путей: лендинг 6; arena 13; author 12; deep 20; explore 6; leaderboard 16; path 6; store 6; world 0; profile 0. Всего 85.
- Правила: ../heart-gallery/ -> ../../ ; ../heart-gallery-X/ -> ../X/ (в т. ч. динамический import в store -> ../path/assets/data.js).

Не менялось
- Логика, данные, CSS-правила, разметка, классы, тексты, анимации. Дедупликации нет. History API не трогали.
- Исходная папка galleryvision/ не изменена (сверка md5 до/после).
