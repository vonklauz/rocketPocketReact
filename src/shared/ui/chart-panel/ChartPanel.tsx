import type { ReactNode } from 'react';

// Паритет legacy finPlanPage/ChartComponent.jsx: контейнер «график + боковая панель»,
// children — содержимое панели справа от графика.
export const ChartPanel = ({
  chart,
  children,
}: {
  readonly chart: ReactNode;
  readonly children?: ReactNode;
}) => (
  <div className="fin-plan_page_chart_and_menu_wrapper">
    <div className="fin-plan_page_chart">{chart}</div>
    <div className="fin-plan_page_chart_menu">{children}</div>
  </div>
);
