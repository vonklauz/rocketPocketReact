import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';

import type { BuildingObject } from '@entities/building-object';
import { STORAGE_KEYS } from '@shared/config/storage-keys';

import { configureAppStore, type RootState } from '../app/providers/store/store';
import { ObjectsPage } from '../pages/objects';
import { renderWithProviders } from './test-utils';

// Смоук страницы объектов по золотому сценарию 6.4 (план §7.4):
// шаг 1 → шаг 2 → «Рассчитать» → «Сохранить новый объект» + персист v2.
const GOLDEN = {
  name: 'Объект-1',
  estimate: '10000000',
  totalArea: '1000',
  flatsArea: '700',
  officesArea: '200',
  parkingArea: '100',
  flatsMarkup: '20',
  officesMarkup: '10',
  parkingMarkup: '5',
  m2: '10 000',
  budget: '11 650 000',
};

const fillTextbox = (index: number, value: string) => {
  fireEvent.change(screen.getAllByRole('textbox')[index]!, { target: { value } });
};

// Fixture «выбор существующего объекта» (образец: fin-plan-sources.test.tsx):
// сохранённый объект в store до рендера страницы — поля формы должны наполниться
// значениями объекта через effect form.reset(..., { keepDefaultValues: true })
// (root cause №2 багфикса objects-form-blocked-inputs-fix).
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

const makePreloaded = (): RootState => ({
  buildingObjects: { entities: { [savedObject.id]: savedObject }, ids: [savedObject.id] },
  financingVariants: { entities: {}, ids: [] },
  workspace: { chosenObjectId: null, chosenVariantId: null },
});

