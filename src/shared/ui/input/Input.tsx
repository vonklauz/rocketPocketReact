import type { ChangeEvent, InputHTMLAttributes } from 'react';

import { formatThousands } from '@shared/lib/numbers';

interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'pattern'> {
  readonly className?: string;
  readonly id?: string;
  readonly value: string | number;
  readonly onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly disabled?: boolean;
  readonly name?: string;
  readonly dataType?: string;
  /** pattern=true — форматирование тысяч при показе, как в legacy commonComponents/Input.jsx. */
  readonly pattern?: boolean;
}

export const Input = ({
  className = 'app_input',
  id = '',
  value,
  onChange,
  disabled = false,
  name = '',
  dataType = '',
  pattern = true,
}: InputProps) => (
  <input
    type="text"
    className={className}
    id={id}
    value={pattern ? formatThousands(value) : value}
    onChange={onChange}
    disabled={disabled}
    name={name}
    data-type={dataType}
  />
);
