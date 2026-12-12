import type { ReactNode } from 'react';

import { PeriodInput } from './PeriodInput';

interface PeriodsFormProps {
  readonly firstSelectValue: string;
  readonly firstSelectName: string;
  readonly firstInputValue: string;
  readonly firstInputName: string;
  readonly secondSelectValue: string;
  readonly secondSelectName: string;
  readonly secondInputValue: string;
  readonly secondInputName: string;
  readonly onChange?: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  /** Слот между заголовком и первым вводом периода (legacy children[0], напр. «Начало строительства»). */
  readonly header?: ReactNode;
  /** Слот между первым и вторым вводом (legacy children[1], напр. «Конец строительства»). */
  readonly middle?: ReactNode;
  /** Слот после второго ввода (legacy children[2], напр. кнопка «Построить график»). */
  readonly footer?: ReactNode;
}

// Паритет legacy finPlanPage/SetPeriodsComponent.jsx.
export const PeriodsForm = ({
  firstSelectValue,
  firstSelectName,
  firstInputValue,
  firstInputName,
  secondSelectValue,
  secondSelectName,
  secondInputValue,
  secondInputName,
  onChange,
  header = null,
  middle = null,
  footer = null,
}: PeriodsFormProps) => (
  <div className="chart-ui_wrapper">
    {header}
    <PeriodInput
      selectValue={firstSelectValue}
      selectName={firstSelectName}
      onSelectChange={onChange}
      inputValue={firstInputValue}
      inputName={firstInputName}
      onInputChange={onChange}
    />
    {middle}
    <PeriodInput
      selectValue={secondSelectValue}
      selectName={secondSelectName}
      onSelectChange={onChange}
      inputValue={secondInputValue}
      inputName={secondInputName}
      onInputChange={onChange}
    />
    {footer}
  </div>
);
