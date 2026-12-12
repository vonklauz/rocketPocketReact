import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter, type MemoryRouterProps } from 'react-router-dom';
import { Provider } from 'react-redux';
import type { ReactElement } from 'react';

import { RoutesTree } from '../app/providers/router/router';
import { configureAppStore } from '../app/providers/store/store';

interface Options {
  readonly route?: string;
  readonly memoryRouterProps?: MemoryRouterProps;
}

// Тестовая обвязка: Provider (store изолированный на каждый вызов) + MemoryRouter.
// Для отдельных страниц передаём собственный ui, для сквозного рендера приложения —
// не задаём ui и рендерим RoutesTree целиком на пути `route`.
export const renderWithProviders = (ui?: ReactElement, options: Options = {}): RenderResult => {
  const { route = '/', memoryRouterProps } = options;
  const store = configureAppStore();
  return render(ui ?? <RoutesTree />, {
    wrapper: ({ children }) => (
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]} {...memoryRouterProps}>
          {children}
        </MemoryRouter>
      </Provider>
    ),
  });
};
