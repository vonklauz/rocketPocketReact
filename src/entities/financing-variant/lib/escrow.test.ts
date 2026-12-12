import { describe, expect, it } from 'vitest';

import { countAvailableEscrow, countAvailableEscrowStep } from './escrow';

// Golden №6 (6.4): countAvailableEscrow. Пусто/0 → 0; >100 → 100.
describe('entities/financing-variant/lib/escrow — golden №6 countAvailableEscrow', () => {
  const sales = [0, 3_000_000, 6_000_000, 9_000_000];

  it('percent 100 → прямой пересчёт x/100*100', () => {
    expect(countAvailableEscrow(sales, 100)).toEqual([0, 3_000_000, 6_000_000, 9_000_000]);
  });

  it('percent 50 → половины', () => {
    expect(countAvailableEscrow(sales, 50)).toEqual([0, 1_500_000, 3_000_000, 4_500_000]);
  });

  it('percent > 100 → ограничивается 100 (legacy)', () => {
    expect(countAvailableEscrow(sales, 150)).toEqual(countAvailableEscrow(sales, 100));
    expect(countAvailableEscrow(sales, 150)).toEqual([0, 3_000_000, 6_000_000, 9_000_000]);
  });

  it('percent 0 / пусто → 0 (|| 0 legacy)', () => {
    expect(countAvailableEscrow(sales, 0)).toEqual([0, 0, 0, 0]);
  });

  it('пустой массив продаж → пустой эскроу', () => {
    expect(countAvailableEscrow([], 100)).toEqual([]);
  });

  it(' цепочка countAvailableEscrowStep читает revenue.cumulative и percentOfSales', () => {
    const step = countAvailableEscrowStep({
      revenue: { cumulative: sales } as never,
      availableEscrow: { percentOfSales: 50, cumulative: [] },
    });
    expect(step.cumulative).toEqual([0, 1_500_000, 3_000_000, 4_500_000]);
  });
});
