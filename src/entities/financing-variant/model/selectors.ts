import { createSelector } from '@reduxjs/toolkit';

import type { FinancingVariant, SourceKey } from './types';
import { SOURCE_KEYS } from './types';
import type { FinancingVariantEntities } from './slice';

const selectState = (state: unknown): FinancingVariantEntities => {
  const typed = state as { financingVariants?: FinancingVariantEntities } | null | undefined;
  return typed?.financingVariants ?? { entities: {}, ids: [] };
};

export const selectFinancingVariantEntities = createSelector(
  [selectState],
  state => state.entities,
);

export const selectFinancingVariants = createSelector(
  [selectState],
  state =>
    state.ids
      .map(id => state.entities[id])
      .filter((variant): variant is FinancingVariant => variant !== undefined),
);

/** Варианты, привязанные к объекту, в порядке добавления. */
export const selectVariantsByObjectId = createSelector(
  [selectFinancingVariants, (_state: unknown, objectId: string) => objectId],
  (variants, objectId) => variants.filter(variant => variant.objectId === objectId),
);

export const selectVariantById = createSelector(
  [selectFinancingVariantEntities, (_state: unknown, id: string) => id],
  (entities, id) => entities[id] ?? null,
);

/** Кумулятивный массив источника в месяце (undefined — месяц вне массива). */
export const getSpendingCumulative = (
  variant: FinancingVariant,
  sourceKey: SourceKey,
  month: number,
): number | undefined => variant.cumulativeSpendings[sourceKey]?.[month];

export const SOURCES_COUNT = SOURCE_KEYS.length;
