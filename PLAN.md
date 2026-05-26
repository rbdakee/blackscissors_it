# PLAN.md — сборка сайта Black Scissors через субагентов

> **Это инструкция для ГЛАВНОГО (оркестрирующего) агента.** Ты не пишешь весь код сам —
> ты исполняешь Фазу 0, затем порождаешь субагентов на параллельные пакеты работ (WP),
> следишь за контрактами и собираешь всё в Фазе 2. Пользователь тестирует **вручную в
> браузере** — значит сайт обязан подниматься `npm run dev` и работать в **dev/mock-режиме
> без внешних сервисов** (Google Calendar / KV / Resend).

---

## Статус

- ✅ **Фаза 0 — Фундамент ВЫПОЛНЕНА.** `npm run build` зелёный: `/it` и `/en`
  пререндерятся (SSG), middleware собран, dev/mock-слой данных и календаря готов,
  лендинг рендерит скелет секций, кнопка «Prenota» открывает stub-модалку. → Можно
  запускать **Фазу 1**.
- Зависимости Фазы 0: `next, react, react-dom, next-intl, tailwindcss, typescript,
  eslint`. **Доустановить по мере надобности:** `zod react-hook-form
  @hookform/resolvers` (WP-F/G), `googleapis` (WP-G), `jose` (WP-G), `resend` (WP-G),
  `@vercel/kv` (деплой/KV).

## Git и коммиты

- Репозиторий: `git` инициализирован (ветка `main`, аккаунт **rbdakee@gmail.com**).
- **Коммитим ТОЛЬКО по явному слову пользователя.** Не коммитить автоматически после
  каждого WP. (Коммит после Фазы 0 сделан по прямому распоряжению.)
- Сообщение коммита завершать строкой `Co-Authored-By: …` по правилам окружения.

---

## 0. Алгоритм для главного агента

1. **Прочитай контекст** (обязательно, до старта):
   - `docs/01-PRD.md`, `docs/02-ARCHITECTURE.md`, `docs/03-BOOKING-FLOW.md`,
     `docs/04-DESIGN-HANDOFF.md`, `docs/05-OPEN-QUESTIONS.md`;
   - **дизайн-эталон**: `design/extracted/blackscissors/project/index.html` (это
     единственный источник визуала — порт 1:1) и ассеты в том же `project/assets/`.
2. **Фаза 0 — Фундамент.** Сделай сам (или один субагент, блокирующе). Пока не пройдёт
   gate Фазы 0 — параллель не запускать.
3. **Фаза 1 — Параллель.** Запусти субагентов из §6 **одним сообщением, несколькими
   вызовами Agent** (файловые зоны не пересекаются — см. §5). Каждому субагенту дай:
   его WP-спеку, список файлов которыми он владеет, ссылки на контракты (§4) и какие
   секции `index.html` портировать.
4. **Фаза 2 — Интеграция и QA.** Собери, почини стыки, добейся чистого `npm run dev` и
   `npm run build`, прогони dev/mock сквозной сценарий записи, оформи чек-лист (§9).
5. **Отдай пользователю** инструкции запуска и ручного теста (§9).

### Правила (критично, чтобы субагенты не ломали друг друга)
- **Контракты из §4 — заморожены.** Типы, интерфейс store, формы API, токены дизайна,
  схема i18n. Менять — только через главного агента, не внутри WP.
- **Карта владения файлами (§5) — строгая.** Два субагента НЕ редактируют один файл.
  Общие файлы (`page.tsx`, `tailwind.config`, `globals.css`, `lib/types.ts`) принадлежат
  только Фазе 0 / Фазе 2.
- **Весь видимый текст — через i18n** (`t('ns.key')`), каждый WP пишет ключи в СВОЙ
  namespace-файл (`messages/<locale>/<section>.json`) — без коллизий в одном json.
- **Визуал — 1:1 с прототипом.** Те же значения цветов/шрифтов/отступов; брать из CSS
  прототипа, не «улучшать на глаз». Не перерисовывать логотип.
