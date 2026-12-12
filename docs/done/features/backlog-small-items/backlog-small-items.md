# Бэклог мелочей от ревью: автотест выбора объекта + h1-подписка + сплит vendor-чанков charts/react

## Цель

Закрыть три подтверждённых пункта бэклога последнего ревью порта (три атомарные задачи — три отдельных
коммита в ветке `develop`):

1. **test** — автотест «выбор существующего объекта» на `/` (аналог golden-сценария выбора объекта
   в `fin-plan-sources.test.tsx`): выбрать существующий объект → поля формы показывают сохранённые
   значения. Закрепляет со стороны страницы объектов поведение `keepDefaultValues: true` в
   `src/features/object-passport/model/useObjectPassport.ts` (root cause №2 багфикса
   `objects-form-blocked-inputs`); сейчас покрытие сценария только статическое — через effect никто
   его не ассертит DOM-значениями.
2. **fix** — h1-квирк страницы объектов: заголовок читает `passport.form.state.values.name` напрямую
   и обновляется не при каждом вводе (только на очередном ре-рендере страницы), в legacy имя в h1
   обновлялось сразу. Мини-фикс по образцу задач 1–3 закрытого багфикса: обернуть имя в
   `<passport.form.Subscribe selector={s => s.values.name}>`.
3. **build** — сплит бандла: build выдаёт warning об одиночном чанке ~694.83 kB
   (chart.js 4.6.3 + react-chartjs-2 5.3.1 + всё приложение в одном `index`-чанке). Выделить
   vendor-чанки через `manualChunks` в `vite.config.ts`: `charts` (chart.js + react-chartjs-2 —
   первая попытка, откачена без коммита, дала 193.88 kB) и `react` (react-экосистема + state-стек
   RTK — решение пользователя после остановки первой попытки: main = 500.89 kB > 500).
   См. «Задача 3».

Статус на 2026-12-12: задачи 1–2 реализованы и приняты ревью (verdict pass; коммиты `3094f1d`,
`f016878`; итог 170 зелёных тестов). Задача 3 в работе: первая попытка (charts-чанк) выполнена
и откачена без коммита — `charts` = 193.88 kB отделился, но main остался 500.89 kB (> 500 на
0.89 kB), лимит не поднимался; план добирается react-чанком. Кодер перед задачей 3 подтверждает
чистое дерево прогоном `npm test` (170 зелёных).

## Контекст

- Стек: Vite 7 + TS strict, React 19, RTK 2, TanStack Form 1.33.6 + zod 4, Vitest 3 + Testing Library
  (jsdom). Конвенции: `OPENCODE.md` (§«Соглашения по правкам» — минимальные правки;
  §«Документы работ» — этот план лежит в `docs/in_progress/`). Коммиты — conventional-стиль,
  как в плане порта (`feat(app): …`, `chore: …`, см. `docs/done/features/fsd-migration/fsd-migration-plan.md`, раздел 7).
- Паттерн реактивных подписок TanStack Form (`form.Subscribe` / `passport.form.Subscribe`) — образец:
  `src/features/object-passport/ui/ObjectPassportForm.tsx` (строки 108–128, 131–148),
  `src/widgets/object-markup-form/index.tsx`, `src/widgets/financing-sources-form/index.tsx`.
  Полное обоснование (почему `useForm` не подписывает компонент) — в
  `docs/done/fixes/objects-form-blocked-inputs/objects-form-blocked-inputs-fix.md` (задачи 1–3,
  «Риски» п.2 — ровно про этот h1).
- Загрузка значений при выборе объекта: `src/features/object-passport/model/useObjectPassport.ts`,
  строки 88–107 — `form.reset(objectToFormValues(chosenObject), { keepDefaultValues: true })`
  (комментарий на строках 90–93 — root cause №2; комментарий, зачем `keepDefaultValues`).
