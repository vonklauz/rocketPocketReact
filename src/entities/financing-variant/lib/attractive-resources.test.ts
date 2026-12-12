import { describe, expect, it } from 'vitest';

import {
  countCostOfAttractiveResources,
  countDynamicEscrowRate,
} from './attractive-resources';

// Golden №4, №5 (6.4). Сценарий 6.4: эскроу-кумулятив [2.5M, 5M]; продажи (4 мес, шаг 3M):
// cumulative [0, 3M, 6M, 9M]; ставка эскроу 12% годовых;
// salesIncreaseStep 10, interestRateReductionStep 4.

describe('entities/financing-variant/lib/attractive-resources — golden №4 countCostOfAttractiveResources', () => {
  it('формула ((sum || 0)/100)*(rate/12) → строка', () => {
    expect(countCostOfAttractiveResources(15, 1_000_000)).toBe('12500');
    expect(countCostOfAttractiveResources(12, 2_500_000)).toBe('25000');
    expect(countCostOfAttractiveResources(12, 5_000_000)).toBe('50000');
  });

  it('пустая сумма → 0; нулевая ставка → 0', () => {
    expect(countCostOfAttractiveResources(15, undefined)).toBe('0');
    expect(countCostOfAttractiveResources(0, 1_000_000)).toBe('0');
  });

  it('дробные выплаты дают строку toFixed(0) (без маскирования NaN)', () => {
    expect(countCostOfAttractiveResources(7, 333_333)).toBe('1944');
    expect(countCostOfAttractiveResources(12, 42)).toBe('0'); // 0.42 → toFixed(0) = '0'
  });
});

describe('entities/financing-variant/lib/attractive-resources — golden №5 countDynamicEscrowRate', () => {
  // Вариант сценария с продажами из первого месяца строительства (ветка 1 connectCostsAndRevenue):
  // revenueArr = [0, 3 000 000].
  const variantForDynamic = {
    buildingPeriods: ['Январь 24', 'Февраль 24'],
    periodsOfSalesArr: ['Январь 24', 'Февраль 24', 'Март 24', 'Апрель 24'],
    revenue: {
      default: 11_650_000,
      withCostOfAttractiveResources: 0,
      current: 0,
      autoSalesStep: 3_000_000,
      cumulative: [0, 3_000_000, 6_000_000, 9_000_000],
    },
    availableEscrow: { percentOfSales: 100, cumulative: [] },
    rates: { escrowCredit: 12, bankCredit: 15, investorA: 10, investorB: 12 },
    salesIncreaseStep: 10,
    interestRateReductionStep: 4,
  };

  it('месяц без выручки: percent=0 → ставка не меняется: платёж 25 000 при кумулятиве 2.5M', () => {
    expect(countDynamicEscrowRate(variantForDynamic, 2_500_000, 0)).toEqual(['25000', '12.00']);
  });

  it('месяц с выручкой 3M при эскроу 5M: percent=60 → a=6 → newRate<0.6% → 0.01/12 (квирк порога)', () => {
    // floor(3 000 000 / (5 000 000/100)) = 60; a = 60/10 = 6; newRate = (12 − 4*6)/12 = −1
    // → newRate*12 < 0.6 → newRate = 0.01/12; платёж = (5M/100)*(0.01/12) = 41.666 → '42'
    expect(countDynamicEscrowRate(variantForDynamic, 5_000_000, 1)).toEqual(['42', '0.01']);
  });

  it('квирк Infinity: нулевой эскроу-кумулятив → percent=Infinity → 0 (ставка не снижается)', () => {
    expect(countDynamicEscrowRate(variantForDynamic, 0, 1)).toEqual(['0', '12.00']);
    expect(countDynamicEscrowRate(variantForDynamic, undefined, 0)).toEqual(['0', '12.00']);
  });

  it('квирк NaN: salesIncreaseStep=0 → NaN-течение сохранено (паритет 1:1)', () => {
    const broken = { ...variantForDynamic, salesIncreaseStep: 0 };
    const [payment, rate] = countDynamicEscrowRate(broken, 5_000_000, 1);
    // аналогично: howMuch % 0 → NaN → a=NaN → newRate=NaN → 'NaN'
    expect(payment).toBe('NaN');
    expect(rate).toBe('NaN');
    expect(
      countDynamicEscrowRate(
        { ...variantForDynamic, interestRateReductionStep: 0 },
        5_000_000,
        1,
      ),
    ).toEqual(['50000', '12.00']); // без снижения ставки: floor(60)=60, a=6, (12-0*6)/12=1 → платёж (5M/100)*1
  });
});
