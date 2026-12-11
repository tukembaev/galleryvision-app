# CONTENT_ISSUES — спорные места в данных (НЕ исправлялись)

Найдено при сведении каталога (шаг 5). Тексты и классификация на страницах оставлены как были: каждая страница показывает своё (поля источника в assets/js/catalog/sources/*.js и alt в paintings.js).
Канон каталога — значение World (если картины нет в World — Store, затем Path). Всего пунктов: **36**.

## 1. Path: ключ style не совпадает с подписью направления mv (7)

style в Path выбирает палитру процедурной картинки; mv — подпись на странице. Примеры из задания: «Девочка на шаре» (rococo), «Танец» (expressionism), Балла (popart).

| Источник | id | Картина | Расхождение |
|---|---|---|---|
| path | girl-ball | Девочка на шаре | style "rococo" ≠ mv «Символизм»; World: expressionism |
| path | impression-sunrise | Впечатление. Восходящее солнце | style "realism" ≠ mv «Импрессионизм»; World: impressionism |
| path | starry-night | Звёздная ночь | style "realism" ≠ mv «Постимпрессионизм»; World: postimpressionism |
| path | dance-matisse | Танец | style "expressionism" ≠ mv «Фовизм»; World: expressionism |
| path | balla | Динамизм собаки на поводке | style "popart" ≠ mv «Футуризм» |
| path | scream | Крик | style "realism" ≠ mv «Экспрессионизм»; World: expressionism |
| path | black-square | Чёрный квадрат | style "realism" ≠ mv «Супрематизм»; World: abstractionism |

## 2. Направление различается между источниками (5)

| Источник | id | Картина | Расхождение |
|---|---|---|---|
| store | kiss-klimt | Поцелуй | movement: «symbolism» против канона «modern» (world) |
| arena | kiss-klimt | Поцелуй | movement: «Символизм» против канона «modern» (world) |
| store | adele | Портрет Адели Блох-Бауэр I | movement: «symbolism» против канона «modern» (world) |
| store | dance-matisse | Танец | movement: «fauvism» против канона «expressionism» (world) |
| path | old-guitarist | Старый гитарист | movement: «symbolism» против канона «expressionism» (world) |

## 3. Год различается (7)

| Источник | id | Картина | Расхождение |
|---|---|---|---|
| store | swing | Качели | year: «ок. 1767» против канона «1767» (world) |
| store | card-players | Игроки в карты | year: «1894–1895» против канона «1890–1895» (world) |
| path | card-players | Игроки в карты | year: «1895» против канона «1890–1895» (world) |
| path | mont-sainte-victoire | Гора Сент-Виктуар | year: «1904» против канона «1880-е–1900-е» (world) |
| path | old-guitarist | Старый гитарист | year: «1903» против канона «1903–1904» (world) |
| arena | great-wave | Большая волна в Канагаве | year: «1831» против канона «ок. 1831» (world) |
| deep | great-wave | Большая волна в Канагаве | year: «≈ 1831» против канона «ок. 1831» (world) |

## 4. Написание имени художника (12)

| Источник | id | Картина | Расхождение |
|---|---|---|---|
| arena | creation-adam | Сотворение Адама | artistName: «Микеланджело» против канона «Микеланджело Буонарроти» (world) |
| store | night-watch | Ночной дозор | artistName: «Рембрандт ван Рейн» против канона «Рембрандт» (world) |
| arena | night-watch | Ночной дозор | artistName: «Рембрандт ван Рейн» против канона «Рембрандт» (world) |
| profile | night-watch | Ночной дозор | artistName: «Рембрандт ван Рейн» против канона «Рембрандт» (world) |
| arena | prodigal-son | Возвращение блудного сына | artistName: «Рембрандт ван Рейн» против канона «Рембрандт» (world) |
| store | oath-horatii | Клятва Горациев | artistName: «Жак Луи Давид» против канона «Жак-Луи Давид» (world) |
| store | death-marat | Смерть Марата | artistName: «Жак Луи Давид» против канона «Жак-Луи Давид» (world) |
| store | napoleon-alps | Наполеон на перевале Сен-Бернар | artistName: «Жак Луи Давид» против канона «Жак-Луи Давид» (world) |
| store | gleaners | Сборщицы колосьев | artistName: «Жан Франсуа Милле» против канона «Жан-Франсуа Милле» (world) |
| store | dejeuner | Завтрак на траве | artistName: «Эдуард Мане» против канона «Эдуар Мане» (world) |
| store | bar-folies | Бар в «Фоли-Бержер» | artistName: «Эдуард Мане» против канона «Эдуар Мане» (world) |
| path | starry-night | Звёздная ночь | artistName: «Винсент ван Гог» против канона «Винсент Ван Гог» (world) |

## 5. Название различается (5)

| Источник | id | Картина | Расхождение |
|---|---|---|---|
| store | troika | Тройка | title: «Тройка. Ученики мастеровые везут воду» против канона «Тройка» (world) |
| store | absinthe | Абсент | title: «В кафе (Абсент)» против канона «Абсент» (world) |
| store | street-berlin | Улица. Берлин | title: «Улица, Берлин» против канона «Улица. Берлин» (world) |
| store | yellow-red-blue | Жёлтое-красное-синее | title: «Жёлтое — красное — синее» против канона «Жёлтое-красное-синее» (world) |
| store | whaam | Бам! | title: «Вамм!» против канона «Бам!» (world) |

## 6. Прочее

- «Девочка на шаре» (Пикассо, 1905) в World — expressionism, в Path — mv «Символизм» и style rococo: работа розового периода, ни один ключ не бесспорен.
- Path «Чёрный квадрат»: mv «Супрематизм» — в едином списке направлений отдельного ключа нет, сведено к abstractionism (DECISIONS.md, «Ключи направлений»).
- Author «Японизм» (1 работа) — отдельный ключ japonism, не ukiyoe.
- «Завтрак» в CONFLICTS.md §2.3 записан одной строкой, но это две разные картины (Буше, 1739 — store; Грис, 1914 — path): разведены на breakfast и gris-breakfast.
