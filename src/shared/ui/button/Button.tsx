import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly className?: string;
  readonly id?: string;
  readonly onClick?: () => void;
  readonly children?: ReactNode;
}

// Паритет legacy commonComponents/Button.jsx: всегда type="button";
// классы вроде app_button big_button light_blue_button — глобальные токены common.css.
export const Button = ({
  className = 'app_button',
  id = '',
  onClick,
  children,
}: ButtonProps) => (
  <button type="button" className={className} id={id} onClick={onClick}>
    {children}
  </button>
);
