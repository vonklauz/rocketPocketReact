# OPENCODE.md — справка по проекту для ИИ-агентов

## Что это за проект

**RocketPocket** (`rocket-pocket_react`, версия 0.1.0; UI-версия в футере — «Версия 0.9.3 (Beta)») —
SPA для финансового планирования строительных проектов (девелопмент). Пользователь создаёт
«объект строительства» (смета, площадь, типы недвижимости), формирует варианты финансирования
(собственные средства, эскроу-кредит, банковский кредит), строит графики затрат и продаж,
анализирует стоимость привлечённых ресурсов, консолидированный график и дефицит/профицит.
Интерфейс полностью на русском, визуальный паритет с версией 0.9.3 обязателен.

См. `README.md` — предметная область и порядок пользования (п.1–10). Бизнес-текст README
не менять без согласования.

## Технологический стек (после модернизации, 2024→)

- **Сборка**: Vite 7 (`vite.config.ts`, алиасы слоёв), TypeScript 5 strict (`strict`,
  `noUncheckedIndexedAccess`), `tsc -b` для typecheck.
- **React 19** (функциональные компоненты), react-router **7** (BrowserRouter, layout-маршрут),
  Redux Toolkit **2** + react-redux 9 (чистые редьюсеры, persist-middleware).
- **Tailwind 4** (`@tailwindcss/vite`, токены палитры в `@theme` в `src/app/styles/index.css`)
  + CSS Modules для локальных стилей layout'ов; глобальные токены legacy (`app_input`,
  `app_button`, `app_table`, …) — в `src/app/styles/common.css` и page-scoped css
  (`src/pages/*/ui/*.css`) ради визуального паритета.
- **chart.js 4** + react-chartjs-2 5 — обёртки `src/shared/ui/chart` (регистрация компонентов
  в `registry.ts`; маппинг v2→v4: `steppedLine→stepped`, `lineTension→tension`,
  `yAxes.beginAtZero → scales.y.beginAtZero`) внутри `src`.
- **TanStack Form 1 + zod 4** (Standard Schema) — формы паспорта объекта и варианта финансирования.
- Vitest 3 + @testing-library (jsdom; `src/test/setup.ts`: jest-dom, cleanup, мок react-chartjs-2).

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер Vite |
| `npm run build` | `tsc -b` + сборка в `dist/` (её раздаёт Firebase Hosting) |
| `npm run preview` | прегляд production-сборки |
| `npm test` | все тесты (vitest run) |
| `npm run test:watch` | vitest watch |
| `npm run lint` | eslint (flat config, `eslint.config.js`) |
| `npm run typecheck` | `tsc -b` |

Grep-запреты: `legacy/` удалён из дерева; снапшот старого кода (CRA3/React16/JS) доступен
в ветке `legacy` — там же лежит эталон для сверки расчётов. Не восстанавливать legacy-файлы
в рабочее дерево.

### Окружение

- Node 24, Windows. Проблем `md4/openssl` больше нет (нет webpack 4).
- `dist/` и `coverage/` в .gitignore; `build/` — артефакт старого CRA (не трогать, не коммитить).

## Ветвление

- `master` — стабильная ветка (источник деплоя Firebase Hosting).
- `legacy` — замороженный снапшот CRA3/React16 (эталон сверки расчётов, точка отката).
- `develop` — активная разработка (модернизация завершается в ветке develop).

## Архитектура — Feature-Sliced Design

Направление импортов строгое: `app → pages → widgets → features → entities → shared`.
Импорт «наверх» запрещён (контроль — правила `no-restricted-imports` в `eslint.config.js`
per-layer). Селоу-импорты между слайсами одного слоя — через публичные API (`index.ts`),
без глубоких проникновений.

