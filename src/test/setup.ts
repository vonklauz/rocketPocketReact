import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// vitest запущен без globals: true, поэтому auto-cleanup RTL не регистрируется сам.
afterEach(() => {
  cleanup();
});
