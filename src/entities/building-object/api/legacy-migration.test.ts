import { describe, expect, it, vi } from 'vitest';

import { buildingObjectSchema } from '@entities/building-object';
import { financingVariantSchema as variantSchema } from '@entities/financing-variant';

import { migrateLegacySavedState } from './legacy-migration';

// Fixture-тест миграции (обязателен по плану 6.2 п.4 — защита от потери данных пользователей).
// Структура полностью восстановлена из конструкторов состояния legacy
// (objectsPage/index.jsx saveObject + finPlanPage/index.jsx variantData) по золотому сценарию 6.4.
const legacyFixture = {
  'objectOfBuilding0.123': {
    id: 'objectOfBuilding0.123',
    general: {
      name: { value: 'Объект-1', isFilled: true },
      estimate: { value: '10000000', isFilled: true },
      totalArea: { value: '1000', isFilled: true },
      detailedDescription: 'ЖК «Северный»',
      m2CostPrice: '10000',
      revenueExcludingCostOfBorrowedResources: '11650000',
    },
    flats: { area: '700', markup: '20', price: '12000' },
    offices: { area: '200', markup: '10', price: '11000' },
    tradeArea: { area: '', markup: '', price: '' },
    storages: { area: '', markup: '', price: '' },
    parking: { area: '100', markup: '5', price: '10500' },
    isEstateTypeIndicated: true,
    isShownSecondPart: true,
    isChosenObject: 'objectOfBuilding0.123',
    isAreaError: false,
    isCreating: false,
    variantsOfFinancing: {
      'variantOfFinancing0.456': {
        id: 'variantOfFinancing0.456',
        name: 'Вариант-1',
        startOfBuildingMonth: 'Декабрь',
        startOfBuildingYear: '24',
        endOfBuildingMonth: 'Январь',
        endOfBuildingYear: '25',
        buildingPeriods: ['Декабрь 24', 'Январь 25'],
        startOfSalesMonth: 'Ноябрь',
        startOfSalesYear: '24',
        endOfSalesMonth: 'Февраль',
        endOfSalesYear: '25',
        periodsOfSalesArr: ['Ноябрь 24', 'Декабрь 24', 'Январь 25', 'Февраль 25'],
        chosenSource: 'ownFunds',
        sumOfCost: '500000',
        dateOfCost: 'Декабрь 24',
        sumOfSales: '',
        dateOfSales: '',
        interestRateReductionStep: '4',
        salesIncreaseStep: '10',
        costsArr: [5_000_000, 10_000_000],
        costOfAttractiveResources: 112500,
        finalCostOfAttractiveResources: 112500,
        buildingArea: '1000',
        estimate: { default: '10000000', current: '10000000', withCostOfAttractiveResources: '', changesArr: [] },
        ownFunds: { default: '3000000', current: '1500000', changesArr: [1_500_000, 3_000_000] },
        escrowCredit: { default: '5000000', current: '5000000', changesArr: [2_500_000, 5_000_000], rate: '12' },
        bankCredit: { default: '2000000', current: '2000000', changesArr: [1_000_000, 2_000_000], rate: '15' },
        investorA: { default: '', current: '', changesArr: [], rate: '10' },
        investorB: { default: '', current: '', changesArr: [], rate: '12' },
        deficiteOfFinancing: { default: 0, current: 0, changesArr: [] },
        revenue: {
          default: '11650000',
          withCostOfAttractiveResources: 11_781_100,
          current: 2_650_000,
          autoSalesStep: '3000000',
          changesArr: [0, 3_000_000, 6_000_000, 9_000_000],
        },
        availableEscrowResource: { percentOfSales: '100', changesArr: [0, 3_000_000, 6_000_000, 9_000_000] },
        estateTypes: {
          flats: { area: '700', markup: '20', price: '12135' },
          offices: { area: '200', markup: '10', price: '11124' },
          tradeArea: { area: '', markup: '', price: '' },
          storages: { area: '', markup: '', price: '' },
          parking: { area: '100', markup: '5', price: '10618' },
        },
        doughnutChart: true,
        expensesChart: true,
        costOfAttractiveResourcesTable: true,
        firstCostCorrectionTable: true,
        salesChart: true,
        consolidateChart: true,
        deficiteTable: true,
        secondCostCorrectionChart: false,
      },
    },
  },
} as const;

