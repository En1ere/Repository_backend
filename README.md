# Repository Backend

Backend API проекта «Реестр вещей и мест хранения».

Приложение предназначено для ведения каталога вещей и быстрого поиска их
фактического местоположения. Пользователь сможет создавать иерархию мест
хранения, добавлять в неё вещи и предоставлять другим пользователям доступ к
своему реестру.

## Предметная область

```text
Гараж (place)
└── Ящик с инструментами (container)
    └── Дрель (item)
```

- `item` — конкретная вещь, которая не содержит другие сущности;
- `container` — контейнер, который может содержать другие сущности;
- `place` — место хранения, которое содержит другие сущности, но само не
  является вещью.

Каждая сущность имеет название и описание. Иерархия позволяет получить полный
путь до вещи: например, `Гараж → Ящик с инструментами → Дрель`.

Владелец реестра сможет предоставлять другим пользователям доступ к своим
местам хранения и их содержимому. Модель каталога, иерархия и совместный доступ
являются следующим продуктовым этапом; текущая реализация содержит фундамент
пользователей, авторизации и настроек.

## Реализовано

- регистрация и аутентификация пользователей;
- access JWT и серверные refresh-сессии;
- retry-safe ротация refresh token и отзыв сессии при logout;
- проверка актуального статуса пользователя на защищённых endpoints;
- хранение не более трёх последних refresh-сессий пользователя;
- смена пароля с отзывом активных refresh-сессий;
- глобальный JWT guard и публичные endpoints;
- роли `user` и `admin` и базовые политики доступа;
- получение текущего пользователя и списка пользователей;
- персональные настройки темы и цветовой схемы;
- Zod-валидация входных данных;
- единый формат успешных ответов и ошибок;
- CORS, security headers, ограничение body и rate limiting;
- Swagger / OpenAPI;
- liveness и PostgreSQL readiness endpoints;
- перенос локальных данных через development snapshot.

Password recovery пока не реализован; публичный endpoint отсутствует.

## Стек

- Node.js 20+
- NestJS 12
- TypeScript
- PostgreSQL
- TypeORM
- Zod
- JWT
- Argon2id
- Swagger / OpenAPI
- pnpm

## Структура

```text
src/
├── config/              # environment и Swagger
├── database/            # TypeORM и локальные data utilities
├── modules/
│   ├── app/             # глобальные HTTP filter/interceptor
│   ├── auth/            # JWT, credentials и refresh-сессии
│   ├── health/          # liveness/readiness
│   └── users/           # пользователи, настройки и политики
└── main.ts              # bootstrap приложения
```

## Локальный запуск

### 1. Установить зависимости

Проект использует pnpm. Не смешивайте pnpm и npm в одной рабочей копии.

```powershell
pnpm install
```

### 2. Настроить environment

```powershell
Copy-Item .env.example .env
```

Заполните `.env` актуальными параметрами PostgreSQL и JWT. `.env` содержит
секреты и не должен попадать в Git.

Для `JWT_ACCESS_SECRET` и `JWT_REFRESH_ROTATION_SECRET` используйте разные
криптографически случайные строки длиной не менее 32 символов. Значения из
`.env.example` являются только placeholders.

### 3. Подготовить PostgreSQL

Если локальная база уже использует актуальную схему, дополнительные команды не
нужны. После изменения entities существующая схема автоматически не обновляется:
для ценной базы дождитесь migration, а disposable development-базу можно
пересоздать и затем применить snapshot.

Для новой пустой локальной базы можно синхронизировать текущие entities:

```powershell
pnpm db:schema:sync:local
```

Команда разрешена только для `localhost`, `127.0.0.1` и `::1` и предназначена
только для локальной разработки. В приложении `synchronize` и `migrationsRun`
отключены.

Текущая версия добавляет в таблицу `Session` поля `previousSessionHash` и
`previousValidUntil`. До появления migration старую непустую базу нельзя просто
запустить с новым кодом: её необходимо контролируемо обновить либо пересоздать,
если она содержит только воспроизводимые development-данные.

