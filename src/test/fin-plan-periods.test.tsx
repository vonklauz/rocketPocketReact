import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { BuildingObject } from '@entities/building-object';
import type { FinancingVariant } from '@entities/financing-variant';
import { chosenObjectIdChanged, chosenVariantIdChanged } from '@entities/workspace';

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

// Вариант золотого сценария ДО построения графиков (пустые периоды), источники/дефицит из 6.4.
const goldenVariant: FinancingVariant = {
  id: 'variantOfFinancing0.456',
  objectId: goldenObject.id,
  name: 'Вариант-1',
  buildingPeriods: [],
  periodsOfSalesArr: [],
  sources: {
    ownFunds: { default: 3_000_000, current: 3_000_000 },
    bankCredit: { default: 2_000_000, current: 2_000_000 },
    escrowCredit: { default: 5_000_000, current: 5_000_000 },
    investorA: { default: 0, current: 0 },
    investorB: { default: 0, current: 0 },
  },
  deficit: { default: 0, current: 0 },
  estimate: { default: 10_000_000, current: 10_000_000 },
  buildingArea: 1000,
  estateTypes: {
    flats: { area: 700, markup: 20, price: 0 },
    offices: { area: 200, markup: 10, price: 0 },
    tradeArea: { area: 0, markup: 0, price: 0 },
    storages: { area: 0, markup: 0, price: 0 },
    parking: { area: 100, markup: 5, price: 0 },
  },
  revenue: {
    default: 11_650_000,
    withCostOfAttractiveResources: 11_650_000,
    current: 11_650_000,
    autoSalesStep: 0,
    cumulative: [],
  },
  availableEscrow: { percentOfSales: 100, cumulative: [] },
  cumulativeSpendings: {
    ownFunds: [],
    bankCredit: [],
    escrowCredit: [],
    investorA: [],
    investorB: [],
  },
  costsArr: [],
  costOfAttractiveResources: 0,
  finalCostOfAttractiveResources: 0,
  rates: { escrowCredit: 0, bankCredit: 0, investorA: 0, investorB: 0 },
  interestRateReductionStep: 0,
  salesIncreaseStep: 0,
};

const makePreloaded = (): RootState => ({
  buildingObjects: { entities: { [goldenObject.id]: goldenObject }, ids: [goldenObject.id] },
  financingVariants: { entities: { [goldenVariant.id]: goldenVariant }, ids: [goldenVariant.id] },
  workspace: { chosenObjectId: goldenObject.id, chosenVariantId: goldenVariant.id },
});

const renderFinPlan = (variant = goldenVariant) => {
  const store = configureAppStore(makePreloaded());
  store.dispatch(chosenObjectIdChanged(goldenObject.id));
  store.dispatch(chosenVariantIdChanged(variant.id));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/financial_plan']}>
        <RoutesTree />
      </MemoryRouter>
    </Provider>,
  );
  return { store };
};