- **Hero уже имеет мобильный фикс** в прототипе (`@media max-width:768px` + `100svh`) —
  перенести его.

---

## 1. Что строим

Двуязычный (IT/EN) сайт unisex-салона **Black Scissors**: лендинг-визитка в стиле
ретро-Americana × mid-century Италия (тёмный, винтажный красный акцент) + онлайн-запись
без регистрации, которая создаёт событие в Google Calendar барбера, + страница
управления броней (отмена/перенос) + админка. Деплой — Vercel. Полное ТЗ — в `docs/`.

---

## 2. Технологии и принципы

- **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS**, **next-intl** (IT/EN),
  **Zod** + React Hook Form, **googleapis** (service account), **Resend**, **@vercel/kv**
  (или Upstash). Деплой на Vercel. Обоснование — `docs/02-ARCHITECTURE.md`.
- **Dev/Mock-режим обязателен** (см. §7): без env-переменных всё работает на локальных
  JSON-данных и мок-календаре, чтобы пользователь тестировал в браузере.
- **Mobile-first**, доступность AA, `prefers-reduced-motion`.

---

## 3. Структура репозитория (целевая)

```
barbershop/
├─ app/
│  ├─ [locale]/
│  │  ├─ layout.tsx                 # шрифты, providers, grain overlay
│  │  ├─ page.tsx                   # лендинг: композиция секций  ⟵ Фаза 0/2
│  │  ├─ prenota/gestisci/page.tsx  # управление броней
│  │  └─ privacy/page.tsx
│  ├─ admin/ (login, page, barbers, services, reviews, closures, settings)
│  ├─ api/
│  │  ├─ availability/route.ts
│  │  ├─ bookings/route.ts
│  │  ├─ bookings/manage/route.ts
│  │  └─ admin/[...]/route.ts
│  └─ globals.css                   # токены + база  ⟵ Фаза 0
├─ components/
│  ├─ landing/  (TopBar, Nav, Hero, Marquee, About, Services, Signs, Team,
│  │             Gallery, Reviews, Location, CtaStrip, Footer, StickyCta)
│  ├─ booking/  (BookingProvider, BookingModal, steps/*, Done)
│  ├─ admin/
│  └─ ui/       (Button, Section, Eyebrow, Field, …)
├─ i18n/ (routing.ts, request.ts, navigation.ts)   # next-intl (создано в Фазе 0)
├─ middleware.ts                                    # next-intl routing (Фаза 0)
├─ lib/ (types.ts, store.ts, store.dev.ts, store.kv.ts, google-calendar.ts,
│        availability.ts, token.ts, email.ts, validation.ts)
├─ data/seed/ (barbers.json, services.json, reviews.json, settings.json)
├─ data/dev-bookings.json           # пишется в dev/mock
├─ messages/{it,en}/<section>.json
├─ public/assets/                   # логотипы + vibe_*/work_* из прототипа
├─ docs/ … , PLAN.md , .env.local.example
```

---

## 4. Контракты (ЗАМОРОЖЕНЫ — фундамент создаёт, остальные используют)

### 4.1 Типы (`lib/types.ts`)
```ts
export type Locale = 'it' | 'en';
export interface WorkingHour { weekday: number; start: string; end: string } // "09:00"
export interface Barber {
  id: string; name: string; slug: string;
  bioIt: string; bioEn: string; specializationIt: string; specializationEn: string;
  photoUrl: string; googleCalendarId: string; calendarConnected: boolean;
  workingHours: WorkingHour[]; active: boolean; sortOrder: number;
}
export interface Service {
  id: string; slug: string; nameIt: string; nameEn: string; descIt: string; descEn: string;
  durationMin: number; priceEur: number; priceFrom?: boolean; category: 'uomo' | 'donna';
  active: boolean; sortOrder: number; barberIds: string[]; // [] = все барберы
}
export interface Review {
  id: string; author: string; rating: number; textIt: string; textEn: string;
  source: 'google' | 'manual'; date: string; avatarUrl?: string;
  published: boolean; sortOrder: number;
}
export interface Closure { id: string; barberId: string | null; start: string; end: string; reason?: string }
export interface Contacts { phone: string; whatsapp: string; instagram: string; email: string; address: string; mapsUrl: string }
export interface Settings {
  leadTimeMin: number; slotStepMin: number; bufferMin: number; maxAdvanceDays: number;
  minCancelHours: number; timezone: string; contacts: Contacts; reviewsGoogleUrl: string;
  openingHours: {weekday:number; start:string; end:string; closed:boolean}[]; // витрина
}
export interface Booking {
  id: string; barberId: string; serviceId: string;
  customerName: string; customerEmail: string; customerPhone?: string; comment?: string;
  startAt: string; endAt: string; status: 'confirmed' | 'cancelled';
  locale: Locale; googleEventId?: string;
}
export interface Slot { start: string; barberIds: string[] } // start = ISO, кто свободен
```

