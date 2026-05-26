# 02 — Архитектура и стек

## 1. Рекомендуемый стек

| Слой | Технология | Почему |
|------|------------|--------|
| Фреймворк | **Next.js 15 (App Router, TypeScript)** | SSR/ISR для SEO лендинга + serverless API-роуты для букинга. Нативно деплоится на Vercel |
| Стили | **Tailwind CSS** + CSS-переменные (дизайн-токены) | Быстро, токены из дизайна ложатся 1:1 |
| UI-примитивы | **shadcn/ui** (Radix) | Доступные диалоги/поповеры/формы под винтажную тему |
| **Записи** | **Google Calendar** (источник правды) | Брони живут как события в календаре барбера. Отдельная БД не нужна |
| **Настройки** | **Vercel KV / Upstash Redis** (JSON) | Маленький key-value под админ-редактируемый контент. Без схемы и миграций |
| **Картинки** | **Vercel Blob** (или внешние URL) | Загрузка фото барберов/галереи из админки. Можно заменить на Cloudinary/ссылки |
| Календарь API | **Google Calendar API** через **service account** (`googleapis`) | Без OAuth-верификации; см. §4 |
| Письма | **Resend** (`react-email` для шаблонов) | Подтверждения + ссылка управления броней |
| Подписи ссылок | **HMAC/JWT** (`jose`) | Токен отмены/переноса без БД; см. §5 |
| Валидация | **Zod** + React Hook Form | Единая схема на клиент и сервер |
| i18n | **next-intl** | IT/EN, словари + локализованные роуты |
| Хостинг | **Vercel** | Цель проекта |

> **Почему без реляционной БД.** Записи — это события Google Calendar (читаем
> занятость, пишем событие, дашборд читает прямо из календарей). Под админ-контент
> хватает крошечного KV. Postgres можно добавить позже, если понадобятся отчёты/аналитика.

## 2. Структура каталогов (предлагаемая)

```
barbershop/
├─ app/
│  ├─ [locale]/                 # it | en (next-intl)
│  │  ├─ page.tsx               # лендинг (секции)
│  │  ├─ prenota/page.tsx       # запись (или модалка с лендинга)
│  │  ├─ prenota/gestisci/page.tsx  # отмена/перенос по токену
│  │  ├─ privacy/page.tsx       # политика конфиденциальности
│  │  └─ layout.tsx
│  ├─ admin/                    # защищённая админка (см. §6)
│  │  ├─ login/page.tsx
│  │  ├─ page.tsx               # дашборд: записи читаются из GCal
│  │  ├─ barbers/…   services/…   reviews/…   closures/…   settings/…
│  └─ api/
│     ├─ availability/route.ts  # GET свободные слоты
│     ├─ bookings/route.ts      # POST создать запись
│     ├─ bookings/manage/route.ts # GET/POST отмена/перенос по токену
│     └─ admin/…                # CRUD настроек (защищены)
├─ components/  (landing/ booking/ admin/ ui/)
├─ lib/
│  ├─ google-calendar.ts        # service-account: freebusy, insert, patch, delete, list
│  ├─ availability.ts           # алгоритм расчёта слотов
│  ├─ store.ts                  # доступ к KV (барберы/услуги/отзывы/настройки)
│  ├─ token.ts                  # подпись/проверка ссылки управления броней
│  ├─ email.ts                  # Resend + шаблоны
│  └─ validation.ts             # Zod-схемы
├─ messages/                    # it.json, en.json
├─ styles/                      # globals.css + токены
└─ docs/
```

## 3. Модель хранения

### 3.1 Записи → Google Calendar (без БД)
Каждая бронь = событие в календаре барбера. Чтобы отличать брони с сайта от личных
событий мастера, помечаем их:

```
event.extendedProperties.private = {
  source:        "blackscissors-site",
  serviceId:     "...",
  serviceName:   "Taglio + Barba",
  customerName:  "...",
  customerEmail: "...",
  customerPhone: "...",
  locale:        "it"
}
event.summary     = "Taglio + Barba — Marco R."
event.description = контакты + комментарий + "prenotato dal sito"
event.start/end   = время в Europe/Rome
```

- **Дашборд админки:** `events.list` по календарям барберов с фильтром по нашему
  `source` → ближайшие записи. Никакой синхронизации с БД.
- **Идемпотентность/анти-даблбукинг:** повторный `freebusy` прямо перед `insert`
  (см. 03-BOOKING-FLOW §3).

### 3.2 Контент админки → KV (JSON)
Маленький key-value, редактируется из админки. Примерные формы:

```jsonc
// key: "barbers"
[{ "id":"uuid", "name":"...", "slug":"...", "bioIt":"", "bioEn":"",
   "specializationIt":"", "specializationEn":"", "photoUrl":"",
   "googleCalendarId":"...@group.calendar.google.com",
   "calendarConnected": true,
   "workingHours": [ { "weekday":1, "start":"09:00", "end":"13:00" },
                     { "weekday":1, "start":"15:00", "end":"19:00" } ], // перерыв = 2 интервала
   "active": true, "sortOrder": 1 }]

// key: "services"
[{ "id":"uuid", "nameIt":"", "nameEn":"", "descIt":"", "descEn":"",
   "durationMin":45, "priceEur":25, "active":true, "sortOrder":1,
   "barberIds": [] }]  // пусто = делают все барберы

// key: "reviews"
[{ "id":"uuid", "author":"", "rating":5, "textIt":"", "textEn":"",
   "source":"google|manual", "date":"2025-..", "avatarUrl":"",
   "published":true, "sortOrder":1 }]

// key: "closures"  (отпуска/праздники; barberId null = весь салон)
[{ "id":"uuid", "barberId": null, "start":"2026-08-10", "end":"2026-08-20", "reason":"Ferie" }]

// key: "settings"
{ "leadTimeMin":120, "slotStepMin":15, "bufferMin":0, "maxAdvanceDays":30,
  "minCancelHours":3, "timezone":"Europe/Rome",
  "contacts": { "phone":"", "whatsapp":"", "instagram":"", "email":"",
                "address":"Piazza Castegnate 6, 21053 Castellanza VA", "mapsUrl":"" },
  "reviewsGoogleUrl":"", "heroIt":"", "heroEn":"", "aboutIt":"", "aboutEn":"" }
```

