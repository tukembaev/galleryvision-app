# CONFLICTS — расхождения между прототипами Gallery Vision

> Шаг 1: только перечисление, **ничего не решается и не правится**. Источник: `galleryvision/` (read-only). Ссылки вида `папка/файл:строка` — строки исходника. Где очевидны варианты решения — они указаны как «Варианты»; выбор за владельцем (правило 7 из ТЗ: конфликт без готового решения → в DECISIONS.md и вопрос).

## 0. Краткий список главных конфликтов

1. **Три разных «кошелька»:** profile — 1 240 монет / 85 осколков / энергия 18 из 20 (`profile/main.js:55`); store — 3 200 монет / 180 осколков (`store/assets/state.js:12`); path — 120 монет (`path/assets/store.js:7`); arena и deep — 1 240 монет / 42 осколка (`arena/assets/ui.js:13`, `deep/main.js:21`). Общего источника нет, ключи localStorage разные (`hg-profile-v1`, `hg-store-v2`, `hg-path-v1`, `hg-deep-bal`); arena и leaderboard вообще не сохраняют состояние.
2. **Энергия:** profile — максимум 20, +1 / 30 мин (`profile/main.js:8`); arena — максимум 10, +1 / 12 мин (`arena/assets/ui.js:13`, `arena/assets/trials.js:8`).
3. **Редкость:** одни и те же ключи (`rare/superrare/mythic`) имеют разные подписи в `profile/assets/cards.js` (Редкая / Сверх-редкая / Мифическая) и `store/assets/cards.js` (Необычная / Редкая / Эпическая); у leaderboard 6 ступеней (1/3/7/15/30/50), у store 5 (1/3/7/20/50 очков стиля).
4. **Цена пака:** profile — 250 монет за «Шедевры» (`main.js:9`), store — 550 за «Шедевры» (`data.js:286`).
5. **Каталоги:** store 107 / world+explore 180 / path 42 / arena 25 / author 34 / profile 28 работ; id одной картины записаны по-разному (`starry-night` в world против `starry` везде; `musicians` против `threemus` и т. д. — 65 расхождений, таблица в `4`); два случая **один id — разные картины** (`city`: path ≠ arena; `medusa`: world ≠ store/profile) и ещё `breakfast` (path ≠ store).
6. **Ключи стилей:** store `neoclassicism/postimp/abstract` (+`medieval/fauvism/futurism`) против world+path `classicism/postimpressionism/abstractionism` (+`modern`); остальные папки используют русские названия.
7. **Имя пользователя:** `lilrain` (profile, arena, deep, leaderboard, explore-аватар) против «Ариф Тукембаев» (world, `index.html:24`); в store/path/landing имени нет.
8. **Серия (streak):** 5 (arena, deep, author, leaderboard — жёстко в HTML), 3 (profile, explore), 1 (world), 0 (path, считается по дням); у store серии нет.
9. **Навигация:** меню `#proj-menu` есть только в arena, leaderboard, deep, author (10-пунктовое «Разделы»), в path — своя другая реализация на 5 пунктов; в landing, explore, world, profile, store меню нет.
10. **Токены CSS:** общие значения совпадают, но набор переменных различается по файлам (в path/base.css `--ok:#15803d` вместо `#2fa36b`; два варианта `--font-display`; у landing/profile/store «старые» `--sans/--serif/--mono/--display` вместо `--font-*`).
11. **Dev-функции:** три разных механизма (`?dev=1` в store и path; `window.__hg` в profile/explore; `window.__store`, `window.__lastPack`), кнопки сброса есть только в store (confirm), path и profile (консоль).
12. **Рантайм-баг:** `author`: `link: true` (`assets/data.js:41`) → `location.href = true` (`assets/panel.js:15-16`).

## 1. Экономика

### 1.1 Стартовые значения по папкам

| Папка | Монеты | Осколки | Энергия | XP / уровень | Серия | Где в коде |
|---|---|---|---|---|---|---|
| landing | — (баланса нет) | — | — | — | — | только текст: «+ 50 монет · 1 осколок» (`heart-gallery/index.html:202`), «монеты, осколки и энергию» (`:7,26,45`) |
| explore | — | — | — | — | **3** (чип «Серия: 3 дня», `index.html:28`) | аватар `lilrain` (`:29`) |
| world | — | — | — | — | **1** (`span.flame`, `index.html:23`) | пользователь «Ариф Тукембаев» (`:24`) |
| profile | **1 240** | **85** | **18 / 20** (+ `energyAt = now − 17 мин`) | XP **1 130**; уровень по формуле `levelOf` (`main.js:42`) = **7**; в UI показывается вычисленный | **3**, заморозок 0 | `profile/main.js:55-56` (`defaults()`) |
| store | **3 200** | **180** | — | очки стиля по направлениям (`pts`), «packs: 2» | — | `store/assets/state.js:12` |
| path | **120** | — | — | XP **0** (`S.xp`) | считается по дням (`store.js:33`) → **0** на чистом хранилище | `path/assets/store.js:7` |
| arena | **1 240** | **42** | **7 / 10** | XP **640 / 900**, уровень **14**, рейтинг 1 284 | чип **5** (`index.html:33`); `ME.streak = 5` — это «Серия побед» (`data.js:2`, `home.js:12`) | `arena/assets/ui.js:13`, `data.js:2` |
| leaderboard | — (баланса нет) | — | — | «Ты»: уровень **14**, очки 8 450 (`data.js:83`) | **5** (`STREAK = 5`, `data.js:19`; чип `index.html:33`); рекорд 29 дн. (`data.js:131`) | |
| deep | **1 240** | **42** | — | XP **640** (`xpIn = xp % 1000`), уровень **14** (`main.js:24`) | чип **5** (`index.html:33`) | `deep/main.js:21` (ключ `hg-deep-bal`) |
| author | — | — | — | — | чип **5** (`index.html:34`) | жёстко в HTML |

