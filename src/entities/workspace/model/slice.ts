import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

// workspace: выбранные объект/вариант — персист «выбранного» (фича 0.9.1 README).
// В legacy это было замешано в isChosenObject у объекта (state v2 — раздел 6.1).
export interface WorkspaceState {
  chosenObjectId: string | null;
  chosenVariantId: string | null;
}

const initialState: WorkspaceState = {
  chosenObjectId: null,
  chosenVariantId: null,
};

export const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    chosenObjectIdChanged(state, action: PayloadAction<string | null>) {
      state.chosenObjectId = action.payload;
      // Смена объекта сбрасывает выбранный вариант — как в legacy fin-plan page
      // (setDefaultState при смене объекта сбрасывает chosenVariant).
      state.chosenVariantId = null;
    },
    chosenVariantIdChanged(state, action: PayloadAction<string | null>) {
      state.chosenVariantId = action.payload;
    },
  },
});

export const { chosenObjectIdChanged, chosenVariantIdChanged } = workspaceSlice.actions;

export const workspaceReducer = workspaceSlice.reducer;