> Объём данных крошечный (несколько барберов, ~10 услуг/отзывов), запись редкая (один
> админ) — KV идеально подходит, схема/миграции не нужны.

### 3.3 Картинки → Vercel Blob
Загрузка фото барберов/галереи из админки → Blob, в KV храним URL. Альтернатива:
вставлять готовые внешние URL (Cloudinary/Instagram) и не подключать Blob в v1.

## 4. Интеграция с Google Calendar (service account)

### Разовая настройка проекта
1. Проект в Google Cloud Console, включить **Google Calendar API**.
2. Создать **service account**, сгенерировать JSON-ключ → в env (§5), не в репозиторий.

### Подключение барбера (онбординг в админке)
1. В своём Google Calendar: **Настройки доступа для определённых пользователей →
   Добавить пользователя** → e-mail сервис-аккаунта → **«Внесение изменений в
   мероприятия»**.
2. Скопировать **Calendar ID** (Настройки календаря → «Идентификатор календаря»).
3. Админ вставляет Calendar ID; кнопка **«Проверить доступ»** делает тестовый
   `freebusy` → `calendarConnected = true`. (Скриншоты — 03-BOOKING-FLOW §4.)

### Операции бэкенда (`lib/google-calendar.ts`)
- `freebusy.query` — занятость барбера на дату.
- `events.insert` — создать бронь (с `extendedProperties`, tz Europe/Rome).
- `events.patch` — перенос брони (новое время).
- `events.delete` — отмена брони.
- `events.list` — записи для дашборда (фильтр по `source`).

> Письма шлём сами через Resend, не полагаясь на Google-инвайты (у consumer-календаря
> `sendUpdates` ограничен).

## 5. Отмена/перенос без БД — подписанная ссылка
- При создании брони генерим токен (`jose`, HMAC/JWT) с `{ eventId, calendarId, exp }`,
  подписанный `BOOKING_TOKEN_SECRET`.
- Ссылка `…/prenota/gestisci?token=…` в письме. Страница проверяет подпись → тянет
  событие из GCal → кнопки **Отмена** (`events.delete`) и **Перенос** (`events.patch`
  после выбора нового слота). Логика — в 03-BOOKING-FLOW §7.
- Гард: запрещаем действие позже `minCancelHours` до визита; обрабатываем
  отсутствующее/прошедшее событие.

## 6. Переменные окружения (Vercel)

```
# KV (Vercel KV / Upstash)
KV_REST_API_URL=
KV_REST_API_TOKEN=

# Vercel Blob (если используем загрузку фото)
BLOB_READ_WRITE_TOKEN=

# Google Calendar (service account)
GOOGLE_SA_CLIENT_EMAIL=
GOOGLE_SA_PRIVATE_KEY=                 # с \n-экранированием
GOOGLE_CALENDAR_TIMEZONE=Europe/Rome

# Email (Resend) — активируется после подключения домена
RESEND_API_KEY=
BOOKING_FROM_EMAIL=prenotazioni@<домен>
ADMIN_NOTIFY_EMAIL=

# Подпись ссылки управления броней
BOOKING_TOKEN_SECRET=

# Админ-доступ
ADMIN_EMAIL=
ADMIN_PASSWORD_HASH=                   # bcrypt/argon2-хэш
SESSION_SECRET=

# Прочее
NEXT_PUBLIC_SITE_URL=                  # пока https://<project>.vercel.app
ADMIN_PATH=/admin                      # можно сделать «скрытым»
```

## 7. Безопасность
- Админка `/admin` (путь можно вынести в `ADMIN_PATH`). **Скрытый URL — не защита**:
  обязателен логин (e-mail + пароль-хэш в env) + сессия (cookie, `SESSION_SECRET`).
- Все `/admin/*` и `/api/admin/*` — за проверкой сессии в `middleware.ts`.
- Публичные эндпоинты букинга: rate-limit (Upstash Ratelimit), honeypot-поле,
  проверка лид-тайма, (опц.) Cloudflare Turnstile.
- Ссылка управления броней — только по валидному HMAC-токену с истечением.
- Секреты только в env Vercel; ключ сервис-аккаунта не в репозитории.

## 8. Деплой (Vercel)
- Репозиторий → Vercel, env прописать, регион ЕС (`fra1`).
- Vercel KV и Blob — из маркетплейса Vercel (или Upstash напрямую).
- Старт без домена: сайт на `*.vercel.app`, письма выключены/только на свой ящик.
- После покупки домена: привязать к Vercel + настроить SPF/DKIM в Resend → включить
  письма. Лендинг через ISR, API букинга — динамические (no-store).
