import { describe, expect, it } from 'vitest';

import { failure, isFail, isOk, success } from './result';

describe('shared/lib/result', () => {
  it('success — ok:true и значение', () => {
    const result = success(42);
    expect(result.ok).toBe(true);
    if (isOk(result)) {
      expect(result.value).toBe(42);
    }
  });

  it('failure — ok:false и сообщение', () => {
    const result = failure('Ошибка');
    expect(result.ok).toBe(false);
    if (isFail(result)) {
      expect(result.error).toBe('Ошибка');
    }
  });

  it('isOk/isFail сужают тип', () => {
    const okResult = success('v');
    const failResult = failure<string>('e');
    expect(isOk(okResult)).toBe(true);
    expect(isFail(failResult)).toBe(true);
    expect(isOk(failResult)).toBe(false);
  });
});