Наблюдения: 1 240 монет совпадает у profile, arena и deep, осколки — нет (85 / 42 / 42), у store вообще другой масштаб (3 200 / 180). Уровень 14 «у пользователя» в arena, deep, leaderboard, а в profile по его же формуле выходит 7.
**Варианты:** (а) один общий модуль состояния (`hg-state`) со стартом из profile; (б) оставить стартовые значения «по папке» и вынести только ключи; (в) выбрать store как «источник правды» для монет/осколков. Требуется решение владельца.

### 1.2 Правила энергии

| Параметр | profile | arena | Остальные |
|---|---|---|---|
| Максимум | **20** (`ENERGY_MAX`, `main.js:8`) | **10** (`emax: 10`, `assets/ui.js:13`) | нет энергии (landing лишь упоминает её как награду) |
| Восстановление | **+1 / 30 мин** (`ENERGY_EVERY`, `main.js:8`; текст `main.js:376`) | **+1 / 12 мин** (текст «+1 каждые 12 минут · нужна для платных испытаний», `assets/trials.js:8`); реального таймера восстановления нет — значение только в тексте, `flows.js:8`: «восстанавливается со временем» | — |
| Старт | 18 (`main.js:55`) | 7 (`ui.js:13`) | — |
| Траты | 1 за действие (`main.js:466`) | 1–2 за платное испытание (`data.js:141-143`: «Тайны барокко» energy 2, «Свет и воздух» 1, «Легенды Возрождения» 2); тренировка не тратит (`train.js:158`) | — |
| Пополнение | за 120 монет до максимума (`REFILL_PRICE`, `main.js:9,496`) | нет | — |
| Хранение | `hg-profile-v1` | память (сбрасывается при перезагрузке) | — |

### 1.3 Серия (streak)

| Папка | Значение | Механика |
|---|---|---|
| profile | 3 (`main.js:56`) | бонус монет `+10 % за день, максимум +50 %` (`bonusPct`, `main.js:44`); заморозка 200 монет, максимум 2 (`main.js:9`); 7-дневный цикл подарков (`DAY_REWARDS`, `main.js:13-16`: 50 / 50 / 10 осколков / 75 / 15 осколков / 100 / подарок-пак) |
| explore | 3 | жёстко в HTML, ссылка на `profile?tab=stats` |
| world | 1 | жёстко в HTML (`index.html:23`) |
| arena / deep / author / leaderboard | 5 | жёстко в HTML (`streak-chip`); у leaderboard ещё `STREAK` в данных |
| path | вычисляется из `S.days` (`store.js:33`) | не связана с остальными; на чистом хранилище 0 |
| store / landing | нет | |

Реализация чипа тоже разная: `button#streak-chip` (arena, deep, author, leaderboard, profile), `a.streak-chip` (explore), `span.flame` (world), у store/path/landing чипа нет.

### 1.4 Редкость, очки, повторы

| Ключ | store: подпись (`cards.js`) | profile: подпись (`cards.js`) | store `RAR`: очки / монеты / осколки / повтор (`data.js:6-10`) | profile: повтор / крафт / вес (`main.js:10-12`) | leaderboard (`data.js:6`) |
|---|---|---|---|---|---|
| common | Обычная | Обычная | 1 / 120 / 30 / **5** | 5 / 30 / 50 | Обычная — 1 |
| rare | **Необычная** | **Редкая** | 3 / 260 / 70 / **12** | **10** / 90 / 28 | Необычная — 3 |
| superrare | **Редкая** | **Сверх-редкая** | 7 / 520 / 150 / 25 | 25 / 250 / 13 | Редкая — 7 |
| mythic | **Эпическая** | **Мифическая** | **20** / 1 100 / 320 / **60** | **50** / 500 / 6 | Эпическая — **15**; Мифическая — **30** (отдельная 5-я ступень) |
| legendary | Легендарная | Легендарная | **50** / 2 400 / 700 / **150** | **100** / 900 / 3 | Легендарная — 50 |

Подписи в cards.js: `profile/assets/cards.js:11,18,25,32,41` и `store/assets/cards.js:11,18,25,32,41` (файлы отличаются ещё и логикой пака, см. DUPLICATES.md). У leaderboard 6 ступеней вместо 5 — отдельной ступени «Мифическая» в store/profile нет. Распределение редкостей совпадает для 28 общих карточек profile/store (расхождений `rarity` нет).
**Варианты:** принять подписи store (5 ступеней) и убрать «Сверх-редкая»; ввести 6-ю ступень в store; оставить по папке.

### 1.5 Цены, паки, пути