```
src/
  main.tsx                     # StrictMode + AppProviders
  app/
    App.tsx                    # Layout: Header + <Outlet/> + Footer
    providers/
      AppProviders.tsx         # Provider(store) + Router
      router/router.tsx        # BrowserRouter + Routes (маршруты из @shared/config/routes)
      store/store.ts           # configureAppStore; store = configureAppStore(loadPreloadedState())
      store/rootReducer.ts     # buildingObjects + financingVariants + workspace
      store/preloadedState.ts  # v2-загрузка | legacy-миграция (write-v2-once)
      store/middleware/persistState.ts   # debounced запись v2-снапшота (side-effect ONLY here)
    styles/                    # index.css (@theme), normalize.css, common.css (глобальные токены legacy)
  pages/                       # /, /financial_plan, /charts_consolidation, /under_construction, *
    objects/                   # паспорт объекта (композиция виджетов, page-скоуп css)
    fin-plan/                  # финансовый план (композиция виджетов, page-скоуп css)
  widgets/                     # layout, object-selector, object-passport-form, object-markup-form,
                               # financing-variant-selector, financing-sources-form, sources-doughnut,
                               # building-periods-widget, sales-periods-widget, cost-of-resources-table,
                               # cost-price-correction-table, consolidated-chart, deficit-table
  features/
    object-passport/           # state-машина паспорта (TanStack+zod) + ui/forms
    financing-variant/         # создание/выбор/сохранение варианта (TanStack+zod)
    building-periods/          # построение периода строительства
    spending-entries/          # внесение/вычитание средств (UI + dispatch merged-цепочки)
    sales-planning/            # продажи: ручной/авто, % эскроу, динамические шаги
    resource-rates/            # ставки источников, наценки таблицы коррекции
  entities/
    building-object/           # модель v2, slice, selectors, lib/object-calcs, api/legacy-migration
    financing-variant/         # модель v2, slice, selectors, lib: periods, spending, spending-chains,
                               # attractive-resources, escrow, sales, consolidation, chains, deficit
    workspace/                 # chosenObjectId / chosenVariantId (фича 0.9.1)
  shared/
    ui/                        # button, input, select, input-wrapper, period-input, amount-input,
                               # chart-panel, chart (LinePanel/DoughnutPanel), table (AppTable)
    lib/                       # numbers, months, result, id
    api/localStorage/          # safeRead/write (try/catch)
    config/                    # routes, storage-keys, sources, chart-config
```

### Роуты (паритет legacy)

`/` — объекты; `/financial_plan` — финансовый план; `/charts_consolidation` — заглушка
«Consolidation Page» (вне скоупа); `/under_construction` — «Раздел в разработке...»; `*` — 404.

## Состояние и данные

- Slices: `buildingObjects` и `financingVariants` (`{entities: Record<id, T>, ids: string[]}`),
  `workspace` (`chosenObjectId`/`chosenVariantId`). Редьюсеры ЧИСТЫЕ.
- **Персистентность — только localStorage через middleware** `persistState`:
  v2-ключи `rp.savedState.v2` (`{schemaVersion: 2, objects, variants}`) и `rp.chosen.v2`;
  debounce 300 мс; NaN/∞ нормализуются в 0 перед записью.
- **Ключи legacy**: `savedState` (объекты с вложенными variantsOfFinancing) — читается ТОЛЬКО
  при миграции и никогда не перезаписывается (безопасный откат пользователя на старую версию);
  `chosenData` — мёртвый ключ (не мигрируется).
- Числа v2 — `number` (0 == «не заполнено»); строки формы санитизируются
  `parseNumericInput` ([^0-9.]) / `sanitizeNumberField` (правило паспорта «<1 → пусто»).

## Модель (v2) и совместимость

- `BuildingObject`: id, name, description, estimate, totalArea, estateTypes (5 типов,
  area/markup/price). m2CostPrice и бюджет выручки — производные (не хранятся).
- `FinancingVariant`: objectId, name, buildingPeriods/periodsOfSalesArr («Январь 24» —
  двухзначный год, паритет), sources (default/current), deficit (legacy deficiteOfFinancing),
  estimate, buildingArea, estateTypes (снапшот объекта; price — производная), revenue
  (default/withCostOfAttractiveResources/current/autoSalesStep/cumulative), availableEscrow
  (percentOfSales/cumulative), cumulativeSpendings (кумулятивы источников), costsArr,
  costOfAttractiveResources/final…, rates ({escrow|bank|invA|invB}), шаги.
- Миграция `entities/building-object/api/legacy-migration.ts`: passthrough, строки→числа,
  выкидывание UI-флагов, расплющивание вариантов, пересчёт/сверка производных (console.warn
  при расхождении). Fixture-тест обязателен (`legacy-migration.test.ts`).

## Известные грабли и квирки (перенесены 1:1, менять только в связке с пользователем)

1. **Кумулятивы**: `revenue.cumulative`, `availableEscrow.cumulative`,
   `cumulativeSpendings.*` — накопленные значения НА КОНЕЦ месяца; дельты = `arr[i]-arr[i-1]`.
