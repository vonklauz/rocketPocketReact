import { configureStore } from '@reduxjs/toolkit';

import { loadPreloadedState } from './preloadedState';
import { persistStateMiddleware } from './middleware/persistState';
import { rootReducer, type RootState } from './rootReducer';

// preloadedState: синхронное чтение storage (v2 → иначе legacy+миграция) до configureStore —
// сохраняет поведение legacy «состояние доступно в componentDidMount» (решение 6.3).
export const configureAppStore = (preloadedState?: RootState) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: getDefaultMiddleware => getDefaultMiddleware().concat(persistStateMiddleware),
  });

// Тестовой обвязке/страницам часто нужен «чистый» стор без чтения localStorage.
export const configureEmptyStore = () => configureAppStore(undefined);

export const store = configureAppStore(loadPreloadedState());

export type { RootState } from './rootReducer';
export type AppDispatch = ReturnType<typeof configureAppStore>['dispatch'];