| Что | Значение | Где |
|---|---|---|
| profile: пак «Шедевры» | **250** монет, 5 картин | `PACK_PRICE` `profile/main.js:9`; `openPackFlow` по умолчанию «Шедевры» |
| profile: заморозка серии / пополнение энергии | 200 / 120 монет | `main.js:9` |
| store: «Знакомство» | 200 (3 картины) | `store/assets/data.js:285` |
| store: «Шедевры» | **550** (5 картин, гарантия superrare) | `data.js:286` |
| store: «Музейная коллекция» | 1 200 | `data.js:287` |
| store: пак направления (`m-impressionism, m-cubism, m-renaissance, m-surrealism, m-baroque`) | 650 | `data.js:288` |
| store: пак художника (`a-vangogh, a-picasso, a-leonardo, a-monet, a-dali`) | 480 (3 картины) | `data.js:290` |
| store: тематические (mystery/love/myth/night/portrait) | 600; «Самые известные» — 900 | `data.js:291-296` |
| store: сезонные | осень 600, Рождество 700, «Неделя Ренессанса» 800, «Месяц Ван Гога» 520 (3) | `data.js:297-300` |
| store: открытие учебного пути | **500** монет + **100** очков стиля | `PATH_PRICE, PATH_POINTS` `data.js:13` |
| store: цены картин | по редкости 120 / 260 / 520 / 1 100 / 2 400 монет или 30 / 70 / 150 / 320 / 700 осколков | `RAR` `data.js:6-10` |
| arena: вход в испытания | 10–25 осколков + 1–2 энергии | `data.js:141-143` |
| arena: награды | монеты 20–40 за задание, пак «Шедевры» / «Музейная коллекция» как приз | `data.js:134-143` |
| path: награда за узел | первый раз 10 монет + 15 XP (испытание — 30 монет + 40 XP), повтор 2 монеты + 5 XP | `path/assets/store.js:44` |
| deep: награда | чтение главы XP 15 / монеты 5; бонус за все главы XP 60, 3 осколка, 40 монет | `deep/assets/data.js` (`REWARD`) |

Конфликт «Шедевры 250 vs 550» — прямой; arena/leaderboard/deep упоминают «Шедевры» без цены.
**Варианты:** считать цену store основной (550) и поправить profile; либо оставить 250 как «ежедневный/упрощённый» пак.

### 1.6 Имя пользователя и уровень

| Папка | Имя | Где |
|---|---|---|
| profile | `lilrain`, @lilrain | `main.js:146-147,177`; `index.html:6,25` |
| arena | `lilrain` | `assets/data.js:2,101-108,164`; `home.js:17`; `index.html:34` |
| leaderboard | `lilrain` (отображается как «Ты») | `assets/data.js:83`; `index.html:34` |
| deep | `@lilrain` | `assets/community.js:5,56`; `index.html:34` |
| author | `lilrain` (title аватара) | `index.html:35` |
| explore | `lilrain` (title аватара) | `index.html:29` |
| **world** | **Ариф Тукембаев** (аватар «А») | `index.html:24` |
| store / path / landing | имени нет | — |

Уровень: arena 14, deep 14, leaderboard 14 — profile вычисляет 7 (XP 1 130).
**Варианты:** единый пользователь `lilrain` (стиль большинства), world привести к нему; или оставить «Ариф Тукембаев» как реальное имя в world.

## 2. Каталоги картин

### 2.1 Размеры и схемы

| Папка | Размер каталога | Источник | Схема записи / id |
|---|---:|---|---|
| store | **107** работ | `assets/data.js:263` `WORKS` (собирается из массивов строк, `:236,245`) | `id` короткий (`pearl, starry, wave, mona…`); стиль в `mov` (ключи `MOVE`); редкость `common…legendary` |
| world | **180** картин | `assets/data.js:239` `PAINTINGS` (сырые строки `RAW` — с `:75`) | `id` **slug** через дефис (`starry-night, great-wave, mona-lisa…`); `artist` — slug, `artistName` — имя; `style` — ключ `STYLES` |
| explore | **180** | `assets/data.js` — побайтово = world | как world |
| path | **42** (29 кубизм + 13 вне кубизма) | `assets/data.js:30` `PAINTINGS` | `id` короткий (`threemus, oldguitar, comp8…`); `a` — slug художника, `y` число, `mv` — русское название, `style` — ключ как в world; 120 узлов |
| arena | **25** | `assets/data.js:22` `P` | `id` короткий, `artist` — русское имя, `mov` — русское название, `art` — ключ генератора |
| author | **34** (только Ван Гог) | `assets/data.js:16` `WORKS` | `id` короткий (`sorrow, potato, selfear…`), `per` — период, `state` — none/owned/studied |
| profile | **28** карточек | `assets/collection.js:3` `CARDS` + `META` (стиль русским словом) | = первые 28 строк store (файл `collection.js` = `store/assets/base-cards.js`) |
| deep | 2 «картины» | `assets/starry.js`, `wave.js` (`?art=starry|wave`) | `starry`, `wave` |
| leaderboard | — каталога нет, только агрегаты | | |

Пересечения по id: store∩profile = **28** (весь profile — подмножество store); store∩arena 22; store∩world 20; store∩path 11; path∩arena 7; world∩path 3; world∩arena 6; author∩store 3 (`starry, sunflowers, bedroom`); author∩world 1 (`sunflowers`). Всего порядка 270 различных картин по нормализованным названиям (оценка, с учётом вариантов написания).

### 2.2 Один id — разные картины (опасные коллизии)

