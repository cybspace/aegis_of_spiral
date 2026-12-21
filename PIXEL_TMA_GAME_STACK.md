# Архитектурный стек: 2D Pixel-Art HTML5-игры для Telegram Mini App + Static PWA (0 ₽)

> **Назначение:** Обезличенный эталонный стек и инженерный стандарт для создания 2D пиксель-арт игр (Action-JRPG, Roguelike, Arcade, Tactics) с бесплатным статическим деплоем, мгновенным запуском в **Telegram Mini App (TMA)**, честной работой в **автономном PWA / офлайне** и нулевыми затратами на инфраструктуру.

---

## 1. Технологический стек (Zero-Build, 0 ₽)

| Слой | Выбор | Почему именно это |
| :--- | :--- | :--- |
| **Язык и модули** | Чистые HTML5 + CSS3 + **ES2022 Modules** (с JSDoc-аннотациями) | Не требует Node.js/npm/сборщика на ПК; локальный запуск одной командой `python -m http.server`; нулевой риск поломки зависимостей. |
| **Рендер игрового поля** | **HTML5 Canvas 2D** (`imageSmoothingEnabled = false`, DPR-aware) | Стабильные 60 FPS на мобильном WebView; идеальная чёткость пиксель-арта без тяжести 3D-движков. |
| **HUD и мета-экраны** | **HTML/CSS поверх Canvas** (единый пиксель-арт стиль, `border-radius: 0`) | Чёткая типографика, удобная адаптивность под вырезы экрана (`safe-area`), мгновенная вёрстка модалок, карт и тултипов. |
| **Графика / ассеты** | **Встроенный Sprite Compiler** (пиксельные матрицы → offscreen Canvas + PNG DataURL для DOM) и/или PNG-спрайтшиты | Нулевая задержка загрузки ассетов; единый банк пиксельных спрайтов обслуживает и Canvas-сцену, и пиктограммы кнопок в HTML HUD (без системных эмодзи). |
| **Аудио** | **Процедурный Web Audio API синтезатор** (SFX) | Не требует тяжёлых `.mp3`/`.ogg` на старте; мгновенный отклик без декодирования; легко заменяется/дополняется сэмплами позже. |
| **Хостинг** | **GitHub Pages / Cloudflare Pages** (чистая статика `web/`) | Бесплатный HTTPS (обязателен для TMA и Service Worker), одинаково работает в корне `/` и на подпути `/<repo>/`. |
| **Проверки и тесты** | **Python 3 stdlib** (`verify_project.py`) + **ES-module тесты** (`test.html` в headless Chromium/Edge) | Полный CI-гейт без установки тестовых фреймворков. |
| **Опциональный бэкенд** | Локально `localStorage`; для 2–5 друзей — **Google Sheets + GAS**; для публичного релиза — **Cloudflare Workers + D1/KV** или **Telegram CloudStorage** | Игровой процесс всегда идёт на клиенте; бэкенд нужен только для кросс-девайс сейвов и лидербордов. |

---

## 2. Слоистая архитектура (5 изолированных слоёв)

```mermaid
flowchart TB
  subgraph Client["Static Bundle (web/) — TMA & PWA"]
    UI["HUD, Карта, Модалки, Обучение (js/ui/, css/)"] <--> App["App Orchestrator (js/app.js)"]
    Render["Canvas 2D Pixel Renderer + FX (js/render/)"] <-- "Read State" --> Engine["Headless Game Engine (js/engine/)"]
    Data["Data-Driven Configs (js/data/)"] --> Engine
    App --> Engine
    Engine -- "Domain Events" --> App
    App --> Audio["Web Audio SFX (js/audio/)"]
    App --> TG["Lazy Telegram Bridge (js/platform/telegram.js)"]
    App --> Storage["Local Save / Codex Store (js/storage/)"]
    SW["Service Worker (sw.js)"]
  end

  subgraph OptionalCloud["Опциональный Cloud Sync (только между уровнями)"]
    API["Cloud API (GAS / Workers)"] --> DB[("Saves + Leaderboard")]
  end

  Storage -. "Между уровнями / в меню" .-> API
```

### Единая структура репозитория

