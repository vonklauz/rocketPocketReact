import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { FinancingVariant } from './types';

// financingVariantsSlice — чистый редьюсер БЕЗ side-effects (решение 6.3).
export interface FinancingVariantEntities {
  entities: Record<string, FinancingVariant>;
  ids: string[];
}

const initialState: FinancingVariantEntities = { entities: {}, ids: [] };

export const financingVariantsSlice = createSlice({
  name: 'financingVariants',
  initialState,
  reducers: {
    variantAdded(state, action: PayloadAction<{ id: string; variant: FinancingVariant }>) {
      if (!(action.payload.id in state.entities)) {
        state.ids.push(action.payload.id);
      }
      state.entities[action.payload.id] = action.payload.variant;
    },
    variantUpdated(state, action: PayloadAction<{ id: string; variant: FinancingVariant }>) {
      if (!(action.payload.id in state.entities)) {
        state.ids.push(action.payload.id);
      }
      state.entities[action.payload.id] = action.payload.variant;
    },
    variantDeleted(state, action: PayloadAction<string>) {
      delete state.entities[action.payload];
      state.ids = state.ids.filter(id => id !== action.payload);
    },
    /** Первичная загрузка из storage (preloadedState/миграция). */
    variantsLoaded(state, action: PayloadAction<Record<string, FinancingVariant>>) {
      state.entities = action.payload;
      state.ids = Object.keys(action.payload);
    },
  },
});

export const {
  variantAdded,
  variantUpdated,
  variantDeleted,
  variantsLoaded,
} = financingVariantsSlice.actions;

export const financingVariantsReducer = financingVariantsSlice.reducer;
