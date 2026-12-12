import { SOURCE_KEYS, type FinancingVariant, type SourceKey } from '../model/types';

// Golden №2, №3 (6.4): перенос 1:1 из legacy containers/addCashToChart.js
// и containers/countCurrentSpending.js. alert() заменён на Result (квирк №5).

export type SpendingOperation = '+' | '-';

export interface SpendingSource {
  /** Остаток средств источника (current). */
  current: number;
  /** Кумулятив на конец месяца (changesArr). */
  cumulative: number[];
}

export type SpendingResult =
  | { ok: true; /** Новый кумулятив. */ chart: number[]; /** Сумма со знаком (applied). */ applied: number }
  | { ok: false; error: string; chart: number[] };

export const SPENDING_DATE_ERROR = 'Введите корректную дату.';
export const SPENDING_PERIOD_EXCEED_ERROR =
  'Введённое число превышает вложенный объём средств в выбранном периоде.';
export const SPENDING_REMAINDER_EXCEED_ERROR =
  'Введённое число превышает остаток денежных средств у выбранного источника финансирования.';

/**
 * addCashToChart(source, sum, date, periodsArr, operation):
 * - date вне periodsArr → ошибку «Введите корректную дату.» (без изменений);
 * - op '-': sum > дельта месяца (cum[i] − cum[i−1]) → ошибку про превышение вложенного объёма;
 * - op '+': sum > source.current → ошибку про превышение остатка;
 * - для всех i ≥ idx: cum[i] = (cum[i] || 0) + sum; вернёт [chart, sum со знаком].
 */
export const addCashToChart = (
  source: SpendingSource,
  sumInputValue: string | number,
  date: string,
  periodsArr: readonly string[],
  operation: SpendingOperation = '+',
): SpendingResult => {
  const sourceSpendingArr = [...source.cumulative];
  let sum = Number(sumInputValue);
  const indexOfDate = periodsArr.indexOf(date);

  if (indexOfDate < 0) {
    return { ok: false, error: SPENDING_DATE_ERROR, chart: sourceSpendingArr };
  }

  if (operation === '-') {
    if (sum > (sourceSpendingArr[indexOfDate] || 0) - (sourceSpendingArr[indexOfDate - 1] || 0)) {
      return { ok: false, error: SPENDING_PERIOD_EXCEED_ERROR, chart: sourceSpendingArr };
    }
    sum *= -1;
  }

  if (operation === '+') {
    if (sum > source.current) {
      return { ok: false, error: SPENDING_REMAINDER_EXCEED_ERROR, chart: sourceSpendingArr };
    }
  }

  for (let i = indexOfDate; i < periodsArr.length; i++) {
    sourceSpendingArr[i] = (sourceSpendingArr[i] || 0) + sum;
  }

  return { ok: true, chart: sourceSpendingArr, applied: sum };
};

/**
 * countCurrentSpending(variant): costsArr = buildingPeriods.map(i => Σ по 5 источникам cum[i] || 0).
 */
export const countCurrentSpending = (
  variant: Pick<FinancingVariant, 'buildingPeriods' | 'cumulativeSpendings'>,
): number[] =>
  variant.buildingPeriods.map((_month, i) =>
    SOURCE_KEYS.reduce(
      (sum, key: SourceKey) => sum + (variant.cumulativeSpendings[key]?.[i] || 0),
      0,
    ),
  );
