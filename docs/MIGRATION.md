# MIGRATION — переход на единое состояние "hg:v3" (шаг 4)

Код: assets/js/core/state.js (функция migrate), тест: node tools/test-state.mjs.

## Шаг 6: без смены схемы
SCHEMA остаётся 4. Добавлены поля state.log [{t, reason, coins, shards, xp}] (журнал начислений, последние 200) и state.pathProgress.lastRun (защита от повторного начисления за проход узла). Их дописывает normalize() из defaults() при чтении старого сохранения, миграция не нужна.

## Когда
При первом запуске любой страницы, если в localStorage нет ключа "hg:v3". Миграция выполняется один раз; дальше читается только "hg:v3".
**Старые ключи не удаляются и не изменяются** (откат = удалить "hg:v3").

## Схема "hg:v3" (v: 3)
user, coins, shards, energy, energyAt, xp, level (вычисляется из xp), streak, lastDay (локальный день YYYY-MM-DD), freezes,
owned {id: {n, vis, t}}, likes [id], likesAt {id: t}, saved [id], studied {pid: t},
pathProgress {done, attempts, seen, boxes, log, days, unlockAll, legacy?}, deep {read {art: {ch, layers, done}}, mine, votes, mode},
author {fav {artist: bool}, add {workId: 1}}, store {pts, paths, hist, packs, shardsEarned, noteSeen, ach, achInit} | null,
profile {giftNext, claimed, badges, pulls, styles, since} | null, arena {}, meta {createdAt, migratedFrom}.
store и profile = null, пока страница не открыта впервые (тогда заполняются стартовым моком страницы).

## Правила слияния
| Поле | Источник и правило |
|---|---|
| coins, shards | **Профиль главный** (hg-profile-v1). Если профиля нет — максимум из hg-store-v2 и hg-deep-bal. Если нет ничего — старт 1240 / 85. Монеты и XP пути (hg-path-v1 coins/xp) в кошелёк **не** добавляются, сохраняются справочно в pathProgress.legacy. |
| xp | Профиль; иначе hg-deep-bal.xp; иначе 1130. level = levelOf(xp) (формула профиля). |
| energy, energyAt, streak, freezes | Только из профиля (другие страницы их не хранили); энергия ограничена 20 и сразу досчитывается по energyAt. |
| lastDay | Последний день из hg-path-v1.days (ключи там были UTC-датами — допустимая погрешность в один день). |
| owned | Объединение hg-profile-v1.cards и hg-store-v2.owned: копий — максимум, время — самое раннее, видимость — из профиля, иначе "private". |
| likes / likesAt | Объединение лайков профиля (id карточек) и hg-world-likes-v1 (id каталога, с временем). Разные пространства id сосуществуют до шага 5. Если какого-то ключа нет — берётся стартовый мок этой страницы. |
| saved | hg-explore-collection (без повторов). |
| studied | Картины, просмотренные в пути: pid → время первого просмотра из hg-path-v1.seen. |
| pathProgress | hg-path-v1 целиком (done, attempts, seen, boxes, log, days, unlockAll). |
| deep | hg-deep-read-<art> → deep.read[art]; hg-deep-mine → mine; hg-deep-votes → votes; hg-deep-mode → mode. hg-deep-bal — только кошелёк (см. выше). |
| author | hg-author-fav-<artist> → author.fav[artist]; hg-author-add-<id> → author.add[id]. |
| store | hg-store-v2 без кошелька и карточек: pts, paths, hist, packs, shardsEarned, noteSeen, ach, achInit. |
| profile | hg-profile-v1 без кошелька, карточек и лайков: giftNext, claimed, badges, pulls, styles, since. |

## Ключи, которые НЕ переносятся (UI, sessionStorage)
hg-just (тост после урока), hg-dev, hg-dev-open (dev-панель пути), hg-coll-f (фильтр коллекции пути) — живут в sessionStorage одной вкладки, это состояние интерфейса.
Arena и Leaderboard своих ключей не имели (arena держала всё в памяти).

## После миграции
- deep и author продолжают вызывать lsGet/lsSet со старыми именами — core/ui.js направляет ключи hg-deep-* и hg-author-* в единое состояние.
- Изменения видны на других вкладках сразу (событие storage).

## Схема 4 (шаг 5): канонические id картин
Ключ прежний — "hg:v3", версия — поле v: 4. При загрузке v: 3 (и сразу после миграции со старых ключей hg-*) выполняется migrateIds() из core/state.js; в meta.migratedFrom добавляется "schema-3-ids".

| Что | Правило |
|---|---|
| owned | Ключи — id карточек Store/Profile → канонические по таблице store (pearl → pearl-earring, medusa → raft-medusa); копии сливаются как раньше (max, раннее время). |
| likes | Лайк с временем в likesAt — из World (id уже канонический, medusa остаётся Караваджо); без времени — из Profile, переводится по таблице store. Без повторов, порядок сохраняется. |
| saved | Бывший список Explore вливается в likes (время лайка = момент миграции); поле удаляется. |
| studied | Ключи — id Path → канонические (threemus → musicians, city → leger-city). |
| pathProgress | seen и boxes — по каноническим id; done/attempts/log — id узлов, без изменений. |
| store | pts и paths — ключи направлений: postimp → postimpressionism, abstract → abstractionism, neoclassicism → classicism. |
| profile | pulls[].id → канонические. |
| author | add — по каноническим id работ (selfear → ear); fav — по художнику, без изменений. |
| deep | read — по ключу главы (starry / wave), без изменений. |

Старые ключи hg-* по-прежнему не удаляются. Проверки — tools/test-state.mjs (раздел 3b).

Шаг 7: схема состояния не менялась (SCHEMA 4). Имя пользователя берётся из state (по умолчанию lilrain).