- Затрагиваемые файлы:
  - `src/test/objects-page.test.tsx` (задача 1);
  - `src/pages/objects/index.tsx` (задача 2, строки 20–24 — h1);
  - `vite.config.ts` (задача 3: правка первой попытки откачена — секции `build` в дереве сейчас нет,
    исходный файл — строки 20–30);
  - никакие другие файлы кода не меняются.
- Образец теста «выбор существующего объекта» для страницы финплана: `src/test/fin-plan-sources.test.tsx`
  (fixture `goldenObject` строки 11–24, `makePreloaded()` строки 26–30, `renderFinPlanWithObject()`
  строки 32–42, выбор через `fireEvent.change(objectSelect, …)` строка 58, golden №11 — дефицит
  источников).
- Chart-обёртки: `src/shared/ui/chart/LinePanel.tsx`, `DoughnutPanel.tsx`, `registry.ts`
  (регистрированы LineController/DoughnutController/ArcElement/… — tree-shaking части chart.js
  уже ограничен регистрацией). Используются только на `/financial_plan`
  (`src/pages/fin-plan/index.tsx` импортирует `sources-doughnut`, `building-periods-widget`,
  `sales-periods-widget`, `consolidated-chart`) через `@shared/ui/chart`.
- chart.js **4.6.3** и react-chartjs-2 **5.3.1** (проверено в `node_modules/*/package.json`);
  версии из `package.json` (^4.4.0 / ^5.3.0) не поднимаются.

## Задачи

### Задача 1 — автотест «выбор существующего объекта» на `/` (коммит `test`)

**Файл:** `src/test/objects-page.test.tsx` — добавить `it` в существующий describe
«pages/objects — золотой сценарий 6.4 (этап 7)».

**Коммит:** `test(pages/objects): выбор существующего объекта наполняет поля (keepDefaultValues)`.

1.1. Добавить импорты: `Provider` из `react-redux`;
`configureAppStore, type RootState` из `'../app/providers/store/store'`;
`type BuildingObject` из `'@entities/building-object'`. Ничего больше не импортировать.

1.2. Добавить fixture по образцу `fin-plan-sources.test.tsx` (тип `BuildingObject` = id, name,
description, estimate, totalArea, estateTypes — 5 типов {area, markup, price},
`src/entities/building-object/model/types.ts`: `BuildingObject` строки 25–38,
`EstateTypeInfo` строки 16–23; числовые поля — `number` в модели v2).
Имя fixture — НЕ `goldenObject`/`GOLDEN.name` текущего файла, чтобы не пересекаться с золотым
тестом случайно; числа другие:

```tsx
const savedObject: BuildingObject = {
  id: 'objectOfBuilding0.123',
  name: 'Депозитный объект',
  description: 'Описание сохранённого объекта',
  estimate: 10_000_000,
  totalArea: 1000,
  estateTypes: {
    flats: { area: 700, markup: 20, price: 0 },
    offices: { area: 200, markup: 10, price: 0 },
    tradeArea: { area: 0, markup: 0, price: 0 },
    storages: { area: 0, markup: 0, price: 0 },
    parking: { area: 100, markup: 5, price: 0 },
  },
};
```

```tsx
const makePreloaded = (): RootState => ({
  buildingObjects: { entities: { [savedObject.id]: savedObject }, ids: [savedObject.id] },
  financingVariants: { entities: {}, ids: [] },
  workspace: { chosenObjectId: null, chosenVariantId: null },
});
```

1.3. Новый тест (действия — `fireEvent.change` по селекту, как в golden-тесте fin-plan;
ввод не нужен — все поля при выбранном объекте `disabled`, `userEvent` не требуется):