```text
<game-project>/
├── .github/workflows/
│   └── deploy-pages.yml          # Автопроверка + деплой web/ на GitHub Pages
├── tests/
│   └── verify_project.py         # Python 3 stdlib валидатор проекта и HTTP smoke-test
└── web/
    ├── index.html                # Каркас без синхронного telegram-web-app.js!
    ├── test.html                 # Страница запуска headless unit-тестов движка
    ├── manifest.webmanifest      # PWA-манифест (относительные пути "./")
    ├── sw.js                     # Service Worker (cache-busting + офлайн)
    ├── css/
    │   └── styles.css            # 100% пиксельный UI, safe-area, адаптивность
    ├── icons/                    # icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png
    ├── tests/
    │   └── engine.test.js        # Unit-тесты игровой логики на чистых ES-модулях
    └── js/
        ├── app.js                # Оркестратор: цикл кадров, события, сцены, ввод
        ├── data/                 # Чистые таблицы баланса, уровней, сюжета, апгрейдов
        ├── engine/
        │   ├── clock.js          # Fixed timestep (1/60с), dt-clamp, hit-stop
        │   ├── rng.js            # Seeded PRNG (mulberry32) + Daily Seed
        │   └── game-engine.js    # Headless симуляция (0 ссылок на DOM/Canvas/window)
        ├── render/
        │   ├── pixel-sprites.js  # Компилятор пиксель-спрайтов + экспорт DataURL иконок
        │   ├── projection.js     # Изометрия / сетка / камера
        │   ├── scene-renderer.js # Canvas 2D рендер сцены, фонов, сущностей и телеграфов
        │   └── particles.js      # Пул пиксельных частиц, лучей, текста урона, shake
        ├── audio/
        │   └── sfx.js            # Процедурный Web Audio синтезатор + mute/suspend
        ├── ui/
        │   ├── map-renderer.js   # Анимированная Canvas-карта прогресса и развилок
        │   └── tutorial.js       # Интерактивное обучение со стоп-кадром и подсветкой
        ├── platform/
        │   └── telegram.js       # Ленивая обёртка Telegram Mini App SDK
        └── storage/
            └── save-store.js     # Автосейв забега, мета-прогрессия, кодекс/журнал
```

---

## 3. Инженерные инварианты игрового ядра

### 3.1. Headless-симуляция (`js/engine/`)
- Внутри `js/engine/` **запрещены** обращения к `window`, `document`, `Canvas`, `AudioContext`, `localStorage` и `Telegram`.
- **Фиксированный шаг (`FIXED_DT = 1000 / 60` мс)** с обрезкой дельты кадра (`maxDelta = 100 мс`) — поведение таймингов идентично на экранах `60 Гц`, `100 Гц` и `120 Гц` ProMotion.
- **Hit-stop и `timeScale`:** заморозка симуляции на `60–100 мс` при критических попаданиях/парированиях и независимый множитель скорости врагов для эффектов замедления.
- **Детерминированный PRNG (`mulberry32`):** задаётся строковым сидом (в т.ч. `Daily Seed` по UTC-дате) — одинаковый расклад забега для всех игроков и воспроизводимые автотесты.
- **EventBus:** движок испускает доменные события (`ACTION_TRIGGERED`, `PERFECT_TIMING`, `PHASE_CHANGE`, `STAGE_CLEAR`), а `app.js` разводит их в визуальные эффекты, звук, тактильную вибрацию и обучение.

### 3.2. Честность реакции в мобильном WebView
- Для боевых кнопок использовать **`pointerdown` + `e.preventDefault()`** вместо `click` (убирает задержку отпускания пальца).
- **Late Grace Buffer (`25–40 мс`):** задержка разрешения удара на 1–2 кадра компенсирует тач-латенси Android/iOS WebView без откатов HP.
- **Двойная обратная связь на тайминг:** визуальная вспышка + короткий высокочастотный звуковой тик ровно в момент открытия окна реакции + `HapticFeedback` при успехе.
- **Сенсорные хитбоксы на Canvas:** минимальный радиус касания цели — не менее `44×44 CSS px`.

