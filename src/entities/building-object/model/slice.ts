import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

// buildingObjectsSlice — чистый редьюсер БЕЗ side-effects (решение 6.3):
// запись в localStorage выполняет persist-middleware, а не редьюсер.
import type { BuildingObject } from './types';

export interface BuildingObjectEntities {
  entities: Record<string, BuildingObject>;
  ids: string[];
}

const initialState: BuildingObjectEntities = { entities: {}, ids: [] };

export const buildingObjectsSlice = createSlice({
  name: 'buildingObjects',
  initialState,
  reducers: {
    objectAdded(state, action: PayloadAction<{ id: string; object: BuildingObject }>) {
      if (!(action.payload.id in state.entities)) {
        state.ids.push(action.payload.id);
      }
      state.entities[action.payload.id] = action.payload.object;
    },
    objectUpdated(state, action: PayloadAction<{ id: string; object: BuildingObject }>) {
      if (!(action.payload.id in state.entities)) {
        state.ids.push(action.payload.id);
      }
      state.entities[action.payload.id] = action.payload.object;
    },
    objectDeleted(state, action: PayloadAction<string>) {
      delete state.entities[action.payload];
      state.ids = state.ids.filter(id => id !== action.payload);
    },
    /** Первичная загрузка из storage (preloadedState/миграция). */
    objectsLoaded(state, action: PayloadAction<Record<string, BuildingObject>>) {
      state.entities = action.payload;
      state.ids = Object.keys(action.payload);
    },
  },
});

export const {
  objectAdded,
  objectUpdated,
  objectDeleted,
  objectsLoaded,
} = buildingObjectsSlice.actions;

export const buildingObjectsReducer = buildingObjectsSlice.reducer;
