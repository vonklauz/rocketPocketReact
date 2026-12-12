# План работ: greenfield FSD-порт RocketPocket на новый стек

> **Для субагента-кодера.** План самодостаточен: перед стартом обязателен к прочтению набор
> документов, перечисленный в разделе 2.2. Каждый этап = отдельный коммит в ветке `develop`
> с зелёными проверками `npm run build`, `npm run test`, `npm run lint`.
> Ответы на вопросы из раздела 11 считаются «рекомендуемыми значениями по умолчанию»,
> если пользователь не уточнил иное; помеченные пункты не блокируют работу — реализация по рекомендации.

---

## 1. Цель

Переписать SPA RocketPocket (финансовое планирование девелоперских проектов, UI полностью на русском)
с устаревшего стека CRA3/React16/JS на современный стек **React 19 + Vite 7 + TypeScript (strict) +
Tailwind 4 + CSS Modules + chart.js 4 + react-chartjs-2 5 + react-router 7 + Redux Toolkit 2 +
TanStack Form 1 (валидация zod)**, перестроив проект по архитектуре **Feature-Sliced Design**
(слои `app → pages → widgets → features → entities → shared`).

Стратегия — **greenfield-порт**: новая структура скелета поверх чистых слоёв, а бизнес-логика
переносится из старого кода по частям, блок за блоком, с юнит-тестами на чистых функциях расчётов
и сверкой расчётов со старым аппом. Старый код временно хранится в `legacy/src/` как эталон для
сверки и удаляется в финальном cleanup-этапе (снапшот также остаётся в ветке `legacy`).

Функциональный паритет с версией 0.9.3 обязателен: те же страницы, те же поля, те же тексты,
те же расчёты (до копеек/округлений), тот же интерфейс визуально (без редизайна).

---

## 2. Контекст

### 2.1 Текущее состояние репозитория

- Ветка `develop` = `legacy` = `master` = коммит `7955576` — старый код (CRA3/React 16.9/JS).
  В рабочем дереве сейчас лежит именно старый код; его мы на этапе 1 переносим в `legacy/src/`.
- Деплой: Firebase Hosting раздаёт папку `build/` (`firebase.json`, `"public": "build"`, проект
  `rocketpocket-d57a8` в `.firebaserc`, алиас `RP`). С Vite сборка переехает в `dist/` —
  `firebase.json` обновляем в этапе 1.
- `firebase` 10 в package.json — только вызов `initializeApp` из `src/index.js` (БД не используется,
  хостинг задаётся отдельно CLI). SDK в рантайме не нужен (открытый вопрос №2).
- Node в среде 24; хак `NODE_OPTIONS=--openssl-legacy-provider` больше **не нужен** (Vite, не webpack 4).
- Windows-среда; возможна ошибка git «dubious ownership» → `git config --global --add safe.directory F:/Projects/rocketPocketReact` по необходимости (уведомить пользователя).

### 2.2 Обязательные к прочтению документы и первоисточники

| Источник | Что оттуда брать |
|---|---|
| `README.md` | Бизнес-процесс и чек-лист ручного приёмочного тестирования (пункты 1–10 раздела «Порядок пользования») |
| `OPENCODE.md` | Описание проекта, модели данных, известных граблей |
| `legacy/src/components/objectsPage/index.jsx` | Конструктор состояния объекта (паспорт), логика создания/выбора/удаления, калькуляции `countM2CostPrice`, `countEstateTypePrice`, `countRevenueOfObject`, `checkEstateAreas` |
| `legacy/src/components/finPlanPage/index.jsx` | Конструктор `variantData` (полная модель варианта), все обработчики и цепочки пересчётов (`getDefaultValue`, `addCash`, `updateCostOfAttRes`, `countTotalSalePrice`, `autoSales`, `countEscrow`), конфиги графиков |
| `legacy/src/components/finPlanPage/containers/*.js` | 8 чистых функций расчётов — ядро порта (формулы в разделе 6.4) |
| `legacy/src/components/finPlanPage/ConsolidateChartComponent.jsx` | `connectCostsAndRevenue` — чистая функция выравнивания графиков затрат/продаж; из компонента извлечь в lib |
| `legacy/src/components/*` (Header, Footer, Error, UnderConstructionPage, commonComponents, wrappers, таблицы) | Тексты UI, разметка, CSS-классы для порта стилей |
| `legacy/src/css/*.css` | Палитра, классы для переноса в CSS Modules |
| `legacy/src/reducers/loadedObjects.js`, `legacy/src/App.js` | Схема localStorage: ключ `savedState`, формат `{ [objectId]: object }` |

### 2.3 Ключевые квирки старого кода (обязательны к учёту)

1. **Числа — строки.** Все числовые поля (`estimate.value`, `area`, `markup`, `price`, `default`,
   `current`, `changesArr`, `rate`, `sumOfCost`...) хранятся как строки (или `""`). Парсинг унарным
   `+` у мест использования. Санитизация ввода: `value.replace(/[^0-9.]/g, "")`, далее
   `isNaN(+v) || +v < 1 → ""` (в passport-странице) — поведение сохраняем.
2. **Кумулятивные массивы.** `changesArr` источника financing — **накопленное значение на конец
   месяца** (не дельта): `addCashToChart` добавляет `±sum` ко всем месяцам `i >= indexOf(date)`.
   Дельта считается в UI как `arr[i] - arr[i-1]`.
3. **Двухзначный год.** `SetDateComponent`: подпись «Год: 20» + input `maxLength=2`; год хранится
   как «24», периоды в массивах — строки вида «Январь 24». Сохраняем как есть (открытый вопрос №3).
4. **Округления.** `.toFixed(0)` для цен/затрат → **строки**; `.toFixed(2)` для ставок/рентабельности.
   Форматирование отображения больших чисел: `String(x).replace(/(\d)(?=(\d{3})+(\D|$))/g, '$1 ')`
   (пробел-разделитель тысяч) — вынести в `shared/lib`.
5. **`alert()` внутри чистых функций** (`buildPeriodsForChart`, `addCashToChart`) — при порте
   заменяются на типизированный результат ошибки (`Result`), сообщение показывает UI-слой
   (`window.alert` для паритета или inline-текст; допускается `window.alert` для точного паритета).
6. **Квирк-коэрциция**: в `countTotalSalePrice` — `revenue.current = totalSalesPrice - revenue.changesArr.slice(-1)`;
   `slice(-1)` возвращает массив, который через `[v] → v` приводится к числу. При порте заменить на
   явное `Number(revenue.changesArr.at(-1) ?? 0)` — семантика та же, типы честные.
7. **`countDynamicEscrowRate`** импортирует `connectCostsAndRevenue` из **компонента** — при порте
   функция переезжает в `entities/financing-variant/lib`, зависимость чистая.
8. **Мёртвый код** (не портировать, удалить): `src/reducers/savedChosenData.js` (синт-ошибка, ключ
   `chosenData` фактически не используется), `src/components/objectsPage/ObjectCreationForm.jsx`
   (не импортируется, содержит `this` в функции), `src/containers/common/getStringInputValue.js`
   (не импортируется, привязан к `this`), `src/index.html` (мусор, CRA использует `public/index.html`),
   `src/serviceWorker.js` (не воспроизводим в Vite).