```tsx
it('выбор существующего объекта наполняет поля сохранёнными значениями (keepDefaultValues)', () => {
  localStorage.clear();
  const store = configureAppStore(makePreloaded());
  render(
    <Provider store={store}>
      <ObjectsPage />
    </Provider>,
  );

  // Выбор объекта: страницы объектов НЕ используют роутер → Provider + page достаточно
  // (проверено: features/object-passport и widgets object-* не импортируют react-router).
  const select = screen.getByRole('combobox') as HTMLSelectElement;
  fireEvent.change(select, { target: { value: savedObject.id } });

  // h1 берёт имя из store-селектора (chosenName) — работает независимо от задачи 2
  expect(
    screen.getByText('Информация о строительном объекте Депозитный объект'),
  ).toBeInTheDocument();

  // Поля показывают значения объекта (InputWrapper рендерит через formatThousands)
  expect(screen.getByDisplayValue('Депозитный объект')).toBeInTheDocument(); // name — без цифр, как есть
  expect(screen.getByDisplayValue('10 000 000')).toBeInTheDocument();       // estimate: '10000000'
  expect(screen.getByDisplayValue('1 000')).toBeInTheDocument();            // totalArea: '1000'
  // площади шага 1 (areas через form.Subscribe — ре-рендер по effect-form.reset)
  expect(screen.getByDisplayValue('700')).toBeInTheDocument();              // flats
  expect(screen.getByDisplayValue('200')).toBeInTheDocument();              // offices
  expect(screen.getByDisplayValue('100')).toBeInTheDocument();              // parking
  expect(
    screen.getByPlaceholderText('Краткое описание объекта'),
  ).toHaveValue('Описание сохранённого объекта');
  // паритет legacy: при выбранном объекте поля disabled
  expect(screen.getByDisplayValue('Депозитный объект')).toBeDisabled();
  expect(screen.getByDisplayValue('10 000 000')).toBeDisabled();

  // Закрепление keepDefaultValues (root cause №2): сброс выбора → пусто,
  // повторный выбор → значения заново заливаются и живут после ре-рендеров.
  fireEvent.change(select, { target: { value: '' } }); // опция-заглушка → resetSelection
  expect(screen.queryByDisplayValue('10 000 000')).not.toBeInTheDocument();
  fireEvent.change(select, { target: { value: savedObject.id } });
  expect(screen.getByDisplayValue('10 000 000')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Депозитный объект')).toBeInTheDocument();
  localStorage.clear();
  void store;
});
```

Хм-примечание к коду (не копировать в тест): `render` уже импортирован? В текущем файле
`objects-page.test.tsx` импортируется `renderWithProviders` из `./test-utils`, но НЕ `render`.
Добавить `render` в существующий импорт `@testing-library/react` (там уже есть
`fireEvent, screen, waitFor, within`).

1.4. Прогон: `npm test` — все 169 существующих + 1 новый = 170 зелёные. Новый тест обязан падать,
если из `useObjectPassport` убрать `keepDefaultValues: true` (строка 94) — санити-проверка
закрепления (после прогона вернуть правку немедленно; в коммит дифф хука не входит).

### Задача 2 — h1-квирк страницы объектов (коммит `fix`)

**Файл:** `src/pages/objects/index.tsx`, строки 20–24.

**Коммит:** `fix(pages/objects): h1-имя через form.Subscribe — обновление при каждом вводе`.

2.1. Заменить прямой рендер-снапшот на подписку (весь текст заголовка внутрь render-prop,
приоритет `chosenName || name` сохранить как есть):

```tsx
<h1 className="page_header">
  <passport.form.Subscribe selector={state => state.values.name}>
    {name => `Информация о строительном объекте ${chosenName || name}`}
  </passport.form.Subscribe>
</h1>
```

Не трогать: `useObjectPassport` (хук), `chosenName`-селектор (строка 18 — он даёт имя выбранного
объекта до того, как форма наполнится), остальную разметку страницы. Импорты не добавляются
(`Subscribe` — метод `form`; типизация render-prop — `ReactNode`, строка допустима — так уже
работает в `ObjectPassportForm.tsx` строках 132–148).

