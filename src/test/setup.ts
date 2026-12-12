import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { createElement, type ReactElement } from 'react';

// vitest запущен без globals: true, поэтому auto-cleanup RTL не регистрируется сам.
afterEach(() => {
  cleanup();
});

// jsdom не даёт 2d-контекст canvas (нужен пакет `canvas`) — chart.js падает при монтаже.
// Для тестов достаточно самого <canvas>-элемента: подменяем react-chartjs-2 заглушками.
vi.mock('react-chartjs-2', () => ({
  Line: (props: Record<string, unknown>) =>
    createElement('canvas', { 'data-testid': 'line-chart', ...props }) as ReactElement,
  Doughnut: (props: Record<string, unknown>) =>
    createElement('canvas', { 'data-testid': 'doughnut-chart', ...props }) as ReactElement,
}));
