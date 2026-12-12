import { describe, expect, it } from 'vitest';

import { failure, isFail, isOk } from '@shared/lib/result';

import { buildPeriodsForChart, PERIODS_ERROR_MESSAGE } from './periods';

// Golden №1 (6.4): buildPeriodsForChart — перенос 1:1 из legacy containers/buildPeriodsForChart.js.
// ВАЖНЫЕ особенности legacy (воспроизведены и зафиксированы, раздел 5.2 этапа 5):
// 1) END month в ОДНОМ году ИГНОРИРУЕТСЯ — строится всегда от startMonth до «Декабрь»;
//    endMonth участвует только в проверке ошибки и в последнем году межгодового диапазона.
// 2) Проверка ошибки сравнивает месяцы АЛФАВИТНО (строка): например «Январь» > «Февраль»
//    (Я = U+042F > Ф = U+0424) — построение «Январь→Февраль» одного года даёт ОШИБКУ.
// 3) Год конкатенируется КАК ЕСТЬ («Январь 24», квирк №3).
describe('entities/financing-variant/lib/periods — golden №1', () => {
  it('один год: строится от startMonth до «Декабрь», endMonth не влияет', () => {
    const result = buildPeriodsForChart('Апрель', 24, 'Май', 24);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toEqual([
        'Апрель 24',
        'Май 24',
        'Июнь 24',
        'Июль 24',
        'Август 24',
        'Сентябрь 24',
        'Октябрь 24',
        'Ноябрь 24',
        'Декабрь 24',
      ]);
    }
  });

  it('кверк алфавитного сравнения: «Январь» > «Февраль» → ошибка (паритет 1:1)', () => {
    const result = buildPeriodsForChart('Январь', 24, 'Февраль', 24);
    expect(isFail(result)).toBe(true);
    if (isFail(result)) {
      expect(result.error).toBe(PERIODS_ERROR_MESSAGE);
      expect(result.error).toBe('Введите корректные данные.');
    }
  });

  it('«Февраль» → «Январь» (тот же год) ошибки не даёт: строится Февраль..Декабрь (11 месяцев)', () => {
    const result = buildPeriodsForChart('Февраль', 24, 'Январь', 24);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toHaveLength(11);
      expect(result.value[0]).toBe('Февраль 24');
      expect(result.value[10]).toBe('Декабрь 24');
    }
  });

  it('«Май» → «Апрель» (тот же год) — ошибка «Введите корректные данные.» (М > А)', () => {
    const result = buildPeriodsForChart('Май', 24, 'Апрель', 24);
    expect(failure('Введите корректные данные.')).toEqual({ ok: false, error: PERIODS_ERROR_MESSAGE });
    expect(isFail(result)).toBe(true);
  });

  it('переход через год: Ноябрь 24 → Январь 25 (2 + 1 месяц)', () => {
    const result = buildPeriodsForChart('Ноябрь', 24, 'Январь', 25);
    if (isOk(result)) {
      expect(result.value).toEqual(['Ноябрь 24', 'Декабрь 24', 'Январь 25']);
    }
  });

  it('три года: 12 + 12 + 1 (последний год — «Январь»..endMonth)', () => {
    const result = buildPeriodsForChart('Январь', 24, 'Январь', 26);
    if (isOk(result)) {
      expect(result.value).toHaveLength(25);
      expect(result.value[11]).toBe('Декабрь 24');
      expect(result.value[12]).toBe('Январь 25');
      expect(result.value[24]).toBe('Январь 26');
    }
  });

  it('два месяца через годовой стык: Декабрь 24 → Январь 25 (реальный кейс 6.4)', () => {
    const result = buildPeriodsForChart('Декабрь', 24, 'Январь', 25);
    if (isOk(result)) {
      expect(result.value).toEqual(['Декабрь 24', 'Январь 25']);
    }
  });

  it('стартовый год позже конечного → ошибка (alert заменён на Result, квирк №5)', () => {
    const result = buildPeriodsForChart('Март', 25, 'Январь', 24);
    expect(isFail(result)).toBe(true);
  });
});
