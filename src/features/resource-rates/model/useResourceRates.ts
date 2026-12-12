import { useCallback } from 'react';
import { useDispatch } from 'react-redux';

import { countTotalSalePriceChain, recalcCostOfAttractiveResources } from '@entities/financing-variant/lib/chains';
import { variantUpdated, type FinancingVariant } from '@entities/financing-variant';
import type { EstateTypeKey } from '@entities/building-object/model/types';
import type { RateKey } from '@entities/financing-variant/model/types';
import { parseNumericInput } from '@shared/lib/numbers';

// Требование 8.3: ставки источников (rate → updateCostOfAttRes-цепочка) и наценки
// таблицы коррекции (markup → countTotalSalePrice-цепочка). Квирк legacy updateSourceRate:
// одиночная точка в поле ставки → 0 (иначе — санитизация [^0-9.]).
const sanitizeRateInput = (raw: string): number => {
  const sanitized = parseNumericInput(raw);
  return sanitized === '.' ? 0 : Number(sanitized === '' ? '0' : sanitized);
};

export const useResourceRates = () => {
  const dispatch = useDispatch();

  /** legacy updateSourceRate: rate источника → updateCostOfAttRes → countTotalSalePrice. */
  const updateSourceRate = useCallback(
    (variant: FinancingVariant, rateKey: RateKey, rawValue: string) => {
      const withRate: FinancingVariant = {
        ...variant,
        rates: { ...variant.rates, [rateKey]: sanitizeRateInput(rawValue) },
      };
      const costPatch = recalcCostOfAttractiveResources(withRate);
      const withCost: FinancingVariant = {
        ...withRate,
        costOfAttractiveResources: costPatch.costOfAttractiveResources,
        finalCostOfAttractiveResources: costPatch.finalCostOfAttractiveResources,
        revenue: { ...withRate.revenue, current: costPatch.revenueCurrent },
      };
      const pricePatch = countTotalSalePriceChain(withCost);
      const next: FinancingVariant = {
        ...withCost,
        estateTypes: setPrices(withCost.estateTypes, pricePatch.prices),
        revenue: {
          ...withCost.revenue,
          withCostOfAttractiveResources: pricePatch.revenueWithCostOfAttractiveResources,
          current: pricePatch.revenueCurrent,
        },
      };
      dispatch(variantUpdated({ id: next.id, variant: next }));
    },
    [dispatch],
  );

  /** legacy updateEstateTypeMarkup: наценка типа → countTotalSalePrice-цепочка. */
  const updateEstateTypeMarkup = useCallback(
    (variant: FinancingVariant, estateKey: EstateTypeKey, rawValue: string) => {
      const withMarkup: FinancingVariant = {
        ...variant,
        estateTypes: {
          ...variant.estateTypes,
          [estateKey]: {
            ...variant.estateTypes[estateKey],
            markup: sanitizeRateInput(rawValue),
          },
        },
      };
      const pricePatch = countTotalSalePriceChain(withMarkup);
      const next: FinancingVariant = {
        ...withMarkup,
        estateTypes: setPrices(withMarkup.estateTypes, pricePatch.prices),
        revenue: {
          ...withMarkup.revenue,
          withCostOfAttractiveResources: pricePatch.revenueWithCostOfAttractiveResources,
          current: pricePatch.revenueCurrent,
        },
      };
      dispatch(variantUpdated({ id: next.id, variant: next }));
    },
    [dispatch],
  );

  return { updateSourceRate, updateEstateTypeMarkup };
};

const setPrices = (
  estateTypes: FinancingVariant['estateTypes'],
  prices: Record<EstateTypeKey, string>,
): FinancingVariant['estateTypes'] =>
  Object.fromEntries(
    (Object.keys(estateTypes) as EstateTypeKey[]).map(key => [
      key,
      { ...estateTypes[key], price: Number(prices[key]) || 0 },
    ]),
  ) as FinancingVariant['estateTypes'];
