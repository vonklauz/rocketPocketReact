import { describe, expect, it } from 'vitest';

import {
  addCashToChart,
  countCurrentSpending,
  SPENDING_DATE_ERROR,
  SPENDING_PERIOD_EXCEED_ERROR,
  SPENDING_REMAINDER_EXCEED_ERROR,
} from './spending';
import type { FinancingVariant } from '../model/types';

// Golden №2, №3 (6.4): addCashToChart (happy-path/границы/отказы) и countCurrentSpending.

const PERIODS = ['Январь 24', 'Февраль 24', 'Март 24'];

describe('entities/financing-variant/lib/spending — golden №2 addCashToChart', () => {
  const source = { current: 1_000_000, cumulative: [1_500_000, 3_000_000] };

  it('«+»: сумма распределяется на все месяцы i ≥ idx, вернёт applied со знаком', () => {
    const result = addCashToChart(source, 500_000, 'Февраль 24', PERIODS);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.chart).toEqual([1_500_000, 3_500_000, 500_000]);
      expect(result.applied).toBe(500_000);
    }
  });

  it('«+»: сумма как строка (legacy +sumInputValue)', () => {
    const result = addCashToChart(source, '500000', 'Январь 24', PERIODS);
    if (result.ok) {
      expect(result.chart).toEqual([2_000_000, 3_500_000, 500_000]);
      expect(result.applied).toBe(500_000);
    }
  });

  it('«+»: пустой кумулятив — месяцы до даты остаются «дырами» (sparse, как в legacy)', () => {
    const empty = { current: 1_000_000, cumulative: [] };
    const result = addCashToChart(empty, 250_000, 'Март 24', PERIODS);
    if (result.ok) {
      expect(result.chart[0]).toBeUndefined();
      expect(result.chart[1]).toBeUndefined();
      expect(result.chart[2]).toBe(250_000);
      expect(result.chart).toHaveLength(3);
    }
  });

  it('«+»: превышение остатка → отказ с текстом legacy, кумулятив не меняется', () => {
    const low = { current: 100_000, cumulative: [0] };
    const result = addCashToChart(low, 500_000, 'Январь 24', PERIODS);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(SPENDING_REMAINDER_EXCEED_ERROR);
      expect(result.error).toBe('Введённое число превышает остаток денежных средств у выбранного источника финансирования.');
      expect(result.chart).toEqual(low.cumulative);
    }
  });

  it('«−»: вычитание распределяется от даты до конца, applied отрицательный', () => {
    const result = addCashToChart({ current: 0, cumulative: [1_500_000, 3_000_000] }, 300_000, 'Февраль 24', PERIODS, '-');
    if (result.ok) {
      // i=2 был дырой: (undefined || 0) + (−300 000) = −300 000 — как в legacy
      expect(result.chart).toEqual([1_500_000, 2_700_000, -300_000]);
      expect(result.applied).toBe(-300_000);
    }
  });

  it('«−»: превышение вложенного объёма периода → отказ', () => {
    const result = addCashToChart(source, 1_600_000, 'Январь 24', PERIODS, '-');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      // дельта Января = cum[0] − (cum[-1]||0) = 1 500 000 — 1 600 000 превышает
      expect(result.error).toBe(SPENDING_PERIOD_EXCEED_ERROR);
      expect(result.error).toBe('Введённое число превышает вложенный объём средств в выбранном периоде.');
    }
  });

  it('«−»: дата вне периодов → отказ «Введите корректную дату.»', () => {
    const result = addCashToChart(source, 100_000, 'Апрель 24', PERIODS, '-');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(SPENDING_DATE_ERROR);
      expect(result.error).toBe('Введите корректную дату.');
    }
  });

  it('«−»: первый месяц — дельта против пустого предыдущего (cum[-1]||0)', () => {
    const result = addCashToChart({ current: 0, cumulative: [1_500_000] }, 1_500_000, 'Январь 24', ['Январь 24'], '-');
    if (result.ok) {
      expect(result.chart).toEqual([0]);
      expect(result.applied).toBe(-1_500_000);
    }
  });
});

describe('entities/financing-variant/lib/spending — golden №3 countCurrentSpending', () => {
  // Золотой сценарий: own [1.5M, 3M], bank [1M, 2M], escrow [2.5M, 5M], инвесторы — 0.
  const variant = {
    buildingPeriods: ['Январь 24', 'Февраль 24'],
    cumulativeSpendings: {
      ownFunds: [1_500_000, 3_000_000],
      bankCredit: [1_000_000, 2_000_000],
      escrowCredit: [2_500_000, 5_000_000],
      investorA: [],
      investorB: [],
    },
  } as unknown as Pick<FinancingVariant, 'buildingPeriods' | 'cumulativeSpendings'>;

  it('сумма по 5 источникам по месяцам (5 000 000 и 10 000 000)', () => {
    expect(countCurrentSpending(variant)).toEqual([5_000_000, 10_000_000]);
  });

  it('короткие массивы инвесторов не ломают сумму (|| 0 как в legacy)', () => {
    const withInvestor = {
      ...variant,
      cumulativeSpendings: { ...variant.cumulativeSpendings, investorA: [100_000, 200_000, 300_000] },
    };
    expect(countCurrentSpending(withInvestor)).toEqual([5_100_000, 10_200_000]);
  });
});
