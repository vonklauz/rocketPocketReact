import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { BuildingObject } from '@entities/building-object';
import type { FinancingVariant } from '@entities/financing-variant';

import { CostOfResourcesTable } from '../widgets/cost-of-resources-table';
import { CostPriceCorrectionTable } from '../widgets/cost-price-correction-table';
import { renderWithProviders } from './test-utils';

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

const goldenVariant: FinancingVariant = {
  id: 'variantOfFinancing0.456',
  objectId: goldenObject.id,
  name: 'Вариант-1',
  buildingPeriods: ['Декабрь 24', 'Январь 25'],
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
    flats: { area: 700, markup: 20, price: 12135 },
    offices: { area: 200, markup: 10, price: 11124 },
    tradeArea: { area: 0, markup: 0, price: 0 },
    storages: { area: 0, markup: 0, price: 0 },
    parking: { area: 100, markup: 5, price: 10618 },
  },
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
  interestRateReductionStep: 4,
  salesIncreaseStep: 10,
};

describe('widgets — этап 8.3 (таблицы, золотые числа 6.4)', () => {
  it('«Определение стоимости привлечения ресурсов»: 25 000 / 12 500 → 37 500; итоги 112 500', () => {
    renderWithProviders(<CostOfResourcesTable variant={goldenVariant} />);
    expect(screen.getAllByText('Определение стоимости привлечения ресурсов').length).toBeGreaterThanOrEqual(1);
    // Декабрь 24: эскроу 25 000, банк 12 500; месяц-итого 37 500 (и итог банка 37 500 — дубль как в legacy)
    expect(screen.getAllByText('37 500').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('25 000').length).toBeGreaterThanOrEqual(1);
    // Январь 25: 50 000 + 25 000 → 75 000 (встречается в месяце и в итогах эскроу)
    expect(screen.getAllByText('75 000').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('112 500')).toBeInTheDocument();
  });

  it('«Коррекция себестоимости и цены реализации»: м2 10 000 → 10 113 (toFixed(0) от 10112.5), цены 12 135/11 124/10 618, прибыль 1 668 600, рентабельность 16.50', () => {
    renderWithProviders(<CostPriceCorrectionTable variant={goldenVariant} />);
    expect(screen.getByText('Коррекция себестоимости и цены реализации')).toBeInTheDocument();
    // defaultCostPriceM2 = 10 000 000/1000 → «10 000»; corrected = (10 112 500/1000).toFixed(0) = «10 113»
    expect(screen.getAllByText('10 000').length).toBe(5);
    expect(screen.getAllByText('10 113').length).toBe(5);
    expect(screen.getAllByText('12 135').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('11 124').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('10 618').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('11 781 100')).toBeInTheDocument();
    expect(screen.getByText('1 668 600')).toBeInTheDocument();
    expect(screen.getByText('16.50')).toBeInTheDocument();
  });
});