| id | Что в каждой папке |
|---|---|
| `city` | path: «Город», Леже, 1919 (`path/assets/data.js:53`) ≠ arena: «Город встаёт», Боччони, 1910 (`arena/assets/data.js:41`); в store та же картина Боччони — `boccioni` |
| `medusa` | world: «Голова Медузы», Караваджо, ок. 1597 (`world/assets/data.js:75`) ≠ store и profile: «Плот „Медузы“», Жерико, 1818–1819; в world «Плот» — `raft-medusa` (`:107`) |
| `breakfast` | store: «Завтрак», Буше, 1739 (`store/assets/data.js:152`) ≠ path: «Завтрак», Грис, 1914 (`path/assets/data.js:50`) |
| `troika`, `absinthe`, `whaam` | одна и та же картина, но разные названия: store «Тройка. Ученики мастеровые везут воду» / «В кафе (Абсент)» / «Вамм!» против world «Тройка» / «Абсент» / «Бам!» |

### 2.3 Одна картина — разные id (65 расхождений id или года)

Группировка по нормализованному названию; «—» — в папке картины нет; ⚠ — различается год. Явные примеры из задания: **Store `musicians` = Path `threemus`** (`store/assets/data.js:194` / `path/assets/data.js:37`); **World `starry-night` против `starry`** в store, path, arena, author, profile (и это ещё и art-id в deep); **`great-wave` против `wave`**; **`cafe-terrace` (world) / `cafe` (store, arena, profile) / `terrace` (author)**; **`persistence` (world) против `memory` (store, path, arena)**; **`ear` (store) / `selfear` (author)**; **`boccioni` (store) / `city` (arena)**; **`balla` (store) / `dog` (path)**.

| Картина (по названию) | store | world | path | arena | author | profile | год |
|---|---|---|---|---|---|---|---|
| Девушка с жемчужной серёжкой | `pearl` | `pearl-earring` | — | `pearl` | — | `pearl` | ок. 1665 |
| Звёздная ночь | `starry` | `starry-night` | `starry` | `starry` | `starry` | `starry` | 1889 |
| Мона Лиза | `mona` | `mona-lisa` | — | `mona` | — | `mona` | 1503–1519 |
| Большая волна в Канагаве | `wave` | `great-wave` | — | `wave` | — | `wave` | ⚠ ок. 1831 / 1831 |
| Рождение Венеры | `venus` | `birth-venus` | — | `venus` | — | `venus` | ок. 1485 |
| Ночной дозор | `nightwatch` | `night-watch` | — | `nightwatch` | — | `nightwatch` | 1642 |
| Странник над морем тумана | `wanderer` | `wanderer-fog` | — | — | — | `wanderer` | ок. 1818 |
| Девятый вал | `ninthwave` | `ninth-wave` | — | — | — | `ninthwave` | 1850 |
| Впечатление. Восходящее солнце | `sunrise` | `impression-sunrise` | `sunrise` | `sunrise` | — | `sunrise` | 1872 |
| Бал в Мулен де ла Галетт | `galette` | `moulin-galette` | — | `galette` | — | `galette` | 1876 |
| Ночная терраса кафе | `cafe` | `cafe-terrace` | — | `cafe` | `terrace` | `cafe` | 1888 |
| Воскресный день на острове Гранд-Жатт | `jatte` | `grande-jatte` | — | — | — | `jatte` | 1884–1886 |
| Поцелуй | `kiss` | `kiss-klimt` | — | `kiss` | — | `kiss` | 1907–1908 |
| Охотники на снегу | `hunters` | `hunters-snow` | — | — | — | `hunters` | 1565 |
| Утро в сосновом лесу | `pine` | `morning-pine` | — | — | — | `pine` | 1889 |
| Третье мая 1808 года | `may3` | `third-may` | — | — | — | `may3` | 1814 |
| Плот «Медузы» | `medusa` | `raft-medusa` | — | — | — | `medusa` | 1818–1819 |
| Последний рейс корабля «Отважный» | `temeraire` | `fighting-temeraire` | — | — | — | `temeraire` | 1839 |
| Сотворение Адама | `adam` | `creation-adam` | — | `adam` | — | `adam` | ок. 1512 |
| Сад земных наслаждений | `delights` | `garden-delights` | — | — | — | `delights` | ок. 1490–1510 |
| Чёрный квадрат | `blacksquare` | `black-square` | `blacksquare` | `blacksquare` | — | `blacksquare` | 1915 |
| Тайная вечеря | `supper` | `last-supper` | — | `supper` | — | — | 1495–1498 |
| Афинская школа | `athens` | `school-athens` | — | `athens` | — | — | 1509–1511 |
| Дама с горностаем | `ermine` | `lady-ermine` | — | — | — | — | ок. 1489–1491 |
| Призвание апостола Матфея | `matthew` | `calling-matthew` | — | `matthew` | — | — | 1599–1600 |
| Качели | `swing` | `swing` | — | — | — | — | ⚠ ок. 1767 / 1767 |
| Завтрак | `breakfast` | — | `breakfast` | — | — | — | ⚠ 1739 / 1914 |
| Голубой мальчик | `blueboy` | `blue-boy` | — | — | — | — | ок. 1770 |
| Смерть Марата | `marat` | `death-marat` | — | — | — | — | 1793 |
| Клятва Горациев | `horatii` | `oath-horatii` | — | — | — | — | 1784 |
| Большая одалиска | `odalisque` | `grande-odalisque` | — | — | — | — | 1814 |
| Наполеон на перевале Сен-Бернар | `napoleon` | `napoleon-alps` | — | — | — | — | 1801 |
| Дождь, пар и скорость | `rainsteam` | `rain-steam` | — | — | — | — | 1844 |
| Похороны в Орнане | `ornans` | `burial-ornans` | — | — | — | — | 1849–1850 |
| Бар в «Фоли-Бержер» | `folies` | `bar-folies` | — | — | — | — | 1882 |
| Завтрак гребцов | `rowers` | `luncheon-boating` | — | — | — | — | 1880–1881 |
| Парижская улица в дождливую погоду | `rainyday` | `paris-rain` | — | — | — | — | 1877 |
| Бульвар Монмартр ночью | `pissarro` | `boulevard-montmartre` | — | — | — | — | 1897 |
| Игроки в карты | `cardplayers` | `card-players` | `cardplayers` | — | — | — | ⚠ 1894–1895 / 1890–1895 / 1895 |
| Откуда мы пришли? Кто мы? Куда мы идём? | `gauguin` | `where-from` | — | — | — | — | 1897–1898 |
| Спальня в Арле | `bedroom` | `bedroom-arles` | — | — | `bedroom` | — | 1888 |
| Автопортрет с перевязанным ухом | `ear` | — | — | — | `selfear` | — | 1889 |
| Демон сидящий | `demon` | `demon-seated` | — | — | — | — | 1890 |
| Остров мёртвых | `isle` | `isle-dead` | — | — | — | — | 1883 |
| Танец | `dance` | `dance-matisse` | `dance` | — | — | — | 1910 |
| Улица, Берлин | `berlin` | `street-berlin` | — | — | — | — | 1913 |
| Три музыканта | `musicians` | — | `threemus` | — | — | — | 1921 |
| Город встаёт | `boccioni` | — | — | `city` | — | — | 1910 |
| Динамизм собаки на поводке | `balla` | — | `dog` | — | — | — | 1912 |
| Постоянство памяти | `memory` | `persistence` | `memory` | `memory` | — | — | 1931 |
| Слон Целебес | `celebes` | `elephant-celebes` | — | — | — | — | 1921 |
| Сын человеческий | `son` | `son-of-man` | — | — | — | — | 1964 |
| Композиция с красным, синим и жёлтым | `mondrian` | `mondrian-crb` | — | — | — | — | 1930 |
| Жёлтое — красное — синее | `yrb` | `yellow-red-blue` | — | — | — | — | 1925 |
| Банки супа Кэмпбелл | `soup` | `soup-cans` | — | `soup` | — | — | 1962 |
| Возвращение блудного сына | — | `prodigal-son` | — | `prodigal` | — | — | ок. 1668 |
| Едоки картофеля | — | `potato-eaters` | — | — | `potato` | — | 1885 |
| Пшеничное поле с воронами | — | `wheatfield-crows` | — | — | `crows` | — | 1890 |
| Гора Сент-Виктуар | — | `mont-sainte-victoire` | `victoire` | — | — | — | ⚠ 1880-е–1900-е / 1904 |
| Старый гитарист | — | `old-guitarist` | `oldguitar` | — | — | — | ⚠ 1903–1904 / 1903 |
| Девочка на шаре | — | `girl-ball` | `acrobat` | — | — | — | 1905 |
| Скрипка и кувшин | — | `braque-violin` | `violinjug` | — | — | — | 1910 |
| Гитара на столе | — | `gris-guitar` | `grisguitar` | — | — | — | 1915 |
| Город | — | `leger-city` | `city` | — | — | — | 1919 |
| Композиция VIII | — | `composition-viii` | `comp8` | — | — | — | 1923 |

