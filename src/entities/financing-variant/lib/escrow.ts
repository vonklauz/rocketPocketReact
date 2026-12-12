import type { FinancingVariant } from '../model/types';

// Golden №6 (6.4): countAvailableEscrow — перенос 1:1 из legacy
// containers/countAvailableEscrow.js.
export const countAvailableEscrow = (
  salesChangesArr: readonly number[],
  percentOfSales: number,
): number[] => {
  const percent = percentOfSales > 100 ? 100 : percentOfSales;
  return salesChangesArr.map(monthSalesSum => (monthSalesSum / 100) * (percent || 0));
};

/** Цепочка legacy countEscrow(): availableEscrow.cumulative = countAvailableEscrow(...). */
export const countAvailableEscrowStep = (
  variant: Pick<FinancingVariant, 'revenue' | 'availableEscrow'>,
): { cumulative: number[] } => ({
  cumulative: countAvailableEscrow(
    variant.revenue.cumulative,
    variant.availableEscrow.percentOfSales,
  ),
});
