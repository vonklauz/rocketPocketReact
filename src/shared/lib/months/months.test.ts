import { describe, expect, it } from 'vitest';

import {
  RU_MONTHS,
  formatPeriod,
  monthAt,
  monthIndex,
  parsePeriod,
} from './months';

describe('shared/lib/months', () => {
  it('RU_MONTHS — 12 месяцев, как в legacy', () => {
    expect(RU_MONTHS).toHaveLength(12);
    expect(RU_MONTHS[0]).toBe('Январь');
    expect(RU_MONTHS[11]).toBe('Декабрь');
  });

  it('monthIndex — индексы legacy (indexOf)', () => {
    expect(monthIndex('Январь')).toBe(0);
    expect(monthIndex('Декабрь')).toBe(11);
    expect(monthIndex('Неизвестно')).toBe(-1);
    expect(monthIndex('январь')).toBe(-1); // сравнение строгое, как indexOf
  });

  it('monthAt', () => {
    expect(monthAt(2)).toBe('Март');
    expect(monthAt(-1)).toBeNull();
    expect(monthAt(12)).toBeNull();
  });

  it('formatPeriod — год конкатенируется как есть, включая двухзначный («Январь 24»)', () => {
    expect(formatPeriod('Январь', 24)).toBe('Январь 24');
    expect(formatPeriod('Декабрь', '25')).toBe('Декабрь 25');
    expect(formatPeriod('Март', 2024)).toBe('Март 2024');
  });

  it('parsePeriod', () => {
    expect(parsePeriod('Январь 24')).toEqual({ month: 'Январь', year: '24' });
    expect(parsePeriod('Март 2024')).toEqual({ month: 'Март', year: '2024' });
    expect(parsePeriod('Январь')).toEqual({ month: 'Январь', year: null });
  });
});
