import { buildingObjectSchema } from '@entities/building-object/model/schema';
import type { BuildingObject, EstateTypeKey } from '@entities/building-object/model/types';
import { ESTATE_TYPE_KEYS } from '@entities/building-object/model/types';
import { countM2CostPrice, countRevenueOfObject } from '@entities/building-object/lib/object-calcs';
import { countTotalSalePriceChain } from '@entities/financing-variant/lib/chains';
import { financingVariantSchema } from '@entities/financing-variant/model/schema';
import type { FinancingVariant, RateKey, SourceKey } from '@entities/financing-variant/model/types';
import { RATE_KEYS, SOURCE_KEYS } from '@entities/financing-variant/model/types';

// Миграция legacy `savedState` → v2 (решение 6.2 A: новый ключ + read-only legacy).
//
// Правила (раздел 6.2):
// - passthrough неизвестных полей; строки-числа → number; UI-флаги выкидываются;
// - variantsOfFinancing расплющивается в отдельный словарь вариантов с objectId;
// - ID объектов/вариантов сохраняются как есть («objectOfBuilding0.123…»);
// - производные пересчитываются по v2-формулам: расхождение с сохранённым — console.warn.
// Разметка файла — единственная «миграционная граница», где допускается толерантный разбор.

export interface MigratedState {
  objects: Record<string, BuildingObject>;
  variants: Record<string, FinancingVariant>;
}

const warn = (message: string): void => {
  console.warn(`[миграция savedState] ${message}`);
};

// ── толерантные конвертеры (legacy хранит числа строками, массивы бывают строкой "") ──

const toNumber = (value: unknown): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const toNumberArray = (value: unknown): number[] =>
  Array.isArray(value) ? value.map(toNumber) : [];

const toPeriodsArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const legacyEstateTypes = (raw: unknown): Record<EstateTypeKey, { area: number; markup: number; price: number }> => {
  const source = isRecord(raw) ? raw : {};
  return Object.fromEntries(
    ESTATE_TYPE_KEYS.map(key => {
      const type = isRecord(source[key]) ? source[key] : {};
      return [
        key,
        {
          area: toNumber(type['area']),
          markup: toNumber(type['markup']),
          price: toNumber(type['price']),
        },
      ];
    }),
  ) as Record<EstateTypeKey, { area: number; markup: number; price: number }>;
};

const legacyFieldOfGeneral = (rawObject: Record<string, unknown>, field: string): unknown => {
  const general = isRecord(rawObject['general']) ? rawObject['general'] : {};
  const value = general[field];
  return isRecord(value) ? value['value'] : value;
};

const legacyVariantsOf = (rawObject: Record<string, unknown>): Record<string, unknown> =>
  isRecord(rawObject['variantsOfFinancing']) ? rawObject['variantsOfFinancing'] : {};

// ── миграция варианта ──

