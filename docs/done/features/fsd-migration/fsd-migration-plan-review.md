# Ревью: план `fsd-migration-plan.md` — вердикт rework

## Итог ревью

Реализация выполнена качественно и близко к плану: все 10 этапов на месте, FSD-скелет и направление импортов выдержаны, конфиги (vite/ts/eslint, `firebase.json → dist`, `.firebaserc` нетронут) соответствуют плану 3.2/3.3, вне скоупа не тронуто (`master`/`legacy` = 7955576, версия 0.1.0, заглушки «Consolidation Page»/«Модель продаж», firebase SDK убран, README не изменён). Все 11 golden-формул 6.4 сверены с legacy-кодом ветки `legacy` построчно — порты faithful, включая квирки (алфавитное сравнение месяцев, sparse-массивы и свойство `-1` в `connectCostsAndRevenue`, NaN-течение, коэрциции); золотые числа цепочек (112 500 / 11 762 500 / 37 563 / 12 135 / 11 781 100 / автопродажи [0, 3M, 6M, 9M] + 2 650 000) пересчитаны вручную — совпадают. Миграция localStorage реализует вариант A: `savedState` read-only (закреплено тестом), fixture-тест полного legacy-JSON — есть, NaN→0 нормализация — есть. Проверки кодера подтверждены мной: build ✓ (671 kB warning — см. замечания), test ✓ 27 файлов / 166 тестов, lint ✓ 0, typecheck ✓, strict TS без `any`/`@ts-ignore` в коде приложения (проверено grep'ом). Заявленные отклонения 1–8 проверены и признаны разумными, кроме двух, породивших проблемы №4 и непоследовательности с отклонением 3 (см. ниже).

**Не принято — возврат на исправление по 4 проблемам ниже:** одна критическая (JSX-комментарий в `index.html` попадает в прод-сборку и рендерится на странице), три «стоит поправить» (потеря базовых стилей десктоп-меню Header, не-мемоизированный селектор с dev-warning в тестах, undeclared widget→widget импорт вопреки явному запрету плана 2.4).

---

## Проблемы

1. **[Критично] JSX-комментарий в `index.html` попадает в прод-бандл и рендерится на странице.**
   Файл: `index.html`, строка 9: `{/* title — дословно из legacy public/index.html (с пробелами) */}`.
   `{/* */}` — не комментарий HTML, а literal text; Vite переносит его в `dist/index.html` как есть
   (проверено: строка присутствует в свежем `npm run build`). HTML-парсер встречает непробельный
   текст внутри `<head>` → parse error → текст выносится в `<body>`, т.е. на каждой странице
   приложения пользователь видит строку `{/* title — дословно из legacy public/index.html (с пробелами) */}`
   над контентом React. Нарушение плана §7 (этап 1.4: чистый корневой шаблон) и критерия «визуальный паритет».

2. **[Стоит поправить] Десктопное меню Header теряет базовые стили legacy.**
   Файлы: `src/widgets/layout/ui/Header.tsx`, строки 25–26, 52 — ссылки используют глобальный класс
   `header__menu__list__point`; базовые стили класса из legacy (`src/css/header.css`: `text-decoration: none; letter-spacing: 1px; padding: 5px; color: rgb(28, 32, 51)`) не перенесены ни в
   `common.css`, ни в `Header.module.css` как глобальные. Аналогичный блок `.menuListPoint`
   (`Header.module.css`, строка 26) определён, но нигде не применяется — мёртвый CSS.
   Проверено grep'ом: `header__menu__list__point` в стилях присутствует только в hover-группе
   (`common.css:172`). Результат: пункты десктоп-меню без отступов/letter-spacing — нарушение
   критерия приёмки «визуальный паритет» (план §9, риск №6).

3. **[Стоит поправить] Не-мемоизированный селектор в `useObjectPassport` — лишние ререндеры + dev-warning в тестах.**
   Файл: `src/features/object-passport/model/useObjectPassport.ts`, строки 64–66:
   `useSelector(state => chosenObjectId ? selectVariantsByObjectId(state, chosenObjectId) : [])` —
   fallback `[]` создаёт новую ссылку при каждом вызове; react-redux 9 печатает
   «Selector unknown returned a different result…» (виден в `npm run test`, тест 
   `src/test/objects-page.test.tsx`). План требует контроля производительности рендеринга (§2.4, раздел 12 ревью-критерии).
   Селектор-то мемоизирован (`createSelector`), ломается именно fallback-массив.

4. **[Стоит поправить] Widget→widget импорт вопреки явному запрету плана; не заявлено как отклонение.**
   Файл: `src/widgets/object-passport-form/index.tsx`, строка 4: `import { ObjectSelector } from '@widgets/object-selector'`.
   План §2.4: «импорт «наверх» и между модулями одного слоя … запрещён». Кодер сам процитировал
   этот запрет как обоснование отклонения 3 (перенос `EstateTypeFields` в features), но здесь
   тот же запрет нарушен без указания в отчёте. По §7.3/7.2 композицию (`object-selector` +
   `object-passport-form` + кнопка «Далее») должна собирать страница `pages/objects`.
   eslint-правила (`eslint.config.js`) кросс-импорты внутри widgets не ловят — правило только про pages/app.

---

## Требуемые исправления

1. **`index.html`**: удалить строку-комментарий `{/* title — ... */}` полностью (текст пояснения — в commit message, не в HTML). `<title> RocketPocket </title>` с пробелами оставить как есть. Проверить, что в файле не осталось других JSX-артефактов (поиск `{/*`).
2. **Header**: перенести базовые стили `.header__menu__list__point` из legacy `header.css` в доступное по имени место — либо добавить селектор именно с такими именами классов в `src/app/styles/common.css` (`.header__menu__list__point { text-decoration: none; letter-spacing: 1px; padding: 5px; color: rgb(28, 32, 51); }`), либо применить в `Header.tsx` модульный класс `styles.menuListPoint` (допустив его сочетание с глобальными `chosen_menu_point`). Вариант с глобальным именем в `common.css` предпочтительнее для паритета hover/`chosen_menu_point`-каскада. Проверить, что `Header.module.css` не остался с неиспользуемым `.menuListPoint` в первом варианте.
3. **useObjectPassport**: заменить fallback `[]` на стабильную ссылку — вынести константу уровня модуля `const EMPTY_VARIANTS: FinancingVariant[] = []` (или вернуть `null` и обработать). Убедиться, что dev-warning «Selector unknown returned a different result» исчез из `npm run test`.
4. **Композиция object-selector**: перенести рендер `<ObjectSelector passport={passport} />` из `widgets/object-passport-form` на страницу `pages/objects/index.tsx` (структура firstHalf: селект + форма паспорта + условная кнопка «Далее» — сохранить; можно оставить обёртку-секцию в виджете, но без импорта других виджетов, либо рендерить секцию прямо на странице). Альтернатива — если принято решение, что widget→widget допустимо: зафиксировать это как отклонение №9 в коммите и (рекомендуется) добавить в `eslint.config.js` запрет `@widgets/**` внутри `src/widgets/**` (кроме index.ts barrel'ов), чтобы правило не «просело» на будущее. Выбранный вариант оформить явно.

После правок: прогон `npm run build`, `npm run test`, `npm run lint`, `npm run typecheck` — все зелёные; коммит один (`fix: review fixes …` или аналогичный), пуши нет.

## Критерии перепроверки

- [ ] `dist/index.html` (после `npm run build`) не содержит `{/*`, `<head>` без посторонних текстовых узлов.
- [ ] В репо нет `{/*` ни в одном `.html` (grep по корню, кроме `node_modules`).
- [ ] `npm run build` зелёный.
- [ ] `npm run test` зелёный (27 файлов / 166 тестов; допустимо изменение счётчика только из-за новых тестов) и **stderr без** «Selector unknown returned a different result».
- [ ] `npm run lint` — 0 ошибок; `npm run typecheck` — зелёный.
- [ ] `src/widgets/object-passport-form/index.tsx` не содержит импортов `@widgets/*` (grep).
- [ ] Базовые стили меню применяются: класс `header__menu__list__point` с `padding: 5px` находится в собранном CSS (`dist/assets/*.css`) и/или модульный класс реально в разметке Header.
- [ ] Приёмочная ручная проверка не регрессирует: `savedState` по-прежнему не пишется (тест `persistence.test.ts` «legacy savedState мигрируется…» зелёный), золотые числа таблиц (37 500 / 112 500 / 12 135 / 11 781 100) на месте (`fin-plan-tables.test.tsx`).
- [ ] Тексты Footer/заглушек/404 не изменены; версия 0.1.0 и «Версия 0.9.3 (Beta)» сохранены.

## Вне скоупа ревизии

- Не трогать формулы и golden-тесты (`entities/*/lib/*.test.ts`, `src/test/*`) — их не менять наполнение; правки только кода-потребителя.
- Не «улучшайзить» миграцию/персистентность (`legacy-migration.ts`, `preloadedState.ts`, `persistState.ts`) — они прошли сверку 1:1.
- Не менять бизнес-тексты README, версию пакета, `.firebaserc`, ветки `master`/`legacy`.
- Не вводить редизайн, новые цвета, английские тексты UI.
- Не добавлять новые зависимости и не поднимать версии (включая `@types/node`).

---

## Замечания «на будущее» (не блокируют приёмку)

- **Debounce-персист 300 мс**: закрытие вкладки < 300 мс после последнего действия теряет запись (legacy писал setItem синхронно на каждый экшен). Рекомендация: flush-запись по `visibilitychange`/`beforeunload` в `persistState.ts`.
- **Размер бандла**: `dist/assets/index-*.js` ≈ 695 kB (warning Vite). На будущее — `manualChunks`/динамический импорт chart.js.
- **Мелкий мёртвый код**: `void activeVariant;` в `widgets/financing-sources-form/index.tsx:22` (лишний destructuring), `void state;` в `persistState.ts:117` (пересчитать `state` только в ветке `delayMs <= 0`), markdown-артефакт « **затем**» в комментарии `chains.ts:123`.
- **`activeVariant` useMemo** (`useFinancingVariant.ts:220`) зависит от стабильного объекта `form` (не от значений полей) — при вводе имени в черновике memo может устареть; на сценарии страницы некритично (draft читает `form.state.values` напрямую в `saveVariant`), но при расширении использования — источник stale-данных.
- **a11y**: у полей площадей/наценок (`EstateTypeFields`) нет пар label↔input — паритет с legacy (там тоже были разорваны через `htmlFor` на несуществующий id); если поднимать доступность — сделать отдельной фичей, не в этой ревизии.
- **`@types/node ^26` при Node 24** — минорное расхождение версий типов; работает (используются `node:url`).
- **meta description** в `index.html` — добавление, которого не было в legacy `public/index.html`; безвредно, но формально это «новое», — оставлено без замечаний.

## Подтверждённые факты ревью (для передачи кодеру)

- Прогоны ревьюера (Windows, Node 24.15.0): `npm run test` → 27 passed / 166 passed; `npm run build` → OK (единственный warning — размер чанка); `npm run lint` → 0; `npm run typecheck` → 0.
- Сверка с legacy-снапшотом (ветка `legacy`): структура объекта (`general.name.value`…, плоские `flats…parking`, `variantsOfFinancing`, UI-флаги) и варианта (`estimate/buildingArea/revenue/costOfAttractiveResources` top-level, `rate` внутри источников, `deficiteOfFinancing`, `availableEscrowResource.percentOfSales = "100"`) совпадает с картой `legacy-migration.ts` и fixture-тестом; fixture численно согласован (112 500 → цены 12 135/11 124/10 618).
- Золотые числа пересчитаны вручным прогоно формул 6.4 №№1–9, 11 — расхождений с legacy нет (включая ветку 2 `connectCostsAndRevenue` со «свойством −1» и «дырками» эскроу-массива).
- Отклонения 1, 2, 4, 5, 6, 7, 8 из отчёта кодера — подтверждены и приняты; отклонение 3 (`EstateTypeFields` → features) принято, но делает проблему №4 (реальный widget→widget импорт) непоследовательной — исправить одним из двух путей из раздела «Требуемые исправления».