В репозитории также есть `docker-compose.yml`. Он создаёт базу `nest_rep`,
поэтому при его использовании укажите `DB_NAME=nest_rep`.

### 4. Запустить приложение

```powershell
pnpm start:dev
```

По умолчанию API доступно по адресу `http://localhost:3000/api`. Порт задаётся
переменной `PORT`.

## Environment

| Переменная | Назначение | Пример |
| --- | --- | --- |
| `NODE_ENV` | Окружение приложения | `development` |
| `PORT` | HTTP-порт | `3000` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USERNAME` | Пользователь PostgreSQL | `postgres` |
| `DB_PASSWORD` | Пароль PostgreSQL | `postgres` |
| `DB_NAME` | Имя базы | `repository_backend_local` |
| `DB_SSL` | Использование TLS | `false` |
| `JWT_ACCESS_SECRET` | Секрет подписи access JWT, минимум 32 символа | — |
| `JWT_ACCESS_TTL_SECONDS` | TTL access JWT в секундах | `900` |
| `JWT_REFRESH_TTL_SECONDS` | TTL refresh-сессии в секундах | `2592000` |
| `JWT_REFRESH_ROTATION_SECRET` | Отдельный секрет ротации refresh token, минимум 32 символа | — |
| `JWT_REFRESH_RETRY_GRACE_SECONDS` | Окно повторной выдачи результата refresh, от 1 до 60 секунд | `10` |
| `CORS_ORIGINS` | Разрешённые origins через запятую | `http://localhost:5173` |
| `HTTP_BODY_LIMIT` | Максимальный размер body, не более `10mb` | `32kb` |

Origins в `CORS_ORIGINS` задаются без path и завершающего `/`.

## API

Все endpoints имеют prefix `/api`.

### Auth

| Method | Endpoint | Доступ | Назначение |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Регистрация |
| `POST` | `/api/auth/login` | Public | Вход и выдача token pair |
| `POST` | `/api/auth/refresh` | Public | Ротация refresh token |
| `POST` | `/api/auth/logout` | Public | Отзыв refresh-сессии |
| `POST` | `/api/auth/changePassword` | JWT | Смена пароля |

### Users

| Method | Endpoint | Доступ | Назначение |
| --- | --- | --- | --- |
| `GET` | `/api/users/me` | JWT | Текущий пользователь |
| `GET` | `/api/users/:id` | Владелец или admin | Пользователь по UUID |
| `GET` | `/api/users` | Admin | Список пользователей |
| `PATCH` | `/api/users/updateSettings` | JWT | Частичное обновление настроек |

### Health

| Method | Endpoint | Назначение |
| --- | --- | --- |
| `GET` | `/api/health/live` | Проверка работы процесса |
| `GET` | `/api/health/ready` | Проверка приложения и PostgreSQL |

Password recovery не реализован и находится в roadmap.

## Swagger

В локальном non-production окружении после запуска документация доступна по
адресам:

```text
http://localhost:<PORT>/api/docs
http://localhost:<PORT>/api/docs-json
```

В production Swagger не регистрируется.

Для защищённых endpoints используйте bearer access token:

```http
Authorization: Bearer <access-token>
```

## Формат ответов

Успешные ответы оборачиваются в `data`:

```json
{
    "data": {
        "id": "00000000-0000-4000-8000-000000000000"
    }
}
```

`204 No Content` не содержит response body.

Ошибки имеют единый формат:

```json
{
    "statusCode": 400,
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
        {
            "path": "login",
            "message": "Too small: expected string to have >=3 characters"
        }
    ]
}
```

Поле `details` добавляется только при наличии дополнительных данных.

## Авторизация и сессии

При входе создаётся серверная refresh-сессия и возвращаются короткоживущий
access JWT и refresh token в формате `<sessionId>.<secret>`. Для одного
пользователя сохраняются только три последние сессии по `createdAt`. Четвёртый
вход удаляет самую старую сессию независимо от устройства.

