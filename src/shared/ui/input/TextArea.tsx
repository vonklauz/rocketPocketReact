import type { ChangeEvent, TextareaHTMLAttributes } from 'react';

interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  readonly id?: string;
  readonly value: string;
  readonly onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
}

// Паритет textarea из legacy objectsPage/index.jsx (описание объекта).
export const TextArea = ({
  className = 'app_input',
  id,
  value,
  onChange,
  placeholder,
  maxLength,
  disabled = false,
  name,
}: TextAreaProps) => (
  <textarea
    className={className}
    cols={30}
    rows={10}
    placeholder={placeholder}
    maxLength={maxLength}
    value={value}
    onChange={onChange}
    name={name}
    disabled={disabled}
    id={id}
  />
);
