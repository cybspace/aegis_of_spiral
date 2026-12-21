# Архитектурный блупринт: Aegis of the Spiral

> **Назначение:** Специализированная архитектура для изометрической 2D Active-Timing JRPG / Roguelike с 100% статическим деплоем (0 ₽), поддержкой Telegram Mini App (TMA) + автономного PWA и лёгким бэкендом Google Apps Script + Google Sheets для синхронизации сейвов и таблицы рекордов среди 2–4 друзей.

---

## 1. Общая архитектура и стек

- **Frontend:** **Zero-Build Static ES Modules** (чистые HTML5, CSS3, ES2022 JS с JSDoc-типами, относительные пути `./...`) — не требует установки Node.js/npm на ПК, мгновенно запускается локально через `python -m http.server` и деплоится как чистая статика (`web/`) на GitHub Pages / Cloudflare Pages.
- **Рендер арены:** **HTML5 Canvas 2D** (изометрическая сцена, 60 FPS, DPR-aware, частицы, телеграфы, hit-stop).
- **HUD и экраны мета-игры:** **HTML/CSS поверх Canvas** (кнопки навыков с CSS КД-индикаторами, модалки, карта этажа, Деревня, таблица друзей — максимальная чёткость текста и нативный тач-отклик).
- **Аудио:** процедурный **Web Audio API** движок (синтез SFX без тяжёлых mp3 на этапе MVP, готовый интерфейс для последующей загрузки аудиосэмплов).
- **Тестирование и проверки:** `tests/verify_project.py` (Python 3 stdlib — целостность ассетов, ESM-импортов, SW precache, безопасности и HTTP smoke-test) + `web/test.html` (автотесты боевого движка на чистых ES-модулях).
- **Режимы запуска:** единый статический бандл обслуживает **Telegram Mini App** (приоритетно) и **автономное PWA** (браузер / «На экран Домой», полная работа в офлайне).
- **Backend & БД (опциональный слой синхронизации):** Google Sheets + Google Apps Script (`gas/Code.gs`) — **только** для кросс-девайс сейвов и общей доски рекордов/Daily Seed друзей. Без настройки бэкенда игра полноценно работает локально.

```mermaid
flowchart TB
  subgraph Client["Static Build (dist/) — TMA / PWA"]
    UI["DOM HUD & Screens (src/ui/)"] <--> Controller["App Controller & Scenes"]
    Canvas["Isometric Canvas 2D (src/render/)"] <-- "Read Snapshot" --> Engine["Headless Combat & Run Engine (src/engine/)"]
    Controller --> Engine
    Engine --> Audio["Web Audio SFX (src/audio/)"]
    Engine --> TG["Telegram Bridge (src/platform/telegram.ts)"]
    Controller --> Storage["SaveStore + Offline Sync (src/storage/)"]
    Storage --> API["GAS HTTP Client (src/platform/api.ts)"]
    SW["Service Worker (public/sw.js)"]
  end

  subgraph GAS["Google Apps Script (gas/Code.gs) — 0 ₽"]
    Router["doPost() Router"] --> Auth["TG initData HMAC / API_TOKEN"]
    Auth --> Handlers["getProfile / saveSnapshot / recordRun / getLeaderboard"]
    Handlers --> Lock["LockService.tryLock()"]
    Lock --> Sheets[("Google Sheets: players + runs")]
  end

  API -- "POST text/plain;charset=utf-8\n(только между комнатами)" --> Router
```

---

## 2. Ключевые архитектурные принципы

### 2.1. Жёсткое разделение `engine/` и `render/` + `ui/`
- Папка `src/engine/` **не импортирует** `window`, `document`, `Canvas`, `AudioContext` или `Telegram`.
- Вся боевая логика работает через **фиксированный шаг времени (`FIXED_DT = 1 / 60` сек)** с защитой от скачков (`maxDelta = 100 мс`) и испускает типизированные события (`CombatEvent`), на которые подписываются рендерер (частицы, вспышки, shake), звук (SFX) и Telegram Bridge (`HapticFeedback`).
- Это даёт:
  1. 100% тестируемость боёвки и комбо в `Vitest` без браузера.
  2. Детерминированность **Daily Seed** (одинаковый генератор `mulberry32` для всех друзей).
  3. Независимость симуляции от частоты экрана (`60 Hz` / `120 Hz` ProMotion).

### 2.2. Никакого сетевого I/O и `localStorage` внутри 60 FPS боя
- Во время боя `localStorage` и `fetch` **не вызываются** (избегаем синхронных микрофризов на мобильных).
- Автосейв состояния забега (`activeRun`) происходит **атомарно между комнатами** (после победы, выбора награды, покупки в кузнице) и в Деревне.
- Если Telegram выгрузил вкладку посреди боя, при повторном открытии игрок безопасно продолжает **с начала текущей комнаты** (с тем же сидом и составом отряда — без потери забега и без абуза реролла наград).

