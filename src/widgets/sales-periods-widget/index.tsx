import type { FinancingVariant } from '@entities/financing-variant/model/types';
import type { SalesPlanningController } from '@features/sales-planning';
import { CHART_DATASET_COLORS, CHART_DATASET_LABELS } from '@shared/config/chart-config';
import type { LegacyLineData } from '@shared/ui/chart';
import { LinePanel } from '@shared/ui/chart';
import { ChartPanel } from '@shared/ui/chart-panel';
import { Button } from '@shared/ui/button';
import { AmountInput } from '@shared/ui/amount-input';
import { InputWrapper } from '@shared/ui/input-wrapper';
import { PeriodsForm } from '@shared/ui/period-input';
import { Select, type SelectOption } from '@shared/ui/select';

import { useEffect } from 'react';

interface SalesPeriodsSectionProps {
  readonly variant: FinancingVariant;
  readonly sales: SalesPlanningController;
}

// График продаж (2 датасета) — копия legacy dataForSalesChart.
const buildSalesChartData = (variant: FinancingVariant): LegacyLineData => ({
  labels: [...variant.periodsOfSalesArr],
  datasets: [
    {
      label: CHART_DATASET_LABELS.revenue,
      fill: false,
      lineTension: 0,
      steppedLine: false,
      backgroundColor: CHART_DATASET_COLORS.revenueFill,
      borderColor: CHART_DATASET_COLORS.revenueBorder,
      data: [...variant.revenue.cumulative],
    },
    {
      label: CHART_DATASET_LABELS.escrowAvailable,
      fill: false,
      lineTension: 0,
      steppedLine: false,
      backgroundColor: CHART_DATASET_COLORS.escrowAvailableFill,
      borderColor: CHART_DATASET_COLORS.escrowAvailableBorder,
      data: [...variant.availableEscrow.cumulative],
    },
  ],
});

// Секция «Продажи / формирование эскроу-ресурса» — порт 8.4 (ручной/авто режимы, % эскроу).
export const SalesPeriodsSection = ({ variant, sales }: SalesPeriodsSectionProps) => {
  useEffect(() => {
    sales.syncAutoSalesStep(variant);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- сброс поля авто-шага при смене варианта
  }, [variant.id]); // sales.syncAutoSalesStep стабилен

  if (variant.periodsOfSalesArr.length === 0) {
    return (
      <PeriodsForm
        firstSelectValue={sales.startOfSalesMonth}
        firstSelectName="startOfSalesMonth"
        firstInputValue={sales.startOfSalesYear}
        firstInputName="startOfSalesYear"
        secondSelectValue={sales.endOfSalesMonth}
        secondSelectName="endOfSalesMonth"
        secondInputValue={sales.endOfSalesYear}
        secondInputName="endOfSalesYear"
        onChange={event => {
          const { name, value } = event.target;
          switch (name) {
            case 'startOfSalesMonth':
              sales.setStartOfSalesMonth(value);
              break;
            case 'startOfSalesYear':
              sales.setStartOfSalesYear(value);
              break;
            case 'endOfSalesMonth':
              sales.setEndOfSalesMonth(value);
              break;
            case 'endOfSalesYear':
              sales.setEndOfSalesYear(value);
              break;
            default:
              break;
          }
        }}
        header={<p>Начало продаж</p>}
        middle={<p style={{ marginTop: '20px' }}>Конец продаж</p>}
        footer={
          <Button
            className="app_button big_button light_blue_button"
            onClick={() => sales.buildSalesChart(variant)}
          >
            Построить график
          </Button>
        }
      />
    );
  }

  const dateOptions: SelectOption[] = [
    { value: '', label: 'Месяц' },
    ...variant.periodsOfSalesArr.map(month => ({ value: month, label: month })),
  ];

  return (
    <div style={{ width: '100%' }}>
      <ChartPanel chart={<LinePanel data={buildSalesChartData(variant)} />}>
        <InputWrapper
          wrappingTagClass=""
          inputClass="app_input revenue_input"
          inputValue={variant.revenue.withCostOfAttractiveResources}
          disabled={true}
        >
          <label>Бюджет выручки</label>
        </InputWrapper>
        <InputWrapper
          wrappingTagClass=""
          inputClass="app_input revenue_input"
          inputValue={variant.revenue.current}
          disabled={true}
        >
          <label>Остаток к выручке</label>
        </InputWrapper>
        <InputWrapper
          wrappingTagClass=""
          inputClass="app_input available-escrow_input"
          inputValue={variant.availableEscrow.percentOfSales}
          onChange={event => sales.changeEscrowPercent(variant, event.target.value)}
        >
          <label>Доступный эскроу-ресурс в % от выручки</label>
        </InputWrapper>
        <h3>Усредненный режим продаж</h3>
        <InputWrapper
          wrappingTagClass=""
          inputClass="app_input"
          inputValue={sales.autoSalesStepInput}
          onChange={event => sales.setAutoSalesStepInput(event.target.value)}
        >
          <label>Средний объём продаж / мес.</label>
        </InputWrapper>
        <Button
          className="app_button"
          style={{ padding: '5px 10px' }}
          onClick={() => sales.runAutoSales(variant)}
        >
          Рассчитать
        </Button>
      </ChartPanel>

      <div className="chart-ui_wrapper" style={{ marginTop: '20px' }}>
        <h3>Ручной режим продаж</h3>
        <AmountInput
          chosenSource=""
          selectName="chosenSource"
          onSelectChange={() => {}}
          sum={sales.sumOfSales}
          inputName="sumOfSales"
          onInputChange={event => sales.setSumOfSales(event.target.value)}
          isSelectNeeded={false}
        />
        <p style={{ marginTop: '20px' }}>Дата продаж</p>
        <div className="chart-ui_input-wrapper">
          <Select
            className="app_input chart-ui_element chart-ui_select"
            value={sales.dateOfSales}
            name="dateOfSales"
            onChange={event => sales.setDateOfSales(event.target.value)}
            options={dateOptions}
          />
        </div>
        <Button
          className="app_button add_cash_button chart-ui_element light_blue_button"
          style={{ marginTop: '20px' }}
          onClick={() => sales.applyRevenueSpending(variant, '+')}
        >
          +
        </Button>
        <Button
          className="app_button add_cash_button chart-ui_element delete_button"
          style={{ marginLeft: '20px' }}
          onClick={() => sales.applyRevenueSpending(variant, '-')}
        >
          -
        </Button>
      </div>
    </div>
  );
};
