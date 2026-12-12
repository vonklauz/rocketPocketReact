import { describe, expect, it } from 'vitest';

import { countDeficitOfFinancing, getDeficitUpdate } from './deficit';

// Golden №11 (6.4): дефицит источников. Формула legacy getDefaultValue:
// newDeficite = deficit.default + source.default − newData (коэрциция строк через Number).
// Сценарий 6.4: старт 10 000 000 → own 3M → 7M; bank 2M → 5M; escrow 5M → 0.
describe('entities/financing-variant/lib/deficit — golden №11', () => {
  it('последовательное заполнение источников', () => {
    expect(countDeficitOfFinancing(10_000_000, 0, '3000000')).toBe(7_000_000);
    expect(countDeficitOfFinancing(7_000_000, 0, '2000000')).toBe(5_000_000);
    expect(countDeficitOfFinancing(5_000_000, 0, '5000000')).toBe(0);
  });

  it('корректировка уже заполненного источника: старое значение вернётся в дефицит', () => {
    // deficit(0) при own=3M; изменяем own на 2M: 0 + 3M − 2M = 1M
    expect(countDeficitOfFinancing(0, 3_000_000, '2000000')).toBe(1_000_000);
  });

  it('пустое поле → 0 (Number(\'\') = 0)', () => {
    expect(countDeficitOfFinancing(1_000_000, 500_000, '')).toBe(1_500_000);
  });

  it('getDeficitUpdate санитизирует ввод (пробелы-разделители как в legacy-инпутах) и пишет default+current', () => {
    const update = getDeficitUpdate(10_000_000, 0, '3 000 000');
    expect(update.deficit).toEqual({ default: 7_000_000, current: 7_000_000 });
    expect(update.sourceDefault).toBe(3_000_000);
  });

  it('квирк legacy: одна точка → NaN-течение (паритет 1:1, задокументировано)', () => {
    const update = getDeficitUpdate(10_000_000, 0, '.');
    expect(Number.isNaN(update.deficit.default)).toBe(true);
    expect(Number.isNaN(update.sourceDefault)).toBe(true);
  });
});
