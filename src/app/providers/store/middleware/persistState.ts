import { isAnyOf, type Middleware } from '@reduxjs/toolkit';
import { z } from 'zod';

import {
  objectAdded,
  objectDeleted,
  objectsLoaded,
  objectUpdated,
  buildingObjectEntitiesSchema,
} from '@entities/building-object';
import {
  variantAdded,
  variantDeleted,
  variantsLoaded,
  variantUpdated,
  financingVariantEntitiesSchema,
} from '@entities/financing-variant';
import { chosenObjectIdChanged, chosenVariantIdChanged } from '@entities/workspace';
import { writeJson } from '@shared/api/localStorage';
import { STORAGE_KEYS } from '@shared/config/storage-keys';

import type { RootState } from '../rootReducer';

// Персистентность v2 (решение 6.2.A/6.3): чистые редьюсеры; ВСЕ side-effects localStorage —
// в этом middleware. Лegacy-ключ `savedState` НИКОГДА не пишется (безопасный откат на старую версию).

const persistableAction = isAnyOf(
  objectAdded,
  objectUpdated,
  objectDeleted,
  objectsLoaded,
  variantAdded,
  variantUpdated,
  variantDeleted,
  variantsLoaded,
  chosenObjectIdChanged,
  chosenVariantIdChanged,
);

// NaN/Infinity не существуют в JSON (сериализуются как null). На записи нормализуем их в 0,
// чтобы v2-снапшот всегда проходил строгие схемы при загрузке.
export const normalizeFiniteNumbers = (value: unknown): unknown => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (Array.isArray(value)) {
    return value.map(normalizeFiniteNumbers);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalizeFiniteNumbers(item)]),
    );
  }
  return value;
};

export const v2SnapshotSchema = z.object({
  schemaVersion: z.literal(2),
  objects: buildingObjectEntitiesSchema,
  variants: financingVariantEntitiesSchema,
});

export const buildV2Snapshot = (
  state: Pick<RootState, 'buildingObjects' | 'financingVariants'>,
): unknown =>
  normalizeFiniteNumbers({
    schemaVersion: 2 as const,
    objects: {
      entities: state.buildingObjects.entities,
      ids: [...state.buildingObjects.ids],
    },
    variants: {
      entities: state.financingVariants.entities,
      ids: [...state.financingVariants.ids],
    },
  });

const chosenSnapshot = (workspace: RootState['workspace']) => ({
  chosenObjectId: workspace.chosenObjectId,
  chosenVariantId: workspace.chosenVariantId,
});

const writeSnapshots = (state: RootState): void => {
  writeJson(STORAGE_KEYS.savedStateV2, buildV2Snapshot(state));
  writeJson(STORAGE_KEYS.chosenV2, chosenSnapshot(state.workspace));
};

let writeTimer: ReturnType<typeof setTimeout> | null = null;
let pendingWrite: (() => void) | null = null;

const scheduleWrite = (write: () => void, delayMs: number): void => {
  pendingWrite = write;
  if (writeTimer !== null) {
    clearTimeout(writeTimer);
  }
  writeTimer = setTimeout(() => {
    writeTimer = null;
    const task = pendingWrite;
    pendingWrite = null;
    task?.();
  }, delayMs);
};

/**
 * persistState middleware: debounced-запись v2-снапшота при действиях слайсов
 * buildingObjects / financingVariants / workspace (решение 6.3).
 */
export const persistStateMiddlewareFactory = (delayMs = 300): Middleware =>
  api => next => action => {
    const result = next(action);
    if (persistableAction(action)) {
      const state = api.getState() as RootState;
      if (delayMs <= 0) {
        writeSnapshots(state);
      } else {
        const snapshot = () => writeSnapshots(api.getState() as RootState);
        void state;
        scheduleWrite(snapshot, delayMs);
      }
    }
    return result;
  };

// Экспорт по умолчанию для стора — debounced-запись (300 мс).
export const persistStateMiddleware = persistStateMiddlewareFactory(300);