const migrateVariant = (variantId: string, objectId: string, raw: unknown): FinancingVariant => {
  const source = isRecord(raw) ? raw : {};
  const legacySources = (key: SourceKey): Record<string, unknown> =>
    isRecord(source[key]) ? (source[key] as Record<string, unknown>) : {};

  const estateTypes = legacyEstateTypes(source['estateTypes']);

  const variant: FinancingVariant = {
    id: typeof source['id'] === 'string' ? source['id'] : variantId,
    objectId,
    name: typeof source['name'] === 'string' ? source['name'] : '',
    buildingPeriods: toPeriodsArray(source['buildingPeriods']),
    periodsOfSalesArr: toPeriodsArray(source['periodsOfSalesArr']),
    sources: Object.fromEntries(
      SOURCE_KEYS.map(key => [
        key,
        {
          default: toNumber(legacySources(key)['default']),
          current: toNumber(legacySources(key)['current']),
        },
      ]),
    ) as Record<SourceKey, { default: number; current: number }>,
    deficit: {
      default: toNumber(
        isRecord(source['deficiteOfFinancing'])
          ? (source['deficiteOfFinancing'] as Record<string, unknown>)['default']
          : 0,
      ),
      current: toNumber(
        isRecord(source['deficiteOfFinancing'])
          ? (source['deficiteOfFinancing'] as Record<string, unknown>)['current']
          : 0,
      ),
    },
    estimate: {
      default: toNumber(
        isRecord(source['estimate']) ? (source['estimate'] as Record<string, unknown>)['default'] : 0,
      ),
      current: toNumber(
        isRecord(source['estimate']) ? (source['estimate'] as Record<string, unknown>)['current'] : 0,
      ),
    },
    buildingArea: toNumber(source['buildingArea']),
    estateTypes,
    revenue: {
      default: toNumber(
        isRecord(source['revenue']) ? (source['revenue'] as Record<string, unknown>)['default'] : 0,
      ),
      withCostOfAttractiveResources: toNumber(
        isRecord(source['revenue'])
          ? (source['revenue'] as Record<string, unknown>)['withCostOfAttractiveResources']
          : 0,
      ),
      current: toNumber(
        isRecord(source['revenue']) ? (source['revenue'] as Record<string, unknown>)['current'] : 0,
      ),
      autoSalesStep: toNumber(
        isRecord(source['revenue'])
          ? (source['revenue'] as Record<string, unknown>)['autoSalesStep']
          : 0,
      ),
      cumulative: toNumberArray(
        isRecord(source['revenue']) ? (source['revenue'] as Record<string, unknown>)['changesArr'] : undefined,
      ),
    },
    availableEscrow: {
      percentOfSales: isRecord(source['availableEscrowResource'])
        ? (toNumber((source['availableEscrowResource'] as Record<string, unknown>)['percentOfSales']) || 100)
        : 100,
      cumulative: toNumberArray(
        isRecord(source['availableEscrowResource'])
          ? (source['availableEscrowResource'] as Record<string, unknown>)['changesArr']
          : undefined,
      ),
    },
    cumulativeSpendings: Object.fromEntries(
      SOURCE_KEYS.map(key => [key, toNumberArray(legacySources(key)['changesArr'])]),
    ) as Record<SourceKey, number[]>,
    costsArr: toNumberArray(source['costsArr']),
    costOfAttractiveResources: toNumber(source['costOfAttractiveResources']),
    finalCostOfAttractiveResources: toNumber(source['finalCostOfAttractiveResources']),
    rates: Object.fromEntries(
      (RATE_KEYS as readonly RateKey[]).map(key => [key, toNumber(legacySources(key)['rate'])]),
    ) as Record<RateKey, number>,
    interestRateReductionStep: toNumber(source['interestRateReductionStep']),
    salesIncreaseStep: toNumber(source['salesIncreaseStep']),
    // Выкидываются UI-флаги/поля legacy: chosenSource, sumOfCost/dateOfCost/sumOfSales/dateOfSales,
    // startOfBuilding*/…, doughnutChart/expensesChart/…, isChosenObject, estimate.changesArr,
    // deficiteOfFinancing.changesArr (решение 6.1/6.2).
  };

  // Сверка производных: цены реализации по типам пересчитываются по цепочке countTotalSalePrice.
  const costPriceKnown = variant.buildingArea > 0 && variant.estimate.default > 0;
  if (costPriceKnown) {
    const recomputed = countTotalSalePriceChain({
      estimate: variant.estimate,
      buildingArea: variant.buildingArea,
      revenue: variant.revenue,
      costOfAttractiveResources: variant.costOfAttractiveResources,
      estateTypes: variant.estateTypes,
    });
    for (const key of ESTATE_TYPE_KEYS) {
      const savedPrice = variant.estateTypes[key].price;
      const savedPriceKnown = savedPrice > 0 && variant.estateTypes[key].area > 0;
      const recomputedPrice = Number(recomputed.prices[key]);
      if (savedPriceKnown && recomputedPrice !== savedPrice) {
        warn(
          `вариант «${variant.name || variant.id}»: цена реализации по типу «${key}» сохранена как ${savedPrice}, пересчитана как ${recomputedPrice}`,
        );
      }
    }
  }

  return variant;
};

