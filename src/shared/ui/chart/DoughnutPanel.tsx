import type { ChartData } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

import './registry';

// Паритет legacy Doughnut (finPlanPage/index.jsx): цвета/labels — копия legacy,
// maintainAspectRatio: false (требование 3.5 плана).
export interface DoughnutPanelProps {
  readonly data: ChartData<'doughnut'>;
  readonly width?: number;
  readonly height?: number;
}

export const DoughnutPanel = ({ data, width = 500, height = 280 }: DoughnutPanelProps) => (
  <Doughnut
    data={data}
    width={width}
    height={height}
    options={{ maintainAspectRatio: false }}
  />
);
