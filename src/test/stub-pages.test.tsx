import { readFileSync } from 'node:fs';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from './test-utils';

// Этап 9: смоук страниц-заглушек и мелочей паритета (тексты дословно из legacy).
describe('этап 9 — заглушки, 404, навигация по меню', () => {
  it('все заглушки показывают тексты паритета', () => {
    renderWithProviders(undefined, { route: '/charts_consolidation' });
    expect(screen.getByText('Consolidation Page')).toBeInTheDocument();

    renderWithProviders(undefined, { route: '/under_construction' });
    expect(screen.getByText('Раздел в разработке...')).toBeInTheDocument();

    renderWithProviders(undefined, { route: '/unknown-route' });
    expect(screen.getByText('Ошибка. Кажется, такой страницы не существует...')).toBeInTheDocument();
  });

  it('переходы по пунктам десктопного меню работают', () => {
    renderWithProviders(undefined, { route: '/' });
    const header = screen.getByRole('banner');
    const desktopMenu = header.querySelectorAll('nav')[1]!; // второй nav — десктопное меню

    const consolidationLink = desktopMenu.querySelector('a[href="/charts_consolidation"]')!;
    fireEvent.click(consolidationLink);
    expect(screen.getByText('Consolidation Page')).toBeInTheDocument();

    const salesModelLink = desktopMenu.querySelector('a[href="/under_construction"]')!;
    fireEvent.click(salesModelLink);
    expect(screen.getByText('Раздел в разработке...')).toBeInTheDocument();
  });

  it('title страницы — « RocketPocket » (дословно из legacy index.html, проверка по исходнику)', () => {
    const indexHtml = readFileSync('index.html', 'utf8');
    expect(indexHtml).toContain('<title> RocketPocket </title>');
  });
});