9. **Флаги UI-состояния** (`isCreating`, `isShownSecondPart`, `isAreaError`, `isFilled`,
   `isChosenObject` попеременно boolean|id, видимость блоков `doughnutChart`/`expensesChart`/...,
   поля форм `chosenSource`, `sumOfCost`, `dateOfCost`, `sumOfSales`, `dateOfSales`) замешаны
   в сохраняемый объект. В модели v2 — вынесены из персистентных данных (см. раздел 6).
10. **ID сущностей**: `"objectOfBuilding" + Math.random()` и `"variantOfFinancing" + Math.random()`.
    Старые ID при миграции сохраняем как есть; новые генерируем `crypto.randomUUID()`.

### 2.4 Конвенции нового проекта (целевые)

- TypeScript strict (`strict: true`, `noUncheckedIndexedAccess`), `any` запрещён
  (только на границе миграции старых данных — `unknown` + type guards/zod).
- Алиасы: `@/* → src/*`, а также `@app`, `@pages`, `@widgets`, `@features`, `@entities`, `@shared`
  (tsconfig paths + vite resolve.alias).
- Слои FSD и направление импортов: `app → pages → widgets → features → entities → shared`;
  импорт «наверх» и между модулями одного слоя (`shared/shared` cross-import) запрещён
  (пока можно без plugin, контролируем линтер-правилом `import/no-restricted-paths` вручную).
- Именование файлов: `kebab-case.ts(x)`; для slice'ов — `model/slice.ts`, `model/selectors.ts`;
  формы — `ui/<Form>Form.tsx`, схемы — `model/schema.ts`.
- Стили: Tailwind 4 утилиты для сеток/отступов + CSS Modules (`*.module.css`) с перенесёнными
  из legacy классами для сложного локального оформления; палитра и токены в `@theme` Tailwind.
- Тексты UI — русский, копировать дословно из legacy (не перефразировать).

---

## 3. Целевой стек и план замены зависимостей

### 3.1 Удаляемые зависимости

| Старое | Причина |
|---|---|
| `react-scripts` 3.1.2 | Сборка переехала на Vite; md4-проблема webpack4 исчезает |
| `react` 16.9, `react-dom` | Апгрейд на 19 |
| `redux` 4 + `react-redux` 7 + `redux-devtools` | Заменяются @reduxjs/toolkit 2 (+ react-redux 9; DevTools встроен в RTK) |
| `react-router-dom` 5 | Апгрейд на 7 |
| `chart.js` 2 + `react-chartjs-2` 2.8 | Апгрейд 4/5 (breaking-changes описаны в 7.5/этап 3) |
| `immutability-helper` | В RTK не нужен (Immer внутри), в компонентах — обычный state |
| `prop-types` | Заменён TypeScript |
| `firebase` 10 | SDK в рантайме не используется (только hosting через CLI). См. открытый вопрос №2 |

### 3.2 Устанавливаемые зависимости (пиновать указанные мажоры; миноры — актуальные на дату установки)

**runtime:** `react@^19`, `react-dom@^19`, `react-router-dom@^7`, `@reduxjs/toolkit@^2`, `react-redux@^9`,
`@tanstack/react-form@^1`, `zod@^4`, `chart.js@^4` (≥4.4), `react-chartjs-2@^5`.

**dev:** `typescript@^5` (strict), `vite@^7`, `@vitejs/plugin-react@^5`,
`tailwindcss@^4`, `@tailwindcss/vite@^4`, `vitest@^3`, `jsdom`, `@testing-library/react@^16`,
`@testing-library/jest-dom@^6`, `@types/react@^19`, `@types/react-dom@^19`,
`eslint@^9` (flat config) + `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh`,
`globals`. 

Обоснование ключевых версий:
- **TanStack Form v1** работает через Standard Schema, поэтому валидатор — zod **v4** напрямую
  (передаём zod-схему в `validators`; при несовпадении API текущей минорной версии —
  использовать официальный адаптер `@tanstack/zod-form-adapter`, см. 7.4).
- **Vite 7** — Node 24 поддерживается нативно, ecmascript-цель modern; `browserlist` CRA не нужен.
- **RTK 2** — `configureStore` (DevTools по умолчанию в dev), `createSlice`, middleware для персистентности.
- **react-router 7** в «library mode» (`BrowserRouter` + `Routes`) — минимальное отличие от v5,
  Firebase Hosting rewrite `** → /index.html` остаётся совместимым.

