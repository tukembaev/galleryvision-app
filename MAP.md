# Карта Heart Gallery

Единственный файл, который агент читает перед задачей. Ищет часть по имени или синониму ниже, открывает только перечисленные пути. Остальной проект — только если в карте нет ответа.

Меню разделов: `assets/js/core/nav.js` (`NAV_ITEMS`) и `assets/js/core/links.js` (`PAGES`). Оглавление URL: `hub.html`.

## Как искать

| Слова в задаче | Раздел |
|---|---|
| главная, лендинг, home | `home` |
| учебный путь, путь, path, урок, узел, повторение | `path` |
| арена, испытания, тренировка, arena | `arena` |
| глубокое, углублённое, deep | `deep` |
| автор, художник, author | `author` |
| галерея мира, world, лента | `world` |
| обзор, explore, карта карточек | `explore` |
| магазин, store, пак | `store` |
| мастерская, workshop, сундук, трансмутация | `workshop` |
| seetree, see tree, древо зрения | `seetree` |
| профиль, музей, коллекция профиля | `profile` |
| карточка, модалка картины, редкость, кошелёк, каталог | общий слой внизу |

## Общий слой

Трогать, только если задача про всех страницах или раздел ниже явно ссылается сюда.

| Путь | Зачем |
|---|---|
| `assets/css/tokens.css` | цвета, шрифты, отступы |
| `assets/css/nav.css` | меню разделов |
| `assets/css/cards.css` | лицо карточки |
| `assets/css/painting-modal.css` | модалка картины |
| `assets/css/hover-card.css` | карточка по наведению |
| `assets/css/landing.css` | только главная |
| `assets/js/core/state.js` | кошелёк, владение, прогресс, имя |
| `assets/js/core/economy.js` | редкости, цены, энергия, XP, уровни |
| `assets/js/core/rewards.js` | начислить / списать |
| `assets/js/core/header.js` | баланс в шапке |
| `assets/js/core/nav.js` | меню разделов |
| `assets/js/core/links.js` | адреса страниц и внешние ссылки |
| `assets/js/core/ui.js` | DOM, тост, иконки |
| `assets/js/core/format.js` | даты, склонения |
| `assets/js/core/dev.js` | `?dev=1` |
| `assets/js/core/gen.js` | монограмма, процедурная картинка |
| `assets/js/core/art.js` | canvas-рисунок заглушки |
| `assets/js/core/base-cards.js` | базовые карточки ← `catalog/sources/profile.js` |
| `assets/js/core/aspects.js` | аспекты карточек |
| `assets/js/core/workshop.js` | механика сундуков и трансмутации |
| `assets/js/core/scene-art.js` | слои кадра для глубокого изучения |
| `assets/js/cards.js` | сборка карточки, пак, тайл |
| `assets/js/painting-modal.js` | открытие картины |
| `assets/js/hover-card.js` | ховер |
| `assets/js/placeholder.js` | заглушка, если нет фото |
| `assets/js/catalog/index.js` | фасад: id, картинка, художник, направление |
| `assets/js/catalog/paintings.js` | картины |
| `assets/js/catalog/artists.js` | художники |
| `assets/js/catalog/movements.js` | направления |
| `assets/js/catalog/aliases.js` | старые id → канон |
| `assets/js/catalog/images.js` | карта файлов картинок |
| `assets/js/catalog/data.js` | стили и жанры для мира и обзора |
| `assets/js/catalog/museum.js` | сырой манифест Мет (не править руками) |
| `assets/js/catalog/museum-lib.js` | выборка и URL Мет |
| `assets/js/catalog/museum-cards.js` | музейные карточки магазина |
| `assets/js/catalog/curation.js` | редкость и аспекты (сгенерировано) |
| `assets/js/catalog/sources/store.js` | источник магазина |
| `assets/js/catalog/sources/profile.js` | источник профиля |
| `assets/js/catalog/sources/path.js` | источник пути |
| `assets/js/catalog/sources/arena.js` | источник арены |
| `assets/js/catalog/sources/author.js` | источник автора |

