import { createSelector } from '@reduxjs/toolkit';

import type { BuildingObject } from './types';
import type { BuildingObjectEntities } from './slice';

// Селекторы принимают состояние структурно (только интересующий срез) — entities не
// импортируют app-слой (направление FSD). RootState в store.ts структурно совместим.
const selectState = (state: { buildingObjects: BuildingObjectEntities }) =>
  state.buildingObjects;

export const selectBuildingObjectEntities = createSelector(
  [selectState],
  state => state.entities,
);

// Объекты в порядке добавления (ids) — порядок словаря legacy не гарантирован,
// селект «Выберите объект» должен показывать стабильный список.
export const selectBuildingObjects = createSelector(
  [selectState],
  state =>
    state.ids
      .map(id => state.entities[id])
      .filter((object): object is BuildingObject => object !== undefined),
);

export const selectBuildingObjectNames = createSelector(
  [selectBuildingObjects],
  objects => objects.map(object => ({ id: object.id, name: object.name })),
);

export const selectBuildingObjectById = createSelector(
  [selectBuildingObjectEntities, (_state: unknown, id: string) => id],
  (entities, id) => entities[id] ?? null,
);