2.2. Проверки: `npm test` (170 зелёных; смоук `src/test/app-router.test.tsx` строка 10 ассертит
`toHaveTextContent('Информация о строительном объекте')` — substring, не ломается), `npm run
typecheck`, `npm run lint`.

2.3. Ручная проверка (dev-сервер `npm run dev`): на `/` нажать «+ Новый объект» → вводить имя в
«Название объекта» — h1 обновляется посимвольно за каждым нажатием (до фикса — отставал до
очередного ре-рендера страницы); выбрать существующий объект — h1 показывает имя объекта.

### Задача 3 — сплит vendor-чанков `charts` + `react` (коммит `chore(build)`)

**Файл:** `vite.config.ts`.

**Коммит:** `chore(build): vendor-чанки charts и react — вынос chart.js и react-экосистемы из main`
(тип `chore(build)` сохранён; текст упоминания двух чанков обязателен, формулировка может быть
уточнена по факту).

3.1. Сравнение вариантов (выполнено архитектором, воспроизводится в коммит-сообщении кратко):

| Критерий | React.lazy + Suspense | manualChunks |
|---|---|---|
| Паритет поведения рантайма | меняется: Suspense-fallback на первом рендере каждого графика (4 виджета: `sources-doughnut`, `building-periods-widget`, `sales-periods-widget`, `consolidated-chart`), плюс network-waterfall при первом показе; для тестов — `react-chartjs-2` замокан в `src/test/setup.ts`, lazy-модули потребуют `waitFor` в 3+ тестах fin-plan | не меняется вовсе: чисто bundling-разделение, тот же статический импорт-граф |
| Диф | 4 виджета + Suspense-обёртки/фолбэки + правки тестов | ~25 строк в `vite.config.ts` (две ветки `manualChunks`) |
| Эффект | chart.js уходит из начальной загрузки до первого показа графика (но графики пользователю нужны почти сразу) | warning исчезает, чанк кэшируется отдельно; суммарная начальная загрузка та же |
| Риск регрессий | средний (runtime, тесты, визуальный паритет) | низкий (тесты jsdom не собирают чанки и не затрагиваются) |

**Выбор: `manualChunks`** — критерий пользователя «если сомневаешься — manualChunks» подтверждён
анализом: lazy даёт выигрыш отложенной загрузки ценой изменения рантайма и тестов, а цель пункта —
устранить warning бандла.

3.2. Контрольный замер ДО правки — `npm run build` на чистом дереве (состояние после отката
первой попытки): подтвердить факты — `index` = **500.89 kB** (warning «>500 kB»), других чанков
нет. Для истории: первая попытка отделила `charts` = **193.88 kB**, но main остался 500.89 kB
(превышение 0.89 kB), правка откачена без коммита.

3.3. В `defineConfig({...})` добавить секцию `build` (после `resolve`, рядом с `test`; test-секцию
не менять — vitest чанки не собирает). Ветку `charts` — БУКВАЛЬНО как в первой (откаченной)
попытке: она уже дала размер 193.88 kB. Добирается ветка `react`:

```ts
  build: {
    rollupOptions: {
      output: {
        // SPLIT (chore(build)): два vendor-чанка. Рантайм не меняется — чисто bundling-разделение.
        // charts: chart.js + react-chartjs-2 — ветка БЕЗ ИЗМЕНЕНИЙ первой попытки (193.88 kB).
        // react: react-экосистема + state-стек RTK — добирает main ниже 500 kB.
        manualChunks(id) {
          // charts — как в первой (откаченной) попытке, буквально:
          if (
            id.includes('node_modules') &&
            (id.includes('chart.js') || id.includes('react-chartjs-2'))
          ) {
            return 'charts';
          }
          // react: точный матчинг по границе пакета (Windows-пути приводим к '/').
          // Не матчит '@tanstack/react-form', 'react-chartjs-2' (уже в charts),
          // 'react-refresh' (dev-only), 'use-sync-external-store' и свои модули.
          const normalized = id.replace(/\\/g, '/');
          const vendorReact = [
            'react',
            'react-dom',
            'scheduler',
            'react-redux',
            'react-router',
            'react-router-dom',
            '@reduxjs/toolkit',
            'redux',
            'immer',
            'reselect',
          ];
          if (
            normalized.includes('node_modules') &&
            vendorReact.some(pkg => normalized.includes(`/node_modules/${pkg}/`))
          ) {
            return 'react';
          }
          return undefined;
        },
      },
    },
  },
```

