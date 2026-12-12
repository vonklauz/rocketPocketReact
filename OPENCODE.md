# OPENCODE.md — справка по проекту для ИИ-агентов

## Что это за проект

**RocketPocket** (`rocket-pocket_react`, версия 0.1.0) — SPA на React для финансового
планирования строительных проектов (девелопмент). Пользователь создаёт «объект
строительства» (смета, площадь, типы недвижимости), формирует варианты финансирования
(собственные средства, эскроу-кредит, банковский кредит), строит графики затрат и продаж,
анализирует стоимость привлечённых ресурсов, консолидированный график и дефицит/профицит
финансирования. Приложение в бета-статусе, интерфейс полностью на русском языке.

См. `README.md` — там описан бизнес-процесс пользования приложением (порядок заполнения
данных и смысл вычислений). Перед правками бизнес-логики он обязателен к прочтению.

## Технологический стек

- Create React App v3 (`react-scripts` **3.1.2**, webpack 4) — проект 2019 года, НЕ эжектирован.
- React **16.9**, в основном **class components**, хуки почти не используются.
- Redux **4** (классический `createStore`, БЕЗ middleware/thunk), react-redux 7.
- react-router-dom **5** (`BrowserRouter`, `Switch`).
- chart.js 2 + react-chartjs-2 — графики (Line, Doughnut).
- immutability-helper — для иммутабельных обновлений состояния.
- firebase 10 — только SDK-инициализация; Firestore/RTDB **не используются**.
  Firebase задействован лишь как **хостинг** (`firebase.json` → папка `build/`,
  проект `rocketpocket-d57a8` в `.firebaserc`, алиас `RP`).
- prop-types, redux-devtools (в dev).

## Команды

| Команда | Что делает |
|---|---|
| `npm start` | dev-сервер CRA |
| `npm run build` | production-сборка в `build/` (её раздаёт Firebase Hosting) |
| `npm test -- --watchAll=false` | все тесты (Jest из react-scripts) |
| `npm run eject` | выкинуть CRA-конфиг в проект (НЕ делать без явного запроса пользователя) |

### ⚠️ Критично: окружение (проверено)

Установлен **Node 24**, а `react-scripts` **3.1.2** содержит webpack 4, который для
хэширования использует md4 — на новых версиях Node он недоступен, и `npm start` /
`npm run build` / `npm test` падают с ошибкой
`error:0308010C::digital envelope routines::unsupported` (`ERR_OSSL_EVP_UNSUPPORTED`).
Проверка `node -e "crypto.createHash('md4')"` без флага падает, с флагом — работает.
Перед запуском любой из этих команд выставлять:

```powershell
# PowerShell
$env:NODE_OPTIONS="--openssl-legacy-provider"
```

```bash
# bash
export NODE_OPTIONS=--openssl-legacy-provider
```

Не «чинить» это апгрейдом react-scripts/webpack — миграция CRA3→CRA5 меняет всю
систему сборки и согласуется с пользователем отдельно.

## Архитектура

### Точка входа и роуты

`src/index.js` — монтирование React, провайдер стора, роутинг:

| Путь | Компонент | Назначение |
|---|---|---|
| `/` | `src/components/objectsPage/index.jsx` | Паспорт объекта: смета, площади по типам недвижимости, наценки, цены реализации |
| `/financial_plan` | `src/components/finPlanPage/index.jsx` | Ядро приложения: варианты финансирования, периоды строительства и продаж, таблицы, графики |
| `/charts_consolidation` | `src/components/consolidationPage/index.jsx` | Заглушка (stub) — не реализована |
| `/under_construction` | `src/components/UnderConstructionPage.jsx` | Страница-заглушка |
| `*` | `src/components/Error.jsx` | 404 |

`src/App.js` — каркас (Header/Footer + children-роутинг), в `componentDidMount`
загружает persisted-состояние из localStorage.

### Состояние и данные

- Стор: `src/store.js` (Redux DevTools compose только в dev).
- Действия: `src/actions/actionCreator.js` — `ADD_OBJECT`, `DELETE_OBJECT`,
  `UPDATE_OBJECT`, `LOAD_OBJECT`, `REMEMBER_CHOSEN_DATA`.
- Редьюсер `src/reducers/loadedObjects.js` — единственный подключённый
  (`combineReducers` в `src/reducers/index.js`). Ключ `state.loadedObjects` —
  словарь объектов строительства `id → объект`.
- **Персистентность — только localStorage**, ключ `savedState`. Редьюсер сам пишет
  в localStorage как side-effect (это осознанный упрощённый подход проекта).
  Выбранный объект/вариант — ключ `chosenData`.
- Firebase инициализируется в `src/index.js` (`initializeApp`), но как база данных
  не используется — не добавлять вызовы БД, не «чистить» конфиг без согласования:
  `databaseURL` там исторический.

### Модель данных объекта строительства (упрощённо)

