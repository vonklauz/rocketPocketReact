import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';

import { variantUpdated, type FinancingVariant } from '@entities/financing-variant';
import type { EstateTypeKey } from '@entities/building-object/model/types';
import type { SourceKey } from '@entities/financing-variant/model/types';
import {
  addCashToChart,
  countCurrentSpending,
} from '@entities/financing-variant/lib/spending';
import {
  countTotalSalePriceChain,
  recalcCostOfAttractiveResources,
} from '@entities/financing-variant/lib/chains';
import { countAvailableEscrowStep } from '@entities/financing-variant/lib/escrow';
import { parseNumericInput } from '@shared/lib/numbers';

// Требование 8.2/8.4: цепочка внесения/вычитания средств (legacy addCash →
// addCashToChart → countCurrentSpending → updateCostOfAttRes → countEscrow/countTotalSalePrice).
// Legacy диспатчил промежуточные состояния и персистил каждое; финальное состояние
// совпадает с единым merged-dispatch здесь (паритет данных).
// Источник 'revenue' — ручной режим продаж (кумулятив выручки).

export type SpendingSourceKey = SourceKey | 'revenue';

const applyChainsForCosts = (variant: FinancingVariant): FinancingVariant => {
  const costPatch = recalcCostOfAttractiveResources(variant);
  const withCost: FinancingVariant = {
    ...variant,
    costOfAttractiveResources: costPatch.costOfAttractiveResources,
    finalCostOfAttractiveResources: costPatch.finalCostOfAttractiveResources,
    revenue: { ...variant.revenue, current: costPatch.revenueCurrent },
  };
  const pricePatch = countTotalSalePriceChain(withCost);
  return {
    ...withCost,
    estateTypes: Object.fromEntries(
      (Object.keys(withCost.estateTypes) as EstateTypeKey[]).map(key => [
        key,
        { ...withCost.estateTypes[key], price: Number(pricePatch.prices[key]) || 0 },
      ]),
    ) as FinancingVariant['estateTypes'],
    revenue: {
      ...withCost.revenue,
      withCostOfAttractiveResources: pricePatch.revenueWithCostOfAttractiveResources,
      current: pricePatch.revenueCurrent,
    },
  };
};

const applyChainsForRevenue = (variant: FinancingVariant): FinancingVariant => {
  const escrowPatch = countAvailableEscrowStep(variant);
  const withEscrow: FinancingVariant = {
    ...variant,
    availableEscrow: { ...variant.availableEscrow, cumulative: escrowPatch.cumulative },
  };
  return applyChainsForCosts(withEscrow);
};

export const useSpendingEntries = () => {
  const dispatch = useDispatch();

  const [chosenSource, setChosenSourceRaw] = useState('');
  const [sum, setSumRaw] = useState('');
  const [date, setDateRaw] = useState('');

  // Санитизация как в legacy getInputValue: числа [^0-9.], даты/источники — как есть.
  const setChosenSource = useCallback((raw: string) => setChosenSourceRaw(raw), []);
  const setSum = useCallback((raw: string) => setSumRaw(parseNumericInput(raw)), []);
  const setDate = useCallback((raw: string) => setDateRaw(raw), []);

  /**
   * legacy addCash: addCashToChart → costsArr → вычет current → цепочки → persist.
   * Ошибки (дата/остаток/период) — window.alert с тем же текстом, данные не меняются.
   */
  const applySpending = useCallback(
    (
      variant: FinancingVariant,
      source: SpendingSourceKey,
      periodsArr: readonly string[],
      op: '+' | '-',
    ) => {
      const isRevenue = source === 'revenue';
      const sourceState = isRevenue
        ? { current: variant.revenue.current, cumulative: [...variant.revenue.cumulative] }
        : {
            current: variant.sources[source as SourceKey].current,
            cumulative: [...variant.cumulativeSpendings[source as SourceKey]],
          };

      const result = addCashToChart(sourceState, sum, date, periodsArr, op);

      if (!result.ok) {
        window.alert(result.error);
        // Паритет: legacy в ошибке клал unchanged-копию массива и пересчитывал цепочки —
        // данные итога те же, поэтому dispatch не нужен.
        return;
      }

      let next: FinancingVariant;
      if (isRevenue) {
        next = {
          ...variant,
          revenue: {
            ...variant.revenue,
            cumulative: result.chart,
            current: variant.revenue.current - result.applied,
          },
        };
      } else {
        const sourceKey = source as SourceKey;
        next = {
          ...variant,
          cumulativeSpendings: {
            ...variant.cumulativeSpendings,
            [sourceKey]: result.chart,
          },
          sources: {
            ...variant.sources,
            [sourceKey]: {
              ...variant.sources[sourceKey],
              current: variant.sources[sourceKey].current - result.applied,
            },
          },
        };
      }
      next = { ...next, costsArr: countCurrentSpending(next) };
      next = isRevenue ? applyChainsForRevenue(next) : applyChainsForCosts(next);

      dispatch(variantUpdated({ id: variant.id, variant: next }));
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