### 4.2 Интерфейс хранилища (`lib/store.ts`)
```ts
export interface Store {
  getBarbers(): Promise<Barber[]>;   saveBarbers(b: Barber[]): Promise<void>;
  getServices(): Promise<Service[]>; saveServices(s: Service[]): Promise<void>;
  getReviews(): Promise<Review[]>;   saveReviews(r: Review[]): Promise<void>;
  getClosures(): Promise<Closure[]>; saveClosures(c: Closure[]): Promise<void>;
  getSettings(): Promise<Settings>;  saveSettings(s: Settings): Promise<void>;
}
export function getStore(): Store; // KV если есть env, иначе store.dev (data/seed/*.json)
```

### 4.3 API (формы запрос/ответ — обязательны)
```
GET /api/availability?serviceId=&barberId?=&date=YYYY-MM-DD
 → 200 { date: string, durationMin: number, slots: Slot[] }

POST /api/bookings
 body { serviceId, barberId|null, startAt(ISO), name, email, phone?, comment?,
        consent:true, locale, company?(honeypot, должен быть пуст) }
 → 201 { booking: Booking, manageUrl: string }
 → 409 { error:'slot_taken' }   → 422 { error:'validation', issues }

GET  /api/bookings/manage?token=  → 200 { booking, service, barber, canModify:boolean }
POST /api/bookings/manage
 body { token, action:'cancel' } | { token, action:'reschedule', startAt }
 → 200 { ok:true, booking? }     → 409 slot_taken | 410 expired/too_late
```

### 4.4 Календарь (`lib/google-calendar.ts`) — единый интерфейс с моком
```ts
freebusy(calendarId, fromISO, toISO): Promise<{start:string;end:string}[]>
insertEvent(calendarId, evt): Promise<{eventId:string}>
patchEvent(calendarId, eventId, evt): Promise<void>
deleteEvent(calendarId, eventId): Promise<void>
listSiteEvents(calendarId, fromISO, toISO): Promise<Booking[]>  // для админ-дашборда
// Если GOOGLE_SA_* не заданы → MOCK: занятость/события из data/dev-bookings.json
```

### 4.5 Токены дизайна (из прототипа `:root` — НЕ менять значения)
`--bg-base:#121212; --bg-elevated:#1B1A18; --bg-concrete:#2A2926; --red:#C8262A;
--red-bright:#E23A2E; --red-deep:#8E1C1F; --cream:#ECE6DA; --cream-dim:#B7B0A2;
--plaster:#CFC9BE; --chrome:#C7CBD0; --petrol:#5E7E7B; --leather:#6E4A32; --line:#2E2C28`
Шрифты (next/font): **Archivo** (display/ui), **Bebas Neue** (poster/числа),
**Caveat** (script), **Inter** (body). Классы-примитивы `.display/.poster/.script/
.eyebrow/.body-lg/.body` — перенести из прототипа в Tailwind-слой/`globals.css`.

### 4.6 i18n
next-intl, локали `it`(default)/`en`, роуты `/[locale]`. Сообщения дробим по секциям:
`messages/it/nav.json`, `messages/it/hero.json`, … Каждый WP пишет только свои файлы.
`i18n/request.ts` авто-обнаруживает все `messages/<locale>/*.json` (имя файла =
namespace) и мёржит их — общий файл править не нужно, коллизий нет.

