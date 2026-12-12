import type { EstateTypeInfo } from '@entities/building-object/model/types';

import { addCashToChart, type SpendingSource } from './spending';
import type { FinancingVariant, RevenueData } from '../model/types';

// Golden №7, №8 (6.4): перенос 1:1 из legacy containers/countEstateTypeSalePrice.js
// и containers/setSalesAutoMode.js.

/**
 * countEstateTypeSalePrice(type, costPrice): !area → '0'; иначе
 * ((costPrice / 100 * (markup || 0)) + costPrice).toFixed(0) — строка.
 */
export const countEstateTypeSalePrice = (
  estateType: Pick<EstateTypeInfo, 'area' | 'markup'>,
  costPrice: number,
): string => {
  if (!estateType.area) {
    return '0';
  }
  return ((costPrice / 100 * (estateType.markup || 0)) + costPrice).toFixed(0);
};

/**
 * setSalesAutoMode(variant): revenue.cumulative[0] = 0; для месяцев продаж i>0:
 * sumToAdd = current > autoSalesStep ? autoSalesStep : current;
 * дополнение кумулятивов семантикой addCashToChart('+'); current −= sumToAdd.
 * Возвращает обновлённый revenue (не мутирует вход).
 */
export const setSalesAutoMode = (
  variant: Pick<FinancingVariant, 'periodsOfSalesArr' | 'revenue'>,
): RevenueData => {
  const revenue: RevenueData = { ...variant.revenue };
  const cumulative: number[] = [...revenue.cumulative];
  cumulative[0] = 0;
  revenue.cumulative = cumulative;

  const periodsOfSalesArr = variant.periodsOfSalesArr;

  periodsOfSalesArr.forEach((month, i) => {
    if (i > 0) {
      let sumToAdd: number;
      if (revenue.current > revenue.autoSalesStep) {
        sumToAdd = revenue.autoSalesStep;
      } else {
        sumToAdd = revenue.current;
      }

      const source: SpendingSource = { current: revenue.current, cumulative: revenue.cumulative };
      const result = addCashToChart(source, sumToAdd, month, periodsOfSalesArr);

      revenue.cumulative = result.chart;
      if (result.ok) {
        revenue.current -= result.applied;
      } else {
        revenue.current -= 0; // legacy на ошибке возвращает [arr, 0]
      }
    }
  });

  return revenue;
};
