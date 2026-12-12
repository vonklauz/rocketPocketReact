import { connectCostsAndRevenue } from '@entities/financing-variant/lib/consolidation';
import type { FinancingVariant } from '@entities/financing-variant/model/types';
import type { SalesPlanningController } from '@features/sales-planning';
import { CHART_DATASET_COLORS, CHART_DATASET_LABELS } from '@shared/config/chart-config';
import { LinePanel, type LegacyLineData } from '@shared/ui/chart';
import { ChartPanel } from '@shared/ui/chart-panel';
import { Input } from '@shared/ui/input';

interface ConsolidatedSectionProps {
  readonly variant: FinancingVariant;
  readonly sales: SalesPlanningController;
}

// 9 датасетов консолидированного графика — копия legacy ConsolidateChartComponent.jsx
// (7 источников/планов + выручка + эскроу, выровненные оси connectCostsAndRevenue).
const buildConsolidatedData = (variant: FinancingVariant): LegacyLineData => {
  const [revenueArr, escrowArr] = connectCostsAndRevenue(variant);
  return {
    labels: [...variant.buildingPeriods],
    datasets: [
      {
        label: CHART_DATASET_LABELS.planFinancing,
        fill: false,
        lineTension: 0,
        steppedLine: true,
        backgroundColor: CHART_DATASET_COLORS.planFinancing,
        borderColor: CHART_DATASET_COLORS.planFinancing,
        data: variant.buildingPeriods.map(() => variant.estimate.default),
      },
      {
        label: CHART_DATASET_LABELS.currentSpending,
        backgroundColor: CHART_DATASET_COLORS.currentSpending,
        lineTension: 0,
        fill: false,
        steppedLine: true,
        borderColor: CHART_DATASET_COLORS.currentSpendingBorder,
        data: [...variant.costsArr],
      },
      {
        label: CHART_DATASET_LABELS.ownFunds,
        backgroundColor: CHART_DATASET_COLORS.ownFundsFill,
        steppedLine: true,
        borderColor: CHART_DATASET_COLORS.ownFundsBorder,
        data: [...variant.cumulativeSpendings.ownFunds],
      },
      {
        label: CHART_DATASET_LABELS.bankCredit,
        backgroundColor: CHART_DATASET_COLORS.bankCreditFill,
        steppedLine: true,
        borderColor: CHART_DATASET_COLORS.bankCreditBorder,
        data: [...variant.cumulativeSpendings.bankCredit],
      },
      {
        label: CHART_DATASET_LABELS.escrowCredit,
        backgroundColor: CHART_DATASET_COLORS.escrowCreditFill,
        steppedLine: true,
        borderColor: CHART_DATASET_COLORS.escrowCreditBorder,
        data: [...variant.cumulativeSpendings.escrowCredit],
      },
      {
        label: CHART_DATASET_LABELS.investorA,
        backgroundColor: CHART_DATASET_COLORS.investorAFill,
        steppedLine: true,
        borderColor: CHART_DATASET_COLORS.investorABorder,
        data: [...variant.cumulativeSpendings.investorA],
      },
      {
        label: CHART_DATASET_LABELS.investorB,
        backgroundColor: CHART_DATASET_COLORS.investorBFill,
        steppedLine: true,
        borderColor: CHART_DATASET_COLORS.investorBBorder,
        data: [...variant.cumulativeSpendings.investorB],
      },
      {
        label: CHART_DATASET_LABELS.revenue,
        fill: false,
        lineTension: 0,
        steppedLine: false,
        backgroundColor: CHART_DATASET_COLORS.revenueFill,
        borderColor: CHART_DATASET_COLORS.revenueBorder,
        // undefined-«дыры» legacy → null (эквивалентный разрыв линии в chart.js)
        data: revenueArr.map(value => (value === undefined ? null : value)),
      },
      {
        label: CHART_DATASET_LABELS.escrowAvailable,
        fill: false,
        lineTension: 0,
        steppedLine: false,
        backgroundColor: CHART_DATASET_COLORS.escrowAvailableFill,
        borderColor: CHART_DATASET_COLORS.escrowAvailableBorder,
        data: escrowArr.map(value => (value === undefined ? null : value)),
      },
    ],
  };
};

// Секция «Доходы / расходы в заданном режиме продаж» — вид консолидированного графика
// + шаги динамики эскроу (children-слот legacy ConsolidateChartComponent).
export const ConsolidatedSection = ({ variant, sales }: ConsolidatedSectionProps) => (
  <div style={{ width: '100%' }}>
    <ChartPanel chart={<LinePanel data={buildConsolidatedData(variant)} />}>
      <div>
        <label>Шаг роста продаж, %</label>
        <Input
          className="app_input"
          value={variant.salesIncreaseStep || ''}
          pattern={false}
          onChange={event => sales.changeDynamicStep(variant, 'salesIncreaseStep', event.target.value)}
        />
      </div>
      <div>
        <label>Шаг снижения ставки, %</label>
        <Input
          className="app_input"
          value={variant.interestRateReductionStep || ''}
          pattern={false}
          onChange={event =>
            sales.changeDynamicStep(variant, 'interestRateReductionStep', event.target.value)
          }
        />
      </div>
    </ChartPanel>
  </div>
);
