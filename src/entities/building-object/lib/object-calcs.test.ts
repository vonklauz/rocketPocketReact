import { describe, expect, it } from 'vitest';

import {
  checkEstateAreas,
  countEstateTypePrice,
  countM2CostPrice,
  countRevenueOfObject,
  sanitizeNumberField,
  sumEstateAreas,
} from './object-calcs';
import type { EstateTypesRecord } from './object-calcs';

// ГЛОЛДЕН-СЦЕНАРИЙ 6.4 (сверочный смоук плана):
// объект — смета 10 000 000, площадь 1000, квартиры 700 / офисы 200 / парковка 100,
// наценки 20 / 10 / 5. Числа зафиксированы сверкой с legacy-аппом по формулам:
// m2 = 10 000 000 / 1 000 = 10 000;
// цена кв.  = (10 000/100)*20 + 10 000 = 12 000;
// цена оф.  = (10 000/100)*10 + 10 000 = 11 000;
// цена парк.= (10 000/100)*5  + 10 000 = 10 500;
// бюджет выручки = 12 000*700 + 11 000*200 + 10 500*100 = 11 650 000.
export const makeEstateTypes = (overrides: Partial<Record<string, { area: number; markup: number }>> = {}): EstateTypesRecord => ({
  flats: { area: 700, markup: 20, price: 0, ...overrides.flats },
  offices: { area: 200, markup: 10, price: 0, ...overrides.offices },
  tradeArea: { area: 0, markup: 0, price: 0, ...overrides.tradeArea },
  storages: { area: 0, markup: 0, price: 0, ...overrides.storages },
  parking: { area: 100, markup: 5, price: 0, ...overrides.parking },
});

describe('entities/building-object/lib — golden №10 (паспорт объекта)', () => {
  it('countM2CostPrice: смета/площадь → строка toFixed(0)', () => {
    expect(countM2CostPrice(10_000_000, 1000)).toBe('10000');
  });

  it('countM2CostPrice: пустые поля ведут как legacy (NaN → «NaN», деление на пустую площадь → «Infinity»)', () => {
    // legacy: +'' / +'' → 0/0 → NaN → 'NaN'
    expect(countM2CostPrice(0, 0)).toBe('NaN');
    // legacy: смета есть, площадь не указана → Infinity
    expect(countM2CostPrice(10_000_000, 0)).toBe('Infinity');
  });

  it('countEstateTypePrice: наценка % от себестоимости м²', () => {
    expect(countEstateTypePrice(10_000, 20)).toBe('12000');
    expect(countEstateTypePrice(10_000, 10)).toBe('11000');
    expect(countEstateTypePrice(10_000, 5)).toBe('10500');
  });

  it('countRevenueOfObject: бюджет выручки только по типам с заполненной площадью', () => {
    const estateTypes = makeEstateTypes();
    const result = countRevenueOfObject(10_000, estateTypes);
    // Число из сверочной строки: 12 000*700 + 11 000*200 + 10 500*100
    expect(result.revenue).toBe(11_650_000);
    expect(result.prices.flats).toBe('12000');
    expect(result.prices.offices).toBe('11000');
    expect(result.prices.parking).toBe('10500');
    // у типов без площади цена не рассчитывается (как в legacy — поле остаётся не тронутым)
    expect(result.prices.tradeArea).toBe('0');
    expect(result.prices.storages).toBe('0');
  });

  it('checkEstateAreas: жёсткое равенство площадей (пустые типы дают 0)', () => {
    const estateTypes = makeEstateTypes();
    expect(checkEstateAreas(1000, [700, 200, 0, 0, 100])).toBe(true);
    expect(checkEstateAreas(1000, [700, 200, 0, 0, 100])).toBe(
      sumEstateAreas(estateTypes) === 1000,
    );
    expect(checkEstateAreas(1000, [700, 200, 0, 0, 99])).toBe(false);
    expect(checkEstateAreas(0, [0, 0, 0, 0, 0])).toBe(true); // всё пусто: 0 === 0
  });

  it('sanitizeNumberField: правило паспорта (числа < 1 → пусто)', () => {
    expect(sanitizeNumberField('12')).toBe('12');
    expect(sanitizeNumberField('10 000')).toBe('10000');
    expect(sanitizeNumberField('0')).toBe('');
    expect(sanitizeNumberField('')).toBe('');
    expect(sanitizeNumberField('abc')).toBe('');
    expect(sanitizeNumberField('12a.5x')).toBe('12.5');
    expect(sanitizeNumberField('-5')).toBe('5'); // минус вырезается санитизацией
    expect(sanitizeNumberField('.')).toBe(''); // NaN-коэрциция → пусто
  });
});