Решение по `redux` / `immer` / `reselect` (+ `@reduxjs/toolkit`, который пользователь не называл):
**включить в тот же `react`-чанк, НЕ отдельный vendor**. Обоснование (минимальная конфигурация):
это стабильные vendor-библиотеки той же экосистемы RTK — меняются только апдейтом `package.json`,
поэтому им нужен один кэшируемый чанк; отдельный чанк ради ~40–60 kB не даёт выгоды, но добавляет
HTTP-запрос; включение даёт запас по критерию (main < 500 kB) на будущее и одну точку правды для
vendor-выносов. `scheduler` — зависимость react-dom, включён явно. RTK включён, иначе он остался
бы в main и тянул redux/immer/reselect из `react`-чанка кросс-чанком (работает, но state-стек
размазан по двум чанкам без выгоды). `use-sync-external-store` (крошечный shim react-redux) не
матчится — либо останется в main, либо Rollup утащит его в `react` как эксклюзивную зависимость;
на критерий не влияет.

3.4. `npm run build` после правки — зафиксировать размеры ВСЕХ чанков (`index`, `charts`, `react`
+ gzip) в отчёте кодера. Критерий задачи — **обязательный**: warning build'а ИСЧЕЗАЕТ, т.е. main
< 500 kB. Ожидание: `react` заберёт из main ~200–280 kB (react+react-dom+scheduler ≈ 190–230 kB,
RTK-стек ≈ 45–60 kB) → main ≈ 250–330 kB с большим запасом (было 500.89).

3.5. Рантайм-смоук кросс-чанковой связности (ручной): `npm run preview` → браузер: `/` рендерится;
`/financial_plan` → выбрать объект → «+ Вариант финансирования» → заполнить → «Сохранить объект»
→ doughnut и графики периодов отрисовываются; консоль браузера без ошибок (ESM-циклы чанков
`index` ⇄ `react` ⇄ `charts`). Если браузерная сессия недоступна — кодер ЯВНО отмечает это в
отчёте («preview-смоук не выполнен, перенос на ревью/пользователя»). `npm test`, `npm run
typecheck`, `npm run lint` — зелёные.

## Вне скоупа

- Остальные микро-замечания того же ревью НЕ делать здесь (каждое — отдельная работа):
  - debounce-flush персиста на `beforeunload`;
  - `void`-хаки в тестах/виджетах;
  - дедуп `EMPTY_VARIANTS` в `src/features/object-passport/model/useObjectPassport.ts` (строка 48
    и аналоги в других хуках);
  - a11y-замечания;
  - прочие чанки-сплиты сверх двух согласованных (`charts`, `react`) — например tanstack-чанк,
    общий «vendor» — и поднятие `chunkSizeWarningLimit`: не делать самовольно, см. «Риски» п.3;
  - перевод компонентов графиков на React.lazy/Suspense (решено против — задача 3.1);
  - обновление версий chart.js/react-chartjs-2 и любых зависимостей;
  - правки хука `useObjectPassport.ts` (даже строку 90–93 комментария — не трогать).
- Изменение `src/test/setup.ts` (мок react-chartjs-2), `src/shared/ui/chart/**`.
- Форматирование файлов целиком, переименования, миграции/персист.

## Критерии готовности

