import type { EstateTypeKey } from '@entities/building-object/model/types';
import { setSalesAutoMode } from '@entities/financing-variant/lib/sales';
import {
  addCashToChart,
  countCurrentSpending,
  type SpendingOperation,
} from '@entities/financing-variant/lib/spending';
import {
  countTotalSalePriceChain,
  recalcCostOfAttractiveResources,
} from '@entities/financing-variant/lib/chains';
import { countAvailableEscrowStep } from '@entities/financing-variant/lib/escrow';
import type { FinancingVariant, SourceKey } from '@entities/financing-variant/model/types';

// Единая цепочка внесения/вычитания средств (legacy addCash в finPlanPage/index.jsx):
// addCashToChart → costsArr → вычет current → [эскроу] → updateCostOfAttRes →
// [countEscrow] → countTotalSalePrice. Финальный вариант эквивалентен последовательным
// setState+persist legacy. Здесь живут ЧИСТЫЕ цепочки — features (spending-entries,
// sales-planning) используют их; cross-feature импорты запрещены FSD.

export type SpendingChainSource = SourceKey | 'revenue';

export type SpendingChainResult =
  | { ok: true; variant: FinancingVariant }
  | { ok: false; error: string };

const setEstatePrices = (
  estateTypes: FinancingVariant['estateTypes'],
  prices: Record<EstateTypeKey, string>,
): FinancingVariant['estateTypes'] =>
  Object.fromEntries(
    (Object.keys(estateTypes) as EstateTypeKey[]).map(key => [
      key,
      { ...estateTypes[key], price: Number(prices[key]) || 0 },
    ]),
  ) as FinancingVariant['estateTypes'];

const applyCostChains = (variant: FinancingVariant): FinancingVariant => {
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
    estateTypes: setEstatePrices(withCost.estateTypes, pricePatch.prices),
    revenue: {
      ...withCost.revenue,
      withCostOfAttractiveResources: pricePatch.revenueWithCostOfAttractiveResources,
      current: pricePatch.revenueCurrent,
    },
  };
};

export const applySpendingChain = (
  variant: FinancingVariant,
  source: SpendingChainSource,
  sumInputValue: string | number,
  date: string,
  periodsArr: readonly string[],
  operation: SpendingOperation,
): SpendingChainResult => {
  const isRevenue = source === 'revenue';
  const sourceState = isRevenue
    ? { current: variant.revenue.current, cumulative: [...variant.revenue.cumulative] }
    : {
        current: variant.sources[source].current,
        cumulative: [...variant.cumulativeSpendings[source]],
      };

  const result = addCashToChart(sourceState, sumInputValue, date, periodsArr, operation);
  if (!result.ok) {
    return { ok: false, error: result.error };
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
    next = {
      ...variant,
      cumulativeSpendings: { ...variant.cumulativeSpendings, [source]: result.chart },
      sources: {
        ...variant.sources,
        [source]: {
          ...variant.sources[source],
          current: variant.sources[source].current - result.applied,
        },
      },
    };
  }
  next = { ...next, costsArr: countCurrentSpending(next) };
  if (isRevenue) {
    const escrowPatch = countAvailableEscrowStep(next);
    next = {
      ...next,
      availableEscrow: { ...next.availableEscrow, cumulative: escrowPatch.cumulative },
    };
  }
  next = applyCostChains(next);
  return { ok: true, variant: next };
};

/** Цепочка «Рассчитать» авто-продаж (legacy autoSales): reset revenue → setSalesAutoMode → countEscrow. */
export const applyAutoSalesChain = (
  variant: FinancingVariant,
  autoSalesStep: number,
): FinancingVariant => {
  const withStep: FinancingVariant = {
    ...variant,
    revenue: { ...variant.revenue, autoSalesStep },
  };
  const resetRevenue: FinancingVariant['revenue'] = {
    ...variant.revenue,
    autoSalesStep,
    current: variant.revenue.withCostOfAttractiveResources,
    cumulative: [],
  };
  const afterAuto = setSalesAutoMode({ ...withStep, revenue: resetRevenue });
  const withRevenue: FinancingVariant = { ...withStep, revenue: afterAuto };
  const escrowPatch = countAvailableEscrowStep(withRevenue);
  return {
    ...withRevenue,
    availableEscrow: { ...withRevenue.availableEscrow, cumulative: escrowPatch.cumulative },
  };
};

/** % эскроу-ресурса (legacy getPercentsOfAvailableEscrow): persist без пересчёта кумулятивов. */
export const applyEscrowPercent = (
  variant: FinancingVariant,
  percentOfSales: string,
): FinancingVariant => ({
  ...variant,
  availableEscrow: {
    ...variant.availableEscrow,
    percentOfSales: Number(parsePercent(percentOfSales)),
  },
});

const parsePercent = (raw: string): string => raw.replace(/[^0-9.]/g, '');

/** Динамические шаги (legacy getInputValue → updateCostOfAttRes(true)): БЕЗ пересчёта цен. */
export const applyDynamicSteps = (
  variant: FinancingVariant,
  steps: { salesIncreaseStep?: string | number; interestRateReductionStep?: string | number },
): FinancingVariant => {
  const withSteps: FinancingVariant = {
    ...variant,
    salesIncreaseStep:
      steps.salesIncreaseStep !== undefined ? Number(steps.salesIncreaseStep) || 0 : variant.salesIncreaseStep,
    interestRateReductionStep:
      steps.interestRateReductionStep !== undefined
        ? Number(steps.interestRateReductionStep) || 0
        : variant.interestRateReductionStep,
  };
  const costPatch = recalcCostOfAttractiveResources(withSteps);
  return {
    ...withSteps,
    costOfAttractiveResources: costPatch.costOfAttractiveResources,
    finalCostOfAttractiveResources: costPatch.finalCostOfAttractiveResources,
    revenue: { ...withSteps.revenue, current: costPatch.revenueCurrent },
  };
};