### 3.3. Паттерн компактного мобильного HUD (Portrait-First)
- **Портретная ориентация (9:16)** — играется в Telegram без поворота телефона.
- **Эволюционирующий 1-слотовый навык:** вместо 6–9 мелких кнопок с текстом — 1 крупная пиксельная пиктограмма на юнита со встроенной шкалой заряда (накопление меняет базовый навык `I` на усиленный `II`, ошибки сбрасывают часть заряда).
- **Long-press (`~350 мс`) по пиктограмме** открывает карточку описания и ставит игру на тактическую паузу.
- **Дисциплина CSS Grid:** использовать `minmax(0, 1fr)` и `min-width: 0` у дочерних элементов, а также оборачивать текст внутри flex-списков в отдельный `<span>`, чтобы вёрстка не распиралась на узких экранах (`320–375 px`).

---

## 4. Пиксель-арт рендер и единый стиль (`js/render/` + `css/`)

1. **Чёткие пиксели без мыла:**
   - На Canvas: `ctx.imageSmoothingEnabled = false`, округление координат отрисовки через `Math.round()`, целочисленный/шаговый масштаб спрайтов.
   - В CSS: `image-rendering: pixelated; image-rendering: crisp-edges;`, `border-radius: 0 !important;`, жёсткие пиксельные обводки и фаски (`box-shadow: inset 2px 2px 0 ...`), сегментированные шкалы через `repeating-linear-gradient`.
