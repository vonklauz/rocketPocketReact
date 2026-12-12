import { z } from 'zod';

import { SOURCE_KEYS } from '@entities/financing-variant/model/types';
import type { SourceKey } from '@entities/financing-variant/model/types';

// Zod-схема формы создания варианта финансирования (требование 8.1):
// название обязательно; источники — произвольные числовые строки
// (санитизация [^0-9.] как в legacy getDefaultValue, правило «≥1» из паспорта не применяется).
const sourceDefaultField = z.string().refine(
  value => value === '' || Number.isFinite(Number(value)),
  { message: 'Введите число' },
);

const sourcesRecordShape = z.object(
  SOURCE_KEYS.reduce(
    (acc, key) => ({ ...acc, [key]: sourceDefaultField }),
    {} as { [K in SourceKey]: z.ZodString },
  ),
);

export const financingVariantFormSchema = z.object({
  name: z.string().min(1, { message: 'обязательно к заполнению' }),
  sources: sourcesRecordShape,
});

export type FinancingVariantFormValues = z.infer<typeof financingVariantFormSchema>;

export const emptySources = (): Record<SourceKey, string> =>
  Object.fromEntries(SOURCE_KEYS.map(key => [key, ''])) as Record<SourceKey, string>;

export const emptyFormValues = (): FinancingVariantFormValues => ({
  name: '',
  sources: emptySources(),
});
