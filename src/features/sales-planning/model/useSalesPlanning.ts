import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';

import { variantUpdated, type FinancingVariant } from '@entities/financing-variant';
import { buildPeriodsForChart } from '@entities/financing-variant/lib/periods';
import {
  applyAutoSalesChain,
  applyDynamicSteps,
  applyEscrowPercent,
  applySpendingChain,
} from '@entities/financing-variant/lib/spending-chains';
import { parseNumericInput } from '@shared/lib/numbers';

// Требование 8.4: ручной/авто режимы продаж, доступный эскроу-ресурс (%), динамические
// шаги эскроу-ставки (кнопка «обновить» не нужна — автопересчёт, README п.9/фича 0.9.1).
// Поля периода/суммы/даты продаж — UI-состояние; авто-шаг локален до «Рассчитать»
// (паритет legacy getSumOfAutoSales: персистится только вместе с пересчётом авто-режима).

const asYear = (raw: string): number => Number(raw === '' ? '0' : raw); // legacy +year

export const useSalesPlanning = () => {
  const dispatch = useDispatch();

  const [startOfSalesMonth, setStartOfSalesMonth] = useState('');
  const [startOfSalesYear, setStartOfSalesYear] = useState('');
  const [endOfSalesMonth, setEndOfSalesMonth] = useState('');
  const [endOfSalesYear, setEndOfSalesYear] = useState('');
  const [sumOfSales, setSumOfSalesRaw] = useState('');
  const [dateOfSales, setDateOfSalesRaw] = useState('');
  const [autoSalesStepInput, setAutoSalesStepInputRaw] = useState('');

  const setSumOfSales = useCallback((raw: string) => setSumOfSalesRaw(parseNumericInput(raw)), []);
  const setDateOfSales = useCallback((raw: string) => setDateOfSalesRaw(raw), []);
  const setAutoSalesStepInput = useCallback(
    (raw: string) => setAutoSalesStepInputRaw(parseNumericInput(raw)),
    [],
  );

  // Отображение сохранённого авто-шага при выборе варианта (legacy value={revenue.autoSalesStep})
  const syncAutoSalesStep = useCallback(
    (variant: FinancingVariant | null) => {
      setAutoSalesStepInputRaw(
        variant && variant.revenue.autoSalesStep ? String(variant.revenue.autoSalesStep) : '',
      );
    },
    [],
  );

  /** «Построить график» периода продаж (legacy createChart periodsOfSalesArr). */
  const buildSalesChart = useCallback(
    (variant: FinancingVariant) => {
      const result = buildPeriodsForChart(
        startOfSalesMonth,
        asYear(startOfSalesYear),
        endOfSalesMonth,
        asYear(endOfSalesYear),
      );
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      dispatch(
        variantUpdated({
          id: variant.id,
          variant: { ...variant, periodsOfSalesArr: [...result.value] },
        }),
      );
    },
    [dispatch, endOfSalesMonth, endOfSalesYear, startOfSalesMonth, startOfSalesYear],
  );

  /** Ручные продажи: addCash('revenue', …) → countEscrow → цепочки. */
  const applyRevenueSpending = useCallback(
    (variant: FinancingVariant, op: '+' | '-') => {
      const result = applySpendingChain(
        variant,
        'revenue',
        sumOfSales,
        dateOfSales,
        variant.periodsOfSalesArr,
        op,
      );
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      dispatch(variantUpdated({ id: result.variant.id, variant: result.variant }));
    },
    [dateOfSales, dispatch, sumOfSales],
  );

  /** «Рассчитать» авто-продаж (legacy autoSales): пересчёт + персист шага. */
  const runAutoSales = useCallback(
    (variant: FinancingVariant) => {
      const step = Number(autoSalesStepInput === '' ? '0' : autoSalesStepInput);
      const next = applyAutoSalesChain(variant, step);
      dispatch(variantUpdated({ id: next.id, variant: next }));
    },
    [autoSalesStepInput, dispatch],
  );

  /** Доступный эскроу-ресурс % (persist-изменение без пересчёта кумулятивов — legacy). */
  const changeEscrowPercent = useCallback(
    (variant: FinancingVariant, raw: string) => {
      const next = applyEscrowPercent(variant, raw);
      dispatch(variantUpdated({ id: next.id, variant: next }));
    },
    [dispatch],
  );

  /** Шаги динамики эскроу: автопересчёт finalCost (без пересчёта цен — 8.4/README п.9). */
  const changeDynamicStep = useCallback(
    (
      variant: FinancingVariant,
      which: 'salesIncreaseStep' | 'interestRateReductionStep',
      raw: string,
    ) => {
      const sanitized = parseNumericInput(raw);
      const next =
        which === 'salesIncreaseStep'
          ? applyDynamicSteps(variant, { salesIncreaseStep: sanitized })
          : applyDynamicSteps(variant, { interestRateReductionStep: sanitized });
      dispatch(variantUpdated({ id: next.id, variant: next }));
    },
    [dispatch],
  );

  return {
    startOfSalesMonth,
    startOfSalesYear,
    endOfSalesMonth,
    endOfSalesYear,
    setStartOfSalesMonth,
    setStartOfSalesYear,
    setEndOfSalesMonth,
    setEndOfSalesYear,
    sumOfSales,
    setSumOfSales,
    dateOfSales,
    setDateOfSales,
    autoSalesStepInput,
    setAutoSalesStepInput,
    syncAutoSalesStep,
    buildSalesChart,
    applyRevenueSpending,
    runAutoSales,
    changeEscrowPercent,
    changeDynamicStep,
  };
};

export type SalesPlanningController = ReturnType<typeof useSalesPlanning>;