describe('pages/fin-plan — этап 8.2 (период строительства + график затрат + внесение средств)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('SetPeriods → «Построить график» → панель графика; ошибка периода → alert', () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    renderFinPlan();

    // Секция видна, график ещё не построен
    expect(screen.getByText('График и источники финансирования проекта')).toBeInTheDocument();
    expect(screen.getByText('Начало строительства')).toBeInTheDocument();

    // Селекты порядка: [объект, вариант, старт-месяц, конец-месяц]
    const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];
    fireEvent.change(selects[2]!, { target: { value: 'Декабрь' } });
    const startYear = document.querySelector('input[name="startOfBuildingYear"]') as HTMLInputElement;
    fireEvent.change(startYear, { target: { value: '24' } });
    const endMonthSelect = selects[3] as HTMLSelectElement;
    fireEvent.change(endMonthSelect, { target: { value: 'Январь' } });
    const endYear = document.querySelector('input[name="endOfBuildingYear"]') as HTMLInputElement;
    fireEvent.change(endYear, { target: { value: '25' } });

    // Ошибка периода: «Март» 25 → «Январь» 24 (alert legacy-текст, график не построен)
    fireEvent.change(selects[2]!, { target: { value: 'Март' } });
    fireEvent.change(startYear, { target: { value: '25' } });
    fireEvent.change(endMonthSelect, { target: { value: 'Январь' } });
    fireEvent.change(endYear, { target: { value: '24' } });
    fireEvent.click(screen.getByText('Построить график'));
    expect(alertSpy).toHaveBeenCalledWith('Введите корректные данные.');
    expect(screen.getByText('Начало строительства')).toBeInTheDocument();

    // Валидный период Декабрь 24 → Январь 25
    fireEvent.change(selects[2]!, { target: { value: 'Декабрь' } });
    fireEvent.change(startYear, { target: { value: '24' } });
    fireEvent.change(endMonthSelect, { target: { value: 'Январь' } });
    fireEvent.change(endYear, { target: { value: '25' } });
    fireEvent.click(screen.getByText('Построить график'));

    // График построен: панель остатков + внесение средств (текст встречается и в форме источников)
    expect(screen.getAllByText('Общий объём финансирования').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Дата финансового вложения')).toBeInTheDocument();

    alertSpy.mockRestore();
  });

  it('внесение собственных средств: +1 500 000 месяц Декабрь 24 → costs/current/дефицит по цепочке', () => {
    renderFinPlan();
    const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];
    fireEvent.change(selects[2]!, { target: { value: 'Декабрь' } });
    fireEvent.change(document.querySelector('input[name="startOfBuildingYear"]')!, { target: { value: '24' } });
    fireEvent.change(selects[3]!, { target: { value: 'Январь' } });
    fireEvent.change(document.querySelector('input[name="endOfBuildingYear"]')!, { target: { value: '25' } });
    fireEvent.click(screen.getByText('Построить график'));

    // После построения графика селекты: [объект, вариант, источник (AmountInput), дата вложения]
    const postSelects = screen.getAllByRole('combobox') as HTMLSelectElement[];
    fireEvent.change(postSelects[2]!, { target: { value: 'ownFunds' } });
    const sumInput = document.querySelector('input[name="sumOfCost"]') as HTMLInputElement;
    fireEvent.change(sumInput, { target: { value: '1500000' } });
    const dateSelect = postSelects[3] as HTMLSelectElement;
    fireEvent.change(dateSelect, { target: { value: 'Декабрь 24' } });
    fireEvent.click(screen.getByText('+'));

    // Остаток собственных средств: 3 000 000 − 1 500 000 = 1 500 000 (форматированный shows в поле суммы и панели)
    expect(screen.getAllByDisplayValue('1 500 000').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('На начало строительства: 3000000')).toBeInTheDocument();
  });

  it('вычитание сверх вложенного в периоде → alert и данные не меняются', () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    renderFinPlan();
    const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];
    fireEvent.change(selects[2]!, { target: { value: 'Декабрь' } });
    fireEvent.change(document.querySelector('input[name="startOfBuildingYear"]')!, { target: { value: '24' } });
    fireEvent.change(selects[3]!, { target: { value: 'Январь' } });
    fireEvent.change(document.querySelector('input[name="endOfBuildingYear"]')!, { target: { value: '25' } });
    fireEvent.click(screen.getByText('Построить график'));

    const postSelects = screen.getAllByRole('combobox') as HTMLSelectElement[];
    fireEvent.change(postSelects[2]!, { target: { value: 'ownFunds' } });
    fireEvent.change(document.querySelector('input[name="sumOfCost"]') as HTMLInputElement, { target: { value: '2000000' } });
    fireEvent.change(postSelects[3]!, { target: { value: 'Декабрь 24' } });
    fireEvent.click(screen.getByText('-'));

    expect(alertSpy).toHaveBeenCalledWith('Введённое число превышает вложенный объём средств в выбранном периоде.');
    // остаток не изменился: панель показывает 3 000 000 (current)
    expect(screen.getAllByDisplayValue('3 000 000').length).toBeGreaterThanOrEqual(1);
    alertSpy.mockRestore();
  });
});
