import { afterEach, describe, expect, it, vi } from 'vitest';

import { readJson, readRaw, removeKey, writeJson, writeRaw } from './storage';

describe('shared/api/localStorage (safe-обёртки)', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('writeJson/writeJson читают и пишут JSON по ключу', () => {
    expect(writeJson('k', { a: 1 })).toBe(true);
    expect(readJson('k')).toEqual({ a: 1 });
  });

  it('readJson возвращает null для отсутствующего ключа', () => {
    expect(readJson('absent')).toBeNull();
  });

  it('readJson возвращает null (а не бросает) на некорректном JSON', () => {
    localStorage.setItem('bad', '{not json');
    expect(readJson('bad')).toBeNull();
  });

  it('readJson возвращает null, если getItem бросает исключение', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('unavailable');
    });
    expect(readJson('k')).toBeNull();
  });

  it('writeJson возвращает false, если setItem недоступен (квота/приватный режим)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    expect(writeJson('k', { a: 1 })).toBe(false);
  });

  it('writeRaw/readRaw работает со строкой «как есть» (без JSON-экранирования)', () => {
    expect(writeRaw('raw', 'Тексты в старом savedState')).toBe(true);
    expect(readRaw('raw')).toBe('Тексты в старом savedState');
  });

  it('removeKey не бросает исключение', () => {
    localStorage.setItem('k', '1');
    expect(() => removeKey('k')).not.toThrow();
    expect(localStorage.getItem('k')).toBeNull();
  });

  it('removeKey не бросает исключение, если removeItem недоступен', () => {
    const spy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('unavailable');
    });
    expect(() => removeKey('k')).not.toThrow();
    expect(spy).toHaveBeenCalled();
  });
});