Каждая запись в `loadedObjects` содержит:
`general` (name, estimate, totalArea, m2CostPrice,
revenueExcludingCostOfBorrowedResources...), пять типов недвижимости
(`flats`, `offices`, `tradeArea`, `storages`, `parking` — по area/markup/price),
флаги (isCreating, isChosenObject, isShownSecondPart...) и варианты финансирования
(`variantsOfFinancing`), внутри которых периоды строительства/продаж, графики затрат,
источники средств (ownFunds, escrowCredit, bankCredit), costOfAttractiveResources и т.д.
Точная структура — в конструкторах состояний `objectsPage/index.jsx` и `finPlanPage/index.jsx`.

## Структура каталогов

```
src/
  index.js                 # вход: роуты, провайдер стора, initializeApp firebase
  App.js                   # каркас Header/main/Footer
  store.js                 # createStore
  constants.js             # типы экшенов
  actions/actionCreator.js # action creators
  reducers/                # index (combineReducers), loadedObjects, savedChosenData
  components/
    commonComponents/      # Button, Input, InputWrapper — базовые UI-примитивы
    objectsPage/           # страница объектов (паспорт объекта)
    finPlanPage/           # финансовый план
      containers/          # чистые функции вычислений (перемешаны с компонентами!)
    consolidationPage/     # заглушка
    Header.jsx, Footer.jsx, Error.jsx, UnderConstructionPage.jsx
  css/                     # стили по страницам + normalize/common
public/                    # шаблон index.html, favicon, manifest
build/                     # артефакт production-сборки (раздаётся Firebase Hosting)
```

## ⚠️ Известные грабли (важно для агента)

1. **`src/reducers/savedChosenData.js` — мёртвый код с синтаксической ошибкой**
   (строка с `JSON.stringify([type] : [id])` не компилируется). Он не импортируется,
   поэтому сборка проходит. НЕ импортировать его в новые файлы; при трогании — только
   починить/переписать, согласуя с пользователем.
2. **Node 24 vs webpack 4** — см. раздел «Окружение» выше.
3. Логика приложения разрослась в компонентах: страницы держат большие `state`
   в class components, а чистые вычисления — в `finPlanPage/containers/*`.
   При рефакторинге сохранять это разделение.
4. Смешанные отступы: старые файлы — табы (`store.js`, `constants.js`,
   `reducers/*.js`), новые — 2 пробела. В файле придерживаться его локального стиля.
5. Редьюсеры пишут в localStorage (side-effect в редьюсере) — это текущий паттерн
   проекта; не «исправлять» без запроса пользователя.
6. Тестовая база минимальна: один render-тест `src/App.test.js`. Новую бизнес-логику
   хорошо бы накрывать юнит-тестами рядом (`containers/*` — удобное место).
7. ESLint: только `extends: react-app` из package.json, Prettier нет.
8. `build/` и `node_modules/` в .gitignore — их не коммитить и не редактировать.
9. Git-репо есть, но в среде Windows возможна ошибка «dubious ownership» — лечится
   `git config --global --add safe.directory F:/Projects/rocketPocketReact`
   (только по необходимости и с уведомлением пользователя).
10. Тесты (jest из CRA3) на Node 24 могут подвисать по несколько минут — не считать
    зависание признаком ошибки в коде; при необходимости проверять гипотезы напрямую
    (например, доступность md4 через crypto), не запуская тест раннер.
11. Все тексты UI — на русском. Новые пользовательские строки писать по-русски.

## Соглашения по правкам

### Ветвление (актуально с начала модернизации)

- `master` — стабильная ветка (источник для деплоя Firebase Hosting). Пушить только
  проверенные изменения.
- `legacy` — замороженный снапшот состояния до модернизации (CRA3/React16). Не
  развивать, не мёржить в master; служит точкой сравнения и отката.
- `develop` — активная разработка: обновление кода и модернизация. Фича-ветки
  создаются от `develop`, вливаются обратно в `develop`.
- Текущее состояние на момент старта: все три ветки = коммит `7955576` («Restore
  Dependabot security fixes...», firebase ^10.9.0, express 4.21.1, elliptic 6.6.1).

- Минимальные целенаправленные правки; не переформатировать чужие файлы целиком.
- Обновления зависимостей без явной задачи запрещены (кроме зафиксированного
  одобренного плана модернизации в docs/fsd-migration-plan.md — его и исполняем).
- Согласования отдельно требуют: смена хостинга (рассматривается переход с Firebase
  Hosting на обычный VPS — решение не принято: до него не наращивать Firebase-инфраструктуру
  сверх поддержки текущего деплоя), смена модели данных с потерей совместимости.
- Не коммитить и не деплоить (`firebase deploy`) без явного запроса пользователя.
- При изменении структуры `variantData`/объекта учитывать совместимость с данными,
  уже сохранёнными в localStorage у пользователей.

## Порядок изучения для нового агента

1. `README.md` — предметная область и порядок пользования.
2. `src/index.js` → `src/App.js` → `src/store.js` → `src/reducers/*`.
3. `src/components/objectsPage/index.jsx` — как создаётся объект.
4. `src/components/finPlanPage/index.jsx` + `containers/` — финансовая логика.
