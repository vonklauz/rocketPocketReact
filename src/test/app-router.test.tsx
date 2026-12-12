import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from './test-utils';

// Смоук-тест каркаса этапа 2: навигация по 5 маршрутам паритета + меню/футер.
describe('app: router + layout', () => {
  it('рендерит страницу объектов на «/»', () => {
    renderWithProviders(undefined, { route: '/' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Информация о строительном объекте',
    );
  });

  it('рендерит финплан на «/financial_plan»', () => {
    renderWithProviders(undefined, { route: '/financial_plan' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Объём и источники финансирования проекта (план)',
    );
  });

  it('рендерит заглушку консолидации на «/charts_consolidation»', () => {
    renderWithProviders(undefined, { route: '/charts_consolidation' });
    expect(screen.getByText('Consolidation Page')).toBeInTheDocument();
  });

  it('рендерит заглушку «under construction» на «/under_construction»', () => {
    renderWithProviders(undefined, { route: '/under_construction' });
    expect(screen.getByText('Раздел в разработке...')).toBeInTheDocument();
  });

  it('рендерит 404 на неизвестном маршруте', () => {
    renderWithProviders(undefined, { route: '/no-such-page' });
    expect(
      screen.getByText('Ошибка. Кажется, такой страницы не существует...'),
    ).toBeInTheDocument();
  });

  it('Header содержит оба меню (гамбургер и десктоп) с 4 пунктами паритета', () => {
    renderWithProviders(undefined, { route: '/' });
    const header = screen.getByRole('banner');
    expect(within(header).getAllByText('Строительные объекты')).toHaveLength(2);
    expect(within(header).getAllByText('Финансовый план')).toHaveLength(2);
    expect(within(header).getAllByText('Консолидация')).toHaveLength(2);
    expect(within(header).getAllByText('Модель продаж')).toHaveLength(2);
  });

  it('Footer содержит копирайт с диапазоном лет и версию паритета', () => {
    renderWithProviders(undefined, { route: '/' });
    expect(
      screen.getByText(`© 2018 - ${new Date().getFullYear()} IT-Finance Instrument.`),
    ).toBeInTheDocument();
    expect(screen.getByText('Версия 0.9.3 (Beta).')).toBeInTheDocument();
  });

  it('пункт меню активного маршрута получает класс chosen_menu_point', () => {
    renderWithProviders(undefined, { route: '/financial_plan' });
    const header = screen.getByRole('banner');
    const links = within(header).getAllByText('Финансовый план');
    for (const link of links) {
      expect(link).toHaveClass('chosen_menu_point');
    }
  });
});