describe('entities/building-object/api — migrateLegacySavedState (fixture, этап 6.1)', () => {
  it('fixture → ожидаемый v2-экспорт (объекты и варианты раздельно, UI-флаги выброшены)', () => {
    const migrated = migrateLegacySavedState(legacyFixture);
    expect(migrated).not.toBeNull();
    if (migrated === null) return;

    const { objects, variants } = migrated;

    // Объект: строки-числа → числа, name/description из general.
    const object = objects['objectOfBuilding0.123'];
    expect(object).toEqual({
      id: 'objectOfBuilding0.123',
      name: 'Объект-1',
      description: 'ЖК «Северный»',
      estimate: 10_000_000,
      totalArea: 1000,
      estateTypes: {
        flats: { area: 700, markup: 20, price: 12_000 },
        offices: { area: 200, markup: 10, price: 11_000 },
        tradeArea: { area: 0, markup: 0, price: 0 },
        storages: { area: 0, markup: 0, price: 0 },
        parking: { area: 100, markup: 5, price: 10_500 },
      },
    });

    // Вариант: расплющен из объекта, objectId проставлен, строки → числа.
    const variant = variants['variantOfFinancing0.456'];
    expect(variant).toEqual({
      id: 'variantOfFinancing0.456',
      objectId: 'objectOfBuilding0.123',
      name: 'Вариант-1',
      buildingPeriods: ['Декабрь 24', 'Январь 25'],
      periodsOfSalesArr: ['Ноябрь 24', 'Декабрь 24', 'Январь 25', 'Февраль 25'],
      sources: {
        ownFunds: { default: 3_000_000, current: 1_500_000 },
        bankCredit: { default: 2_000_000, current: 2_000_000 },
        escrowCredit: { default: 5_000_000, current: 5_000_000 },
        investorA: { default: 0, current: 0 },
        investorB: { default: 0, current: 0 },
      },
      deficit: { default: 0, current: 0 },
      estimate: { default: 10_000_000, current: 10_000_000 },
      buildingArea: 1000,
      estateTypes: {
        flats: { area: 700, markup: 20, price: 12_135 },
        offices: { area: 200, markup: 10, price: 11_124 },
        tradeArea: { area: 0, markup: 0, price: 0 },
        storages: { area: 0, markup: 0, price: 0 },
        parking: { area: 100, markup: 5, price: 10_618 },
      },
      revenue: {
        default: 11_650_000,
        withCostOfAttractiveResources: 11_781_100,
        current: 2_650_000,
        autoSalesStep: 3_000_000,
        cumulative: [0, 3_000_000, 6_000_000, 9_000_000],
      },
      availableEscrow: { percentOfSales: 100, cumulative: [0, 3_000_000, 6_000_000, 9_000_000] },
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
    });
  });

  it('производные согласованы — console.warn не вызывается', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    migrateLegacySavedState(legacyFixture);
    // Вfixture цены согласованы с countTotalSalePrice (112 500 затрат) — расхождений нет.
    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('мигрированные данные проходят строгие v2-схемы', () => {
    const migrated = migrateLegacySavedState(legacyFixture);
    if (migrated === null) throw new Error('миграция не должна падать');
    for (const object of Object.values(migrated.objects ?? {})) {
      expect(() => buildingObjectSchema.parse(object)).not.toThrow();
    }
    for (const variant of Object.values(migrated.variants ?? {})) {
      expect(() => variantSchema.parse(variant)).not.toThrow();
    }
  });

  it('расхождение производных → console.warn (значения сохраняются без правки)', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const diverged = JSON.parse(JSON.stringify(legacyFixture)) as Record<
      string,
      Record<string, unknown>
    >;
    const divergedObject = diverged['objectOfBuilding0.123'];
    if (divergedObject !== undefined) {
      const general = divergedObject['general'] as { m2CostPrice: string };
      general.m2CostPrice = '9999';
    }
    migrateLegacySavedState(diverged);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0]?.[0])).toContain('себестоимость м² сохранена как 9999, пересчитана как 10000');
    warnSpy.mockRestore();
  });

  it('некорректная структура (не словарь) → null; пустой объект → пустой результат', () => {
    expect(migrateLegacySavedState('garbage')).toBeNull();
    expect(migrateLegacySavedState(null)).toBeNull();
    expect(migrateLegacySavedState(undefined)).toBeNull();
    expect(migrateLegacySavedState({})).toEqual({ objects: {}, variants: {} });
  });

  it('variants у объекта без вариантов → пустой словарь; отсутствующие поля → нули', () => {
    const migrated = migrateLegacySavedState({
      'objectOfBuilding0.9': { general: { name: { value: 'Мусорный объект' } } },
    });
    if (migrated === null) throw new Error('не должно падать');
    expect(migrated.variants).toEqual({});
    expect(migrated.objects['objectOfBuilding0.9']).toEqual({
      id: 'objectOfBuilding0.9',
      name: 'Мусорный объект',
      description: '',
      estimate: 0,
      totalArea: 0,
      estateTypes: {
        flats: { area: 0, markup: 0, price: 0 },
        offices: { area: 0, markup: 0, price: 0 },
        tradeArea: { area: 0, markup: 0, price: 0 },
        storages: { area: 0, markup: 0, price: 0 },
        parking: { area: 0, markup: 0, price: 0 },
      },
    });
  });
});
