import { combineReducers } from '@reduxjs/toolkit';

import { buildingObjectsReducer } from '@entities/building-object';

// На этапах 5–6 сюда подключаются financingVariants и workspace.
export const rootReducer = combineReducers({
  buildingObjects: buildingObjectsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
