# Деплой Black Scissors на Vercel

Это руководство описывает полный процесс выкатки сайта на Vercel. Все шаги
рассчитаны на владельца салона без глубоких технических знаний.

---

## 1. Что понадобится и два режима хранилища

Сайт работает в двух режимах — выбирай в зависимости от потребностей:

### Режим A — только чтение (без KV, проще всего)

- Не нужна база данных.
- Контент (мастера, услуги, отзывы, настройки) живёт в файлах `data/seed/*.json`
  прямо в репозитории.
- Чтобы обновить контент — правишь JSON, делаешь коммит, Vercel перестраивает сайт.
- **Ограничение:** на Vercel файловая система доступна только для чтения во время
  выполнения. Это значит, что через админ-панель можно только смотреть данные — кнопки
  сохранения не будут работать в production. Лендинг, бронирование и Google Calendar
  при этом работают нормально.
- Подходит для старта, пока контент меняется редко.

### Режим B — полный (с Vercel KV / Upstash)

- Данные хранятся в Redis (Upstash) — файловая система не нужна.
- Первое обращение к KV автоматически загружает начальные данные из `data/seed/*.json`.
- Админ-панель полностью функциональна: сохранение мастеров, услуг, отзывов, настроек.
- Upstash предоставляет бесплатный тариф с лимитами, которых хватит для этого сайта.
- Рекомендуется для продакшна.

> **Важно: тарифный план Vercel.**
> Бесплатный план Vercel (Hobby) предназначен только для личных/некоммерческих проектов.
> Коммерческий бизнес (салон принимает оплату, клиентов и т.д.) должен использовать
> план **Pro** ($20/мес). Upstash бесплатный тариф при этом остаётся бесплатным — он
> оплачивается отдельно, и его лимитов более чем достаточно для нагрузки небольшого салона.

---

## 2. Деплой на Vercel: пошагово

### Шаг 1. Загрузи репозиторий на GitHub

Если проект ещё не на GitHub:

```bash
git remote add origin https://github.com/<твой-логин>/black-scissors.git
git push -u origin main
```

### Шаг 2. Импортируй проект в Vercel

