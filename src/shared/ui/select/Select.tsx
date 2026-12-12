import type { ChangeEvent, SelectHTMLAttributes } from 'react';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> {
  readonly className?: string;
  readonly name?: string;
  readonly id?: string;
  readonly value: string;
  readonly onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  readonly options: readonly SelectOption[];
  readonly disabled?: boolean;
}

export const Select = ({
  className = 'app_input',
  name,
  id = '',
  value,
  onChange,
  options,
  disabled = false,
}: SelectProps) => (
  <select
    className={className}
    value={value}
    name={name}
    id={id}
    onChange={onChange}
    disabled={disabled}
  >
    {options.map(option => (
      <option key={`${option.value}|${option.label}`} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);
