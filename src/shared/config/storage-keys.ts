// Ключи localStorage.
// V2 — ключи нового приложения (этап 6, решение 6.2 «новый ключ + read-only legacy»).
// LEGACY — ключи старого аппа: `savedState` читается только на миграции и НИКОГДА не
// перезаписывается (безопасный откат пользователя на старую версию); `chosenData`
// в старом коде мёртв (savedChosenData.js) и не мигрируется.
export const STORAGE_KEYS = {
  savedStateV2: 'rp.savedState.v2',
  chosenV2: 'rp.chosen.v2',
  legacySavedState: 'savedState',
  legacyChosen: 'chosenData',
} as const;
