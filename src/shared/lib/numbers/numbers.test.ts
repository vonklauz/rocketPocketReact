import { describe, expect, it } from 'vitest';

import {
  formatThousands,
  parseNumericInput,
  roundFixed0,
  roundFixed2,
  takeLastNumber,
  toNumberOrEmpty,
} from './numbers';

describe('shared/lib/numbers', () => {
  describe('parseNumericInput', () => {
    it.each([
      ['123', '123'],
      ['12a3.5!', '123.5'],
      ['', ''],
      ['abc', ''],
      ['1,5', '15'],
      ['-5', '5'],
      ['0.25', '0.25'],
      ['1.2.3', '1.2.3'],
    ])('sanitize «%s» → «%s» (санитизация [^0-9.] как в legacy)', (raw, expected) => {
      expect(parseNumericInput(raw)).toBe(expected);
    });
  });

  describe('formatThousands', () => {
    it.each([
      [1234567, '1 234 567'],
      [1000, '1 000'],
      [123, '123'],
      [0, '0'],
      [-500, '-500'],
      [1234567890, '1 234 567 890'],
    ])('число %s → «%s»', (value, expected) => {
      expect(formatThousands(value)).toBe(expected);
    });

    it('строковое значение форматируется так же (regex legacy)', () => {
      expect(formatThousands('10000')).toBe('10 000');
      expect(formatThousands('123.45')).toBe('123.45');
    });
  });

  describe('takeLastNumber (квирк-фикс №6)', () => {
    it('пустой массив → 0 (в legacy slice(-1) давал массив → число NaN/undefined-коэрциция)', () => {
      expect(takeLastNumber([])).toBe(0);
    });
    it('последний элемент', () => {
      expect(takeLastNumber([1, 2, 3])).toBe(3);
    });
  });

  describe('toNumberOrEmpty', () => {
    it('«12» → 12', () => {
      expect(toNumberOrEmpty('12')).toBe(12);
    });
    it('«» → «»', () => {
      expect(toNumberOrEmpty('')).toBe('');
    });
    it('«abc» → «»', () => {
      expect(toNumberOrEmpty('abc')).toBe('');
    });
    it('«1.5» → 1.5', () => {
      expect(toNumberOrEmpty('1.5')).toBe(1.5);
    });
  });

  describe('roundFixed0/roundFixed2 (возвращают строки как legacy toFixed)', () => {
    it('roundFixed0', () => {
      expect(roundFixed0(10000.4)).toBe('10000');
      expect(roundFixed0(1234567.89)).toBe('1234568');
    });
    it('roundFixed2', () => {
      expect(roundFixed2(12.401)).toBe('12.40');
    });
  });
});
