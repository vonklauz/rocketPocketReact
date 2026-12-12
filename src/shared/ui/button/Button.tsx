import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly className?: string;
  readonly id?: string;
  readonly onClick?: () => void;
  readonly style?: CSSProperties;
  readonly children?: ReactNode;
}

// Паритет legacy commonComponents/Button.jsx: всегда type="button";
// классы вроде app_button big_button light_blue_button — глобальные токены common.css.
// style — legacy применял inline-стили к некоторым кнопкам (padding/margin).
export const Button = ({
  className = 'app_button',
  id = '',
  onClick,
  style,
  children,
}: ButtonProps) => (
  <button type="button" className={className} id={id} onClick={onClick} style={style}>
    {children}
  </button>
);
