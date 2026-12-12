import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it } from 'vitest';

import type { BuildingObject } from '@entities/building-object';
import { RoutesTree } from '../app/providers/router/router';
import { configureAppStore, type RootState } from '../app/providers/store/store';

const goldenObject: BuildingObject = {
  id: 'objectOfBuilding0.123',
  name: 'Объект-1',
  description: '',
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
  buildingObjects: { entities: { [goldenObject.id]: goldenObject }, ids: [goldenObject.id] },
  financingVariants: { entities: {}, ids: [] },
  workspace: { chosenObjectId: null, chosenVariantId: null },
});

const renderFinPlanWithObject = () => {
  const store = configureAppStore(makePreloaded());
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/financial_plan']}>
        <RoutesTree />
      </MemoryRouter>
    </Provider>,
  );
  return { store };
};

// Источники: порядок текстбоксов формы — [Общий объём (disabled), name, own, bank, escrow, invA, invB, дефицит].
const sourceInput = (label: string) =>
  (screen.getByText(label).closest('div') as HTMLElement).querySelector('input')!;

describe('pages/fin-plan — этап 8.1 (варианты + источники + doughnut)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('дефицит по №11: 10M → 7M → 5M → 0; проценты от сметы; сохранение создаёт вариант', () => {
    const { store } = renderFinPlanWithObject();

    // Выбрать золотой объект
    const objectSelect = screen.getAllByRole('combobox')[0] as HTMLSelectElement;
    fireEvent.change(objectSelect, { target: { value: goldenObject.id } });

    // «+ Вариант финансирования» → создание
    fireEvent.click(screen.getByText('+ Вариант финансирования'));

    // Дефицит на старте = смета объекта (10 000 000) — совпадает с «Общий объём»
    expect(screen.getAllByDisplayValue('10 000 000')).toHaveLength(2);

    fireEvent.change(sourceInput('Собственные средства'), { target: { value: '3000000' } });
    expect(screen.getByDisplayValue('7 000 000')).toBeInTheDocument();
    expect(screen.getByText('30.00% от общего объёма')).toBeInTheDocument();

    fireEvent.change(sourceInput('Кредит банка'), { target: { value: '2000000' } });
    expect(screen.getByDisplayValue('5 000 000')).toBeInTheDocument();
    expect(screen.getByText('50.00% от общего объёма')).toBeInTheDocument();

    fireEvent.change(sourceInput('Эскроу-кредит банка'), { target: { value: '5000000' } });
    expect(screen.getByDisplayValue('0')).toBeInTheDocument();
    expect(screen.queryByText('Превышен общий объём финансирования')).not.toBeInTheDocument();

    fireEvent.change(sourceInput('Инвестор А'), { target: { value: '1000' } });
    // дефицит = 0 + 0 − 1000 = −1000 → (−1000/100000).toFixed(2) = '-0.01'
    expect(screen.getByText('-0.01% от общего объёма')).toBeInTheDocument();
    expect(screen.getByText('Превышен общий объём финансирования')).toBeInTheDocument();

    // возврат к золотому сценарию
    fireEvent.change(sourceInput('Инвестор А'), { target: { value: '' } });
    expect(screen.getByDisplayValue('0')).toBeInTheDocument();
    expect(screen.queryByText('Превышен общий объём финансирования')).not.toBeInTheDocument();

    fireEvent.change(sourceInput('Собственные средства'), { target: { value: '' } });
    // name + дефицит 0 → «Сохранить объект» доступна
    const nameInput = sourceInput('Название варианта финансирования');
    fireEvent.change(nameInput, { target: { value: 'Вариант-1' } });
    fireEvent.change(sourceInput('Собственные средства'), { target: { value: '3000000' } });
    fireEvent.change(sourceInput('Кредит банка'), { target: { value: '2000000' } });
    fireEvent.change(sourceInput('Эскроу-кредит банка'), { target: { value: '5000000' } });

    fireEvent.click(screen.getByText('Сохранить объект'));

    // вариант добавлен: селект варианта + doughnut (canvas)
    const variantSelect = screen.getAllByRole('combobox')[1] as HTMLSelectElement;
    expect(
      screen.getByRole('option', { name: 'Вариант-1' }),
    ).toBeInTheDocument();
    expect(variantSelect.value).toMatch(/^[0-9a-f-]{36}$/);
    expect(document.querySelectorAll('canvas').length).toBeGreaterThan(0);
    expect(screen.getByDisplayValue('3 000 000')).toBeInTheDocument(); // own default после сохранения
    void store;
  });

  // Регрессионный тест C (план objects-form-blocked-inputs-fix): имя варианта и источники
  // обновлялись через form.setFieldValue (getNameHandler/getSourceValueHandler) без подписки
  // на стор — в режиме создания ввод блокировался, кнопка «Сохранить объект» не появлялась.
  it('userEvent: в создании варианта вводятся имя и источники, «Сохранить объект» появляется', async () => {
    const user = userEvent.setup();
    renderFinPlanWithObject();

    await user.selectOptions(
      screen.getAllByRole('combobox')[0] as HTMLSelectElement,
      goldenObject.id,
    );
    // поля включаются (disabled={!isCreating})
    await user.click(screen.getByText('+ Вариант финансирования'));

    const nameInput = sourceInput('Название варианта финансирования');
    await user.type(nameInput, 'Вариант-1');
    expect(nameInput).toHaveValue('Вариант-1');

    // инпут показывает форматированное значение (инвариант золотого теста)
    const ownInput = sourceInput('Собственные средства');
    await user.type(ownInput, '3000000');
    expect(ownInput).toHaveValue('3 000 000');

    // сквозной assert: условие кнопки (name && deficit ≥ 0 && isCreating) переоценивается
    // ре-рендером подписки — имя реально удержалось в форме
    expect(screen.getByText('Сохранить объект')).toBeInTheDocument();
  });
});