### 2.3. Data-Driven баланс (`src/data/`)
- Все сущности (щиты, навыки, пассивки, правила синергий, модули, паттерны врагов, биомы) описаны как строго типизированные данные.
- Автотест `tests/data-integrity.test.ts` в CI проверяет, что все ссылки между модулями, скиллами, синергиями и пулами врагов валидны и нет битых ID.

---

## 3. Структура репозитория

```text
aegis_of_spiral/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml         # typecheck -> vitest -> build -> GitHub Pages
├── gas/
│   └── Code.gs                      # Опциональный backend (сейвы + таблица друзей)
├── public/
│   ├── manifest.webmanifest         # PWA-манифест (start_url: "./", portrait)
│   ├── sw.js                        # Service Worker (Network-First + Cache-First)
│   └── icons/                       # icon-192.png, icon-512.png, apple-touch-icon.png
├── src/
│   ├── main.ts                      # Точка входа (Telegram init -> Storage -> App)
│   ├── engine/
│   │   ├── clock.ts                 # Fixed timestep, hit-stop, timeScale
│   │   ├── rng.ts                   # Seeded PRNG (mulberry32) + Daily Seed helper
│   │   ├── types.ts                 # Состояние боя, юниты, телеграфы, события
│   │   ├── combat-engine.ts         # Главный симулятор боя, КД, Perfect Guard, Unison
│   │   ├── synergy-resolver.ts      # Праймер+Детонатор, Призма, Unison-окно 500 мс
│   │   ├── enemy-ai.ts              # Паттерны телеграфов (обычный, серия, красный, тыл)
│   │   └── run-manager.ts           # Карта этажа, комнаты, награды, мета-переходы
│   ├── data/
│   │   ├── skills.ts                # Навыки и пассивки Щитоносца и напарников
│   │   ├── heroes.ts                # Профили напарников (Кира, Элиас, Рен...)
│   │   ├── synergies.ts             # Таблица комбо-цепочек и Unison-пар
│   │   ├── modules.ts               # Спиральные модули рогалика
│   │   ├── enemies.ts               # Враги и боссы по биомам
│   │   └── village.ts               # Щиты и улучшения деревни
│   ├── render/
│   │   ├── iso.ts                   # Изометрическая проекция и глубина (z-sort)
│   │   ├── arena-renderer.ts        # Отрисовка арены, юнитов, призмы, эффектов
│   │   ├── telegraph-renderer.ts    # Кольца схождения, красные полосы, вспышки окна
│   │   └── particles.ts             # Пул частиц, всплывающие цифры урона, shake
│   ├── audio/
│   │   └── sfx.ts                   # Процедурный Web Audio синтезатор + mute/resume
│   ├── ui/
│   │   ├── hud.ts                   # Панель скиллов, Блок, Спираль, Unison-подсветка
│   │   ├── tooltip.ts               # Long-press карточка скилла/врага с автопаузой
│   │   ├── map-screen.ts            # Экран выбора комнаты на этаже
│   │   ├── reward-screen.ts         # Выбор модуля / напарника / привала
│   │   ├── village-screen.ts        # Деревня, выбор щита, Daily Seed, настройки синка
│   │   └── leaderboard-screen.ts    # Доска рекордов друзей (из Google Sheets)
│   ├── platform/
│   │   ├── telegram.ts              # Ленивый TMA Bridge (safeArea, haptics, lifecycle)
│   │   └── api.ts                   # Чистый HTTP-клиент GAS + ApiError
│   └── storage/
│       └── save-store.ts            # localStorage снапшоты + фоновый синк с GAS
├── tests/
│   ├── combat-engine.test.ts        # Тесты Perfect Guard, серий, Овердрайва, Input Buffer
│   ├── synergies.test.ts            # Тесты Мина+Блок, Призма+Бур, Unison 500 мс
│   ├── run-manager.test.ts          # Детерминизм Daily Seed, переходы, автосейв
│   └── data-integrity.test.ts       # Проверка конфигов баланса и безопасности кода
├── index.html                       # Каркас без синхронного telegram-web-app.js
├── vite.config.ts                   # base: './', чистая статика в dist/
├── tsconfig.json
└── package.json
```

---

## 4. Игровое ядро (`src/engine/`)

### 4.1. Тайминги и честность реакции (`combat-engine.ts`)

```typescript
interface TimingConfig {
  perfectGuardWindowMs: number;   // Базово 200 мс до удара
  lateGraceMs: number;            // 30 мс компенсации тач-латенси WebView
  unisonWindowMs: number;         // 500 мс на прожатие парного навыка
  perfectGuardHitStopMs: number;  // 70 мс заморозки кадра для «веса» удара
}
```