## home — Главная

- Вход: `index.html`
- Скрипты: `assets/js/landing.js`, `assets/js/core/nav.js`
- Стили: `assets/css/landing.css`, `tokens.css`, `nav.css`

## path — Учебный путь

- Карта: `pages/path/index.html` → `pages/path/main.js`, стили `pages/path/style.css`, `pages/path/assets/base.css`
- Урок: `pages/path/node.html?id=` → `pages/path/node.js`, стили `pages/path/node.css`, `assets/base.css`
- Повторение: `pages/path/review.html` → `pages/path/review.js`, стили `pages/path/review.css`
- Коллекция пути: `pages/path/collection.html` → `pages/path/collection.js`, стили `pages/path/collection.css`
- Свои: `pages/path/assets/data.js` (узлы, из `catalog/sources/path.js`), `store.js` (прогресс), `quiz.js` (урок и челлендж), `ui.js` (шапка, тост, меню), `pic.js` (картинка узла), `art.js` (заглушка для `pic.js`)
- Общие: `state.js`, `economy.js`, `rewards.js`, `dev.js`, `format.js`, `nav.js`, `links.js`, `catalog/index.js`, `painting-modal.js`, `placeholder.js`

## arena — Арена

- Вход: `pages/arena/index.html` → `pages/arena/main.js` + `nav.js`
- Стили: `pages/arena/style.css`, `pages/arena/assets/patchbay.css`, `tokens.css`, `nav.css`
- Хабы: `#trials`, `#training`, `#friends` (старый `?tab=train` → `#training`)
- Свои: `assets/home.js` (дом), `trials.js` (испытания), `train.js` (тренировка), `friends.js`, `flows.js` (прогон), `quiz.js`, `extras.js` (загадки, ивенты), `patchbay.js` + `patchbay.css`, `data.js` ← `catalog/sources/arena.js`, `ui.js`, `art.js` (картинка вопроса)
- Общие: `header.js`, `state.js`, `economy.js` (`TRIAL_ENTRY_SHARDS`), `catalog/index.js`, `museum-lib.js`, `gen.js`, `placeholder.js`

## deep — Глубокое изучение

- Вход: `pages/deep/index.html` → `pages/deep/main.js` + `nav.js`
- Стили: `pages/deep/style.css`, `tokens.css`, `nav.css`, `painting-modal.css`
- URL: `?art=starry` | `?art=wave` (также id каталога), `?mode=base` | `?mode=community`
- Свои: `assets/ui.js` (DOM, тост, модалка страницы), `data.js` (главы `CH`, награды), `render.js` (разметка глав), `story.js` (стори и слои), `community.js` (Community+), `starry.js` (динамический import, ключ `starry`), `wave.js` (ключ `wave`)
- Общие: `state.js` (`markStudied`), `catalog/index.js`, `painting-modal.js`, `economy.js`, `rewards.js`, `header.js`, `links.js` (`authorHref`), `scene-art.js`, `placeholder.js`

## author — Автор

- Вход: `pages/author/index.html` → `pages/author/main.js` + `nav.js`
- Стили: `pages/author/style.css`, `tokens.css`, `nav.css`, `painting-modal.css`, `hover-card.css`
- URL: `?artist=`, `?tab=` = `bio` `tree` `periods` `works` `map` `facts` `more` `chal` `coll`
- Свои: `assets/data.js` ← `catalog/sources/author.js`, `sections.js` (био, периоды, работы, карта, факты), `tree.js` + `tree-modes.js` (древо), `challenge.js`, `thumbs.js`
- Общие: `ui.js`, `header.js`, `catalog/index.js`, `painting-modal.js`, `hover-card.js`, `gen.js`

## world — Галерея мира

