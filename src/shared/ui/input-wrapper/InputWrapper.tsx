import { Children, type ChangeEvent, type ReactNode } from 'react';

import { formatThousands } from '@shared/lib/numbers';

interface InputWrapperProps {
  readonly wrappingTagClass: string;
  readonly inputClass: string;
  readonly inputName?: string;
  readonly inputId?: string;
  readonly inputValue: string | number;
  readonly onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly dataAttrValue?: string;
  readonly disabled?: boolean;
  /**
   * Слоты legacy commonComponents/InputWrapper.jsx: children[0] — label,
   * children[1] — подпись/подсказка после поля (restChildren).
   */
  readonly children?: ReactNode;
}

export const InputWrapper = ({
  wrappingTagClass,
  inputClass,
  inputName = '',
  inputId = '',
  inputValue,
  onChange = () => {},
  dataAttrValue = '',
  disabled = false,
  children = null,
}: InputWrapperProps) => {
  const [label, footer] = Children.toArray(children);
  return (
    <div className={wrappingTagClass}>
      {label}
      <input
        className={inputClass}
        id={inputId}
        name={inputName}
        value={formatThousands(inputValue)}
        onChange={onChange}
        data-type={dataAttrValue}
        disabled={disabled}
      />
      {footer}
    </div>
  );
};