// ── миграция объекта ──

const migrateObject = (objectId: string, raw: unknown): BuildingObject => {
  const source = isRecord(raw) ? raw : {};
  const estimate = toNumber(legacyFieldOfGeneral(source, 'estimate'));
  const totalArea = toNumber(legacyFieldOfGeneral(source, 'totalArea'));

  // В legacy объект хранит 5 плоских ключей (flats…parking) на верхнем уровне,
  // рядом с general (см. конструктор состояния objectsPage/index.jsx).
  const flatsLike = Object.fromEntries(
    ESTATE_TYPE_KEYS.map(key => {
      const type = isRecord(source[key]) ? source[key] : {};
      return [key, { area: toNumber(type['area']), markup: toNumber(type['markup']), price: toNumber(type['price']) }];
    }),
  ) as Record<EstateTypeKey, { area: number; markup: number; price: number }>;

  const object: BuildingObject = {
    id: typeof source['id'] === 'string' ? source['id'] : objectId,
    name: typeof legacyFieldOfGeneral(source, 'name') === 'string' ? (legacyFieldOfGeneral(source, 'name') as string) : '',
    description:
      typeof legacyFieldOfGeneral(source, 'detailedDescription') === 'string'
        ? (legacyFieldOfGeneral(source, 'detailedDescription') as string)
        : '',
    estimate,
    totalArea,
    estateTypes: flatsLike,
  };

  // Сверка производных паспорта (решение 6.1): m2CostPrice и revenueExcludingCostOfBorrowedResources.
  const savedM2 = toNumber(legacyFieldOfGeneral(source, 'm2CostPrice'));
  if (savedM2 > 0 && estimate > 0 && totalArea > 0) {
    const recomputedM2 = Number(countM2CostPrice(estimate, totalArea));
    if (recomputedM2 !== savedM2) {
      warn(
        `объект «${object.name || objectId}»: себестоимость м² сохранена как ${savedM2}, пересчитана как ${recomputedM2}`,
      );
    }
  }

  const savedRevenue = toNumber(legacyFieldOfGeneral(source, 'revenueExcludingCostOfBorrowedResources'));
  if (savedRevenue > 0 && totalArea > 0) {
    const m2 = estimate > 0 ? Number(countM2CostPrice(estimate, totalArea)) : 0;
    const { revenue } = countRevenueOfObject(m2, flatsLike);
    if (revenue !== savedRevenue) {
      warn(
        `объект «${object.name || objectId}»: бюджет выручки сохранён как ${savedRevenue}, пересчитан как ${revenue}`,
      );
    }
  }

  return object;
};

/**
 * migrateLegacySavedState(raw) → { objects, variants } | null.
 * raw — распарсенный JSON ключа `savedState` legacy-аппа:
 * { [objectId]: { id, general, flats…parking, isCreating, isChosenObject, variantsOfFinancing: {…} } }.
 * Неизвестные поля passthrough-игнорируются; некорректная структура (не словарь) → null.
 */
export const migrateLegacySavedState = (raw: unknown): MigratedState | null => {
  if (!isRecord(raw)) {
    if (raw !== null && raw !== undefined) {
      warn('структура savedState не распознана (ожидался словарь объектов) — миграция пропущена');
    }
    return null;
  }

  const objects: Record<string, BuildingObject> = {};
  const variants: Record<string, FinancingVariant> = {};

  for (const objectId of Object.keys(raw)) {
    const rawObject = raw[objectId];
    if (!isRecord(rawObject)) {
      continue;
    }
    objects[objectId] = migrateObject(objectId, rawObject);
    for (const [variantId, rawVariant] of Object.entries(legacyVariantsOf(rawObject))) {
      variants[variantId] = migrateVariant(variantId, objectId, rawVariant);
    }
  }

  return { objects, variants };
};

// Строгие схемы v2 — после миграции данные обязаны соответствовать модели
// (проверка миграции в тестах: fixture → schemas).
export const migrationSchemas = { buildingObjectSchema, financingVariantSchema };