Кроме id различаются **форматы года** (отмечены ⚠: `ок. 1831` / `1831`; `ок. 1767` / `1767`; «Игроки в карты» 1894–1895 / 1890–1895 / 1895; «Гора Сент-Виктуар» 1880-е–1900-е / 1904; «Старый гитарист» 1903–1904 / 1903) и **формат художника**: slug (world `artist`, path `a`), русское имя (store, arena, profile), строковое имя в author — единой справочной таблицы нет (`world ARTISTS` — 109 записей, `path ARTISTS` — 21, `arena ARTISTS` — 21, `store ARTISTS` — 74 с разной структурой).

### 2.4 Изображения одной картины («starry» и др.)

| Файл | Размер | Разрешение | Папки |
|---|---:|---|---|
| `starry.webp` | 42,7 КБ | 420×336 | arena |
| `starry.webp` | 100,0 КБ | 720×575 | author = deep |
| `starry.webp` | 270,8 КБ | 900×719 | path = profile = store (`assets/img/`) |
| `starry.webp` | 470,7 КБ | 1200×958 | store (`assets/starry.webp`, **ни одной ссылки**) |
| `pearl.webp` | 12,8 / 117,4 / 260,5 КБ | 420×497 / 760×900 / 960×1137 | arena / profile = store `img/` / store `assets/` (неиспользуемый) |
| `vangogh.webp`, `vermeer.webp` | 87,6 / 21,6 КБ (img) против 385,6 / 65,8 КБ (store `assets/`) | 475×600 / 431×600 против 949×1200 / 960×1335 | profile = store `img/`; store `assets/` — неиспользуемые |

Четыре крупных файла в `store/assets/` (`pearl, starry, vangogh, vermeer`; всего 1,18 МБ) лежат рядом с рабочими копиями в `store/assets/img/` и нигде не подключены.

## 3. Ключи стилей / направлений