### 3.3 Скрипты package.json

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint .",
    "typecheck": "tsc -b --noEmit"
  }
}
```

---

## 4. Целевая структура FSD

```
rocketPocketReact/
├── index.html                      # корневой шаблон Vite (lang="ru", favicon, manifest)
├── vite.config.ts
├── vitest.config.ts               # (или environment в vite.config через test-поле)
├── eslint.config.js               # flat config
├── tsconfig.json / tsconfig.node.json / tsconfig.app.json
├── firebase.json                  # "public": "dist"
├── .firebaserc                    # без изменений
├── public/                        # robots.txt, manifest.json, favicon.ico, logo192/512, img/Logo.svg
├── legacy/src/                    # старый код (эталон для сверки; удалить на cleanup-этапе)
├── docs/
└── src/
    ├── main.tsx                   # точка входа: StrictMode, AppProviders, App
    ├── app/
    │   ├── App.tsx                # Layout: Header + <Outlet/> + Footer
    │   ├── providers/
    │   │   ├── store/store.ts     # configureStore, preloadedState из storage+migration
    │   │   ├── store/rootReducer.ts
    │   │   ├── store/middleware/persistState.ts   # persistMiddleware (localStorage side-effects)
    │   │   ├── router/router.tsx  # BrowserRouter + Routes (пути из @shared/config)
    │   ├── styles/
    │   │   ├── index.css          # @import "tailwindcss"; @theme { палитра из legacy css }
    │   │   └── normalize.css      # порт legacy/normalize.css
    │   └── config/                # (если нужно) dev-флаги
    ├── pages/
    │   ├── objects/               # /  — паспорт объекта
    │   │   ├── index.tsx
    │   │   └── ui/*.module.css
    │   ├── fin-plan/              # /financial_plan — финансовый план
    │   │   ├── index.tsx
    │   │   └── ui/*.module.css
    │   ├── consolidation/         # /charts_consolidation — заглушка (текст «Consolidation Page»)
    │   ├── under-construction/    # /under_construction — заглушка
    │   └── not-found/             # * — «Ошибка. Кажется, такой страницы не существует...»
    ├── widgets/
    │   ├── layout/                # Header (меню/логотип), Footer (© 2023 IT-Finance Instrument, Версия 0.9.3 (Beta))
    │   ├── object-selector/       # select объектов + «+ Новый объект» + «Удалить вариант»
    │   ├── object-passport-form/  # форма шага 1: name/estimate/totalArea/areas/описание
    │   ├── object-markup-form/    # форма шага 2: наценки/цены/себестоимость м²/бюджет выручки
    │   ├── financing-variant-selector/   # select объекта+варианта, «+ Вариант финансирования», «Удалить вариант финансирования»
    │   ├── financing-sources-form/       # имя варианта + 5 источников + дефицит + общую сумму
    │   ├── sources-doughnut/             # Doughnut-диаграмма структуры источников
    │   ├── building-periods-widget/      # SetPeriods (месяц+год) → построить график затрат, LineChart + панель остатков + AddCash
    │   ├── sales-periods-widget/         # период продаж, LineChart выручки/эскроу + авто/ручные продажи
    │   ├── cost-of-resources-table/      # «Определение стоимости привлечения ресурсов» + ставки
    │   ├── cost-price-correction-table/  # «Коррекция себестоимости и цены реализации» + наценки/цены/эффект
    │   ├── consolidated-chart/           # «Доходы/расходы в заданном режиме продаж» + шаги (salesIncreaseStep/interestRateReductionStep)
    │   └── deficit-table/                # «Профицит / дефицит эскроу-ресурса...»
    ├── features/
    │   ├── object-passport/       # создание/редактирование/выбор/удаление объекта (forms + thunks)
    │   │   ├── ui/ObjectPassportForm.tsx
    │   │   ├── model/schema.ts    # zod-схема формы
    │   │   └── model/*            # обработчики → dispatch в entities
    │   ├── financing-variant/     # создание/выбор/сохранение/удаление варианта (forms + thunks)
    │   ├── building-periods/      # задание периода строительства (form)
    │   ├── spending-entries/      # внесение/вычитание средств по графику (+/−)
    │   ├── sales-planning/        # авто-режим (шаг), ручной режим, % эскроу
    │   ├── resource-rates/        # ставки источников, шаги динамики эскроу
    │   └── persistence/           # (тонкая) экспорт/импорт/миграция при необходимости — см. 6.3
    ├── entities/
    │   ├── building-object/
    │   │   ├── model/types.ts     # BuildingObject v2
    │   │   ├── model/schema.ts    # zod-схема v2 + legacy-схема (tolerant)
    │   │   ├── model/slice.ts     # buildingObjectsSlice (без side-effects!)
    │   │   ├── model/selectors.ts
    │   │   ├── lib/object-calcs.ts        # checkEstateAreas, countM2CostPrice, countEstateTypePrice, countRevenueOfObject
    │   │   └── api/legacy-migration.ts    # migrateLegacySavedState → v2 (pure, покрыт тестами)
    │   ├── financing-variant/
    │   │   ├── model/types.ts     # FinancingVariant v2, SourceKey, MonthPeriods
    │   │   ├── model/schema.ts    # zod-схемы v2
    │   │   ├── model/slice.ts     # financingVariantsSlice (id, objectId, ...поля)
    │   │   ├── model/selectors.ts
    │   │   └── lib/
    │   │       ├── periods.ts               # buildPeriodsForChart (месяцы/годы)
    │   │       ├── spending.ts              # addCashToChart, countCurrentSpending
    │   │       ├── attractive-resources.ts  # countCostOfAttractiveResources, countDynamicEscrowRate
    │   │       ├── escrow.ts                # countAvailableEscrow
    │   │       ├── sales.ts                 # countEstateTypeSalePrice (совместно с variants), setSalesAutoMode
    │   │       └── consolidation.ts         # connectCostsAndRevenue
    │   └── workspace/
    │       └── model/slice.ts     # chosenObjectId, chosenVariantId (персист «выбранного», фича 0.9.1)
    └── shared/
        ├── ui/
        │   ├── button/            # Button (класс app_button)
        │   ├── input/             # Input (апп_input, разделитель тысяч), TextArea
        │   ├── select/            # Select (месяцы, источники)
        │   ├── input-wrapper/     # InputWrapper (label+input+подписи)
        │   ├── period-input/      # SetDateComponent → выбор месяца + «Год: 20» + 2-символьный год
        │   ├── amount-input/      # AddCashComponent → select источника + сумма
        │   ├── chart-panel/       # ChartComponent: Line-график + боковая панель (children)
        │   ├── chart/             # обёртки react-chartjs-2: <LinePanel>, <DoughnutPanel>, регистрация chart.js-компонентов
        │   └── table/             # базовые таблицы (app_table стили)
        ├── lib/
        │   ├── numbers/           # parseNumericInput, formatThousands, takeLastNumber, roundFixed0/2, toNumberOrEmpty
        │   ├── months/            # RU_MONTHS, индексация месяцев, парс «Месяц Год»
        │   ├── result/            # type Result<T, E> для замен alert()
        │   └── id/                # createId() = crypto.randomUUID()
        ├── api/
        │   └── localStorage/      # safeRead/safeWrite (JSON, try/catch), ключи STORAGE_KEYS
        └── config/
            ├── routes.ts          # ROUTES = { objects: '/', finPlan: '/financial_plan', ... }
            └── storage-keys.ts    # V2/legacy-ключи
```

Легенда направлений импортов (контроль FSD):
- `entities/financing-variant/lib` импортирует только `shared/lib` (+типы своего слоя) — расчёты
  лежат именно в entities, потому что (а) оперируют агрегатом «вариант финансирования» (домен),
  (б) используются слоями features/widgets/pages, а FSD запрещает entities импортировать всё,
  что выше; `shared/lib` — только кросс-доменные утилиты (числа, месяцы), без знания о вариантах.
- `widgets`/`features` импортируют `entities/model/*` и `entities/lib/*`; `pages` собирают widgets/features.
- Персистентность: side-effects только в `app/providers/store/middleware` и `shared/api/localStorage`;
  редьюсеры чистые (исправление старого анти-паттерна «запись в localStorage в редьюсере»).

---

## 5. Карта переноса (старое → новое)

### 5.1 Инфраструктура и каркас

| Старый файл | Новый адрес | Комментарий |
|---|---|---|
| `src/index.js` | `src/main.tsx` + `src/app/providers/*` | Провайдеры стора/роутера; `initializeApp(firebase)` — удалить (вопрос №2); serviceWorker — не переносить |
| `src/App.js` (Header/main/children/Footer, загрузка localStorage) | `src/app/App.tsx` (Layout + `<Outlet/>`) | Загрузку состояния делает провайдер стора при инициализации |
| `src/App.test.js` | заменить юнит-тестами lib + smoke-тесты страниц (vitest) | CRA/jest → vitest |
| `src/store.js` | `app/providers/store/store.ts` | RTK `configureStore` |
| `src/actions/actionCreator.js`, `src/constants.js` | Экшены/константы внутри `entities/*/model/slice.ts`; пути — `shared/config/routes.ts` | RTK-слайсы генерируют actions |
| `src/reducers/index.js`, `src/reducers/loadedObjects.js` | `entities/building-object/model/slice.ts` + `app/.../middleware/persistState.ts` | Side-effect localStorage → middleware |
| `src/reducers/savedChosenData.js` | НЕ переносить | Мёртвый код; выбор объекта/варианта — `entities/workspace` |
| `src/index.css`, `src/App.css`, `src/css/*` | `app/styles/*` + соседние `*.module.css` виджетов | Порт классов из `css/common.css`, `header.css`, `footer.css`, `passport.css`, `plan.css` |
| `public/index.html`, `src/index.html` | корневой `index.html` | Старые удалить |
| `src/img/Logo.svg`, `public/img/Logo.svg` | `public/img/Logo.svg` | Header ссылается `/img/Logo.svg` |
| `src/serviceWorker.js` | удалён | — |

### 5.2 Компоненты

| Старый файл | Новый адрес | Комментарий |
|---|---|---|
| `components/commonComponents/Button.jsx` | `shared/ui/button` | Классы `app_button ...` сохранить |
| `components/commonComponents/Input.jsx`, `InputWrapper.jsx` | `shared/ui/input`, `shared/ui/input-wrapper` | Форматирование тысяч в input — как в legacy; `restChildren`-логика обобщить |
| `components/Header.jsx` | `widgets/layout/ui/Header.tsx` | `NavLink activeClassName` → `className={({isActive}) => ...}` |
| `components/Footer.jsx` | `widgets/layout/ui/Footer.tsx` | Тексты дословно |
| `components/Error.jsx` | `pages/not-found` | Текст дословно |
| `components/UnderConstructionPage.jsx` | `pages/under-construction` | Дословно |
| `components/consolidationPage/index.jsx` | `pages/consolidation` | Заглушка «Consolidation Page» — вне скоупа реализация |
| `components/objectsPage/index.jsx` | `pages/objects` + `features/object-passport` + `widgets/object-passport-form`, `widgets/object-markup-form` | Класс→функциональные компоненты; state-логика в feature (TanStack Form + zod); dispatch вместо props-методов |
| `objectsPage/ObjectsPageSelectWrapper.jsx` | `widgets/object-selector` | — |
| `objectsPage/ObjectPageInputWrapper.jsx` | `shared/ui/input-wrapper` (со специализированным применением в виджетах) | — |
| `objectsPage/ObjectPageUl.jsx`, `ObjectPageDynamicUl.jsx` | `widgets/object-passport-form/ui/EstateTypeFields.tsx` (список 5 типов, рендер по наличию area) | Список типов из `entities/building-object/model/types` (ESTATE_TYPES) |
| `objectsPage/ObjectCreationForm.jsx` | НЕ переносить | Мёртвый код |
| `components/finPlanPage/index.jsx` | `pages/fin-plan` + features/widgets (см. ниже) | Разбить на виджеты по секциям render() |
| `finPlanPage/FinPlanPageSelectWrapper.jsx` | `widgets/financing-variant-selector` | — |
| `finPlanPage/FinPlanPageInputWrapper.jsx` | `shared/ui/input-wrapper` (вариант с percent-подписью) | — |
| `finPlanPage/SetPeriodsComponent.jsx` + `SetDateComponent.jsx` | `shared/ui/period-input` | Переиспользуется периодами строительства и продаж |
| `finPlanPage/AddCashComponent.jsx` | `shared/ui/amount-input` | — |
| `finPlanPage/ChartComponent.jsx` | `shared/ui/chart-panel` + `shared/ui/chart` | chart.js 4: см. 7.3 |
| `finPlanPage/ConsolidateChartComponent.jsx` | `widgets/consolidated-chart` (вид) + `entities/financing-variant/lib/consolidation.ts` (`connectCostsAndRevenue`) | Чистая функция — из вида наружу! |
| `finPlanPage/CountCostOfResourcesTable.jsx` | `widgets/cost-of-resources-table` (+ feature `resource-rates`) | Логика итогов остаётся в виджете или lib по необходимости |
| `finPlanPage/CostPriceCorrectionTable.jsx` | `widgets/cost-price-correction-table` | Использует `countEstateTypeSalePrice` |
| `finPlanPage/DeficiteTable.jsx` | `widgets/deficit-table` | Использует `connectCostsAndRevenue` |
| `containers/common/getStringInputValue.js` | НЕ переносить | Мёртвый код |

### 5.3 Чистые функции расчётов (ядро миграции)

| Старый модуль | Новый адрес | Тесты |
|---|---|---|
| `containers/buildPeriodsForChart.js` | `entities/financing-variant/lib/periods.ts` (месячный массив — `shared/lib/months`) | golden-набор (6.4 №1) |
| `containers/addCashToChart.js` | `entities/financing-variant/lib/spending.ts` | golden (№2), alert → Result |
| `containers/countCurrentSpending.js` | `entities/financing-variant/lib/spending.ts` | golden (№3) |
| `containers/countCostOfAttractiveResources.js` | `entities/financing-variant/lib/attractive-resources.ts` | golden (№4) |
| `containers/countDynamicEscrowRate.js` | `entities/financing-variant/lib/attractive-resources.ts` | golden (№5) |
| `containers/countAvailableEscrow.js` | `entities/financing-variant/lib/escrow.ts` | golden (№6) |
| `containers/countEstateTypeSalePrice.js` | `entities/financing-variant/lib/sales.ts` | golden (№7) |
| `containers/setSalesAutoMode.js` | `entities/financing-variant/lib/sales.ts` | golden (№8) |
| `ConsolidateChartComponent.jsx` → `connectCostsAndRevenue` | `entities/financing-variant/lib/consolidation.ts` | golden (№9) |
| калькуляции `objectsPage/index.jsx` (`countM2CostPrice`, `countEstateTypePrice`, `countRevenueOfObject`, `checkEstateAreas`, санитизация чисел) | `entities/building-object/lib/object-calcs.ts` | golden (№10) |
| логика дефицита источников `getDefaultValue` | `entities/financing-variant/lib/deficit.ts` (чистая формула) | golden (№11) |

Обоснование размещения: все перечисленные функции оперируют сущностями домена (объект/вариант)
и нужны слоям выше; FSD разрешает им только импорт вниз (`shared`). Кросс-доменных утилит здесь нет,
поэтому `shared/lib` используется для чисел/месяцев/result/id; доменные расчёты — в `entities/*/lib`.

---

## 6. Доменная модель v2 и совместимость localStorage

### 6.1 Модель v2 (TypeScript, эскиз — кодер может уточнять имена, семантику сохранять)

```ts
export type EstateTypeKey = 'flats' | 'offices' | 'tradeArea' | 'storages' | 'parking';
export const ESTATE_TYPE_KEYS: EstateTypeKey[] = ['flats','offices','tradeArea','storages','parking'];
export type SourceKey = 'ownFunds' | 'bankCredit' | 'escrowCredit' | 'investorA' | 'investorB';
export const SOURCE_KEYS: SourceKey[] = ['ownFunds','bankCredit','escrowCredit','investorA','investorB'];