- Вход: `pages/world/index.html` → `pages/world/main.js` + `nav.js`
- Стили: `pages/world/style.css`, `tokens.css`, `nav.css`, `painting-modal.css`, `hover-card.css`
- URL: `?p=` карточка, `?q=` поиск, `?shelf=` (`popular`, `starters`, `liked`, жанр, стиль)
- Свои: логика в `main.js`. `pages/world/assets/art.js` никуда не подключён.
- Общие: `catalog/data.js`, `catalog/index.js`, `store/assets/data.js` (только `RAR`), `economy.js`, `placeholder.js`, `hover-card.js`, `painting-modal.js`, `state.js`, `header.js`, `links.js`

## explore — Обзор

- Вход: `pages/explore/index.html` → `pages/explore/main.js` + `nav.js`
- Стили: `pages/explore/style.css`, `tokens.css`, `nav.css`, `painting-modal.css`
- URL: `?p=` открыть карточку
- Свои: `assets/symbols.js` (кластеры карты). `pages/explore/assets/art.js` никуда не подключён.
- Общие: `catalog/data.js`, `catalog/index.js`, `store/assets/data.js` (`BY_ID`, `RAR`), `economy.js`, `placeholder.js`, `painting-modal.js`, `state.js`, `header.js`, `links.js`, `dev.js`

## store — Магазин

- Вход: `pages/store/index.html` → `pages/store/main.js` + `nav.js`
- Стили: `pages/store/assets/store.css`, `tokens.css`, `nav.css`, `cards.css`, `painting-modal.css`, `hover-card.css`
- URL: `?tab=paintings|packs|paths`, `?dev=1`
- Свои: `assets/data.js` (витрина ← `catalog/sources/store.js`, `base-cards.js`), `assets/state.js` (покупка, пак, путь)
- Общие: `cards.js`, `hover-card.js`, `painting-modal.js`, `economy.js`, `rewards.js`, `state.js`, `gen.js`, `dev.js`, `path/assets/data.js` (`NODES`)

## workshop — Мастерская

- Вход: `pages/workshop/index.html` → `pages/workshop/main.js` + `nav.js`
- Стили: `pages/workshop/style.css`, `tokens.css`, `nav.css`, `cards.css`, `painting-modal.css`, `hover-card.css`
- URL: `?tab=tree` древо, `?tab=transmute` трансмутация (`distill` → трансмутация, `chests` → древо)
- Свои: `tree.js` (вид древа), `transmute.js` (вид трансмутации), `reveal.js` (открытие сундука)
- Механика чисел: `assets/js/core/workshop.js` (не в папке страницы)
- Общие: `state.js`, `header.js`, `ui.js`, `format.js`, `aspects.js`, `economy.js`, `catalog/index.js`, `museum-cards.js`, `cards.js`, `painting-modal.js`, `links.js`

## seetree — Древо зрения

Отдельный прототип, без меню и общего кошелька. Редирект: `seetree/index.html` → `pages/seetree/index.html`.

- Вход: `pages/seetree/index.html` → `pages/seetree/main.js` (только этот скрипт)
- Стили: `pages/seetree/style.css`, `tokens.css`
- Свои: `data.js` (узлы, связи, ветки, ореолы), `mock-art.js` (редкости и картинки узлов)
- Общих модулей нет

## profile — Профиль

- Вход: `pages/profile/index.html` → `pages/profile/main.js` + `nav.js`
- Стили: `pages/profile/style.css`, `pages/profile/assets/museum.css`, `tokens.css`, `nav.css`, `cards.css`, `painting-modal.css`
- URL: `?tab=overview|museum|collection|stats`; музей `?room=style|rarity|liked`; collection `?seg=mine|liked` и `?vis=`
- Свои: `assets/museum.js` (стены и комнаты), `achievements.js`, `share.js`
- Общие: `base-cards.js`, `cards.js`, `painting-modal.js`, `state.js`, `economy.js`, `rewards.js`, `dev.js`, `header.js`, `links.js`, `catalog/index.js`

## Куда писать новое

Новый файл части — строка в её разделе. Новый общий модуль — строка в «Общий слой» и ссылка из каждого раздела, который его импортирует. Новый раздел — строка в таблице «Как искать», ключ в `links.js` `PAGES` и пункт в `nav.js`, если он в меню.