- **Последовательность обработки кадра (`tick(rawDt)`):**
  1. Обрезка `rawDt` до `100 мс` (защита от лага/сворачивания).
  2. Если активен `hitStopMs > 0` — уменьшаем таймер заморозки, физику и телеграфы не двигаем (рендер рисует вспышку/тряску).
  3. Накопление `accumulator += rawDt`, цикл `while (accumulator >= FIXED_DT)` с шагом `FIXED_DT * enemyTimeScale` для врагов и `FIXED_DT` для откатов пати.
  4. Обработка команд игрока (`BLOCK`, `CAST_SKILL`, `SPIRAL_BURST`, `SET_TARGET`) с привязкой к точному симуляционному времени `simTimeMs`.
  5. Выпуск событий `CombatEvent[]` для рендера, SFX и Haptics.

### 4.2. Изометрическая проекция (`src/render/iso.ts`)

Классическая 2:1 изометрия без тяжёлых 3D-библиотек:
```typescript
export function gridToScreen(
  gx: number,
  gy: number,
  z: number,
  originX: number,
  originY: number,
  tileW: number,
  tileH: number,
): { x: number; y: number } {
  return {
    x: originX + (gx - gy) * (tileW / 2),
    y: originY + (gx + gy) * (tileH / 2) - z,
  };
}
```
- **Сортировка отрисовки (Painter's Algorithm):** все объекты арены (герои, призма, враги, снаряды) сортируются по `gx + gy`.
- **Выбор цели тапом по Canvas:** проверка хитбоксов врагов в экранных координатах с generous touch-радиусом (минимум `44×44 CSS px` по рекомендациям Apple/Telegram HIG).

---

## 5. Telegram Mini App & PWA слой (`src/platform/telegram.ts`)

Берём лучшие проверенные практики из исходного блупринта и добавляем игровые хуки Bot API 8.0+:

1. **Условная ленивая загрузка SDK:** никакого `<script src="https://telegram.org/js/telegram-web-app.js">` в `index.html`. Скрипт подгружается динамически с таймаутом `3500 мс` **только** при наличии маркеров Telegram WebView (`tgWebAppData`, `TelegramWebviewProxy` и т.д.).
2. **Окно и защита от жестов:**
   - `tg.ready()`, `tg.expand()`, `tg.disableVerticalSwipes()` — критично, чтобы резкие тапы в бою не сворачивали игру.
   - `tg.lockOrientation?.('portrait')` (если поддерживается клиентом).
   - Учёт `safeAreaInset` + `contentSafeAreaInset` → CSS-переменные `--safe-top` / `--safe-bottom` (кнопка «Блок» никогда не перекрывается системной полосой iOS).
   - Установка тёмных `setHeaderColor('#0d1017')` и `setBackgroundColor('#0d1017')`.
3. **Жизненный цикл (автопауза боя):**
   - Подписки на `tg.onEvent('deactivated', pauseCombat)`, `document.visibilitychange`, `window.blur` → мгновенная пауза симуляции и `audioContext.suspend()`.
   - `tg.BackButton` → открывает/закрывает меню паузы или возвращает с экрана Деревни/Таблицы.
4. **Тактильная карта боя (`HapticFeedback`):**
   - `PERFECT_GUARD` → `impactOccurred('heavy')`
   - `NORMAL_BLOCK` → `impactOccurred('medium')`
   - `UNISON_TRIGGERED` / `BOSS_DEFEATED` → `notificationOccurred('success')`
   - `DAMAGE_TAKEN` / `ALLY_STUNNED` → `notificationOccurred('error')`
   - `SKILL_CAST` / `TARGET_SWITCH` → `selectionChanged()`

---

## 6. Хранение сейвов и адаптированный GAS Backend (`gas/Code.gs`)

Поскольку игра — pet-проект для **2–4 друзей**, Google Sheets + GAS остаётся идеальным бесплатным бэкендом (0 ₽), но **упрощается и переделывается под игровую модель** вместо табличного CRUD:

### 6.1. Авторизация и безопасность (сохраняем стандарт)
- Никаких секретов, токенов и личных GAS URL в репозитории.
- **В Telegram:** проверка `tgInitData` на сервере (HMAC-SHA256 с `TG_BOT_TOKEN`, `auth_date <= 24h`, белый список `TG_ALLOWED_USER_IDS` из `Script Properties`). Ссылка в `@BotFather`: `https://<host>/<repo>/?api=<encodeURIComponent(GAS_URL)>`.
- **В браузере (PWA):** токен из `Script Properties` (`API_TOKEN`), инвайт-ссылка строго через URL Hash `#setup=<base64({ url, token })>` с немедленным `history.replaceState`.
- Транспорт: `POST` с `Content-Type: text/plain;charset=utf-8`, `redirect: 'follow'`, таймаут `15000 мс`.

### 6.2. Структура Google Sheets (2 листа)

1. **`players` (1 строка на игрока — per-user сейв и ревизия):**
   `user_id | display_name | rev | updated_at | meta_json | active_run_json`
   - `rev` индивидуальный для каждого `user_id` — игроки не перезаписывают и не инвалидируют кэш друг друга.
   - `meta_json` (~2–5 КБ): открытые щиты, уровни деревни, открытые напарники, статистика, настройки.
   - `active_run_json` (~3–8 КБ или пусто): текущий сид, этаж, HP, состав пати, модули, карта этажа.
2. **`runs` (общая история завершённых забегов и Daily Seed):**
   `run_id | user_id | display_name | seed | daily_date | floor_reached | victory | score | perfect_guards | party_summary | finished_at`
   - Идемпотентность по `run_id` (UUID v4) — повторная отправка после обрыва сети не создаст дубликат в лидерборде.

### 6.3. Протокол API (всего 4 действия)

| Action | Когда вызывается | Поведение сервера |
| :--- | :--- | :--- |
| `getProfile` | При старте игры и `visibilitychange` (debounce 15 с) | Без `LockService`. Принимает `knownRev`: если совпадает с `rev` игрока → `{ unchanged: true }` |
| `saveSnapshot` | В фоне после завершения комнаты или апгрейда в Деревне | Под `LockService.tryLock(10000)`. Обновляет строку игрока по `user_id`, увеличивает его `rev` |
| `recordRun` | При победе или гибели в забеге | Под `LockService.tryLock(10000)`. Идемпотентно добавляет строку в `runs` и очищает `active_run_json` |
| `getLeaderboard` | При открытии вкладки «Рекорды / Daily» | Без `LockService`. Возвращает топ общих забегов + рейтинг по сегодняшнему `daily_date` |

### 6.4. Офлайн-первичность (`src/storage/save-store.ts`)
- Вся игра работает поверх `localStorage` (`aegis_meta_v1`, `aegis_run_v1`, `aegis_pending_runs_v1`, `aegis_dirty_flag`).
- Если сети нет или GAS не подключён — игра работает мгновенно и без ошибок; как только появляется сеть (`online` / возврат в приложение), `save-store.ts` тихо выгружает последний снапшот и очередь `pending_runs`.
- При конфликте ревизий (поиграл офлайн на телефоне и на ПК) — сохраняется версия с большим прогрессом или показывается простое окно выбора «Локальный сейв / Облачный сейв».

---

## 7. Service Worker и CI/CD

### 7.1. PWA и кэширование (`public/sw.js`)
- Все пути строго относительные (`./...`), чтобы одинаково работать на `/` и `/aegis_of_spiral/`.
- Bypass для `POST` и внешних доменов (`script.google.com`, `script.googleusercontent.com`, `telegram.org`).
- Навигация (`req.mode === 'navigate'`) всегда резолвит `./index.html` без учёта `?api=...`.
- Хешированные бандлы Vite (`./assets/*.js`, `./assets/*.css`) — **Cache-First**; `./index.html` — **Network-First** с таймаутом `2500 мс`.

### 7.2. GitHub Actions (`.github/workflows/deploy-pages.yml`)
При `push` в `main`:
1. `npm ci`
2. `npm run typecheck` (`tsc --noEmit`)
3. `npm test` (`vitest run` — боевая логика, синергии, детерминизм Daily Seed, отсутствие секретов/синхронного TG-скрипта)
4. `npm run build` (сборка `dist/` с `base: './'`)
5. Деплой `dist/` на GitHub Pages (`actions/deploy-pages@v4`).

---

## 8. План поэтапной реализации

1. **Этап 1 — Каркас и «чувство щита»:** Vite + TS + Canvas 2D изометрия + `CombatEngine` + 1 враг + кнопка «Блок» с Perfect Guard (`200 мс`), hit-stop, Web Audio «дзынь» и Haptics в Telegram. *(Главная цель: проверить на телефоне, что парировать в кайф!)*
2. **Этап 2 — Пати, синергии и 4 типа телеграфов:** Кира, Элиас, Рен (активы + пассивки), Unison-подсветка, Призма, Мина+Блок, 4 типа врагов и босс 1-го биома.
3. **Этап 3 — Рогалик-цикл и Деревня:** карта этажа, 10 Спиральных модулей, автосейв между комнатами, Деревня (выбор щита + апгрейды) и Daily Seed.
4. **Этап 4 — GAS Backend и PWA-полировка:** `gas/Code.gs`, доска рекордов друзей, `sw.js` и GitHub Actions деплой на GitHub Pages.
