import { combineReducers } from '@reduxjs/toolkit';

import { buildingObjectsReducer } from '@entities/building-object';
import { financingVariantsReducer } from '@entities/financing-variant';
import { workspaceReducer } from '@entities/workspace';

export const rootReducer = combineReducers({
  buildingObjects: buildingObjectsReducer,
  financingVariants: financingVariantsReducer,
  workspace: workspaceReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
