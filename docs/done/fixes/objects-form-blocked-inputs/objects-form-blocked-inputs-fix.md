# Багфикс: заблокированный ввод в формах — отсутствующие подписки TanStack Form (объекты + финплан)

## Цель

Общий багфикс «формы заблокированного ввода из-за отсутствующих подписок TanStack Form» —
**две страницы**, у всех симптомов **одна корневая причина**.

Страница объектов (`/`):
1. в поле «Краткое описание объекта» (textarea) не удаётся ничего ввести;
2. заблокирован ввод в поля «В том числе (м²)» по 5 типам недвижимости (+ наценки шага 2).

Страница финплана (`/financial_plan`):
3. в режиме создания варианта заблокирован ввод в «Название варианта финансирования» и в 5 источников
   (собственные средства, кредиты, инвесторы).

Причина всех пунктов: компоненты форм читают `form.state.values` при рендере, но не подписаны на
изменения стора TanStack Form — обновление через `form.setFieldValue` не вызывает ре-рендер, и React
восстанавливает прежнее DOM-значение контролируемого инпута после каждого ввода.
Починка — реактивные подписки `form.Subscribe` на изменяемые инпуты, минимальным диффом;
хуки-машины состояния и общие UI-компоненты не менять.

## Контекст

- Стек: React 19, `@tanstack/react-form` **1.33.6** (проверено в `node_modules/@tanstack/react-form/package.json`),
  zod 4, TS strict, Vitest 3 + Testing Library. Конвенции: `OPENCODE.md` (§«Соглашения по правкам» — минимальные правки).
- Затрагиваемые файлы:
  - `src/features/object-passport/ui/ObjectPassportForm.tsx` — форма шага 1 (оба заявленных бага здесь);
  - `src/widgets/object-markup-form/index.tsx` — шаг 2 той же страницы, тот же дефект (наценки «Рентабельность, %»);
  - `src/widgets/financing-sources-form/index.tsx` — форма источников `/financial_plan`, тот же дефект
    (имя варианта + 5 источников);
  - `src/test/objects-page.test.tsx`, `src/test/fin-plan-sources.test.tsx` — регрессионные тесты.
- Хуки-машины НЕ менять (их event-time чтения корректны):
  - `src/features/object-passport/model/useObjectPassport.ts` — `nextStep`/`save`/`calculate` читают
    `form.state.values` **в момент клика** (стором актуален всегда); сломан только рендер-снапшот.
  - `src/features/financing-variant/model/useFinancingVariant.ts` — `getNameHandler`/`getSourceValueHandler`
    уже корректно пишут в стор через `form.setFieldValue`; хендлеры и `saveVariant` не трогать.

### Диагноз (подтверждён статически, по коду и node_modules)

- `useForm` в версии 1.33.6 **не подписывает** компонент на стор: в
  `node_modules/@tanstack/react-form/dist/esm/useForm.js` подписок на уровне хука нет —
  ре-рендеры происходят только через `<form.Field>` (внутренний `useField` → `useSelector(field.api.store)`)
  и `<form.Subscribe>` (`LocalSubscribe` → `useSelector(form.store, selector)`, дефолтное сравнение `===`).
- В `ObjectPassportForm.tsx`: `const values = form.state.values` (строка 32) — снапшот на момент рендера.
  - textarea описания (строки ~126–136): `onChange → form.setFieldValue('detailedDescription', …)` — стор
    обновляется, ре-рендера нет → React, по семантике контролируемых инпутов, откатывает DOM-значение
    к последнему закоммиченному (пустому) → «ввести ничего нельзя».
  - поля площадей (строки ~109–122 → `EstateTypeFields` в `src/features/object-passport/ui/EstateTypeFields.tsx`):
    `onChange → form.setFieldValue('areas.${key}', …)` — та же механика, тот же симптом.
- Поля name / estimate / totalArea работают, потому что рендерятся через `<form.Field>` с `field.handleChange`.
- Почему это не поймали тесты: golden-тест (`src/test/objects-page.test.tsx`) заполняет поля через
  `fireEvent.change` (DOM-значение ставится напрямую, откат React не ассертится), значения textarea и
  площадей тест не проверяет, а `nextStep`/`save` читают стор вовремя — числа в персисте корректны.
