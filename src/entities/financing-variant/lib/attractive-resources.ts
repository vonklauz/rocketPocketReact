import { roundFixed2 } from '@shared/lib/numbers';

import { connectCostsAndRevenue } from './consolidation';import type { CompatNumberArray } from './consolidation';
import type { FinancingVariant, RateKey, SourceKey } from '../model/types';
import { RATE_KEYS } from '../model/types';

// Golden №4, №5 (6.4): перенос 1:1 из legacy containers/countCostOfAttractiveResources.js
// и containers/countDynamicEscrowRate.js (последняя теперь чиста: connectCostsAndRevenue
// приходит из entities lib, а не из компонента).

/**
 * countCostOfAttractiveResources(rate, sum) = (((sum || 0) / 100) * (rate / 12)).toFixed(0).
 * Возвращает строку (как legacy toFixed) — NaN/Infinity в числах не маскируем.
 */
export const countCostOfAttractiveResources = (
  rate: number,
  sum: number | undefined,
): string => (((sum || 0) / 100) * (rate / 12)).toFixed(0);

const countPercentOfSum = (a: number, b: number | undefined): number =>
  Math.floor((b ?? Number.NaN) / (a / 100));

/**
 * countDynamicEscrowRate(variant, escrowCumulativeItem, month) → [платёж, годовая ставка].
 * percent = floor(revenueCum[month] / (escrowCum/100)) (Infinity → 0);
 * a = (percent − percent % salesIncreaseStep) / salesIncreaseStep;
 * newRate = (rate − interestRateReductionStep * a) / 12;
 * если newRate*12 < 0.6 → newRate = 0.01/12.
 * Зависит от connectCostsAndRevenue(variant)[0].
 */
export const countDynamicEscrowRate = (
  variant: Pick<
    FinancingVariant,
    'salesIncreaseStep' | 'interestRateReductionStep' | 'rates' | 'revenue' | 'availableEscrow' | 'buildingPeriods' | 'periodsOfSalesArr'
  >,
  escrowChangesArrItem: number | undefined,
  month: number,
): [string, string] => {
  const { salesIncreaseStep, interestRateReductionStep, rates } = variant;
  const escrowRate = rates.escrowCredit;
  const revenueArr: CompatNumberArray = connectCostsAndRevenue(variant)[0];
  const monthEscrow = escrowChangesArrItem || 0;

  let howMuchPercents = countPercentOfSum(monthEscrow, revenueArr[month]) || 0;
  if (howMuchPercents === Infinity) howMuchPercents = 0;

  const a = (howMuchPercents - (howMuchPercents % salesIncreaseStep)) / salesIncreaseStep;
  let newRate = (escrowRate - interestRateReductionStep * a) / 12;

  if (newRate * 12 < 0.6) newRate = 0.01 / 12;

  const escrowPercentsPayment = ((monthEscrow / 100) * newRate).toFixed(0);

  return [escrowPercentsPayment, roundFixed2(newRate * 12)];
};

/** Ставки только для источников с процентом (escrow/bank/investors). */
export const isRateKey = (sourceKey: SourceKey): sourceKey is RateKey =>
  RATE_KEYS.includes(sourceKey as RateKey);