2. **Выравнивание спрайтов по земле:** при компиляции пиксельных матриц автоматически обрезать пустые нижние строки для персонажей/врагов (чтобы ноги стояли вровень с тенью), но центрировать в квадрат при экспорте UI-иконок (`toDataUrl()`).
3. **Задники без растягивания:** процедурные или растровые низкоразрешённые фоны (`~160×110` логических пикселей) выводить с **cover-кропом по единому масштабу `Math.max(w/bgW, h/bgH)`** — пиксели неба, гор и облаков всегда остаются квадратными.
4. **Сортировка глубины (2.5D / Изометрия):** все сущности сцены (персонажи, объекты на поле, враги) сортируются по `gridX + gridY` (Painter's Algorithm); телеграфы и всплывающий текст рисуются поверх сущностей.

---

## 5. Аудио и жизненный цикл (Web Audio + TMA + PWA)

### 5.1. Web Audio API (`js/audio/sfx.js`)
- `AudioContext` создаётся/возобновляется (`resume()`) строго на первом пользовательском жесте (`pointerdown` / `click`).
- При скрытии вкладки (`visibilitychange`), потере фокуса (`blur`) или событии Telegram `deactivated` звук мгновенно переводится в `suspend()`, а симуляция ставится на паузу.

### 5.2. Telegram Mini App Bridge (`js/platform/telegram.js`)
- **Никакого синхронного `<script src="https://telegram.org/js/telegram-web-app.js">` в `index.html`** — SDK подгружается лениво с таймаутом `3500 мс` только при обнаружении маркеров Telegram WebView (в обычном браузере и офлайне — 0 внешних запросов).
- Обязательные вызовы при инициализации в TMA:
  - `tg.ready()`, `tg.expand()`, `tg.disableVerticalSwipes()`, `tg.lockOrientation?.()`, `tg.setHeaderColor()`, `tg.setBackgroundColor()`.
  - Суммирование `safeAreaInset + contentSafeAreaInset` → CSS-переменные `--tg-safe-top` / `--tg-safe-bottom`.
  - Подписка на `deactivated` (автопауза), биндинг `BackButton` на паузу/модалки, единый маппинг игровых событий на `HapticFeedback`.

### 5.3. Сохранения (Strict Non-Frame I/O)
- **Никогда** не писать в `localStorage` и не делать `fetch` внутри цикла `requestAnimationFrame`.
- **Автосейв забега (`exportRunState` / `importRunState`)** выполняется атомарно в безопасных точках (переход между уровнями, привал, меню). При выгрузке вкладки Telegram игрок продолжает с начала сохранённого этажа без потери прогресса.
- Мета-прогрессия (открытый лор, анлоки, настройки звука/обучения) хранится в версионированных ключах (`<app>_codex_v1`, `<app>_run_v1`).

---

## 6. Service Worker и надёжное обновление в Telegram WebView (`web/sw.js`)

> **Важная практическая деталь:** GitHub Pages отдаёт статику с `Cache-Control: max-age=600` (10 минут), а Telegram WebView агрессивно кэширует открытые мини-приложения.

Чтобы новые версии игры подхватывались без ручной очистки кэша:
1. В `sw.js`:
   - Все пути строго относительные (`./...`); `POST` и внешние домены (`telegram.org`, API) пропускаются без перехвата.
   - Для навигации (`req.mode === 'navigate'`) всегда отдавать `./index.html` (игнорируя query-параметры).
   - Для кода приложения использовать **Network-First с `fetch(url, { cache: 'reload' })` и таймаутом `4500 мс`** (обходит 10-минутный HTTP-кэш GitHub Pages, при этом не зависает в офлайне).
   - При каждом релизе поднимать `CACHE_NAME` (`v1 → v2 → ...`), в `install` вызывать `self.skipWaiting()`, в `activate` удалять старые кэши + `self.clients.claim()`.
2. В `app.js`:
   - Регистрировать SW с `{ updateViaCache: 'none' }` и вызывать `reg.update()`.
   - Подписаться на `navigator.serviceWorker.addEventListener('controllerchange', ...)` с защитным флагом `reloading` → при активации нового SW клиент автоматически перезагружается в свежую версию.
   - Выводить компактный номер версии (`v0.X`) на стартовом экране для мгновенной визуальной проверки свежести билда.

---

## 7. Автопроверки и CI/CD без Node.js

### 7.1. Скрипт целостности (`tests/verify_project.py`, Python 3 stdlib)
Запускается локально и в GitHub Actions перед деплоем:
1. Валидация `manifest.webmanifest` (относительные `start_url`/`scope`, наличие и ненулевой размер всех иконок).
2. Проверка `PRECACHE_ASSETS` в `sw.js`: каждый путь существует, и **каждый** `.js`/`.css` файл приложения включён в precache.
3. Линт HTML и безопасности: отсутствие синхронного `telegram-web-app.js`, отсутствие захардкоженных токенов/URL, совпадение всех статических `getElementById` с `id="..."` в `index.html`.
4. Проверка графа ESM-импортов (`from './...'` резолвится в реальные файлы).
5. Локальный HTTP smoke-test на `ThreadingTCPServer` (`127.0.0.1:0` без системного прокси): HTTP `200` и непустое тело для каждого ассета.

### 7.2. Headless-тесты движка и визуальная проверка
- Все правила игры проверяются в `web/tests/engine.test.js` через `web/test.html` (выставляет `document.title = 'TESTS_PASSED'`).
- В локальной разработке прогоняется через headless Edge/Chrome (`--headless --disable-gpu --dump-dom`) поверх временного локального HTTP-сервера Python; при правках верстки/рендера снимаются мобильные скриншоты (`--force-device-scale-factor=1 --window-size=390,780`).

### 7.3. GitHub Actions (`.github/workflows/deploy-pages.yml`)
Пайплайн на `push` в `main`:
`actions/checkout` → `actions/setup-python` → `python tests/verify_project.py` → `configure-pages` → `upload-pages-artifact (path: web)` → `deploy-pages`.

---

## 8. Масштабирование (если проект перерастёт pet-формат)

| Потребность | Как расширяется стек без переписывания ядра |
| :--- | :--- |
| **Сейвы и лидерборд на 2–5 друзей (0 ₽)** | Подключить `gas/Code.gs` + Google Sheets (`POST text/plain;charset=utf-8`, HMAC-проверка `tgInitData`, индивидуальный `rev` на игрока, 2 листа: `players` + `runs`). |
| **Публичный запуск в Telegram (100+ игроков)** | Заменить GAS на **Cloudflare Workers + D1/KV** (или **Telegram CloudStorage** для одиночной игры без лидербордов) — клиентский `save-store.js` меняется только в адаптере транспорта. |
| **Внешние спрайтшиты и музыка** | Добавить `web/assets/` с `Cache-First` в `sw.js` и подгружать PNG-атласы в `pixel-sprites.js` через тот же интерфейс `draw(ctx, key, x, y, scale)`. |
| **Рост кодовой базы > 15k строк** | Перейти на `Vite + TypeScript` (перенеся `js/engine/` и `js/data/` почти 1-в-1) с сохранением `base: './'` и того же статического деплоя `dist/`. |
