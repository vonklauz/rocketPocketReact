import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';

interface AppTableProps {
  /** small → класс app_table_small (legacy DeficiteTable). */
  readonly small?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
  readonly children?: ReactNode;
}

// Паритет legacy таблиц с классами app_table / app_table_small
// (стили — глобальные, перенесены из legacy plan.css в страницы fin-plan).
export const AppTable = ({ small = false, className = '', style, children }: AppTableProps) => (
  <table className={`${small ? 'app_table_small' : 'app_table'} ${className}`} style={style}>
    {children}
  </table>
);

interface AppTableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  readonly children?: ReactNode;
  readonly centered?: boolean;
}

export const AppTableCell = ({
  children,
  centered = false,
  className = '',
  ...rest
}: AppTableCellProps) => (
  <td className={`app_table_td${centered ? ' centered-td-content' : ''} ${className}`} {...rest}>
    {children}
  </td>
);

interface AppHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  readonly children?: ReactNode;
  readonly centered?: boolean;
}

export const AppHeaderCell = ({
  children,
  centered = false,
  className = '',
  ...rest
}: AppHeaderCellProps) => (
  <th className={`${centered ? 'centered-td-content' : ''} ${className}`} {...rest}>
    {children}
  </th>
);