- Корректность подписки по площадям: form-core `setBy` (`node_modules/@tanstack/form-core/dist/esm/utils.js`,
  строки 16–48) полностью иммутабелен — при `setFieldValue('areas.flats', …)` ссылка объекта
  `values.areas` меняется → селектор `state => state.values.areas` с `===`-сравнением даст ре-рендер.
  Для `detailedDescription` (строка) — тем более.

### Тот же дефект на второй странице (включён в скоуп решением пользователя — «Туда же в один заход»)

- `src/widgets/financing-sources-form/index.tsx` (страница `/financial_plan`): имя варианта (строки 44–53)
  и 5 источников (строки 55–74) читают `form.state.values` и обновляются через `form.setFieldValue`
  (`src/features/financing-variant/model/useFinancingVariant.ts`, `getNameHandler`/`getSourceValueHandler`)
  → в режиме создания варианта ввод заблокирован так же. Фикс — задача 3.

## Задачи

1. **Форма шага 1** — `src/features/object-passport/ui/ObjectPassportForm.tsx`
   - Удалить `const values = form.state.values;` (после правок использоваться не будет).
   - Блок textarea + счётчик обернуть в подписку (значение и onChange берём из подписки):
     ```tsx
     <form.Subscribe selector={state => state.values.detailedDescription}>
       {description => (
         <>
           <TextArea
             id="detailedDescription"
             className="app_input"
             placeholder="Краткое описание объекта"
             maxLength={1000}
             value={description}
             onChange={event => form.setFieldValue('detailedDescription', event.target.value)}
             name="detailedDescription"
             disabled={!isCreating}
           />
           <small id="areaSmall">{description.length}/1000</small>
         </>
       )}
     </form.Subscribe>
     ```
   - Список площадей обернуть в подписку:
     ```tsx
     <form.Subscribe selector={state => state.values.areas}>
       {areas => (
         <EstateTypeFields
           include="always"
           values={areas}
           isAreaError={passport.isAreaError}
           disabled={!isCreating}
           title={<>В том числе (м<sup>2</sup>)<span className="required_to_fill">*</span> : </>}
           onChange={(key, value) => {
             form.setFieldValue(`areas.${key}`, passport.sanitizeNumberField(value));
           }}
         />
       )}
     </form.Subscribe>
     ```
   - `EstateTypeFields.tsx` НЕ менять. Импорты не добавляются (`Subscribe` — метод `form`).
   - Результат: ввод в textarea и в 5 полей м² работает, счётчик «N/1000» обновляется.

2. **Форма шага 2 (та же страница)** — `src/widgets/object-markup-form/index.tsx`
   Тот же корневой дефект: наценки читают `passport.form.state.values.markups` и обновляются через
   `setFieldValue` — после «Далее» ввод в «Рентабельность, %» заблокирован.
   - Вокруг контейнера `<form action="" className="objects-page__form">` добавить подписку площадей
     (используется обоими списками как `areaValues`):
     ```tsx
     <passport.form.Subscribe selector={state => state.values.areas}>
       {areas => (
         <form action="" className="objects-page__form"> … </form>
       )}
     </passport.form.Subscribe>
     ```
     и заменить оба `areaValues={passport.form.state.values.areas}` на `areas`.
   - Первый `<EstateTypeFields>` (наценки) дополнительно обернуть во вложенную подписку
     `<passport.form.Subscribe selector={state => state.values.markups}>` → `values={markups}`;
     `onChange` оставить как есть (`form.setFieldValue('markups.${key}', …)`).
   - Второй список (цены, `values={passport.prices}`) — локальный стейт хука, реактивен; оставляем.
   - Кнопки/остальное не трогать.

