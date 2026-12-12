import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';

import { variantUpdated, type FinancingVariant } from '@entities/financing-variant';
import { applySpendingChain, type SpendingChainSource } from '@entities/financing-variant/lib/spending-chains';
import { parseNumericInput } from '@shared/lib/numbers';

// Требование 8.2/8.4: UI-состояние внесения/вычитания средств (источник/сумма/дата —
// не персистится) + dispatch merged-цепочки из entities
// (legacy: addCash → addCashToChart → countCurrentSpending → updateCostOfAttRes…).
// Ошибки — window.alert тем же текстом; данные не меняются.

export const useSpendingEntries = () => {
  const dispatch = useDispatch();

  const [chosenSource, setChosenSourceRaw] = useState('');
  const [sum, setSumRaw] = useState('');
  const [date, setDateRaw] = useState('');

  const setChosenSource = useCallback((raw: string) => setChosenSourceRaw(raw), []);
  const setSum = useCallback((raw: string) => setSumRaw(parseNumericInput(raw)), []);
  const setDate = useCallback((raw: string) => setDateRaw(raw), []);

  const applySpending = useCallback(
    (
      variant: FinancingVariant,
      source: SpendingChainSource,
      periodsArr: readonly string[],
      op: '+' | '-',
    ) => {
      const result = applySpendingChain(variant, source, sum, date, periodsArr, op);
      if (!result.ok) {
        window.alert(result.error);
        // Паритет: legacy в ошибке обновлял состояние unchanged-копией — данные те же.
        return;
      }
      dispatch(variantUpdated({ id: result.variant.id, variant: result.variant }));
    },
    [date, dispatch, sum],
  );

  return {
    chosenSource,
    setChosenSource,
    sum,
    setSum,
    date,
    setDate,
    applySpending,
  };
};

export type SpendingEntriesController = ReturnType<typeof useSpendingEntries>;
