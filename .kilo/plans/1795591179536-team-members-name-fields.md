# Plan: Вернуть имена в tracker_get_team_members

## Проблема

Агенты не могут сопоставить имена/фамилии людей с членами команды: `tracker_get_team_members` возвращает только `[{ "id": 3736 }, ...]` без имён.

## Диагноз (проверено curl-запросами)

- `GET /api/v1/user/roles?status=true&departments=36` (HTTP 200) возвращает массив из 10 активных участников. Поле **`fullNameRu` исчезло из API** — теперь приходят `firstNameRu`, `lastNameRu`, `middleNameRu`, `login`.
- Маппер `src/resources/tracker/team-members.ts:29-31` берёт `m.fullNameRu` → `undefined` → `JSON.stringify` удаляет поле → на выходе остаётся только `id`.
- Новый пагинированный эндпоинт фронтенда (`/api/v1/user/roles?page=1&pageSize=25&sort=name&direction=asc&status=true&departments[]=36`) возвращает конверт `{ items, page, pageSize, total }`, поля участников те же, `total: 10`.
- Прочие инструменты **не затронуты**: `/api/v1/user/me` и объекты `performer`/`author` в задачах всё ещё содержат `fullNameRu` ("Андрей Юдин" в задачах, "Андрей Борисович Юдин" в `/user/me`).

Проблема решаемая — неразрешимых ограничений нет.

## Решение

### 1. `src/resources/tracker/team-members.ts`

- Интерфейс `TeamMember`: `id`, `login`, `firstNameRu`, `lastNameRu`, `middleNameRu`, `active`. `fullNameRu` — опциональный (на случай, если API вернёт поле).
- Разбор ответа сделать терпимым к форме: `Array.isArray(r) ? r : r?.items ?? r?.data ?? []` — работает и со старым массивом, и с новым конвертом `items`.
- Сохранить клиентский фильтр `m.active === 1` (параметр `active=1` трекер игнорирует).
- Выходной элемент:
  ```ts
  {
    id,
    login,
    fullNameRu: m.fullNameRu ?? [m.firstNameRu, m.lastNameRu].filter(Boolean).join(" "),
    firstNameRu,
    lastNameRu,
    middleNameRu,
  }
  ```
  Формат `Имя Фамилия` совпадает с `performer`/`author` в задачах — пользователь обычно называет «имя и фамилия», а отдельные поля позволяют сопоставлять в любом порядке («Юдин Андрей»).
- URL запроса не менять (проверен: 200, все 10 участников одним массивом без пагинации).

### 2. Документация (правило AGENTS.md)

- `docs/task-tracker-api.md`, раздел «Эндпоинт: участники команды»: заменить «Возвращает массив `{ id, fullNameRu }`» на актуальную форму ответа API и схему маппинга; упомянуть, что фронтенд использует пагинированный вариант с `departments[]=36` и конвертом `items`.
- `AGENTS.md`, `docs/architecture.md` — без изменений (состав tools не меняется).

## Вне scope

- Переход на пагинированный эндпоинт: понадобится только заменить URL и выставить `pageSize` ≥ размера команды (терпимый парсер уже готов). Нужно, если старый маршрут отключат.
- Сопоставление уменьшительных имён («Катя» → «Екатерина»).

## Валидация

1. `npm run build` — компилируется без ошибок.
2. Вызвать tool `tracker_get_team_members` (доступен в сессии как `assistant_tracker_get_team_members`): в каждом элементе есть `fullNameRu`, `firstNameRu`, `lastNameRu`, `login`; состав id прежний (3736, 102, 3493, …).
3. Опционально: `npm run inspector` — ресурс `tracker://team/members` отдаёт те же данные.