3. **Форма источников финплана** — `src/widgets/financing-sources-form/index.tsx` (страница
   `/financial_plan`; тот же корневой дефект, решаем этим же паттерном)
   - Удалить `const values = form.state.values;` (строка 17) — оба места использования уйдут под подписки.
   - Имя варианта + связанная с ним кнопка «Сохранить объект» — перенести в одну подписку (кнопка
     в текущем коде висит вне, её условие `formName && deficitDefault >= 0 && isCreating` должно
     переоцениваться именно по вводу имени):
     ```tsx
     <form.Subscribe selector={state => state.values.name}>
       {name => (
         <>
           <InputWrapper
             wrappingTagClass="create-variant-form__input-wrapper"
             inputClass="app_input"
             inputValue={name}
             onChange={event => controller.getNameHandler(event.target.value)}
             disabled={!isCreating}
           >
             <label>Название варианта финансирования</label>
             <small className="percents-of-totalValue required_to_fill">обязательно к заполнению</small>
           </InputWrapper>
           {name && deficitDefault >= 0 && isCreating ? (
             <Button
               className="app_button big_button light_blue_button"
               onClick={controller.saveVariant}
             >
               Сохранить объект
             </Button>
           ) : null}
         </>
       )}
     </form.Subscribe>
     ```
     удалить старые `const formName = values.name;` (строка 21) и старый блок кнопки (строки 91–98).
   - Источники: обернуть весь блок `{SOURCE_KEYS.map(…)}` (строки 55–74) в подписку
     `<form.Subscribe selector={state => state.values.sources}>{sources => …}</form.Subscribe>`
     и заменить `values.sources[key]` на `sources[key]` (строки 56 и 65); `onChange` оставить
     как есть (`controller.getSourceValueHandler(key)(event.target.value)`).
   - Не трогать: «Общий объём» и «Дефицит» (disabled, реактивность от локального стейта/пропов),
     проценты (`countPercentsOfEstimate` — пересчитаются на ре-рендере подписки), `void activeVariant`.
   - Хук `src/features/financing-variant/model/useFinancingVariant.ts` НЕ менять.
   - Результат: в режиме создания имя и 5 источников вводятся; проценты и дефицит ведут себя как в
     существующем тесте `fin-plan-sources.test.tsx` (дефицит №11 не сломать).

4. **Регрессионные тесты** — реальные вводы через `userEvent.type`
   (`fireEvent` маскирует баг — он ставит DOM-значение напрямую; `userEvent` эмулирует нажатия
   и падает на откате React). Существующие тесты не менять. Все новые тесты ДО фикса падают
   (подтверждение диагноза), ПОСЛЕ — зелёные.
   - **A/B (объекты)** — `src/test/objects-page.test.tsx`:
     - Тест A (шаг 1): `userEvent.setup()`; клик по `getByText('+ Новый объект')` (иначе поля
       `disabled` и userEvent не введёт); `userEvent.type` в `getByPlaceholderText('Краткое описание объекта')`
       «Тест» → `toHaveValue('Тест')` и `getByText('4/1000')`; `userEvent.type(screen.getAllByRole('textbox')[3]!, '700')`
       (flats — порядок: name, estimate, totalArea, 5 площадей, textarea; при <4 цифр `formatThousands`
       не вставляет пробел) → `toHaveValue('700')`; заполнить name/estimate/totalArea, клик «Далее» →
       появляется «Рентабельность, %» (значения не потерялись после ре-рендеров).
     - Тест B (шаг 2): довести форму до шага 2, `userEvent.type` в первый инпут списка
       «Рентабельность, %» (через `within(screen.getByText('Рентабельность, %').closest('ul')!).getAllByRole('textbox')`)
       «20» → `toHaveValue('20')`; клик «Рассчитать» → появляются цены (`getByDisplayValue`, формат как
       в золотом тесте).
   - **C (финплан)** — `src/test/fin-plan-sources.test.tsx` (следовать конвенциям файла:
     fixture `goldenObject`, `makePreloaded()`, `renderFinPlanWithObject()`, хелпер
     `sourceInput(label)`; порядок текстбоксов: [Общий объём (disabled), name, own, bank, escrow,
     invA, invB, дефицит]):
     - `userEvent.setup()`; `userEvent.selectOptions(screen.getAllByRole('combobox')[0], goldenObject.id)`;
       клик `getByText('+ Вариант финансирования')` (поля включаются: `disabled={!isCreating}`).
     - `userEvent.type(sourceInput('Название варианта финансирования'), 'Вариант-1')` →
       `toHaveValue('Вариант-1')`; `userEvent.type(sourceInput('Собственные средства'), '3000000')` →
       `toHaveValue('3 000 000')` (инпут показывает форматированное значение); появляется
       `getByText('Сохранить объект')` (условие `name && deficit ≥ 0 && isCreating` переоценивается
       ре-рендером подписки — сквозной assert, что имя реально удержалось).
     - Если userEvent споткнётся на переформатировании числа между нажатиями — заменить значение
       на '300' (без пробелов-разделителей), assert `toHaveValue('300')`; дефицит-логику тест не ассертит.
   - Результат: `npm test` зелёный целиком.

