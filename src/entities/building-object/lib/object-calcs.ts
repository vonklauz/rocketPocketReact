import { ESTATE_TYPE_KEYS } from '@entities/building-object/model/types';
import type { EstateTypeInfo, EstateTypeKey } from '@entities/building-object/model/types';

import { parseNumericInput } from '@shared/lib/numbers';

export type EstateTypesRecord = Record<EstateTypeKey, EstateTypeInfo>;

// ─── Паспорт объекта: формулы legacy objectsPage/index.jsx (6.4 №10), перенос 1:1 ───

/**
 * Санитизация поля паспорта (legacy getNumberInputValue): вырезаем всё, кроме цифр
 * и точки; isNaN(+v) || +v < 1 → '' (пустая строка). Числа меньше 1 не проходят.
 */
export const sanitizeNumberField = (raw: string): string => {
  const value = parseNumericInput(raw);
  return Number.isNaN(Number(value)) || Number(value) < 1 ? '' : value;
};

/** Себестоимость 1 м²: (estimate / totalArea).toFixed(0) → строка (NaN/Infinity не маскируем). */
export const countM2CostPrice = (estimate: number, totalArea: number): string =>
  (estimate / totalArea).toFixed(0);

/**
 * «Рассчитать» по типу недвижимости: ((m2 / 100) * markup + m2).toFixed(0) → строка.
 * Аргументы — числа; NaN-коэрциция legacy (+'' → 0, Number('.') → NaN) сохраняется.
 */
export const countEstateTypePrice = (m2CostPrice: number, markup: number): string =>
  ((m2CostPrice / 100) * markup + m2CostPrice).toFixed(0);

/**
 * Бюджет выручки без(!) затрат на привлечение финансовых ресурсов (legacy countRevenueOfObject):
 * для типов с заполненной площадью считаем цену реализации и суммируем price * area
 * (только где area заполнена); вернёт также цены по типам (строки — как legacy toFixed).
 */
export const countRevenueOfObject = (
  m2CostPrice: number,
  estateTypes: EstateTypesRecord,
): { revenue: number; prices: Record<EstateTypeKey, string> } => {
  let revenue = 0;
  const prices = {} as Record<EstateTypeKey, string>;
  for (const key of ESTATE_TYPE_KEYS) {
    const estateType = estateTypes[key];
    if (estateType.area) {
      const price = countEstateTypePrice(m2CostPrice, estateType.markup);
      prices[key] = price;
      revenue += Number(price) * estateType.area;
    } else {
      prices[key] = String(estateType.price || 0);
    }
  }
  return { revenue, prices };
};

/**
 * checkEstateAreas: +totalArea === Σ +areas — жёсткое равенство чисел
 * (пустая площадь → 0; частичное заполнение не проходит).
 */
export const checkEstateAreas = (
  totalArea: number,
  areas: readonly number[],
): boolean => totalArea === areas.reduce((sum, area) => sum + area, 0);

/**
 * Сумма площадей по всем типам недвижимости (для проверки и форм).
 */
export const sumEstateAreas = (estateTypes: EstateTypesRecord): number =>
  ESTATE_TYPE_KEYS.reduce((sum, key) => sum + estateTypes[key].area, 0);