---

## 5. Карта владения файлами (зоны не пересекаются)

| WP | Владеет файлами |
|----|-----------------|
| **0 Foundation** | конфиги (next/ts/tailwind/eslint), `app/globals.css`, `app/[locale]/layout.tsx`, **скелет** `app/[locale]/page.tsx` + **пустые стабы** всех `components/landing/*` и `components/booking/*`, `lib/types.ts`, `lib/store*.ts`, `lib/i18n.ts`, `lib/google-calendar.ts`(мок-стаб), `data/seed/*`, `public/assets/*`, `.env.local.example`, `messages/{it,en}/common.json` |
| **B Shell** | `components/landing/{TopBar,Nav,Footer,StickyCta}.tsx`, `messages/*/nav.json`, `messages/*/footer.json` |
| **C Top** | `components/landing/{Hero,Marquee,About,Signs}.tsx`, `messages/*/{hero,about}.json` |
| **D Mid** | `components/landing/{Services,Team,Gallery}.tsx`, `messages/*/{services,team,gallery}.json` |
| **E Lower** | `components/landing/{Reviews,Location,CtaStrip}.tsx`, `messages/*/{reviews,location,cta}.json` |
| **F BookingFE** | `components/booking/**`, `messages/*/booking.json` |
| **G BookingBE** | `app/api/availability/route.ts`, `app/api/bookings/**`, `lib/{availability,token,email,validation}.ts`, дореализация `lib/google-calendar.ts` |
| **H Manage** | `app/[locale]/prenota/gestisci/page.tsx`, `messages/*/manage.json` |
| **I Admin** | `app/admin/**`, `app/api/admin/**`, `components/admin/**`, `middleware.ts` |
| **J i18n-EN** | заполнение англ. переводов во всех `messages/en/*` (после Фазы 1) |

> Стабы из WP0 экспортируют именованные компоненты-пустышки, чтобы `page.tsx` и
> `npm run dev` собирались сразу. Субагенты Фазы 1 только наполняют свои стабы.

---

## 6. Фазы и пакеты работ

### ФАЗА 0 — Фундамент (блокирующе, до параллели) — ✅ ВЫПОЛНЕНО
**Цель:** проект поднимается `npm run dev`, контракты §4 существуют, лендинг рендерит
пустые секции, dev/mock-store отдаёт seed-данные.

> Сделано: Next 15 + TS + Tailwind + next-intl (it/en); `app/globals.css` = полный CSS
> прототипа (токены, primitives, grain, мобильный hero-фикс, пути `/assets/…`);
> `lib/types.ts`, `lib/store{,.dev,.kv}.ts` + `getStore()`, `lib/google-calendar.ts`
> (мок на `data/dev-bookings.json`); seed `data/seed/*` (4 барбера, 12 услуг, 3 отзыва,
> settings, closures); ассеты в `public/assets`; `app/[locale]/{layout,page}.tsx` +
> 14 landing-стабов + booking provider/modal-stub; `messages/{it,en}/common.json`.
> Сборка зелёная.
- Скаффолд Next.js (App Router, TS, Tailwind, ESLint), next/font, `globals.css` с
  токенами/примитивами из прототипа, grain-overlay, `[locale]` + next-intl + переключатель.
- `lib/types.ts`, `lib/store.ts` + `store.dev.ts`(чтение/запись `data/seed/*.json`) +
  `store.kv.ts`(скелет), `getStore()`.
- `lib/google-calendar.ts` — мок-реализация поверх `data/dev-bookings.json` (insert/patch/
  delete/freebusy/listSiteEvents). Реальная ветка (googleapis) — заглушка с TODO для WP-G.
- **Seed-данные** (чтобы сайт выглядел наполненным для теста): 5 барберов, услуги
  uomo/donna с ценами и длительностью (взять из секции services прототипа), 3–4 отзыва,
  settings (часы/контакты — плейсхолдеры из прототипа: `Aperto 09:00–19:00`, адрес
  `Piazza Castegnate 6, Castellanza VA`). Реальные данные заменит владелец позже.