| Папка | Формат | Ключи / значения |
|---|---|---|
| store | ключ (английский) | `medieval, renaissance, baroque, rococo, **neoclassicism**, romanticism, realism, impressionism, **postimp**, symbolism, fauvism, expressionism, cubism, futurism, surrealism, **abstract**, popart, ukiyoe` — 18 ключей (`data.js:15-35`; `ukiyoe` в `EXTRA_MOVES`, `noPath`) |
| world, explore | ключ | `renaissance, baroque, rococo, **classicism**, romanticism, realism, impressionism, **postimpressionism**, symbolism, **modern**, expressionism, cubism, **abstractionism**, surrealism, popart, ukiyoe` — 16 (`world/assets/data.js:35-38`); нет medieval, fauvism, futurism |
| path | **оба**: `style` (ключ как в world) и `mv` (русское название) | `style`: cubism, symbolism, rococo, postimpressionism, realism, expressionism, popart, abstractionism, surrealism; `mv`: Кубизм, Символизм, Постимпрессионизм, Импрессионизм, Фовизм, Футуризм, Экспрессионизм, Абстракционизм, Сюрреализм, **Супрематизм** (`MOVEMENTS`, `data.js:77`) — 10 русских названий; у «Чёрного квадрата» `mv=Супрематизм`, `style=abstractionism` |
| arena | русское название | `MOVS`: Возрождение, Барокко, Импрессионизм, Постимпрессионизм, Кубизм, Сюрреализм, Экспрессионизм, Футуризм, Абстракционизм, Поп-арт, Символизм, Укиё-э (12, `data.js:50`); «Возрождение» вместо «Ренессанс» |
| profile | русское название | `META.style`: Барокко, Экспрессионизм, Постимпрессионизм, Ренессанс, Укиё-э, Романтизм, Импрессионизм, **Модерн**, Реализм, Абстракционизм (`collection.js:147+`); `STYLE_POOL` (`main.js:29-33`) — Барокко, Импрессионизм, Укиё-э, Романтизм, Ренессанс |
| leaderboard | `id` (3 буквы) + русское название | `MOVEMENTS` (`data.js:108`): `imp` Импрессионизм, `cub` Кубизм, `ren` Возрождение… (в т. ч. поле `g` — ключ «группы» для генератора `fauve/cub/sur`) |
| author | русское название | `mv`: Реализм (7), Постимпрессионизм (26), **Японизм** (1); `th` — ключ генератора (`g:cub, s:rhone, img:starry`) |
| deep | — | собственные бейджи источников: «подтверждено», «мнение искусствоведов», «популярная трактовка» |

**Пары-синонимы (одно направление — разные ключи):** `classicism` (world, path) ↔ `neoclassicism` (store); `postimpressionism` (world, path) ↔ `postimp` (store); `abstractionism` (world, path) ↔ `abstract` (store); `renaissance` ↔ «Возрождение» (arena, leaderboard) ↔ «Ренессанс» (profile, world). Ключи, которых нет в части папок: `medieval`, `fauvism`, `futurism` — только store (и русские Фовизм/Футуризм в path и arena); `modern` («Модерн») — только world и profile; «Супрематизм» (path) и «Японизм» (author) — нигде больше.
**Варианты:** взять ключи world (они же в path) за канон + добавить недостающие (`medieval, fauvism, futurism`); либо ключи store; затем таблица соответствий для русских подписей.

## 4. Навигация

| Папка | Меню разделов | Реализация | Состав | Прочая навигация |
|---|---|---|---|---|
| landing | **нет** | — | — | якоря `#how, #features, #analysis, #paths, #cta` |
| explore | **нет** | — | — | логотип → landing; чип серии и аватар → profile |
| world | **нет** | — | — | логотип → свой `index.html` (`data-nav`); исходящих ссылок нет |
| profile | **нет** | — | — | таб-навигация внутри страницы; исходящих ссылок нет |
| store | **нет** | — | — | футер: Профиль, Обзор, «Путь: кубизм» (`index.html:60-64`) |
| path (4 страницы) | **есть** (`#proj-menu`, `#proj-btn`) | `div.proj-menu[role=menu]`, строится в `assets/ui.js:44-45` | 5 ссылок из `PROJECTS` (`data.js:146-148`: Главная, Магазин, Мир, Профиль, Обзор) + «Путь · Кубизм 06»; **нет arena, leaderboard, deep, author** | своя шапка (хлебные крошки «Путь», прогресс-кольцо, «Повторение», «Коллекция») |
| arena | **есть** | `nav.pm-pop#proj-menu[hidden]` + `button.cmdk#proj-btn` (`index.html:17-27`) | landing, store, world, profile, explore, path, leaderboard, deep (**нет author**) | `pillTabs` (home/friends/battles/trials/train) |
| leaderboard | **есть** | как arena (`index.html:17-26`) | landing, store, world, profile, explore, path, arena, deep (**нет author**) | вкладки + режимы |
| deep | **есть** | как arena (`index.html:18-28`) | landing, store, world, profile, explore, path, arena, leaderboard (**нет author**) | главы / режим Основа·Community+ |
| author | **есть** | как arena (`index.html:17-28`) | **все 10** (включая себя, `class="cur"`) | вкладки-якоря `bio…coll` |
| корень | лаунчер из 9 карточек | `index.html` | **без author** | |

Итого: `#proj-menu` присутствует в 5 папках (arena, leaderboard, deep, author, path), отсутствует в 5 (landing, explore, world, profile, store). Разметка меню различается: у path другие классы/структура, у остальных четырёх одна и та же (`nav.pm-pop`). Ссылка на author есть **только внутри самой author-страницы**.
**Варианты:** одно общее меню на все страницы (10 пунктов, как в author) — но тогда `правило 2` (разметка не меняется) придётся трактовать как «вставка нового компонента»; либо оставить как есть и добавить хаб `hub.html` (шаг 2).

