import type { ChartDataset } from 'chart.js';
import type { ReactNode } from 'react';
import { Line } from 'react-chartjs-2';

import './registry';

/**
 * Критичный маппинг chart.js 2 → chart.js 4 (требование 3.5 плана), применяемый по каждому
 * dataset'у в одной точке (в legacy конфиги размазаны по компонентам):
 * - `steppedLine: true`  → `stepped: true` (v2-опция удалена в v3);
 * - `lineTension: 0`     → `tension: 0`;
 * - `options.scales.yAxes[0].ticks.beginAtZero` → `options.scales.y.beginAtZero`
 *   (см. options ниже);
 * - fill: отсутствует в legacy => без заливки (false в chart.js 4).
 */
export interface LegacyLineDataset extends Omit<ChartDataset<'line'>, 'stepped' | 'tension'> {
  /** v2-опция react-chartjs-2 (chart.js 2). */
  readonly steppedLine?: boolean;
  /** v2-опция react-chartjs-2 (chart.js 2). */
  readonly lineTension?: number;
  readonly fill?: boolean;
}

export interface LegacyLineData {
  readonly labels: readonly string[];
  readonly datasets: readonly LegacyLineDataset[];
}

const mapDataset = (dataset: LegacyLineDataset): ChartDataset<'line'> => {
  const { steppedLine, lineTension, ...rest } = dataset;
  return {
    ...rest,
    stepped: steppedLine ?? false,
    tension: lineTension ?? 0,
    fill: rest.fill ?? false,
  };
};

const mapData = (data: LegacyLineData): { labels: string[]; datasets: ChartDataset<'line'>[] } => ({
  labels: [...data.labels],
  datasets: data.datasets.map(mapDataset),
});

// Паритет legacy finPlanPage/ChartComponent.jsx (Line): 768×550,
// y от нуля (scales.y.beginAtZero), maintainAspectRatio: false.
export const LinePanel = ({
  data,
  width = 768,
  height = 550,
  className,
  children,
}: {
  readonly data: LegacyLineData;
  readonly width?: number;
  readonly height?: number;
  readonly className?: string;
  readonly children?: ReactNode;
}) => (
  <Line
    data={mapData(data)}
    width={width}
    height={height}
    className={className}
    options={{
      scales: {
        y: {
          beginAtZero: true,
        },
      },
      maintainAspectRatio: false,
    }}
  >
    {children}
  </Line>
);