1. Войди на [vercel.com](https://vercel.com) → **Add New Project**.
2. Выбери репозиторий `black-scissors` из списка.
3. Framework Preset определится автоматически — **Next.js**.
4. Корень проекта (`Root Directory`) — оставь пустым (корень репо).
5. Переменные окружения добавим на следующем шаге — пока нажми **Deploy**, чтобы
   убедиться, что сборка проходит (в режиме A всё уже работает).

### Шаг 3. Задай переменные окружения

В Vercel → Settings → Environment Variables добавь переменные из таблицы в разделе 9.
Обязательные для prod выделены там отдельно.

**Как добавить переменную:**
1. Нажми **Add** → введи имя (Key) и значение (Value).
2. Отметь окружения: **Production** (и при желании Preview).
3. Для `GOOGLE_SA_PRIVATE_KEY` используй режим **Sensitive** и вставляй ключ
   напрямую — Vercel UI позволяет многострочный ввод, что и нужно для корректной
   замены `\n`.

После добавления переменных сделай **Redeploy** (Settings → Deployments → последний
деплой → Redeploy).

### Шаг 4. Подключи собственный домен

1. Vercel → Settings → Domains → **Add Domain** → введи домен (например,
   `blackscissors.it`).
2. Vercel покажет DNS-записи — добавь их у своего регистратора домена.
3. После того как домен заработал, **обновите переменную** `NEXT_PUBLIC_SITE_URL` в
   Vercel на реальный URL (например, `https://blackscissors.it`) и сделай Redeploy.
   Эта переменная вшивается в ссылки управления броней, Open Graph и sitemap.

---

## 3. Режим B: добавление Upstash Redis (Vercel KV)

1. В Vercel → Storage → **Create Database** → выбери **KV (Upstash Redis)**.
2. Дай базе имя, выбери регион — выбирай ближайший к Европе (**Frankfurt** уже
   настроен в `vercel.json` как регион функций).
3. Нажми **Create & Connect** → Vercel автоматически добавит в переменные окружения:
   - `KV_REST_API_URL`
   - `KV_REST_API_TOKEN`
4. Сделай Redeploy. При первом обращении к любому ключу KV-store автоматически
   заполнится данными из `data/seed/*.json` — ничего отдельно импортировать не нужно.

---

## 4. Секреты: генерация и установка

### SESSION_SECRET

Случайная строка длиной не менее 32 байт. Без неё приложение **упадёт при первом
запросе к защищённым маршрутам** в production (встроенная проверка в `lib/auth.ts`).

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
# или (если доступен openssl)
openssl rand -base64 32
```

Скопируй вывод → вставь как значение `SESSION_SECRET` в Vercel.

### BOOKING_TOKEN_SECRET

Используется для подписи JWT-токена в ссылках управления броней. Аналогично:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Без этой переменной приложение **упадёт при создании бронирования** в production
(встроенная проверка в `lib/token.ts`).

### ADMIN_PASSWORD_HASH

Хэш пароля для входа в админ-панель. Без него приложение **упадёт при попытке входа**
в production если `ADMIN_PASSWORD` не задан или равен дефолтному `blackscissors`.

Сгенерируй хэш локально (нужен Node.js 18+):

```bash
node scripts/hash-password.mjs "твой-надёжный-пароль"
```

Скрипт выведет строку вида:
```
pbkdf2$150000$<salt>$<hash>
```

Скопируй всё целиком → вставь как значение `ADMIN_PASSWORD_HASH` в Vercel.

Когда `ADMIN_PASSWORD_HASH` задан, переменная `ADMIN_PASSWORD` игнорируется.

> Все три защиты — SESSION_SECRET, BOOKING_TOKEN_SECRET и ADMIN_PASSWORD_HASH —
> срабатывают только во время обработки запроса (не при сборке), поэтому `next build`
> всегда проходит успешно.

---

## 5. Google Calendar: настройка сервисного аккаунта

Если не задать `GOOGLE_SA_CLIENT_EMAIL` и `GOOGLE_SA_PRIVATE_KEY`, сайт будет писать
брони в файл `data/dev-bookings.json` (мок-режим). На Vercel этот файл не сохраняется
между запросами — брони будут теряться. Для реальной работы настрой сервисный аккаунт.

### Шаг 1. Создай сервисный аккаунт в Google Cloud

1. Войди на [console.cloud.google.com](https://console.cloud.google.com).
2. Создай или выбери проект (например, `black-scissors-site`).
3. Меню → **APIs & Services** → **Enabled APIs** → **Enable APIs and Services** →
   найди **Google Calendar API** → включи.
4. Меню → **IAM & Admin** → **Service Accounts** → **Create Service Account**.
5. Дай имя, например `blackscissors-calendar`, нажми **Create and Continue** → **Done**.
6. Нажми на созданный аккаунт → вкладка **Keys** → **Add Key** → **Create new key** →
   тип **JSON** → скачай файл.

### Шаг 2. Поделись каждым календарём с сервисным аккаунтом

1. Открой Google Calendar.
2. Для каждого мастера: «Настройки и общий доступ» → **Предоставить доступ другим
   пользователям** → введи email сервисного аккаунта (поле `client_email` из JSON-файла)
   → права: **Вносить изменения в события**.

### Шаг 3. Добавь переменные в Vercel

Из скачанного JSON-файла:

- `GOOGLE_SA_CLIENT_EMAIL` → значение поля `client_email`
- `GOOGLE_SA_PRIVATE_KEY` → значение поля `private_key`

Для `GOOGLE_SA_PRIVATE_KEY`:
- Вставляй в Vercel UI напрямую (многострочный ввод) — ключ начинается с
  `-----BEGIN RSA PRIVATE KEY-----` и содержит реальные переносы строк.
- Код делает `.replace(/\\n/g, '\n')` при чтении переменной (`lib/google-calendar.ts`,
  строка 90), поэтому если ты задаёшь переменную через `.env.local` — можно хранить
  и с литеральными `\n`, они будут заменены на реальные переносы.

`GOOGLE_CALENDAR_TIMEZONE` — часовой пояс для записей в календарь. Дефолт: `Europe/Rome`.

### Шаг 4. Задай реальные ID календарей в seed-данных

Открой `data/seed/barbers.json` и замени поле `googleCalendarId` у каждого мастера
(сейчас там `"dev-marco"`, `"dev-giulia"` и т.д.) на реальный ID Google-календаря.

**Как найти ID:** Google Calendar → настройки календаря → раздел **Интеграция
календаря** → поле **Идентификатор календаря** (выглядит как
`имя@group.calendar.google.com` или `email@gmail.com`).

Если используешь Режим B (KV), после изменения `barbers.json` нужно либо сделать
Redeploy (KV сначала пуст → автосид загрузит новые данные), либо вручную обновить
через админ-панель.

---

## 6. Resend: настройка email-уведомлений

Без `RESEND_API_KEY` все письма (подтверждение брони, отмена, перенос) только
логируются в консоль — клиент и владелец ничего не получают.

1. Зарегистрируйся на [resend.com](https://resend.com).
2. Меню → **Domains** → **Add Domain** → добавь домен отправителя (тот, с которого
   будут идти письма, например `blackscissors.it`). Следуй инструкциям по добавлению
   DNS-записей.
3. Меню → **API Keys** → **Create API Key** → скопируй ключ.
4. Задай переменные в Vercel:
   - `RESEND_API_KEY` — ключ из шага 3.
   - `BOOKING_FROM_EMAIL` — адрес отправителя с твоего верифицированного домена,
     например `prenotazioni@blackscissors.it`.
   - `ADMIN_NOTIFY_EMAIL` — куда слать уведомления владельцу (можно любой email).

Если `ADMIN_NOTIFY_EMAIL` не задан, код падает в `lib/email.ts` на `settings.contacts.email`
из хранилища — убедись, что он там задан.

---

## 7. Чек-лист контента перед запуском

Замени все заглушки реальными данными **до** того, как открывать сайт клиентам.

| Что заменить | Файл | Строка/поле |
|---|---|---|
| Номер телефона `+39 000 000 0000` | `data/seed/settings.json` | `contacts.phone` |
| P.IVA (плейсхолдер `00000000000`) | `messages/it/footer.json` | `copyright` |
| VAT (плейсхолдер `00000000000`) | `messages/en/footer.json` | `copyright` |
| Адрес и ссылка на карту | `data/seed/settings.json` | `contacts.address`, `contacts.mapsUrl` |
| Email салона | `data/seed/settings.json` | `contacts.email` |
| Instagram | `data/seed/settings.json` | `contacts.instagram` |
| WhatsApp | `data/seed/settings.json` | `contacts.whatsapp` |
| Ссылка на Google-отзывы | `data/seed/settings.json` | `reviewsGoogleUrl` |
| Часы работы | `data/seed/settings.json` | `openingHours` |
| Фото мастеров (`"photoUrl": ""`) | `data/seed/barbers.json` | `photoUrl` у каждого мастера |
| ID Google-календарей мастеров | `data/seed/barbers.json` | `googleCalendarId` у каждого |
| Имена, биографии мастеров | `data/seed/barbers.json` | `name`, `bioIt`, `bioEn` |
| Реальные отзывы | `data/seed/reviews.json` | все записи |

После правки JSON-файлов:
- **Режим A:** делай коммит + push → Vercel автоматически пересоберёт сайт.
- **Режим B:** делай коммит + push + **сбрось KV** (удали ключи `bs:*` через Upstash
  Dashboard или через Vercel → Storage → flush), чтобы при следующем запросе
  загрузились свежие данные из seed. Либо обнови данные прямо через админ-панель.

---

## 8. После деплоя: проверка и финальный шаг по CSP

### Проверь работу сайта

- [ ] Открой `https://твой-домен.it/it` и `https://твой-домен.it/en` — лендинг на
      двух языках.
- [ ] Пройди весь флоу бронирования: выбери услугу → мастера → слот → заполни форму
      → убедись, что бронь создалась и пришло письмо подтверждения.
- [ ] Перейди по ссылке управления броней из письма — проверь страницу управления.
- [ ] Войди в админ-панель (`/admin`) — убедись, что пароль работает.

### Переключи CSP в режим принудительного применения (опционально)

В `next.config.mjs` уже настроен `Content-Security-Policy-Report-Only` — он логирует
нарушения политики безопасности, но ничего не блокирует. После того как убедишься,
что в браузерной консоли и логах Vercel нет CSP-нарушений, переименуй заголовок:

```js
// было:
{ key: 'Content-Security-Policy-Report-Only', value: CSP }

// стало:
{ key: 'Content-Security-Policy', value: CSP }
```

---

## 9. Справочник переменных окружения

| Переменная | Обязательно в PROD? | Назначение | Без переменной (mock) |
|---|---|---|---|
| `KV_REST_API_URL` | Нет (Mode B) | URL Vercel KV / Upstash | Используется `data/seed/*.json` (read-only) |
| `KV_REST_API_TOKEN` | Нет (Mode B) | Токен Vercel KV / Upstash | То же |
| `GOOGLE_SA_CLIENT_EMAIL` | Для реальных броней | Email сервисного аккаунта Google | Мок-календарь (`data/dev-bookings.json`) |
| `GOOGLE_SA_PRIVATE_KEY` | Для реальных броней | Приватный ключ сервисного аккаунта | То же |
| `GOOGLE_CALENDAR_TIMEZONE` | Нет (есть дефолт) | Часовой пояс событий в Calendar | `Europe/Rome` |
| `RESEND_API_KEY` | Для реальных писем | API-ключ Resend | Письма логируются в консоль |
| `BOOKING_FROM_EMAIL` | Для реальных писем | Адрес отправителя | `prenotazioni@blackscissors.local` |
| `ADMIN_NOTIFY_EMAIL` | Нет | Куда слать уведомления владельцу | Берётся из `settings.contacts.email` |
| `BOOKING_TOKEN_SECRET` | **Да** | Подпись JWT в ссылках управления броней | Приложение падает в production |
| `SESSION_SECRET` | **Да** | Подпись JWT сессии админа | Приложение падает в production |
| `ADMIN_EMAIL` | Нет | Email для входа в админку | `admin@local` |
| `ADMIN_PASSWORD` | Нет (если задан HASH) | Пароль (plaintext, только dev) | `blackscissors` (падает в prod если HASH не задан) |
| `ADMIN_PASSWORD_HASH` | **Да** | PBKDF2-хэш пароля (переопределяет ADMIN_PASSWORD) | Приложение падает в production |
| `NEXT_PUBLIC_SITE_URL` | **Да** | Публичный URL сайта (вшивается в письма, OG, sitemap) | `http://localhost:3000` |
