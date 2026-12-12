import { readJson, readRaw } from '@shared/api/localStorage';
import { STORAGE_KEYS } from '@shared/config/storage-keys';

import { buildingObjectEntitiesSchema } from '@entities/building-object/model/schema';
import { financingVariantEntitiesSchema } from '@entities/financing-variant/model/schema';
import { z } from 'zod';

import { migrateLegacySavedState } from '@entities/building-object/api/legacy-migration';
import type { RootState } from './rootReducer';
import { writeJson } from '@shared/api/localStorage';

// Первичная загрузка состояния (решение 6.2 + 6.3):
// 1) если есть `rp.savedState.v2` (schemaVersion 2) — читаем его;
// 2) иначе читаем legacy `savedState`, прогоняем migrateLegacySavedState() и РЕЗУЛЬТАТ
//    записываем в v2-ключ (дальше персист только в v2; `savedState` — read-only);
// 3) если ничего нет — undefined (старт с пустым состоянием).
// Ключи `chosenData` legacy не мигрируются (мёртвый код старого аппа).

const workspaceSchema = z.object({
  chosenObjectId: z.string().nullable(),
  chosenVariantId: z.string().nullable(),
});

const chosenV2Schema = z.object({
  chosenObjectId: z.string().nullable(),
  chosenVariantId: z.string().nullable(),
});

const v2StorageSchema = z.object({
  schemaVersion: z.literal(2),
  objects: buildingObjectEntitiesSchema,
  variants: financingVariantEntitiesSchema,
});

/** JSON-граница: null (NaN старых сохранений сериализовался как null) → 0.
 * В v2-снапшоте `rp.savedState.v2` nullable-полей нет (все строки всегда непустые строки,
 * nullable chosen* живут в отдельном ключе `rp.chosen.v2` со своей схемой) — поэтому
 * замена null → 0 по всему дереву безопасна. */
const deepNullToZero = (value: unknown): unknown => {
  if (value === null) {
    return 0;
  }
  if (Array.isArray(value)) {
    return value.map(deepNullToZero);
  }
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, deepNullToZero(item)]),
    );
  }
  return value;
};

const loadV2State = (): Pick<RootState, 'buildingObjects' | 'financingVariants'> | null => {
  const raw = readJson(STORAGE_KEYS.savedStateV2);
  if (raw === null) {
    return null;
  }
  const parsed = v2StorageSchema.safeParse(deepNullToZero(raw));
  if (!parsed.success) {
    console.warn('[persist] v2-снапшот не прошёл валидацию — начинаем с пустого состояния', parsed.error);
    return null;
  }
  return {
    buildingObjects: parsed.data.objects,
    financingVariants: parsed.data.variants,
  };
};

const loadLegacyState = (): Pick<RootState, 'buildingObjects' | 'financingVariants'> | null => {
  const rawJson = readRaw(STORAGE_KEYS.legacySavedState);
  if (rawJson === null) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson) as unknown;
  } catch (error) {
    console.warn('[persist] legacy savedState повреждён — пропускаем', error);
    return null;
  }
  const migrated = migrateLegacySavedState(parsed);
  if (migrated === null) {
    return null;
  }
  // Решение 6.2 п.2: результат миграции сразу записывается в v2-ключ
  // (дальше приложение живёт в v2; savedState не трогается).
  writeJson(STORAGE_KEYS.savedStateV2, {
    schemaVersion: 2,
    objects: { entities: migrated.objects, ids: Object.keys(migrated.objects) },
    variants: { entities: migrated.variants, ids: Object.keys(migrated.variants) },
  });
  return {
    buildingObjects: { entities: migrated.objects, ids: Object.keys(migrated.objects) },
    financingVariants: { entities: migrated.variants, ids: Object.keys(migrated.variants) },
  };
};

const loadChosenState = (): RootState['workspace'] => {
  const v2Chosen = readJson(STORAGE_KEYS.chosenV2);
  if (v2Chosen !== null) {
    const parsed = chosenV2Schema.safeParse(v2Chosen);
    if (parsed.success) {
      return parsed.data;
    }
  }
  // legacy `chosenData` не читается (мёртвый ключ старого аппа).
  return workspaceSchema.parse({ chosenObjectId: null, chosenVariantId: null });
};

export const loadPreloadedState = (): RootState | undefined => {
  const entities =
    loadV2State() ?? loadLegacyState();
  const workspace = loadChosenState();
  if (entities === null) {
    return undefined;
  }
  return {
    buildingObjects: entities.buildingObjects,
    financingVariants: entities.financingVariants,
    workspace,
  };
};
