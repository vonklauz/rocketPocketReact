import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../app/App';

describe('App (smoke)', () => {
  it('рендерит заглушку приложения', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('RocketPocket');
  });
});
