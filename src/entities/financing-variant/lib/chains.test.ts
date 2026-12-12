import { describe, expect, it } from 'vitest';

import type { FinancingVariant } from '../model/types';
import { autoSalesChain, countTotalSalePriceChain, recalcCostOfAttractiveResources } from './chains';

// Золотые числа цепочек пересчётов legacy finPlanPage/index.jsx. Периоды — реальный вывод
// buildPeriodsForChart legacy: строительство = Декабрь 24 → Январь 25 (2 месяца),
// продажи = Ноябрь 24 → Февраль 25 (4 месяца); продажи начинаются раньше строительства,
// connectCostsAndRevenue идёт по ветке 1: revenueArr = [cum[1] = 3M, cum[2] = 6M].
// rates: эскроу 12 / банк 15 / инвесторы 10 и 12; затраты own [1.5M, 3M], bank [1M, 2M],
// escrow [2.5M, 5M]; авто-продажи шагом 3M.
//
// Сверочный комментарий (6.4):
//   costOfAttractiveResources: (2.5M/100)*(12/12) + (1M/100)*(15/12) = 37 500;
//                              (5M/100)*1 + (2M/100)*1.25 = 75 000  → 112 500.
//   revenue.current = 112 500 + 11 650 000 = 11 762 500.
//   Динамика (ветка 1): Декабрь: percent = floor(3M/25k) = 120 → a = 12 → newRate < 0.6 →
//   0.01/12 → платёж 25000*0.01/12 = 20.83 → '21' (+банк 12 500) = 12 521;
//   Январь: percent = floor(6M/50k) = 120 → платёж '42' (+банк 25 000) = 25 042 → 37 563.

const makeVariant = (): FinancingVariant => ({
  id: 'variantOfFinancing0.456',
  objectId: 'objectOfBuilding0.123',
  name: 'Вариант-1',
  buildingPeriods: ['Декабрь 24', 'Январь 25'],
  periodsOfSalesArr: ['Ноябрь 24', 'Декабрь 24', 'Январь 25', 'Февраль 25'],
  sources: {
    ownFunds: { default: 3_000_000, current: 0 },
    bankCredit: { default: 2_000_000, current: 0 },
    escrowCredit: { default: 5_000_000, current: 0 },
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
    withCostOfAttractiveResources: 0,
    current: 0,
    autoSalesStep: 3_000_000,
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
  costsArr: [],
  costOfAttractiveResources: 0,
  finalCostOfAttractiveResources: 0,
  rates: { escrowCredit: 12, bankCredit: 15, investorA: 10, investorB: 12 },
  interestRateReductionStep: 4,
  salesIncreaseStep: 10,
});

describe('entities/financing-variant/lib/chains — updateCostOfAttRes (этап 5, золотые числа 6.4)', () => {
  it('costOfAttractiveResources = 112 500; revenue.current = 11 762 500', () => {
    const patch = recalcCostOfAttractiveResources(makeVariant());
    expect(patch.costOfAttractiveResources).toBe(112_500);
    expect(patch.revenueCurrent).toBe(11_762_500);
  });

  it('динамическая ставка (продажи пересекают строительство, ветка 1 connectCostsAndRevenue): final = 37 563', () => {
    const variant = makeVariant();
    variant.revenue.cumulative = [0, 3_000_000, 6_000_000, 9_000_000];
    const patch = recalcCostOfAttractiveResources(variant);
    // Декабрь: percent = floor(3M/(2.5M/100)) = 120 → a = 12 → newRate < 0.6 → 0.01/12 → '21'
    // Январь:  percent = floor(6M/(5M/100))  = 120 → a = 12 → '42'
    expect(patch.finalCostOfAttractiveResources).toBe(12_521 + 25_042);
    // costOfAttractiveResources не зависит от динамики:
    expect(patch.costOfAttractiveResources).toBe(112_500);
  });

  it('продажи ещё не строились (cumulative пуст): процент = 0 → final = 112 500', () => {
    const patch = recalcCostOfAttractiveResources(makeVariant());
    expect(patch.finalCostOfAttractiveResources).toBe(112_500);
  });

  it('пустые периоды → нули (без деления на NaN)', () => {
    const base = makeVariant();
    const variant: FinancingVariant = {
      ...base,
      buildingPeriods: [],
      cumulativeSpendings: {
        ownFunds: [],
        bankCredit: [],
        escrowCredit: [],
        investorA: [],
        investorB: [],
      },
    };
    const patch = recalcCostOfAttractiveResources(variant);
    expect(patch.costOfAttractiveResources).toBe(0);
    expect(patch.revenueCurrent).toBe(11_650_000);
  });
});

describe('entities/financing-variant/lib/chains — countTotalSalePrice (этап 5, золотые числа 6.4)', () => {
  it('costPrice = 10 112.5; цены 12 135 / 11 124 / 10 618; бюджет выручки 11 781 100', () => {
    const variant = makeVariant();
    variant.costOfAttractiveResources = 112_500; // после recalcCostOfAttractiveResources
    const patch = countTotalSalePriceChain(variant);
    expect(patch.prices.flats).toBe('12135');
    expect(patch.prices.offices).toBe('11124');
    expect(patch.prices.parking).toBe('10618');
    expect(patch.prices.tradeArea).toBe('0');
    expect(patch.prices.storages).toBe('0');
    expect(patch.revenueWithCostOfAttractiveResources).toBe(11_781_100);
    // квирк-коэрциция №6 заменена: total − Number(cumulative.at(-1) ?? 0); кумулятив пуст → 0
    expect(patch.revenueCurrent).toBe(11_781_100);
  });

  it('после ручных продаж: revenue.current = total − последний кумулятив', () => {
    const variant = makeVariant();
    variant.costOfAttractiveResources = 112_500;
    variant.revenue.cumulative = [0, 3_000_000];
    const patch = countTotalSalePriceChain(variant);
    expect(patch.revenueCurrent).toBe(11_781_100 - 3_000_000);
  });

  it('пустая площадь → Infinity-цены как legacy (не маскируем)', () => {
    const variant = makeVariant();
    variant.buildingArea = 0;
    const patch = countTotalSalePriceChain(variant);
    expect(patch.prices.flats).toBe('Infinity');
  });

  it('пустая смета (0) и пустая площадь: 0/0 → «NaN»-цены и NaN-выручка (квирк 1:1)', () => {
    const variant = makeVariant();
    variant.buildingArea = 0;
    variant.estimate.default = 0;
    const patch = countTotalSalePriceChain(variant);
    expect(patch.prices.flats).toBe('NaN');
    expect(Number.isNaN(patch.revenueWithCostOfAttractiveResources)).toBe(true);
  });
});

describe('entities/financing-variant/lib/chains — autoSales (этап 5)', () => {
  it('сброс current = withCost..., затем распределение шагами 3M (продажи 4 мес)', () => {
    const variant = makeVariant();
    variant.revenue.withCostOfAttractiveResources = 11_650_000;
    const revenue = autoSalesChain(variant);
    expect(revenue.cumulative).toEqual([0, 3_000_000, 6_000_000, 9_000_000]);
    expect(revenue.current).toBe(2_650_000);
    // исходный revenue не мутируется
    expect(variant.revenue.cumulative).toEqual([]);
  });
});
