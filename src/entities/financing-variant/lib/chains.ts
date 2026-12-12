import type { EstateTypeInfo, EstateTypeKey } from '@entities/building-object/model/types';
import { ESTATE_TYPE_KEYS } from '@entities/building-object/model/types';
import { takeLastNumber } from '@shared/lib/numbers';

import { countDynamicEscrowRate } from './attractive-resources';
import { countCostOfAttractiveResources } from './attractive-resources';
import { SOURCE_KEYS } from '../model/types';
import type { FinancingVariant, RevenueData } from '../model/types';
import { countEstateTypeSalePrice, setSalesAutoMode } from './sales';

// Цепочки пересчётов legacy finPlanPage/index.jsx (updateCostOfAttRes, countTotalSalePrice,
// autoSales, countEscrow), выделенные в чистую lib: одни и те же пересчёты триггерятся
// из нескольких features (spending-entries, resource-rates, sales-planning), поэтому
// место цепочек — entities (`lib`), а не feature (запрет cross-feature импортов).

/** spendings[sourceKey][month] с границей undefined — как legacy .changesArr[i]. */
const spendingAt = (
  variant: FinancingVariant,
  sourceKey: keyof FinancingVariant['cumulativeSpendings'],
  month: number,
): number | undefined => variant.cumulativeSpendings[sourceKey]?.[month];

/**
 * updateCostOfAttRes (раздел 8.2): по месяцам строительства суммируются проценты
 * источников по обычным ставкам (costOfAttractiveResources) и c динамической ставкой
 * эскроу-кредита (finalCostOfAttractiveResources); revenue.current = cost + revenue.default.
 * Квирк README п.9: пересчёт происходит на изменение входов — кнопка «обновить» не нужна.
 */
export const recalcCostOfAttractiveResources = (
  variant: FinancingVariant,
): {
  costOfAttractiveResources: number;
  finalCostOfAttractiveResources: number;
  revenueCurrent: number;
} => {
  let costOfAttractiveFinRes = 0;
  let finalCostOfAttractiveFinRes = 0;

  variant.buildingPeriods.forEach((_month, i) => {
    const bankMonthPayment = Number(
      countCostOfAttractiveResources(
        variant.rates.bankCredit,
        spendingAt(variant, 'bankCredit', i),
      ),
    );
    const investorAMonthPayment = Number(
      countCostOfAttractiveResources(
        variant.rates.investorA,
        spendingAt(variant, 'investorA', i),
      ),
    );
    const investorBMonthPayment = Number(
      countCostOfAttractiveResources(
        variant.rates.investorB,
        spendingAt(variant, 'investorB', i),
      ),
    );

    costOfAttractiveFinRes +=
      Number(
        countCostOfAttractiveResources(
          variant.rates.escrowCredit,
          spendingAt(variant, 'escrowCredit', i),
        ),
      ) +
      bankMonthPayment +
      investorAMonthPayment +
      investorBMonthPayment;

    finalCostOfAttractiveFinRes +=
      Number(
        countDynamicEscrowRate(variant, spendingAt(variant, 'escrowCredit', i), i)[0],
      ) +
      bankMonthPayment +
      investorAMonthPayment +
      investorBMonthPayment;
  });

  return {
    costOfAttractiveResources: costOfAttractiveFinRes,
    finalCostOfAttractiveResources: finalCostOfAttractiveFinRes,
    revenueCurrent: costOfAttractiveFinRes + variant.revenue.default,
  };
};

/**
 * countTotalSalePrice (квирк-коэрциция №6 заменена на явное takeLastNumber): считает цены
 * реализации по типам (countEstateTypeSalePrice), общий бюджет выручки и остаток к выручке.
 */
export const countTotalSalePriceChain = (
  variant: Pick<
    FinancingVariant,
    'estimate' | 'buildingArea' | 'revenue' | 'costOfAttractiveResources' | 'estateTypes'
  >,
): {
  prices: Record<EstateTypeKey, string>;
  revenueWithCostOfAttractiveResources: number;
  revenueCurrent: number;
} => {
  const costPrice =
    (variant.estimate.default + variant.costOfAttractiveResources) / variant.buildingArea;

  const prices = {} as Record<EstateTypeKey, string>;
  let totalSalesPrice = 0;

  for (const key of ESTATE_TYPE_KEYS) {
    const estateType: EstateTypeInfo = variant.estateTypes[key];
    const price = countEstateTypeSalePrice(estateType, costPrice);
    prices[key] = price;
    // legacy: price * area — строка-цена коэрцируется в number (parity).
    totalSalesPrice += Number(price) * estateType.area;
  }

  return {
    prices,
    revenueWithCostOfAttractiveResources: totalSalesPrice,
    revenueCurrent: totalSalesPrice - takeLastNumber(variant.revenue.cumulative),
  };
};

/**
 * legacy autoSales(): сброс revenue (current = withCost..., cumulative = []) и
 **затем** setSalesAutoMode; при ошибке шагов результат отдаётся как есть (1:1).
 */
export const autoSalesChain = (
  variant: Pick<FinancingVariant, 'periodsOfSalesArr' | 'revenue'>,
): RevenueData => {
  const resetRevenue: RevenueData = {
    ...variant.revenue,
    current: variant.revenue.withCostOfAttractiveResources,
    cumulative: [],
  };
  return setSalesAutoMode({ ...variant, revenue: resetRevenue });
};

/** Все источники с нулевыми кумулятивами — шаблон для нового варианта. */
export const emptyCumulativeSpendings = (): FinancingVariant['cumulativeSpendings'] =>
  SOURCE_KEYS.reduce(
    (acc, key) => ({ ...acc, [key]: [] }),
    {} as FinancingVariant['cumulativeSpendings'],
  );
