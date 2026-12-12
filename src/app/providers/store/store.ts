import { configureStore } from '@reduxjs/toolkit';

import { persistStateMiddleware } from './middleware/persistState';
import { rootReducer, type RootState } from './rootReducer';

// preloadedState передаётся с этапа 6: синхронное чтение storage (v2 | legacy+миграция)
// до configureStore сохраняет поведение legacy «состояние доступно в componentDidMount».
export const configureAppStore = (preloadedState?: RootState) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: getDefaultMiddleware => getDefaultMiddleware().concat(persistStateMiddleware),
  });

export const store = configureAppStore();

export type { RootState } from './rootReducer';
export type AppDispatch = ReturnType<typeof configureAppStore>['dispatch'];