- Скопировать ассеты из `design/extracted/blackscissors/project/assets/` в `public/assets/`.
- `page.tsx`-скелет + пустые стабы всех секций/компонентов (см. §5).
- `.env.local.example`.

**Gate Фазы 0:** `npm run dev` открывается без ошибок; `/it` рендерит каркас; `getStore()`
возвращает seed; типы компилируются. Только после этого — Фаза 1.

### ФАЗА 1 — Параллельные субагенты
Каждому: «прочти `docs/04-DESIGN-HANDOFF.md` и соответствующую секцию
`design/extracted/blackscissors/project/index.html`, портируй 1:1, текст через `t()`,
владей только своими файлами (§5), соблюдай контракты (§4)».

- **WP-B Shell** — порт `utility`-стрипа, `nav` (+ **добавить бургер-меню** для ≤1024px,
  которого нет в прототипе: ссылки на секции + Prenota), `footer` (4 колонки), `StickyCta`
  (мобильная нижняя кнопка). Кнопка Prenota открывает booking (через BookingProvider).
- **WP-C Top** — `Hero` (с мобильным фиксом и `100svh`), `Marquee`, `About` (фото+badge+
  stamp+USP), `Signs` (эмалированные таблички). Данные из settings/seed где есть.
- **WP-D Mid** — `Services` (двухколоночное меню uomo/donna из `getServices()`, клик →
  booking c предвыбором услуги), `Team` (карточки из `getBarbers()`, клик → booking с
  предвыбором барбера), `Gallery` (асимметричная сетка из `work_*`).
- **WP-E Lower** — `Reviews` (рейтинг-карточка + сетка из `getReviews()` + кнопка на
  Google), `Location` (Google Maps embed по адресу + часы из settings), `CtaStrip`.
- **WP-F BookingFE** — `BookingProvider` (контекст: открыть/закрыть, предвыбор
  service/barber), `BookingModal` + шаги Servizio→Operatore→Data→Ora→Dati→Fatto, степпер,
  валидация (Zod), вызовы `/api/availability` и `/api/bookings`, экран Done с деталями и
  ссылкой управления. Порт модалки из прототипа 1:1. Honeypot-поле `company`.
- **WP-G BookingBE** — `/api/availability` (алгоритм `lib/availability.ts` по
  `docs/03-BOOKING-FLOW.md §2`: рабочие часы − freebusy − closures, шаг/буфер/лид-тайм),
  `/api/bookings` (повторная проверка занятости → insertEvent → токен → email(no-op в
  dev) → 201/409), `/api/bookings/manage` (cancel/reschedule + гард `minCancelHours`),
  `lib/token.ts` (jose HMAC), `lib/email.ts` (Resend; в dev — лог в консоль), `validation.ts`.
  Должно работать в МОК-режиме end-to-end.
- **WP-H Manage** — страница `/prenota/gestisci` по контракту 4.3: показ брони, кнопки
  Annulla / Sposta (перенос переиспользует выбор времени).
- **WP-I Admin** — `middleware.ts` (сессия по cookie, логин e-mail+пароль из env; в dev —
  дефолтный логин из `.env.local.example`), `/admin` дашборд (`listSiteEvents` по барберам),
  CRUD барберов (+ онбординг GCal: инструкция + поле Calendar ID + «Проверить доступ»),
  услуг, отзывов, закрытий, настроек — всё через `getStore()`.

> WP-F и WP-G независимы: оба следуют контракту 4.3, стыкуются в Фазе 2.

### ФАЗА 2 — Интеграция и QA (главный агент)
- **WP-J i18n-EN**: заполнить `messages/en/*` переводами (IT уже есть от секций).
- Собрать `page.tsx` (уже импортирует секции), проверить отсутствие коллизий/дубль-стилей.
- `npm run lint` + `npm run build` без ошибок; `npm run dev` чистый.
- Сквозной dev/mock тест: выбрать услугу → барбера → дату → слот → данные → подтвердить →
  бронь появилась в `data/dev-bookings.json` → слот стал занят → открыть manage-ссылку →
  отменить → слот снова свободен.