## 5. Токены CSS (:root)

Файлы с блоком `:root` (12): `arena/style.css`, `author/style.css`, `deep/style.css`, `explore/style.css`, `leaderboard/style.css`, `path/assets/base.css`, `profile/assets/cards.css`, `profile/style.css`, `store/assets/cards.css`, `store/assets/store.css`, `world/style.css`, `heart-gallery/style.css`. Без `:root`: `path/style.css`, `path/node.css`, `path/review.css`, `path/collection.css` (используют `assets/base.css`). Для store эффективный набор токенов = `cards.css` ∪ `store.css` (оба подключены, `index.html:10-11`).

**Построчные определения (файл:строка :root):** `arena/style.css` 3–9; `author/style.css` 3–9; `deep/style.css` 3–9; `explore/style.css` 3–9; `leaderboard/style.css` 3–9; `path/base.css` 3–9; `profile/cards.css` 3–7; `profile/style.css` 4–10; `store/cards.css` 3–7; `store/store.css` 2–2; `world/style.css` 3–9; `landing/style.css` 3–6.

| Токен | Где определён | Значение(я) |
|---|---|---|
| `--accent` | 1 из 12: world/style.css | `#09090b` (во всех) |
| `--accent-ink` | 1 из 12: world/style.css | `#fff` (во всех) |
| `--bad` | 1 из 12: path/base.css | `#d4342a` (во всех) |
| `--bg` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `#fff` (во всех) |
| `--bg-hover` | 9 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, store/store.css, world/style.css | `#f0f0f1` (во всех) |
| `--bg-panel` | 4 из 12: explore/style.css, path/base.css, world/style.css, landing/style.css | `#fff` (во всех) |
| `--bg-raised` | 10 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, store/store.css, world/style.css, landing/style.css | `#fafafa` (во всех) |
| `--bg-soft` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, store/store.css | `#f4f4f5` (во всех) |
| `--border` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `#e4e4e7` (во всех) |
| `--border-strong` | 10 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css | `#d4d4d8` (во всех) |
| `--challenge` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, world/style.css | `#d4342a` (во всех) |
| `--coin` | 5 из 12: arena/style.css, author/style.css, deep/style.css, leaderboard/style.css, store/store.css | `#c9971c` (во всех) |
| `--display` | 2 из 12: profile/cards.css, store/cards.css | `"Instrument Serif",Georgia,"Times New Roman",serif` (во всех) |
| `--ease-out-expo` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `cubic-bezier(.16,1,.3,1)` (во всех) |
| `--ease-out-soft` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `cubic-bezier(.22,1,.36,1)` (во всех) |
| `--flame` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, store/store.css | `#ea580c` (во всех) |
| `--font-display` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, world/style.css | `"Instrument Serif","Cormorant Garamond",Georgia,"Times New Roman",serif` — arena/style.css, author/style.css, deep/style.css, leaderboard/style.css, profile/style.css, world/style.css<br>`"Instrument Serif","Cormorant Garamond",Georgia,serif` — explore/style.css, path/base.css |
| `--font-mono` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, world/style.css | `"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace` (во всех) |
| `--font-sans` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, world/style.css | `"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif` (во всех) |
| `--frame` | 2 из 12: profile/cards.css, store/cards.css | `#5a3d26` (во всех) |
| `--gold` | 5 из 12: arena/style.css, author/style.css, deep/style.css, leaderboard/style.css, store/store.css | `#e0a91b` (во всех) |
| `--hdr` | 1 из 12: path/base.css | `48px` (во всех) |
| `--heart` | 1 из 12: landing/style.css | `#d4342a` (во всех) |
| `--link` | 1 из 12: world/style.css | `#2563eb` (во всех) |
| `--logo-die` | 2 из 12: profile/cards.css, store/cards.css | `#f4f4f2` (во всех) |
| `--logo-tile` | 2 из 12: profile/cards.css, store/cards.css | `#0a0a0b` (во всех) |
| `--mono` | 3 из 12: profile/cards.css, store/cards.css, landing/style.css | `"Geist Mono",ui-monospace,monospace` (во всех) |
| `--ok` | 6 из 12: arena/style.css, author/style.css, deep/style.css, leaderboard/style.css, path/base.css, store/store.css | `#2fa36b` — arena/style.css, author/style.css, deep/style.css, leaderboard/style.css, store/store.css<br>`#15803d` — path/base.css |
| `--panel-w` | 1 из 12: explore/style.css | `340px` (во всех) |
| `--paper` | 2 из 12: profile/cards.css, store/cards.css | `#f3e9d8` (во всех) |
| `--radius` | 8 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/style.css, world/style.css | `10px` (во всех) |
| `--radius-lg` | 7 из 12: arena/style.css, author/style.css, deep/style.css, leaderboard/style.css, path/base.css, profile/style.css, world/style.css | `14px` (во всех) |
| `--red` | 2 из 12: profile/cards.css, store/cards.css | `#c8392b` (во всех) |
| `--sans` | 3 из 12: profile/cards.css, store/cards.css, landing/style.css | `"Geist",system-ui,-apple-system,sans-serif` — profile/cards.css, store/cards.css<br>`"Geist",system-ui,sans-serif` — landing/style.css |
| `--scrim` | 1 из 12: world/style.css | `rgba(9,9,11,.32)` (во всех) |
| `--serif` | 1 из 12: landing/style.css | `"Instrument Serif",Georgia,serif` (во всех) |
| `--shard` | 4 из 12: arena/style.css, author/style.css, deep/style.css, leaderboard/style.css | `#7c5cd6` (во всех) |
| `--stage` | 1 из 12: world/style.css | `#16161a` (во всех) |
| `--text` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `#09090b` (во всех) |
| `--text-dim` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `#6b6b74` (во всех) |
| `--text-muted` | 11 из 12: arena/style.css, author/style.css, deep/style.css, explore/style.css, leaderboard/style.css, path/base.css, profile/cards.css, profile/style.css, store/cards.css, world/style.css, landing/style.css | `#52525b` (во всех) |

