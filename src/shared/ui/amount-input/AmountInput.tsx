import type { ChangeEvent } from 'react';

import { AMOUNT_SOURCE_OPTIONS } from '@shared/config/sources';
import { Input } from '@shared/ui/input';
import { Select } from '@shared/ui/select';

interface AmountInputProps {
  readonly chosenSource: string;
  readonly selectName: string;
  readonly onSelectChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  readonly sum: string | number;
  readonly inputName: string;
  readonly onInputChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly inputId?: string;
  /** Селект источника не показывается в ручном режиме продаж (legacy isSelectNeeded={false}). */
  readonly isSelectNeeded?: boolean;
}

// Паритет legacy finPlanPage/AddCashComponent.jsx.
export const AmountInput = ({
  chosenSource,
  selectName,
  onSelectChange,
  sum,
  inputName,
  onInputChange,
  inputId = '',
  isSelectNeeded = true,
}: AmountInputProps) => (
  <div className="chart-ui_input-wrapper">
    {isSelectNeeded ? (
      <Select
        className="app_input chart-ui_element chart-ui_select"
        value={chosenSource}
        name={selectName}
        onChange={onSelectChange}
        options={AMOUNT_SOURCE_OPTIONS}
      />
    ) : null}
    <label htmlFor={inputName}>Сумма:</label>
    <Input
      className="app_input chart-ui_element"
      value={sum}
      id={inputId}
      name={inputName}
      onChange={onInputChange}
      maxLength={20}
    />
  </div>
);
