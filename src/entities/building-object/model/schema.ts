import { z } from 'zod';

// Схема v2 для валидации данных из storage (persist + preloadedState).
// z.number().finite() отклоняет NaN (NaN в storage не попадает: этап 6 санитизирует
// значения перед записью, поэтому в v2-данных NaN быть не может).
const numberValue = z.number().finite();

export const estateTypeInfoSchema = z.object({
  area: numberValue,
  markup: numberValue,
  price: numberValue,
});

export const buildingObjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  estimate: numberValue,
  totalArea: numberValue,
  estateTypes: z.object({
    flats: estateTypeInfoSchema,
    offices: estateTypeInfoSchema,
    tradeArea: estateTypeInfoSchema,
    storages: estateTypeInfoSchema,
    parking: estateTypeInfoSchema,
  }),
});

export type ParsedBuildingObject = z.infer<typeof buildingObjectSchema>;

// Словарь объектов + упорядоченный список id; каждый id обязан существовать в entities.
export const buildingObjectEntitiesSchema = z
  .object({
    entities: z.record(z.string(), buildingObjectSchema),
    ids: z.array(z.string()),
  })
  .refine(state => state.ids.every(id => state.entities[id] !== undefined), {
    message: 'ids содержит id, отсутствующий в entities',
  });