export interface BuildingObject {
  id: string;
  name: string;
  description: string;                  // detailedDescription
  estimate: number;                      // сметная стоимость
  totalArea: number;
  estateTypes: Record<EstateTypeKey, { area: number; markup: number; price: number }>;
  // m2CostPrice и revenueExcludingCostOfBorrowedResources — производные, НЕ храним,
  // считаем через lib/object-calcs на лету (сверить с legacy при миграции, расхождение — warn в консоль)
}

export interface FinancingVariant {
  id: string;
  objectId: string;
  name: string;
  buildingPeriods: string[];             // «Январь 24» (кумассив месяцев периода строительства)
  periodsOfSalesArr: string[];
  sources: Record<SourceKey, Source>;
  deficit: { default: number; current: number };  // deficiteOfFinancing → deficit (v2-имя)
  estimate: { default: number; current: number };
  revenue: {
    default: number;
    withCostOfAttractiveResources: number;
    current: number;
    autoSalesStep: number;
    cumulative: number[];                // legacy revenue.changesArr
  };
  availableEscrow: { percentOfSales: number; cumulative: number[] };
  cumulativeSpendings: Record<SourceKey, number[]>;   // legacy <source>.changesArr
  costsArr: number[];                    // «текущий объём затрат» по месяцам (суммарный)
  costOfAttractiveResources: number;
  finalCostOfAttractiveResources: number;
  rates: Record<'escrowCredit'|'bankCredit'|'investorA'|'investorB', number>;
  interestRateReductionStep: number;
  salesIncreaseStep: number;
}
export interface Source { default: number; current: number; }   // rate — в variant.rates
```

- UI-состояние (выбранные селекты, `sumOfCost/dateOfCost/sumOfSales/dateOfSales`, видимость блоков,
  пошаговость формы) — в локальном состоянии компонентов/features, НЕ персистится.
- Заметка по семантике: `cumulative`/`cumulativeSpendings` — КУМУЛЯТИВНЫЕ значения на конец месяца
  (см. 2.3 п.2); дельты считаются на отображении (`arr[i]-arr[i-1]`).
- Числа v2 — `number` (пустое поле = 0 или `null` для «не заполнено»; точное решение на этапе
  entity-схемы; zod-схема формы отличает «пусто» от «0»).

### 6.2 Стратегия совместимости localStorage (решение на подтверждение пользователя — Recommendation A)

Ключи старого аппа: `savedState` (все объекты, `{"objectOfBuilding0.123": {...объект с nested
variantsOfFinancing...}}`), `chosenData` (мёртвый — не мигрируется).

**Рекомендация A (реализуем по умолчанию): «новый ключ + read-only legacy»**
1. V2-данные пишутся в НОВЫЙ ключ `rp.savedState.v2` (`schemaVersion: 2`, объекты и варианты
   раздельно) и `rp.chosen.v2` (выбранные ID).
2. При старте: если `rp.savedState.v2` есть — читаем его; иначе читаем `savedState`, прогоняем
   через `migrateLegacySavedState()` (zod-схема legacy: passthrough неизвестных полей, строки-числа →
   number, выкинуть UI-флаги (`isCreating`, `isShownSecondPart`, `isAreaError`, `isFilled`,
   `isChosenObject`, `doughnutChart`...), расплющить `variantsOfFinancing` в отдельный словарь
   вариантов с `objectId`; ID объектов/вариантов оставить прежними; производные поля пересчитать
   по v2-формулам) — и записываем результат в v2-ключ.
3. `savedState` **никогда не перезаписывается** → откат пользователя на старую версию (ветка
   `legacy`/прошлый деплой) безопасен, старые данные не повреждены. Это главный аргумент против
   варианта «мигрировать тот же ключ» (B): новая версия сломала бы откат. Отказ от миграции (C)
   отклонён — у реальных пользователей есть данные в старой структуре (зафиксировано в задаче).
4. Миграция — чистая функция + fixture-тест: JSON-снапшот реального формата (собрать руками
   из legacy-аппа или восстановить из конструкторов состояния) → ожидаемый v2-экспорт. Тест
   обязателен, это главная защита от потери пользовательских данных.

### 6.3 Персистентность (исправление анти-паттерна)

- Редьюсеры чистые; запись/чтение — `middleware` (RTK) `persistState`:
  слушает действия слайсов `buildingObjects`/`financingVariants`/`workspace`, debounced-запись
  сериализованного состояния в v2-ключи.
- Первичная загрузка: `store.ts` до `configureStore` синхронно читает storage (v2 → иначe legacy+миграция)
  и передаёт `preloadedState` — сохраняет поведение legacy «состояние доступно в componentDidMount».
- `shared/api/localStorage` — safe-обёртки (try/catch на JSON.parse/setItem, localStorage может быть недоступен).

### 6.4 Формулы для golden-тестов (источник истины — legacy-код; копировать поведение 1:1)

1. `buildPeriodsForChart(startMonth, startYear, endMonth, endYear)`: если
   `startYear > endYear || (startYear === endYear && startMonth > endMonth)` → ошибка (Result), `[]`.
   Периоды собираются по русским месяцам: `"Январь","Февраль",...,"Декабрь"` → `"Месяц Год"`;
   год конкатенируется КАК ЕСТЬ (в т.ч. «24»). Много лет: первый год от startMonth до «Декабрь»,
   средние — «Январь..Декабрь», последний — «Январь»..endMonth.
2. `addCashToChart(variant, sum(строка|число), date, sourceKey, periodsArr, op)`: `sum=+val`;
   индекс date<0 → Result-ошибка «Введите корректную дату.», без изменений;
   op='-': если `sum > (cum[i]||0) - (cum[i-1]||0)` → ошибка «Введённое число превышает вложенный объём средств в выбранном периоде.»;
   op='+': если `sum > source.current` → ошибка «Введённое число превышает остаток денежных средств у выбранного источника финансирования.»;
   `sum*=-1` для '-'; для всех i≥idx: `cum[i]=(cum[i]||0)+sum`; вернуть `[cum, sum(со знаком)]`.
3. `countCurrentSpending(variant): costsArr = buildingPeriods.map(i => Σ по 5 source.cumulative[i]||0)`.
4. `countCostOfAttractiveResources(rate, sum) = (((sum||0)/100)*(rate/12)).toFixed(0)` (строка!).
5. `countDynamicEscrowRate(variant, escrowCum, month)`: `percent = floor(revenueCum[month]/(escrowCum/100))` (Infinity→0);
   `a=(percent-(percent%salesIncreaseStep))/salesIncreaseStep`; `newRate=(escrowRate-interestRateReductionStep*a)/12`;
   если `newRate*12<0.6` → `newRate=0.01/12`; вернуть `[((escrowCum/100)*newRate).toFixed(0), (newRate*12).toFixed(2)]`.
   Зависит от `connectCostsAndRevenue(variant)[0]`.
6. `countAvailableEscrow(salesCum, percentOfSales)`: percent>100→100; map `x/100*percent` (percent 0/пусто → 0).
7. `countEstateTypeSalePrice(type, costPrice)`: `!area → '0'`; иначе `((costPrice/100*(markup||0))+ +costPrice).toFixed(0)` (строка).
8. `setSalesAutoMode(variant)`: `revenue.cumulative[0]=0`; для месяцев продаж i>0:
   `sumToAdd = current > autoSalesStep ? autoSalesStep : current`; дополнить cumulative как в №2 для 'revenue';
   `current -= sumToAdd`. Вернуть обновлённый revenue. (Внутри рекурсивно использует addCashToChart-семантику.)
9. `connectCostsAndRevenue(variant) → [revenueArr, escrowArr]`, выровненные на ось buildingPeriods:
   если `periodsOfSalesArr.indexOf(buildingPeriods[0]) >= 0` — идём от этого индекса, значения берутся
   из cumulative с этого startIndex, при undefined — последнее значение cumulative;
   иначе `startIndex = buildingPeriods.indexOf(periodsOfSalesArr[0])`, месяцы до него — 0, далее
   значения с индексов `i` (undefined → последний элемент cumulative). Внимательно перенести обе ветки
   (деталей — `legacy/.../ConsolidateChartComponent.jsx` строки 104–154). NaN-кейсы пустых массивов
   зафиксировать в тестах (поведение повторить либо явно защитить и задокументировать).
10. Паспорт: `m2CostPrice = (estimate / totalArea).toFixed(0)`; «рассчитать» по типу:
    `((m2/100)*markup + m2).toFixed(0)`; бюджет выручки `Σ price*area` (только где area заполнена);
    `checkEstateAreas` — `+totalArea === Σ +areas` (жёсткое равенство чисел); «Далее» активна после
    заполнения name/estimate/totalArea.
11. Дефицит источников: `getDefaultValue`: `deficit = deficit.default + source.default - newData`
    (числа через `+`), записывается и в `default`, и в `current`.

Сверка расчётов: после порта lib провести **сверочный смок-кейс** — один и тот же сценарий вручную
в старом (`legacy/src`) и новом аппе (объект: смета 10 000 000, общая площадь 1000, кв. 700/оф. 200/парк. 100,
наценки 20/10/5; вариант: own 3M, bank 2M, escrow 5M; строительство 2 мес.; продажи 4 мес.),
сравнив таблицы/графики численно. Зафиксировать полученные числа в комментарии теста.

---

## 7. Этапность работ (каждый шаг = коммит с зелёными проверками)

Порядок «зелёных проверок» на каждом шаге: `npm run build`, `npm run test`, `npm run lint`, `npm run typecheck`.

### Этап 0. Подготовка (без коммита)
- Прочитать README.md, OPENCODE.md, файлы из 2.2.
- git: убедиться в ветке `develop`; при «dubious ownership» — `git config --global --add safe.directory F:/Projects/rocketPocketReact`.

### Этап 1. Скелет Vite + TS + FSD (коммит `chore: vite+ts skeleton, legacy → legacy/src`)
1.1. Переместить `src/` → `legacy/src/` (целиком; node_modules/build не трогаем). Слайд git-истории не требуется
(файлы сохранены в ветке legacy, но в дереве пока держим для сверки).
1.2. Написать `package.json` (3.3), установить зависимости (3.2), удалить старые deps.
1.3. Конфиги: `vite.config.ts` (alias '@' и слоёв, plugin-react, tailwind-плагин),
`tsconfig.{json,node,app}.json` (strict), `eslint.config.js` (flat, ts-eslint, react-hooks, react-refresh),
`.gitignore` (+`dist/`, `coverage/`, `legacy/` в lint-исключениях).
1.4. `index.html` в корне (lang ru, favicon, manifest, `<div id="root">`, `/src/main.tsx`).
1.5. `firebase.json`: `"public": "dist"`; `.firebaserc` не трогать.
1.6. Минимальный `src/main.tsx` + `src/app/App.tsx` (заглушка «RocketPocket»), `app/styles/index.css`
(c Tailwind 4: `@import "tailwindcss"`), `normalize.css` (копия legacy).
1.7. `vitest` конфигурация (jsdom, setup `@testing-library/jest-dom`), один smoke-тест (`App renders`).
✅ Проверка: dev-сервер открывается, билд падает только если зависимость не в порядке; тест зелёный.

### Этап 2. Инфраструктура app-слоя (коммиты `feat(app): store+middleware`, `feat(app): router+layout`)
2.1. `shared/config/routes.ts`, `shared/config/storage-keys.ts`, `shared/api/localStorage` (+тесты safe-обёрток).
2.2. RTK store: временный корневой reducer (пустой slice), devtools; middleware-persist как заглушка
(пока без слайсов — можно добавить позже; проверим на этапе 6).
2.3. Router v7: `BrowserRouter` + `Routes` с путями паритета; страницы-заглушки (4 шт. + 404).
2.4. `widgets/layout`: Header (2 меню + логотип `activeClassName`-паритет через `className({isActive})`),
Footer (тексты и версия дословно), CSS Modules переносом стилей `header.css`/`footer.css`/`common.css`.
2.5. `@theme` в `app/styles/index.css`: извлечь палитру из legacy css (светло-голубые кнопки и пр.) в токены.
✅ Проверка: навигация по 4 путям + 404 работает, стили близки к старому.

### Этап 3. shared-слой (коммиты `feat(shared): ui primitives + libs`, `feat(shared): chart wrappers`)
3.1. `shared/lib/numbers` (+тесты): parseNumericInput (санитизация `[^0-9.]`), formatThousands (тот же regex),
takeLastNumber (`Number(arr.at(-1) ?? 0)`), toNumberOrEmpty.
3.2. `shared/lib/months` (+тесты): RU_MONTHS, monthIndex, parsePeriod/построение строк периода.
3.3. `shared/lib/result`, `shared/lib/id`.
3.4. `shared/ui`: Button, Input (с форматированием тысяч при вводе, как в legacy), TextArea, Select,
InputWrapper (children-слоты label/подпись), PeriodInput («Год: 20» + maxLength 2), AmountInput,
Table-стили. Стили — module.css, классы-имена сохранить (`app_button big_button light_blue_button`, `app_input`...).
3.5. `shared/ui/chart`: chart.js 4 — регистрация `LineController, PointElement, LineElement, LinearScale,
CategoryScale, DoughnutController, ArcElement, Tooltip, Legend, Filler`; обёртки `<LinePanel>` `<DoughnutPanel>`.
Критичный маппинг v2→v4 API (зафиксировать в коде обёртки):
   - `steppedLine: true` → `dataset.stepped: true` (снимаем по каждому dataset'у legacy);
   - `lineTension: 0` → `tension: 0`;
   - `options.scales.yAxes[0].ticks.beginAtZero` → `options.scales.y.beginAtZero`;
   - Doughnut: цвета/labels — копия legacy; `maintainAspectRatio: false`.
3.6. `shared/ui/chart-panel` (график + боковая меню-панель, children-слот).
✅ Проверка: сторипейдж-тест/ручная проверка компонентов; unit-тесты lib зелёные.

### Этап 4. entities/building-object (коммит `feat(entities): building-object`)
4.1. `model/types.ts`, `model/schema.ts` (zod v2-схемы), `model/slice.ts` (состояние
`{ entities: Record<id, BuildingObject>, ids: string[] }`; reducers: add/update/delete/loadMany — без side-effects),
`model/selectors.ts`.
4.2. `lib/object-calcs.ts` (+golden-тесты №10: m2, цена по типу, бюджет выручки, площади).
4.3. Подключить slice в rootReducer.
✅ Проверка: unit-тесты; store/dispatch smoke-тест (add→selector).

### Этап 5. entities/financing-variant + workspace (коммит `feat(entities): financing-variant + workspace`)
5.1. `model/types.ts` (см. 6.1), `model/schema.ts`, `model/slice.ts` (`{ entities: Record<id, FinancingVariant>, ids: string[] }`;
add/update/delete/loadMany; связка objectId), `model/selectors.ts` (селекторы по objectId и т.д.).
5.2. `lib/periods.ts`, `lib/spending.ts`, `lib/attractive-resources.ts`, `lib/escrow.ts`, `lib/sales.ts`,
`lib/consolidation.ts`, `lib/deficit.ts` — **все golden-тесты 6.4 №№1–9, 11** (полные таблицы кейсов:
happy-path, границы, отказы).
5.3. `entities/workspace/model/slice.ts` (`chosenObjectId`, `chosenVariantId`).
✅ Проверка: пакет юнит-тестов расчётов зелёный; сверка с legacy-кодом построчно (примечание в PR/коммите).
Если какой-то тест «не сходится» с формулой из legacy — считается багом порта, а не изменением требований.

### Этап 6. Персистентность + миграция (коммит `feat(app): persistence v2 + legacy migration`)
6.1. `entities/building-object/api/legacy-migration.ts`: zod-схема legacy (`savedState` passthrough,
строки-числа), маппинг в v2 (см. 6.2), выкидывание UI-флагов, пересчёт производных (сверить с сохранёнными,
расхождение — console.warn), расплющивание вариантов, стабильные id. ✅ Тест: JSON-fixture → expected v2.
6.2. `app/providers/store`: preloadedState = v2 | legacy-migr; подписание middleware persistState
(writes в `rp.savedState.v2` / `rp.chosen.v2`); «savedState» только чтение.
6.3. Тест интеграции middleware: dispatch add → в фейковом localStorage появился v2-снапшот.
✅ Проверка: вручную — вставить тестовый legacy-JSON в localStorage, убедиться, что данные видны в приложении.

### Этап 7. Страница объектов (коммиты `feat(pages/objects): passport step 1`, `feat(pages/objects): step 2 + actions`)
7.1. `features/object-passport`: TanStack Form + zod-схема (имя/смета/totalArea/areas/описание — required,
число ≥ 1, сумма площадей = totalArea с сообщением «Указана некорректная площадь»), состояние шагов
(`isShownSecondPart` аналог — локальный стейт), «Далее»/«Рассчитать»/«Сохранить новый объект».
7.2. Виджеты: `object-selector` (select объектов по имени + «+ Новый объект» + «Удалить вариант»),
`object-passport-form`, `object-markup-form` (наценки → «Рассчитать» → цены реализации (disabled) +
себестоимость м² (disabled) + бюджет выручки (disabled)).
7.3. Танстек-страница `pages/objects`: композиция. Redux: dispatch addObject/deleteObject, workspace.
7.4. Паритет текстов и disabled-логики (disabled={!isCreating}); поведение «выбранный объект после
сохранения» (isChosenObject) — через workspace-slice.
✅ Проверка: ручная — создать/выбрать/удалить объект; числа совпадают со старым аппом; перезагрузка
страницы сохраняет объекты (persist v2 работает).

### Этап 8. Финансовый план (4 коммита по блокам; паритет каждого блока со старым аппом)
8.1. `feat(pages/fin-plan): variant selection + sources form + doughnut` —
`features/financing-variant` (создание/выбор/сохранение/удаление варианта; TanStack+zod: name required,
5 источников со взаимным перерасчётом дефицита (№11), «Общий объём финансирования» disabled,
подсветка «Превышен общий объём финансирования», кнопка «Сохранить объект» доступна при name и
deficit ≥ 0 и creatingVariant), `widgets/financing-variant-selector`, `widgets/financing-sources-form`,
`widgets/sources-doughnut` (цвета/labels копия legacy).
8.2. `feat(pages/fin-plan): building periods + costs chart` — `features/building-periods`
(PeriodInput×2 + «Построить график» → buildPeriodsForChart; ошибка периода — Result → alert-текст),
`widgets/building-periods-widget` (LinePanel + панель источников с current/default + «Объём средств
и источник финансирования» AmountInput + «+»/«−» через spending-entries + select даты), costsChart
datasets (степовые, цвета legacy), `features/spending-entries` (addCash → addCashToChart →
costsArr= countCurrentSpending → updateCostOfAttRes-цепочка).
8.3. `feat(pages/fin-plan): rates + sale price correction` — `features/resource-rates`
(таблица ставок: rate → updateCostOfAttRes; таблицы итогов), `widgets/cost-of-resources-table`,
`widgets/cost-price-correction-table` (countTotalSalePrice-цепочка: costPrice м², цены по типам,
бюджет выручки, «Прибыль застройщика», «Фактическая рентабельность, %», две версии таблиц —
обычная и isFinalCostCorrection).
8.4. `feat(pages/fin-plan): sales + escrow + consolidation + deficit` — `features/sales-planning`
(период продаж, `availableEscrowResource.percentOfSales`, авто-режим: step + «Рассчитать» →
setSalesAutoMode → countEscrow-цепочка; ручной режим: сумма/дата «+»/«−» по revenue), «Шаг роста
продаж, %»/«Шаг снижения ставки, %» → `countDynamicEscrowRate` (динамический блок, кнопка «обновить»
не нужна — 0.9.1; пересчёт на изменение шагов), `widgets/consolidated-chart` (9 datasets legacy),
`widgets/deficit-table` (3 столбца, форматирование).
✅ Ручная сверка каждой ступени с legacy-аппом по смоук-сценарию 6.4 (золотые числа).

### Этап 9. Смоук страниц-заглушек + мелочи (коммит `feat: stub pages parity + 404`)
- `pages/consolidation` «Consolidation Page», `pages/under-construction`, текст 404.
- Копирайт/версия в Footer; `<title>` из legacy index.html; manifest иконки на месте.

### Этап 10. Cleanup + доки (коммит `chore: cleanup legacy, docs update`)
10.1. Удалить `legacy/` (источник остаётся в ветке `legacy`; сверка расчётов к этому моменту завершена).
10.2. Обновить `OPENCODE.md`: новая архитектура, команды (dev/build/test/lint), структура FSD,
новые ключи storage, ветка legacy как эталон. README — только при необходимости технических правок
(бизнес-текст не трогать, версия 0.9.3 остаётся).
10.3. Финальный прогон чек-листа приёмки (раздел 9). Тег `v0.2.0-fsd` опционально.

### Вне скоупа (НЕ делать без явного запроса пользователя)
- Не реализовывать страницу «Консолидация» и «Модель продаж» (заглушки как в legacy).
- Не менять бизнес-логику расчётов (только перенос 1:1; найденные баги — фиксировать в отдельном списке).
- Никакого редизайна/новых цветов; никаких английских текстов UI.
- Не трогать ветки master/legacy, не деплоить firebase, не менять .firebaserc.
- Не добавлять БД/Firestore, аутентификацию, PWA/service worker.
- Не поднимать version field пакета (остаётся 0.1.0 — вопрос #5).
- Не заменять zod ↔ yup: yup выбран пользователем, но несовместим с TanStack Form v1 — решение зафиксировано (zod).

---

## 8. План тестирования

**Автоматические (vitest):**
1. Юнит-тесты чистых функций портфеля расчётов — golden-таблицы 6.4 №№1–11 (полный набор кейсов,
   включая отказы addCashToChart, Infinity-кейс №5, границы connectCostsAndRevenue). Размещение:
   `*.test.ts` рядом с lib.
2. Миграция localStorage: fixture-снапшот legacy-структуры → expected v2 (обязателен).
3. Unit-тесты shared/lib (numbers, months, storage-обёртки).
4. Интеграционный тест persist-middleware.
5. Smoke-тесты render страниц (Providers: store+router) — по одному на страницу; проверка
   ключевых заголовков/текстов паритета.
6. (Опционально) тест формы passport-степа через TanStack Form + zod (валидация сообщений).

**Ручные проверки (после этапов 7–10), по чек-листу README п.1–10:**
- создание объекта (шаг 1, шаг 2, сохранение), выбор/удаление объектов;
- создание варианта, источники с дефицитом, doughnut;
- период строительства и график затрат, внесение/вычитание средств по месяцам;
- стоимость привлечённых ресурсов, коррекция себестоимости/цен, прибыль/рентабельность;
- период продаж, авто/ручной/смешанный режимы, доступный эскроу-ресурс;
- динамическая ставка эскроу (шаги), консолидированный график, таблица дефицита;
- совместимость: старый `savedState` (реальный или fixture) подхватывается, объекты/варианты
  и числа на страницах совпадают со старым аппом при прочих равных;
- перезагрузка/переходы страниц сохраняют данные и выбранный объект/вариант (workspace, фича 0.9.1);
- 404 и заглушки; визуальный паритет (шрифты/цвета/расположение).

---

## 9. Критерии приёмки

- [ ] `npm run build` зелёный; артефакт в `dist/`; `firebase.json` указывает на `dist`.
- [ ] `npm run test` зелёный: ≥25 юнит-тестов расчётов + миграция-fixture + lib + smoke-страниц.
- [ ] `npm run lint` и `npm run typecheck` зелёные; TS strict, без `any` вне миграционной границы.
- [ ] Все маршруты паритета: `/`, `/financial_plan`, `/charts_consolidation`, `/under_construction`, `*`.
- [ ] Функциональный паритет: чек-лист README п.1–10 выполняется в новом аппе; ключевые числа
      совпадают со старым аппом на золотом сценарии (6.4).
- [ ] Совместимость: легаси-данные загружаются (fixture + ручная проверка), ключ `savedState`
      не перезаписывается, v2-ключи используются.
- [ ] Стили: визуальный паритет основных экранов (допустимы технические отличия DOM, не визуала).
- [ ] Старый код удалён из дерева (`legacy/` нет), снапшот доступен в ветке `legacy`.
- [ ] OPENCODE.md обновлён под новую архитектуру.

---

## 10. Риски и замечания

1. **chart.js 2→4**: скрытые визуальные отличия (stepped-линии, тултипы, легенда). Митигация:
   явный маппинг конфигов в `shared/ui/chart` и ручная сверка графиков; при расхождении —
   настраивать только в обёртке.
2. **Строки-числа и коэрциция** (`slice(-1)`-массив, `+""`→0, `toFixed` строки): высокая опасность
   «молчаливо других» чисел. Митигация: golden-тесты 6.4 + сверочный сценарий; типизация v2 — number.
3. **TanStack Form v1 + zod**: API стабилен через Standard Schema, но минорные версии меняют
   API адаптеров. Митигация: пиновать версии из 3.2; если официальный адаптер расходится —
   перейти на `standardSchemaValidator`/нативную schema (см. доки формы на момент реализации).
4. **connectCostsAndRevenue**: сложные ветки выравнивания осей; NaN/undefined-поведение при пустых
   массивах. Митигация: перенести построчно, тесты на обе ветки + пустые состояния.
5. **Миграция данных**: потеря данных пользователя — критический риск. Митигация: fixture-тесты,
   неизменность `savedState`, миграция идемпотентна, логирование расхождений производных.
6. **CSS Modules vs глобальные классы legacy** (`.app_input`, `.app_button` используются в разметке
   повсеместно): в новых компонентах — CSS-модули с локальными именами; глобальные токены
   (`app_button`/`app_input` и пр.) допустимы в `app/styles/common.css` при необходимости
   паритета, но новые файлы — только module.css + Tailwind.
7. **Реакт 19 + сторонние либы**: react-chartjs-2 v5 и RTK-провайдер совместимы с 19; возможные
   пировые ворнинги npm — игнорировать (`legacy-peer-deps` не использовать без необходимости).
8. **Windows/npm**: долгие установки; git safe.directory; следить, чтобы vitest не подхватил
   `legacy/` (exclude в конфиге и eslint).
9. **Кнопка «обновить» (README п.9)**: в 0.9.1 обещано «избавление» — в legacy уже автопересчёт на
   изменение шагов (`getInputValue` → `updateCostOfAttRes(true)`); в новом аппе автопересчёт
   обязателен, UI-кнопку не сохранять.

---

## 11. Открытые вопросы (на подтверждение пользователя; не блокируют старт, ответы можно дать в любой момент)

1. **Миграция localStorage**: рекомендую вариант A — новый ключ `rp.savedState.v2` + read-only
   `savedState` (безопасный откат на старую версию; раздел 6.2). Альтернатива B — миграция того же
   ключа (ломает откат), C — отказ от миграции (теряются данные пользователей). По умолчанию реализуем A.
2. **Firebase SDK в рантайме**: рекомендую убрать `initializeApp` и зависимость `firebase` из
   package.json (хостинг-деплой делается CLI `firebase deploy` и не требует SDK). Если пользователь
   планирует БД — оставить заглушку и вернуть SDK.
3. **Двухзначный год** («Год: 20» + 2 цифры): рекомендую сохранить как есть (паритет данных; периоды
   в старых сохранениях — «Январь 24»). Нормализацию на 4 цифры можно провести отдельной фичей позже.
4. **Визуал**: рекомендую полный паритет (перенос стилей без редизайна); Tailwind использовать
   для утилит/новых токенов, не для смены вида.
5. **Версия в package.json/Footer**: оставить 0.1.0/«Версия 0.9.3 (Beta)» (паритет) или поднять
   до 0.10.0 при релизе нового стека? По умолчанию — паритет, вопрос отложен.
6. **`zod` vs `yup`**: пользователь изначально просил yup, TanStack Form v1 требует Standard Schema —
   зафиксировано решение про zod; отдельного вопроса нет, приведено для прозрачности.
