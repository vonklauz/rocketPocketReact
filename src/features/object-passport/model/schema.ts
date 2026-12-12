import { z } from 'zod';

import { ESTATE_TYPE_KEYS } from '@entities/building-object/model/types';
import type { EstateTypeKey } from '@entities/building-object/model/types';

// Zod-схема формы паспорта (требование 7.1 плана; TanStack Form v1 читает её через
// Standard Schema). Сообщения паритета legacy:
// «Данное поле обязательно к заполнению» (small под полем при очистке),
// «Указана некорректная площадь» (form-level, поверх — флаг isAreaError после «Далее»).
const requiredNumericField = z
  .string()
  .min(1, { message: 'Данное поле обязательно к заполнению' })
  .refine(
    value => Number.isFinite(Number(value)) && Number(value) >= 1,
    { message: 'Введите число не меньше 1' },
  );

const optionalNumericField = z.string().refine(
  value => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 1),
  { message: 'Введите число не меньше 1' },
);

const requiredName = z.string().min(1, { message: 'Данное поле обязательно к заполнению' });

const estateNumbersRecord = z.object(
  ESTATE_TYPE_KEYS.reduce(
    (acc, key) => ({ ...acc, [key]: optionalNumericField }),
    {} as { [K in EstateTypeKey]: z.ZodString },
  ),
);

export const objectPassportSchema = z
  .object({
    name: requiredName,
    estimate: requiredNumericField,
    totalArea: requiredNumericField,
    detailedDescription: z.string(),
    areas: estateNumbersRecord,
    markups: estateNumbersRecord,
  })
  .superRefine((values, ctx) => {
    // checkEstateAreas legacy: +totalArea === Σ +areas.
    const areas = ESTATE_TYPE_KEYS.map(key => Number(values.areas[key] || 0));
    const total = Number(values.totalArea || 0);
    if (areas.reduce((sum, area) => sum + area, 0) !== total) {
      ctx.addIssue({
        code: 'custom',
        path: ['areas'],
        message: 'Указана некорректная площадь',
      });
    }
  });

export type ObjectPassportValues = z.infer<typeof objectPassportSchema>;
