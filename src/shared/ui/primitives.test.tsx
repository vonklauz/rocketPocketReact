import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AmountInput } from '@shared/ui/amount-input';
import { PeriodInput } from '@shared/ui/period-input';
import { Select } from '@shared/ui/select';

describe('shared/ui/select', () => {
  it('Select рендерит варианты и текущее значение', () => {
    render(
      <Select
        name="month"
        value="Февраль"
        options={[
          { value: '', label: 'Месяц' },
          { value: 'Февраль', label: 'Февраль' },
        ]}
      />,
    );
    const select = screen.getByRole('combobox');
    expect(select).toHaveValue('Февраль');
    expect(screen.getByRole('option', { name: 'Месяц' })).toBeInTheDocument();
  });
});

describe('shared/ui/period-input', () => {
  it('PeriodInput: подпись «Год: 20», input maxLength=2, 12 месяцев + «Месяц»', () => {
    render(
      <PeriodInput
        selectValue="Январь"
        selectName="startOfBuildingMonth"
        inputValue="24"
        inputName="startOfBuildingYear"
      />,
    );
    expect(screen.getByText('Год: 20')).toBeInTheDocument();
    const yearInput = screen.getByDisplayValue('24');
    expect(yearInput.getAttribute('maxlength')).toBe('2');
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(select.options).toHaveLength(13); // «Месяц» + 12 месяцев
    expect(screen.getByRole('option', { name: 'Декабрь' })).toBeInTheDocument();
  });
});

describe('shared/ui/amount-input', () => {
  it('AmountInput с селектом источников паритета', () => {
    render(
      <AmountInput
        chosenSource="ownFunds"
        selectName="chosenSource"
        sum={50000}
        inputName="sumOfCost"
      />,
    );
    expect(screen.getByText('Сумма:')).toBeInTheDocument();
    expect(screen.getByDisplayValue('50 000')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Эскроу-кредит банка' })).toBeInTheDocument();
  });

  it('AmountInput в ручном режиме продаж скрывает селект источника', () => {
    render(<AmountInput chosenSource="" selectName="chosenSource" sum="" inputName="sumOfSales" isSelectNeeded={false} />);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
