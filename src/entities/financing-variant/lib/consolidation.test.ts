import { describe, expect, it } from 'vitest';

import { connectCostsAndRevenue } from './consolidation';

// Golden №9 (6.4): connectCostsAndRevenue — обе ветки выравнивания осей +
// NaN/undefined-кейсы пустых массивов (поведение legacy воспроизведено 1:1).

describe('entities/financing-variant/lib/consolidation — golden №9 connectCostsAndRevenue', () => {
  const base = (revenueCum: number[], escrowCum: number[]) => ({
    buildingPeriods: ['Январь 24', 'Февраль 24'],
    periodsOfSalesArr: ['Январь 24', 'Февраль 24', 'Март 24', 'Апрель 24'],
    revenue: { cumulative: revenueCum },
    availableEscrow: { cumulative: escrowCum },
  });

  it('ветка 1: продажи начинаются в первом месяце строительства — значения берутся с startIndex', () => {
    const [revenueArr, escrowArr] = connectCostsAndRevenue(
      base([0, 3_000_000, 6_000_000, 9_000_000], [0, 3_000_000, 6_000_000, 9_000_000]),
    );
    expect(revenueArr).toEqual([0, 3_000_000]);
    expect(escrowArr).toEqual([0, 3_000_000]);
  });

  it('ветка 1: cumulative короче оси — undefined заменяется последним значением cumulative', () => {
    const [revenueArr] = connectCostsAndRevenue(base([0], [0]));
    expect(revenueArr).toEqual([0, 0]);
  });

  it('ветка 1: пустой cumulative → undefined (NaN-кейс legacy зафиксирован)', () => {
    const [revenueArr, escrowArr] = connectCostsAndRevenue(base([], []));
    expect(revenueArr).toHaveLength(2);
    expect(revenueArr[0]).toBeUndefined();
    expect(escrowArr[1]).toBeUndefined();
  });

  it('ветка 2: продажи начинаются в середине строительства — месяцы до старта = 0, значения с оси buildingPeriods[i]', () => {
    const [revenueArr, escrowArr] = connectCostsAndRevenue({
      buildingPeriods: ['Январь 24', 'Февраль 24'],
      periodsOfSalesArr: ['Февраль 24', 'Март 24', 'Апрель 24', 'Май 24'],
      revenue: { cumulative: [0, 3_000_000, 6_000_000, 9_000_000] },
      availableEscrow: { cumulative: [0, 3_000_000, 6_000_000, 9_000_000] },
    });
    // i=0: revenueArr[0]=0 (до старта продаж), revenueArr[1]=changes[0]=0; массив длиннее оси (квирк legacy).
    // НО: обнуление до старта sales сделано в legacy ТОЛЬКО для revenueArr —
    // у доступного эскроу-ресурса нулевой месяц остаётся «дырой» (воспроизведено 1:1).
    expect(revenueArr).toEqual([0, 0, 3_000_000]);
    expect(escrowArr[0]).toBeUndefined();
    expect(escrowArr[1]).toBe(0);
    expect(escrowArr[2]).toBe(3_000_000);
  });

  it('ветка 2-квирк: старт продаж вне окна строительства — свойство -1 (воспроизведено 1:1, NaN/undefined-кейс)', () => {
    const [revenueArr, escrowArr] = connectCostsAndRevenue({
      buildingPeriods: ['Январь 24', 'Февраль 24'],
      periodsOfSalesArr: ['Март 24', 'Апрель 24', 'Май 24', 'Июнь 24'],
      revenue: { cumulative: [0, 3_000_000, 6_000_000, 9_000_000] },
      availableEscrow: { cumulative: [0, 3_000_000, 6_000_000, 9_000_000] },
    });
    // startIndex = indexOf('Март 24') = -1: revenueArr[-1] = changes[0], затем [0] = changes[1]…
    expect(revenueArr[0]).toBe(3_000_000);
    expect(revenueArr).toHaveLength(1); // property '-1' не входит в length (как в legacy)
    expect(escrowArr[0]).toBe(3_000_000);
  });

  it('пустые периоды → пустые массивы', () => {
    const [revenueArr, escrowArr] = connectCostsAndRevenue({
      buildingPeriods: [],
      periodsOfSalesArr: [],
      revenue: { cumulative: [] },
      availableEscrow: { cumulative: [] },
    });
    expect(revenueArr).toEqual([]);
    expect(escrowArr).toEqual([]);
  });

  it('ветка 2: undefined в cumulative заменяется последним элементом (как в legacy)', () => {
    const [revenueArr] = connectCostsAndRevenue({
      buildingPeriods: ['Январь 24', 'Февраль 24', 'Март 24', 'Апрель 24'],
      periodsOfSalesArr: ['Февраль 24', 'Март 24'],
      revenue: { cumulative: [0, 3_000_000] },
      availableEscrow: { cumulative: [0, 2_000_000] },
    });
    // startIndex=1; i=0 → revenueArr[0]=0, revenueArr[1]=changes[0]=0;
    // i=1 → revenueArr[2]=changes[1]=3M; i=2 → changes[2]=undefined → last element=3M;
    // i=3 → changes[3]=undefined → 3M. Итог: [0, 0, 3M, 3M, 3M] (3M трижды — квирк legacy)
    expect(revenueArr).toEqual([0, 0, 3_000_000, 3_000_000, 3_000_000]);
  });
});
