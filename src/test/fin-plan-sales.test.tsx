import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it } from 'vitest';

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
    flats: { area: 700, markup: 20, price: 12135 },
    offices: { area: 200, markup: 10, price: 11124 },
    tradeArea: { area: 0, markup: 0, price: 0 },
    storages: { area: 0, markup: 0, price: 0 },
    parking: { area: 100, markup: 5, price: 10618 },
  },
};

const goldenVariant: FinancingVariant = {
  id: 'variantOfFinancing0.456',
  objectId: goldenObject.id,
  name: 'Вариант-1',
  buildingPeriods: ['Декабрь 24', 'Январь 25'],
  periodsOfSalesArr: ['Ноябрь 24', 'Декабрь 24', 'Январь 25', 'Февраль 25'],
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
  estateTypes: goldenObject.estateTypes,
  revenue: {
    default: 11_650_000,
    withCostOfAttractiveResources: 11_781_100,
    current: 11_781_100,
    autoSalesStep: 0,
    cumulative: [],
  },
  availableEscrow: { percentOfSales: 100, cumulative: [] },
  cumulativeSpendings: {
    ownFunds: [1_500_000, 3_000_000],
    bankCredit: [1_000_000, 2_000_000],
    escrowCredit: [2_500_000, 5_000_000],
    investorA: [],
    investorB: [],
  },
  costsArr: [5_000_000, 10_000_000],
  costOfAttractiveResources: 112_500,
  finalCostOfAttractiveResources: 112_500,
  rates: { escrowCredit: 12, bankCredit: 15, investorA: 10, investorB: 12 },
  interestRateReductionStep: 0,
  salesIncreaseStep: 0,
};

const makePreloaded = (): RootState => ({
  buildingObjects: { entities: { [goldenObject.id]: goldenObject }, ids: [goldenObject.id] },
  financingVariants: { entities: { [goldenVariant.id]: goldenVariant }, ids: [goldenVariant.id] },
  workspace: { chosenObjectId: goldenObject.id, chosenVariantId: goldenVariant.id },
});

const renderFinPlan = () => {
  const store = configureAppStore(makePreloaded());
  store.dispatch(chosenObjectIdChanged(goldenObject.id));
  store.dispatch(chosenVariantIdChanged(goldenVariant.id));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/financial_plan']}>
        <RoutesTree />
      </MemoryRouter>
    </Provider>,
  );
  return { store };
};

describe('pages/fin-plan — этап 8.4 (продажи/эскроу/консолидация/дефицит, золотой сценарий)', () => {
  afterEach(() => localStorage.clear());

  it('авто-продажи: cumulative [0, 3M, 6M, 9M], остаток 2 781 100; консолидация и дефицит появляются', () => {
    renderFinPlan();

    // секция продаж открыта (периоды уже построены в fixture)
    expect(screen.getByText('Продажи / формирование эскроу-ресурса')).toBeInTheDocument();

    // авто-шаг + «Рассчитать»
    const autoStepInput = (screen
      .getByText('Средний объём продаж / мес.')
      .closest('div') as HTMLElement).querySelector('input') as HTMLInputElement;
    fireEvent.change(autoStepInput, { target: { value: '3000000' } });
    fireEvent.click(screen.getByText('Рассчитать'));

    // золотые числа: cumulative [0, 3M, 6M, 9M]; current сброс на withCost (11 781 100) − 9M
    expect(screen.getByDisplayValue('2 781 100')).toBeInTheDocument();

    // консолидированный раздел появился
    expect(screen.getByText('Доходы / расходы в заданном режиме продаж')).toBeInTheDocument();
    expect(screen.getByText('Шаг роста продаж, %')).toBeInTheDocument();
    expect(screen.getByText('Шаг снижения ставки, %')).toBeInTheDocument();

    // дефицит-таблица: продажи и эскроу совпадают (percent 100) → нули
    expect(screen.getByText('Профицит / дефицит эскроу-ресурса в заданном режиме продаж')).toBeInTheDocument();
  });

  it('динамические шаги: ввод шагов запускает автопересчёт (finalCost), доп. таблицы появляются', () => {
    renderFinPlan();
    // заполняем авто-режим + шаги
    const autoStepInput = (screen
      .getByText('Средний объём продаж / мес.')
      .closest('div') as HTMLElement).querySelector('input') as HTMLInputElement;
    fireEvent.change(autoStepInput, { target: { value: '3000000' } });
    fireEvent.click(screen.getByText('Рассчитать'));

    // Шаги динамики → появляется колонка коррекции ставки (пересчёт без кнопки «обновить»)
    const stepsSection = screen.getByText('Шаг роста продаж, %').closest('div') as HTMLElement;
    const stepInput = stepsSection.querySelector('input') as HTMLInputElement;
    fireEvent.change(stepInput, { target: { value: '10' } });

    const rateInput = (screen
      .getByText('Шаг снижения ставки, %')
      .closest('div') as HTMLElement).querySelector('input') as HTMLInputElement;
    fireEvent.change(rateInput, { target: { value: '4' } });

    // Обе версии таблиц появляются (isDynamicEscrowRate + isFinalCostCorrection)
    expect(screen.getAllByText('Коррекция % ставки эскроу-кредита').length).toBeGreaterThanOrEqual(1);
  });
});
