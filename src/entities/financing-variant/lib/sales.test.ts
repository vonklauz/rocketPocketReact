import { describe, expect, it } from 'vitest';

import { countEstateTypeSalePrice, setSalesAutoMode } from './sales';

// Golden №7, №8 (6.4).
describe('entities/financing-variant/lib/sales — golden №7 countEstateTypeSalePrice', () => {
  it('без площади → «0»', () => {
    expect(countEstateTypeSalePrice({ area: 0, markup: 20 }, 10_000)).toBe('0');
  });

  it('((costPrice/100)*markup + costPrice).toFixed(0)', () => {
    expect(countEstateTypeSalePrice({ area: 700, markup: 20 }, 10_000)).toBe('12000');
    expect(countEstateTypeSalePrice({ area: 200, markup: 10 }, 10_000)).toBe('11000');
    expect(countEstateTypeSalePrice({ area: 100, markup: 5 }, 10_000)).toBe('10500');
  });

  it('нулевой наценки → себестоимость как есть', () => {
    expect(countEstateTypeSalePrice({ area: 700, markup: 0 }, 10_000)).toBe('10000');
  });

  it('дробные цены (корректированная себестоимость 10112.5, сценарий 6.4)', () => {
    expect(countEstateTypeSalePrice({ area: 700, markup: 20 }, 10_112.5)).toBe('12135');
    expect(countEstateTypeSalePrice({ area: 200, markup: 10 }, 10_112.5)).toBe('11124');
    expect(countEstateTypeSalePrice({ area: 100, markup: 5 }, 10_112.5)).toBe('10618');
  });

  it('не маскируем NaN-коэрциции (NaN себестоимость → строка «NaN»)', () => {
    expect(countEstateTypeSalePrice({ area: 700, markup: 20 }, Number.NaN)).toBe('NaN');
  });
});

describe('entities/financing-variant/lib/sales — golden №8 setSalesAutoMode', () => {
  const baseRevenue = {
    default: 11_650_000,
    withCostOfAttractiveResources: 11_650_000,
    current: 11_650_000,
    autoSalesStep: 3_000_000,
    cumulative: [],
  };
  const periods = ['Февраль 24', 'Март 24', 'Апрель 24', 'Май 24'];

  it('авто-режим сценария 6.4: [0, 3M, 6M, 9M], остаток 2.65M', () => {
    const revenue = setSalesAutoMode({
      periodsOfSalesArr: periods,
      revenue: { ...baseRevenue },
    });
    expect(revenue.cumulative).toEqual([0, 3_000_000, 6_000_000, 9_000_000]);
    expect(revenue.current).toBe(2_650_000);
  });

  it('cumulative[0] = 0 всегда (legacy)', () => {
    const revenue = setSalesAutoMode({
      periodsOfSalesArr: periods,
      revenue: { ...baseRevenue, cumulative: [5_000_000] },
    });
    expect(revenue.cumulative[0]).toBe(0);
  });

  it('остаток меньше шага → распределяется остаток', () => {
    const revenue = setSalesAutoMode({
      periodsOfSalesArr: ['Февраль 24', 'Март 24'],
      revenue: { ...baseRevenue, current: 2_000_000 },
    });
    expect(revenue.cumulative).toEqual([0, 2_000_000]);
    expect(revenue.current).toBe(0);
  });

  it('текущий бюджет уже был: авто НЕ очищает существующие продажи сверх сброса [0]', () => {
    const revenue = setSalesAutoMode({
      periodsOfSalesArr: periods,
      revenue: { ...baseRevenue, cumulative: [0, 5_000_000] },
    });
    // addCashToChart добавляет к существующему кумулятиву (как в legacy)
    expect(revenue.cumulative).toEqual([0, 8_000_000, 6_000_000, 9_000_000]);
    expect(revenue.current).toBe(2_650_000);
  });

  it('autoSalesStep пуст (NaN) → распределение остатками, квирк legacy сохранён', () => {
    const revenue = setSalesAutoMode({
      periodsOfSalesArr: ['Февраль 24', 'Март 24'],
      revenue: { ...baseRevenue, autoSalesStep: Number.NaN, current: 2_000_000 },
    });
    // current > NaN → false → sumToAdd = current
    expect(revenue.cumulative).toEqual([0, 2_000_000]);
    expect(revenue.current).toBe(0);
  });

  it('один месяц продаж — распределения нет (i>0 условие)', () => {
    const revenue = setSalesAutoMode({
      periodsOfSalesArr: ['Февраль 24'],
      revenue: { ...baseRevenue },
    });
    expect(revenue.cumulative).toEqual([0]);
    expect(revenue.current).toBe(11_650_000);
  });
});
