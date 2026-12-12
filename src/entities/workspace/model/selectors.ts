import { createSelector } from '@reduxjs/toolkit';

import type { WorkspaceState } from './slice';

const selectState = (state: unknown): WorkspaceState => {
  const typed = state as { workspace?: WorkspaceState } | null | undefined;
  return typed?.workspace ?? { chosenObjectId: null, chosenVariantId: null };
};

export const selectWorkspace = createSelector([selectState], state => state);

export const selectChosenObjectId = createSelector(
  [selectState],
  state => state.chosenObjectId,
);

export const selectChosenVariantId = createSelector(
  [selectState],
  state => state.chosenVariantId,
);