В базе хранится SHA-256 hash секрета refresh token. При refresh секрет
ротируется. Следующий секрет детерминированно вычисляется через HMAC с отдельным
серверным ключом, но в базе по-прежнему хранится только hash.

Предыдущий refresh token принимается повторно в течение
`JWT_REFRESH_RETRY_GRACE_SECONDS`. Такой повтор не выполняет новую ротацию, а
возвращает тот же следующий refresh token. Это позволяет повторить запрос, если
ответ первого refresh потерялся. После окончания окна предыдущий token
становится недействительным.

Logout отзывает соответствующую refresh-сессию. Guard продолжает проверять
подпись и `exp` access JWT, а также актуальный статус пользователя, но не
проверяет состояние `sid`. Поэтому после logout access JWT остаётся
действительным до своего `exp`. Клиент должен удалить оба токена.

Смена пароля отзывает все активные refresh-сессии пользователя, но ранее
выданные access JWT также действуют до окончания TTL. Немедленный отзыв access
JWT потребует проверки сессии, token version или denylist.

Каждый защищённый запрос дополнительно загружает пользователя из базы и
разрешается только при `status = active`. Проверка актуальности `sid` в guard не
выполняется: удалённая из-за лимита, logout или смены пароля refresh-сессия не
продлевается, но её уже выданный access JWT продолжает работать до своего
`exp`.

## Валидация и ограничения запросов

- body валидируется Zod-схемами на HTTP boundary;
- неизвестные поля в body отклоняются;
- `users/:id` принимает UUID;
- общий размер JSON и URL-encoded body ограничен `HTTP_BODY_LIMIT`;
- auth endpoints имеют отдельные rate limits;
- текущий rate limiter хранит состояние в памяти процесса и рассчитан на один
  instance приложения.

Роль пользователя сохраняется в базе и development snapshot. Публичного API
для назначения роли `admin` пока нет.

## Локальный snapshot данных

Development snapshot расположен в
`src/database/data/database-data.json`.

```powershell
pnpm db:data:generate # экспорт текущей локальной базы
pnpm db:data:apply    # применение snapshot
```

`db:data:apply` заменяет поддерживаемые данные целевой локальной базы. Перед
запуском убедитесь, что в ней нет единственной актуальной копии нужных данных.
Обе команды запрещают удалённый DB host и `NODE_ENV=production`.

Snapshot содержит password, session и recovery hashes. Он предназначен только
для development-аккаунтов и не должен содержать production-секреты или реальные
пользовательские данные.

## Команды

```powershell
pnpm start             # обычный запуск
pnpm start:dev         # development с watch
pnpm build             # сборка
pnpm start:prod        # запуск собранного приложения
pnpm lint              # проверка ESLint
pnpm lint:fix          # ESLint autofix
pnpm format            # форматирование
pnpm format:check      # проверка форматирования
pnpm db:schema:log     # SQL diff текущей схемы
pnpm db:schema:sync:local
pnpm db:data:generate
pnpm db:data:apply
```

## Соглашения по коду

- четыре пробела, одинарные кавычки и обязательные `;`;
- один ключ объекта можно оставить в строке, два и более оформляются построчно;
- короткие выражения не разбиваются лишними переносами;
- комментарии добавляются только для неочевидных инвариантов, безопасности и
  конкурентности, а не для пересказа кода;
- методы и переменные получают конкретные имена по действию и предметной
  области;
- controllers отвечают за HTTP boundary, services — за сценарии, repositories —
  за запросы и транзакции;
- относительные ESM-импорты заканчиваются на `.js`, type-only импорты используют
  `import type`;
- полный набор обязательных правил находится в `AGENTS.md` и поддерживается
  ESLint-конфигурацией проекта.

## Следующий этап

- определить модель реестра, владения и ролей участников;
- реализовать `place`, `container`, `item` и правила их иерархии;
- добавить выдачу доступа к реестру другим пользователям;
- завершить password recovery;
- сформировать baseline migrations и добавить тесты;
- подготовить production deployment после стабилизации предметной области.
