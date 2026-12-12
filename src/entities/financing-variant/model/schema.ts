import { z } from 'zod';

import { SOURCE_KEYS, RATE_KEYS } from './types';

const numberValue = z.number().finite();

const estateTypeInfo = z.object({
  area: numberValue,
  markup: numberValue,
  price: numberValue,
});

const source = z.object({
  default: numberValue,
  current: numberValue,
});

export const revenueSchema = z.object({
  default: numberValue,
  withCostOfAttractiveResources: numberValue,
  current: numberValue,
  autoSalesStep: numberValue,
  cumulative: z.array(numberValue),
});

export const escrowSchema = z.object({
  percentOfSales: numberValue,
  cumulative: z.array(numberValue),
});

export const financingVariantSchema = z.object({
  id: z.string(),
  objectId: z.string(),
  name: z.string(),
  buildingPeriods: z.array(z.string()),
  periodsOfSalesArr: z.array(z.string()),
  sources: z.object(
    SOURCE_KEYS.reduce(
      (acc, key) => ({ ...acc, [key]: source }),
      {} as { [K in (typeof SOURCE_KEYS)[number]]: typeof source },
    ),
  ),
  deficit: z.object({ default: numberValue, current: numberValue }),
  estimate: z.object({ default: numberValue, current: numberValue }),
  buildingArea: numberValue,
  estateTypes: z.object({
    flats: estateTypeInfo,
    offices: estateTypeInfo,
    tradeArea: estateTypeInfo,
    storages: estateTypeInfo,
    parking: estateTypeInfo,
  }),
  revenue: revenueSchema,
  availableEscrow: escrowSchema,
  cumulativeSpendings: z.object(
    SOURCE_KEYS.reduce(
      (acc, key) => ({ ...acc, [key]: z.array(numberValue) }),
      {} as { [K in (typeof SOURCE_KEYS)[number]]: z.ZodArray<typeof numberValue> },
    ),
  ),
  costsArr: z.array(numberValue),
  costOfAttractiveResources: numberValue,
  finalCostOfAttractiveResources: numberValue,
  rates: z.object(
    RATE_KEYS.reduce(
      (acc, key) => ({ ...acc, [key]: numberValue }),
      {} as { [K in (typeof RATE_KEYS)[number]]: z.ZodNumber },
    ),
  ),
  interestRateReductionStep: numberValue,
  salesIncreaseStep: numberValue,
});

export type ParsedFinancingVariant = z.infer<typeof financingVariantSchema>;

export const financingVariantEntitiesSchema = z
  .object({
    entities: z.record(z.string(), financingVariantSchema),
    ids: z.array(z.string()),
  })
  .refine(state => state.ids.every(id => state.entities[id] !== undefined), {
    message: 'ids содержит id, отсутствующий в entities',
  });
