import { describe, expect, it } from 'vitest';

import { createId } from './id';

describe('shared/lib/id', () => {
  it('генерирует uuid v4-подобный id', () => {
    const id = createId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it('два вызова дают разные id', () => {
    expect(createId()).not.toBe(createId());
  });
});