describe('pages/objects — золотой сценарий 6.4 (этап 7)', () => {
  it('создание объекта: шаг 1 → шаг 2 → расчёт → сохранение → v2-персист', async () => {
    localStorage.clear();
    renderWithProviders(<ObjectsPage />);

    // Порядок полей формы: name, estimate, totalArea, 5 площадей, textarea — как в legacy.
    fillTextbox(0, GOLDEN.name);
    fillTextbox(1, GOLDEN.estimate);
    fillTextbox(2, GOLDEN.totalArea);
    // площади: flats(3), offices(4), tradeArea(5), storages(6), parking(7)
    fillTextbox(3, GOLDEN.flatsArea);
    fillTextbox(4, GOLDEN.officesArea);
    fillTextbox(7, GOLDEN.parkingArea);

    // «Далее» → появляется вторая секция
    fireEvent.click(screen.getByText('Далее'));
    expect(screen.getByText('Рентабельность, %')).toBeInTheDocument();
    // себестоимость м²: 10 000 000 / 1000
    expect(screen.getByDisplayValue(GOLDEN.m2)).toBeInTheDocument();

    // наценки (только заполненные типы): flats, offices, parking
    const markupsList = screen.getByText('Рентабельность, %').closest('ul') as HTMLElement;
    const markupInputs = within(markupsList).getAllByRole('textbox');
    expect(markupInputs).toHaveLength(3);
    fireEvent.change(markupInputs[0]!, { target: { value: GOLDEN.flatsMarkup } });
    fireEvent.change(markupInputs[1]!, { target: { value: GOLDEN.officesMarkup } });
    fireEvent.change(markupInputs[2]!, { target: { value: GOLDEN.parkingMarkup } });

    fireEvent.click(screen.getByText('Рассчитать'));

    // цены реализации: 12 000 / 11 000 / 10 500; бюджет выручки 11 650 000 (золотые числа 6.4)
    const pricesList = screen
      .getByText('Цена реализации 1 м2')
      .closest('ul') as HTMLElement;
    expect(within(pricesList).getByDisplayValue('12 000')).toBeInTheDocument();
    expect(within(pricesList).getByDisplayValue('11 000')).toBeInTheDocument();
    expect(within(pricesList).getByDisplayValue('10 500')).toBeInTheDocument();
    expect(screen.getByDisplayValue(GOLDEN.budget)).toBeInTheDocument();

    // «Сохранить новый объект» → объект добавлен и выбран
    await userEvent.click(screen.getByText('Сохранить новый объект'));
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(
      screen.getByRole('option', { name: GOLDEN.name }),
    ).toBeInTheDocument();
    // новые объекты — UUID (решение 2.3 п.10), legacy-объекты ('objectOfBuilding…') — читаются при миграции
    expect(select.value).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

    // после сохранения наценки заблокированы (isChosenObject → disabled), кнопки скрыты
    expect(screen.queryByText('Рассчитать')).not.toBeInTheDocument();
    expect(screen.queryByText('Сохранить новый объект')).not.toBeInTheDocument();

    // персист v2: debounced 300 мс
    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.savedStateV2)).not.toBeNull();
    });
    const snapshot = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedStateV2) as string) as {
      objects: { entities: Record<string, { name: string; estimate: number; estateTypes: Record<string, { area: number }> }> };
    };
    const saved = Object.values(snapshot.objects.entities)[0]!;
    expect(saved.name).toBe(GOLDEN.name);
    expect(saved.estimate).toBe(10_000_000);
    expect(saved.estateTypes['flats']?.area).toBe(700);

    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.chosenV2)).not.toBeNull();
    });
    localStorage.clear();
  });

  it('введённая сумма очищается в «пусто» при санитизацииlegacy (число < 1)', () => {
    localStorage.clear();
    renderWithProviders(<ObjectsPage />);
    fillTextbox(1, '0');
    // sanitizeNumberField: ('0') → '' (legacy getNumberInputValue)
    expect(screen.getAllByRole('textbox')[1]).toHaveValue('');
    fillTextbox(1, 'abc');
    expect(screen.getAllByRole('textbox')[1]).toHaveValue('');
    localStorage.clear();
  });

  it('площади, не сходящиеся с totalArea → сообщение «Указана некорректная площадь» после «Далее»', () => {
    localStorage.clear();
    renderWithProviders(<ObjectsPage />);
    fillTextbox(0, GOLDEN.name);
    fillTextbox(1, GOLDEN.estimate);
    fillTextbox(2, GOLDEN.totalArea);
    fillTextbox(3, '600');
    fireEvent.click(screen.getByText('Далее'));
    expect(screen.getByText('Указана некорректная площадь')).toBeInTheDocument();
    // вторая секция не открылась
    expect(screen.queryByText('Рентабельность, %')).not.toBeInTheDocument();
    localStorage.clear();
  });

  // Регрессионный тест A (план objects-form-blocked-inputs-fix): textarea описания и поля площадей
  // обновлялись через form.setFieldValue без подписки на стор — React откатывал DOM-ввод.
  // userEvent эмулирует нажатия (fireEvent маскирует баг, ставя DOM-значение напрямую).
  it('userEvent: текст вводится в textarea описания и в поля м², значения живут до шага 2', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    renderWithProviders(<ObjectsPage />);

    // поля disabled до начала создания
    await user.click(screen.getByText('+ Новый объект'));

    const description = screen.getByPlaceholderText('Краткое описание объекта');
    await user.type(description, 'Тест');
    expect(description).toHaveValue('Тест');
    // счётчик символов обновляется ре-рендером подписки
    expect(screen.getByText('4/1000')).toBeInTheDocument();

    // порядок: [name, estimate, totalArea, 5 площадей, textarea]; при <4 цифр
    // formatThousands не вставляет пробел-разделитель
    const flats = screen.getAllByRole('textbox')[3]!;
    await user.type(flats, '700');
    expect(flats).toHaveValue('700');

    // значения не потерялись после ре-рендеров: остальное + «Далее» открывает шаг 2
    await user.type(screen.getAllByRole('textbox')[0]!, 'Объект-A');
    await user.type(screen.getAllByRole('textbox')[1]!, '8000000');
    await user.type(screen.getAllByRole('textbox')[2]!, '700');
    await user.click(screen.getByText('Далее'));
    expect(screen.getByText('Рентабельность, %')).toBeInTheDocument();
    localStorage.clear();
  });

  // Регрессионный тест B: наценки шага 2 (values.markups без подписки) — ввод откатывался.
  it('userEvent: наценки шага 2 вводятся, «Рассчитать» даёт цены', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    renderWithProviders(<ObjectsPage />);

    await user.click(screen.getByText('+ Новый объект'));
    const textboxes = () => screen.getAllByRole('textbox');
    await user.type(textboxes()[0]!, 'Объект-B');
    await user.type(textboxes()[1]!, '8000000');
    await user.type(textboxes()[2]!, '1000');
    await user.type(textboxes()[3]!, '1000');
    await user.click(screen.getByText('Далее'));

    const markupsList = screen.getByText('Рентабельность, %').closest('ul') as HTMLElement;
    const firstMarkup = within(markupsList).getAllByRole('textbox')[0]!;
    await user.type(firstMarkup, '20');
    expect(firstMarkup).toHaveValue('20');

    // m2 = 8 000 000 / 1000 = 8 000; 8 000 × 1.2 = 9 600; бюджет 9 600 000 (формат золотого теста)
    await user.click(screen.getByText('Рассчитать'));
    const pricesList = screen.getByText('Цена реализации 1 м2').closest('ul') as HTMLElement;
    expect(within(pricesList).getByDisplayValue('9 600')).toBeInTheDocument();
    expect(screen.getByDisplayValue('9 600 000')).toBeInTheDocument();
    localStorage.clear();
  });

  // Закрепление keepDefaultValues (root cause №2): выбор сохранённого объекта должен
  // заливать значения в поля (и переживать сброс/повторный выбор), как в legacy.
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

    // Поля показывают значения объекта (InputWrapper рендерит через formatThousands).
    // Имя берём по роли textbox (индекс 0 — [name, estimate, totalArea, 5 площадей, textarea]):
    // getByDisplayValue('Депозитный объект') дублируется селектом (текст выбранной опции) — риск №1 плана.
    const nameInput = screen.getAllByRole('textbox')[0] as HTMLElement;
    expect(nameInput).toHaveValue('Депозитный объект'); // name — без цифр, как есть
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
    expect(nameInput).toBeDisabled();
    expect(screen.getByDisplayValue('10 000 000')).toBeDisabled();

    // Закрепление keepDefaultValues (root cause №2): сброс выбора → пусто,
    // повторный выбор → значения заново заливаются и живут после ре-рендеров.
    fireEvent.change(select, { target: { value: '' } }); // опция-заглушка → resetSelection
    expect(screen.queryByDisplayValue('10 000 000')).not.toBeInTheDocument();
    fireEvent.change(select, { target: { value: savedObject.id } });
    expect(screen.getByDisplayValue('10 000 000')).toBeInTheDocument();
    expect(nameInput).toHaveValue('Депозитный объект');
    localStorage.clear();
    void store;
  });
});