2. **Двухзначный год** («Год: 20» + input maxLength 2) и периоды «Январь 24» — данные
   старых пользователей; нормализация на 4 цифры возможна отдельной фичей.
3. **buildPeriodsForChart**: endMonth в ОДНОМ году игнорируется (всегдо строится до «Декабря»),
   а проверка ошибки сравнивает месяцы АЛФАВИТНО («Январь»>«Февраль» → «Введите корректные
   данные.») — поведение legacy зафиксировано тестами, не «чинить» молча.
4. **connectCostsAndRevenue**: ветки выравнивания осей дают sparse-массивы/свойство '-1'
   при непересекающихся окнах — воспроизведено 1:1 (тесты consolidation).
5. **NaN-течения**: `Number('.')` → NaN в дефиците источников (golden №11); таблицы показывают
   «NaN»/«Infinity» как legacy. При персисте NaN → 0.
6. **Строки-числа на границе UI**: инпуты показывают формат тысячи-разделители и отдают raw
   строку в onChange (санитизация на входе хэндлеров).
7. **Не персистятся при правке существующего варианта** (паритет legacy-бага): имя варианта
   и источников `default` (только через «Сохранить объект» при создании) — перенесено как есть;
   см. список багов в отчёте миграции.
8. **Пустой источник в «+ / −» графика**: legacy падал ([...undefined]); в v2 — no-op.
9. persist-middleware — единственное место side-effects localStorage; shared/api/localStorage —
   safe-обёртки (приватный режим/квота → null/false + console.warn).
10. Тесты: `npm test` (vitest). jsdom не даёт canvas-контекст — react-chartjs-2 замокан
    в `src/test/setup.ts`; не снимать мок, не ставя пакет `canvas` по согласованному решению.

## Соглашения по правкам

- Минимальные целенаправленные правки; не переформатировать чужие файлы целиком.
- Обновления зависимостей без явной задачи запрещены (кроме зафиксированного одобренного
  плана модернизации в docs/done/features/fsd-migration/fsd-migration-plan.md — его и исполняем).
- Согласования отдельно требуют: смена хостинга (рассматривается переход с Firebase Hosting
  на обычный VPS — решение не принято: до него не наращивать Firebase-инфраструктуру сверх
  поддержки текущего деплоя), смена модели данных с потерей совместимости.
- Не коммитить и не деплоить (`firebase deploy`) без явного запроса пользователя.
- При изменении структуры variantData/объекта учитывать совместимость данных localStorage
  пользователей: v2-данные читаются строгими схемами, legacy — только миграцией.
- Все тексты UI — на русском, дословно из legacy (не перефразировать).

### Документы работ (`docs/`)

- `docs/in_progress/` — работа **в процессе**: планы, ожидающие реализации, реализации
  на ревью, итерации правок (план правок ревью — рядом с планом работы). Новые планы
  архитектор создаёт сюда.
- `docs/done/<тип>/<имя-работы>/` — работа **завершена и принята** (ревью pass /
  подтверждение пользователя / задача закрыта), по одной папке на каждую работу:
  * `docs/done/features/<имя-работы>/` — фичи, миграции, крупные улучшения;
  * `docs/done/fixes/<имя-работы>/` — багфиксы;
  внутри папки работы — **все её документы вместе**: план, план правок ревью, принятые
  отчёты. Пример: `docs/done/fixes/objects-form-blocked-inputs/`.
- Спорный статус или тип работы — не выдумывать: спросить пользователя в ответе.
- Корень `docs/`, `docs/done/`, `docs/done/features/`, `docs/done/fixes/` держать без
  «свободных» файлов — признаки того, что сортировка не выполнена.

## Порядок изучения для нового агента

1. `README.md` — предметная область и порядок пользования.
2. `docs/done/features/fsd-migration/fsd-migration-plan.md` — план модернизации и формулы golden-тестов (раздел 6.4).
3. `src/main.tsx` → `src/app/providers/*` → `src/entities/*/model/*` → `src/entities/*/lib/*`.
4. Страницы: `src/pages/objects` → `src/pages/fin-plan` (+ соответствующие features/widgets).
5. Персистентность/миграция: `store/preloadedState.ts`, `store/middleware/persistState.ts`,
   `entities/building-object/api/legacy-migration.ts`.