**Что отличается:**
- `--ok`: `#15803d` в `path/assets/base.css` против `#2fa36b` во всех остальных;
- `--font-display`: вариант с `"Times New Roman"` (arena, author, deep, leaderboard, profile/style.css, world) против варианта без него (`explore`, `path/base.css`);
- `--sans` (три разных строки: `profile/store cards.css` — `"Geist",system-ui,-apple-system,sans-serif`; `landing` — `"Geist",system-ui,sans-serif`), `--mono`, `--serif`, `--display` — «старая» нотация у landing, profile (`cards.css`), store (`cards.css`); «новая» `--font-sans/--font-mono/--font-display` у остальных; в `profile/style.css` есть обе системы (подключаются вместе с `cards.css`);
- у store `:root` сводится к 8 переменным в `store.css` — остальное берётся из `cards.css`;
- уникальные токены: `--accent, --accent-ink, --link, --scrim, --stage` (только world), `--hdr` (path), `--panel-w` (explore), `--heart` (landing), `--paper, --frame, --red, --logo-tile, --logo-die` (cards.css), `--bad` (path), `--challenge` (arena/author/deep/explore/leaderboard/path/profile/world), `--coin`, `--gold` (arena, author, deep, leaderboard, store) и `--shard` (только arena, author, deep, leaderboard);
- `--bg-soft` отсутствует в world, landing, а `--bg-panel` — в большинстве;
- значения цветов текста/фона/границ (`--bg #fff, --text #09090b, --border #e4e4e7`…) одинаковы везде, где определены.

## 6. Dev- и отладочные функции

| Папка | Что есть | Где |
|---|---|---|
| store | `?dev=1` → панель «Dev-режим» (`#devp`): «+1 000 монет», «+300 осколков», выбор направления + «+25 очков стиля», «Сбросить всё» (с `confirm`); `window.__store = {S, D, stats}`, `window.__lastPack`, `window.__ready` | `main.js:10,550-556,586-587,598-599,432`; `assets/state.js:77` (`dev()`), `:17` (`reset()`) |
| path | `?dev=1|0` (хранится в sessionStorage `hg-dev`) → `details#dev` «Dev-панель»: открыть/закрыть все узлы, пройти текущий узел, пройти до раздела N, «Повторение: +1 день», «Сбросить прогресс»; `window.__ready` на всех 4 страницах; dev-экспорты стора `devUnlock, devCompleteThrough, devAgeReviews` | `assets/ui.js:87-109`; `assets/store.js:66-71` |
| profile | `window.__hg = {state(), reset()}` (reset = `removeItem + reload`); `window.__ready` | `main.js:522-524` |
| explore | `window.__hg = {view, items, real, select(id)…}`; `window.__ready` | `main.js:649-650` |
| world | нет | — |
| arena | нет (кнопка «Сбросить» в тренировке — игровая, `train.js:84`) | — |
| leaderboard, deep, author, landing | нет | — |

**Конфликт имён:** `window.__hg` определён в profile и explore **по-разному** (в разных страницах, при слиянии в одну страницу не пересекутся, но при общем тестовом скрипте будут вести себя по-разному); `window.__ready` ставится в explore, profile, store, path (×4), не ставится в landing, world, arena, leaderboard, deep, author. Параметр `?dev=` — в store и path; в остальных игнорируется.

## 7. Прочие расхождения (для сведения)

- **Использование History API** (запрещено правилом 4): arena (`pushState`, `popstate`: `main.js:16,25`), profile (`pushState`/`replaceState`/`popstate`: `main.js:124,127`), store (`replaceState` `:97`, `popstate` `:597`), world (`replaceState` `:273`, `popstate` `:322`), leaderboard (`replaceState` `main.js:35`), author (`replaceState` `main.js:55`). Path, deep, explore, landing — без History API.
- **Хранилища:** общего состояния нет; единственная межпапочная зависимость — store читает `hg-path-v1` и импортирует `path/assets/data.js` (`store/main.js:453-464`).
- **Шрифты (Google Fonts):** набор семейств различается: landing — Geist, Geist Mono, Instrument Serif; explore, path — + Cormorant Garamond (ital 500); world, leaderboard, deep, author, arena, profile — + Cormorant Garamond 500; arena, author, deep, leaderboard, profile, store — + Montserrat 600–800; arena, profile, store — + Noto Serif JP 600. Подключение `<link>` в каждом `index.html` свой.
- **`<body>`:** у explore `overflow:hidden` (карта на весь экран), у profile/store `overscroll-behavior:none`, у arena/author/deep/leaderboard `overflow-x:clip`.
- **Три и более «пака/карточки»**: 3D-карточки (three.js) есть только в profile и store; у остальных карточки — canvas/SVG-заглушки через `gen.js`/`art.js`.
- **Литерал `<\/script>`** в `leaderboard/index.html` и `deep/index.html` в этой версии исходника **не обнаружен** (`grep -F '<\/'` по html/js — пусто).