- [x] Задача 1: новый тест в `src/test/objects-page.test.tsx` зелёный; `npm test` — 170 зелёных;
      санити: без `keepDefaultValues: true` тест падает (проверено, правка возвращена).
      **Выполнено: коммит `3094f1d`, ревью pass.**
- [x] Задача 2: `npm test` (170), `npm run typecheck`, `npm run lint` — зелёные; ручная dev-проверка
      h1: посимвольное обновление при вводе имени, имя выбранного объекта в h1 на месте.
      **Выполнено: коммит `f016878`, ревью pass.**
- [ ] Задача 3: `npm run build` — warning build'а исчезает (main < 500 kB); размеры ВСЕХ чанков
      до/после зафиксированы в отчёте кодера (до: `index` 500.89 kB; после: фактические для
      `index`/`charts`/`react` + gzip); preview-смоук пройден или явно отмечен как недоступный
      (перенос на ревью/пользователя); `npm test` (170), typecheck, lint — зелёные.
- [x] Коммиты задач 1–2: `test(pages/objects): …`, `fix(pages/objects): …` (`3094f1d`, `f016878`).
- [ ] Коммит задачи 3: `chore(build): …` с упоминанием двух vendor-чанков; рабочее дерево после
      серии — чистое.

## Риски и замечания

1. **Тест задачи 1 и formatThousands**: `estimate` заливается строкой `'10000000'` (String(number)
   в `objectToFormValues`, useObjectPassport.ts строка 52), DOM показывает `formatThousands` →
   `'10 000 000'` (`InputWrapper.tsx` строка 40). Ассертить форматированное значение. `name` без
   цифр — не форматируется. Если RTL споткнётся о `getByDisplayValue` нескольких одинаковых значений
   (например значения в двух разделах) — уточнить запрос через `getAllByDisplayValue(...).length`.
2. **Тайминг effect теста**: `fireEvent.change` обёрнут в `act` — dispatch → ре-рендер → effect
   `form.reset` выполнятся синхронно до следующего assert, отдельный `waitFor` не нужен. Если вдруг
   флакнет (порядок commit/effect) — обернуть последнюю пару ассертов в `waitFor` (импорт уже есть).
   Персист-middleware (debounce 300 мс) не мешает: тест чистит `localStorage` в начале/конце,
   таймер переживает тест, но следующий тест делает `clear` первым делом.
3. **Размер/критерий**: первая попытка подтвердила механику — `charts` = 193.88 kB отделился,
   но `index` остался **500.89 kB** (превышение 0.89 kB над лимитом 500) — потому добавлен
   react-чанк. Ожидание после обеих веток: main ≈ 250–330 kB (запас большой). Если main всё же
   ≥ 500 kB — СТОП: не поднимать `chunkSizeWarningLimit` и не добавлять третьи vendor-чанки
   самовольно; сообщить оркестратору фактические цифры для решения.
4. **Кросс-чанковая связность** (рантайм не меняется — чисто сборочный сплит, но импорты становятся
   межчанковыми): `index` ⇄ `react`, `index` ⇄ `charts`, `charts` → `react` (react-chartjs-2
   импортирует react) — взаимные ESM-импорты чанков. Обычно ок (hoisted bindings); TDZ-ошибка
   инициализации проявляется только в рантайме, тестами jsdom не ловится → обязателен смоук 3.5
   в браузере; если сессия недоступна — явная отметка в отчёте и смоук на ревью/у пользователя.
5. **Фикс задачи 2 не покрыт автотестом**: live-update h1 при вводе (`isCreating`) намеренно
   не добавляем — атомарность постановки; закрепление — ручная проверка 2.3. Если потребуется
   регрессионный тест — отдельным шагом отдельного плана.
6. `app-router.test.tsx` (строка 10) и новый тест задачи 1 ассертят текст h1 — оба устойчивы к
   правке 2.1 (substring + template string). Если RTL-матчинг `getByText` в задаче 1 всё же
   задвоится из-за пробелов — нормализовать точную строку fixture-имени без лишних символов.