- Заполнить чек-лист (§9) и отдать пользователю.
- (Опц.) прогнать субагента `feature-dev:code-reviewer` по диффу.

---

## 7. Dev / Mock-режим (чтобы тестировать в браузере без сервисов)

Поведение определяется наличием env:
- **Нет `KV_*`** → `getStore()` использует `store.dev` (читает/пишет `data/seed/*.json`).
- **Нет `GOOGLE_SA_*`** → `google-calendar` работает на `data/dev-bookings.json`:
  `freebusy` = занятые из файла; `insert/patch/delete` правят файл. Доступность и запись
  считаются настоящими — пользователь видит, как слот занимается/освобождается.
- **Нет `RESEND_API_KEY`** → `email` логирует письмо в консоль (manage-ссылка печатается),
  ничего не отправляя.
- **Нет `BOOKING_TOKEN_SECRET`** → используется дефолтный dev-секрет (только локально).
- **Админ** в dev пускает по дефолтным `ADMIN_EMAIL/ADMIN_PASSWORD` из примера env.

Цель: `git clone → npm i → npm run dev` и **всё кликается в браузере**, включая запись и
отмену, без единого внешнего ключа. Прод-ветки включаются автоматически при наличии env.

---

## 8. Переменные окружения (`.env.local.example`)

```
# Всё опционально для DEV (без них работает мок). Обязательно для PROD.
KV_REST_API_URL=
KV_REST_API_TOKEN=
GOOGLE_SA_CLIENT_EMAIL=
GOOGLE_SA_PRIVATE_KEY=
GOOGLE_CALENDAR_TIMEZONE=Europe/Rome
RESEND_API_KEY=
BOOKING_FROM_EMAIL=
ADMIN_NOTIFY_EMAIL=
BOOKING_TOKEN_SECRET=
ADMIN_EMAIL=admin@local
ADMIN_PASSWORD=blackscissors           # dev-дефолт; в prod — хэш + SESSION_SECRET
SESSION_SECRET=dev-secret
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 9. Запуск и ручной тест (для пользователя)

```powershell
npm install
npm run dev            # http://localhost:3000  → редирект на /it
```

**Чек-лист в браузере:**
- [ ] Лендинг `/it` рендерится целиком; десктоп и мобильный (DevTools, 375px) — **hero не
      обрезан и не дёргается**.
- [ ] Переключатель IT/EN меняет язык; `/en` работает.
- [ ] Sticky-кнопка «Prenota» на мобиле; бургер-меню открывается, ссылки скроллят к секциям.
- [ ] Услуги/команда/галерея/отзывы наполнены seed-данными; карта показывает адрес.
- [ ] Клик по услуге и по «Prenota con …» у барбера открывает модалку с предвыбором.
- [ ] Запись: услуга → барбер → дата → слот → данные → подтверждение «Fatto!» с деталями
      и ссылкой управления.
- [ ] После записи выбранный слот становится недоступен (перепроверить, открыв запись снова).
- [ ] Manage-ссылка открывает бронь; «Annulla» отменяет, слот снова свободен; «Sposta»
      переносит на другое время.
- [ ] `/admin` — вход по dev-логину; видно запись в дашборде; CRUD услуг/барберов/отзывов
      меняет лендинг.
- [ ] `npm run build` проходит без ошибок.

---

## 10. Definition of Done
- `npm run dev` и `npm run build` чистые; нет TS/ESLint-ошибок.
- Лендинг визуально соответствует прототипу (десктоп+мобайл), мобильный hero исправен.
- Запись/отмена/перенос работают end-to-end в dev/mock и готовы к prod при наличии env.
- IT и EN заполнены; админка управляет контентом через store.
- Контракты §4 соблюдены; файловые зоны §5 не нарушены.
- Готово к деплою на Vercel (env-driven, мок отключается сам при наличии ключей).
```