5. **Верификация** — `npm test`, `npm run typecheck` (`tsc -b`), `npm run lint` — без новых ошибок.

## Вне скоупа

- Любой рефакторинг хуков (`useObjectPassport.ts`, `useFinancingVariant.ts`), `EstateTypeFields.tsx`,
  `InputWrapper`, `TextArea`, zod-схем (`object-passport/model/schema.ts`,
  `financing-variant/model/schema.ts`), CSS, миграции/персиста.
- Прочие виджеты/формы с потенциальными ре-рендер-квирками TanStack Form — при обнаружении фиксировать
  отдельным багфиксом, не смешивать с этим диффом (см. «Риски», п.4).
- h1-заголовки страниц вне форм (косметика того же корня; см. «Риски», п.2).
- Форматирование/переформатирование файлов целиком.

## Критерии готовности

- [ ] В dev-сервере (`npm run dev`) на `/`: «+ Новый объект» → текст вводится в «Краткое описание объекта»,
      счётчик N/1000 тикает; вводятся все 5 полей м²; «Далее» → вводятся наценки, «Рассчитать» даёт цены и бюджет.
- [ ] На `/financial_plan`: выбранный объект → «+ Вариант финансирования» → вводится «Название варианта
      финансирования» и значения источников; дефицит пересчитывается (№11); появляется «Сохранить объект»;
      сохранение создаёт вариант (проверить селект варианта + doughnut).
- [ ] После выбора существующего объекта/варианта поля по-прежнему `disabled` (паритет legacy); описание
      объекта и данные варианта загружаются из модели (ре-рендер по подписке при `form.reset` —
      ссылки `values.areas`/`values.*` меняются).
- [ ] Значение описания попадает в сохранённый объект (`save` не менялся; проверить в localStorage v2-снапшоте).
- [ ] Новые тесты A/B/C зелёные; `npm test`, `npm run typecheck`, `npm run lint` — чисто.

## Риски и замечания

1. `userEvent.type` на контролируемых инпутах с `formatThousands`: при вводе ≥4 цифр onChange получает
   строку с пробелом, санитизация её вырезает — проверено существующей логикой (estimate работает в
   проде; `fin-plan-sources.test.tsx` подтверждает отображение `3 000 000`). В тестах ассертить
   форматированное значение (`'3 000 000'`); запасной вариант — значения < 1000 (`'700'`, `'20'`, `'300'`).
2. Косметика того же корня, НЕ чинить в этом багфиксе: h1 на странице объектов
   (`src/pages/objects/index.tsx`, строка 23) читает `passport.form.state.values.name` — обновляется
   только при очередном ре-рендере страницы, а не при вводе (в legacy обновлялся сразу). Мини-фикс
   при желании: обернуть имя в `<passport.form.Subscribe selector={s => s.values.name}>`.
3. Страница — Not git repo в воркспейсе (`Is directory a git repo: no`): проверку «до/после» делать
   запуском тестов на текущем коде (новые тесты должны упасть), затем после фикса — зелёными.
4. Строго не расширять: если при реализации обнаружатся ещё ре-рендер-квирки TanStack Form в других
   виджетах (тот же паттерн «читаю `form.state.values` в рендере») — зафиксировать отдельным багфиксом,
   в этот дифф не тащить.
