import { createSelector } from '@reduxjs/toolkit';

import type { WorkspaceState } from './slice';

const selectState = (state: { workspace: WorkspaceState }) => state.workspace;

export const selectWorkspace = createSelector([selectState], state => state);

export const selectChosenObjectId = createSelector(
  [selectState],
  state => state.chosenObjectId,
);

export const selectChosenVariantId = createSelector(
  [selectState],
  state => state.chosenVariantId,
);
