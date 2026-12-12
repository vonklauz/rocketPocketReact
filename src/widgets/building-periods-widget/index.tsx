import { CHART_DATASET_COLORS, CHART_DATASET_LABELS } from '@shared/config/chart-config';
import type { LegacyLineData } from '@shared/ui/chart';
import { LinePanel } from '@shared/ui/chart';
import { ChartPanel } from '@shared/ui/chart-panel';
import { Button } from '@shared/ui/button';
import { AmountInput } from '@shared/ui/amount-input';
import { InputWrapper } from '@shared/ui/input-wrapper';
import { PeriodsForm } from '@shared/ui/period-input';
import { Select, type SelectOption } from '@shared/ui/select';

import { useBuildingPeriods } from '@features/building-periods';
import {
  useSpendingEntries,
  type SpendingSourceKey,
} from '@features/spending-entries';
import type { FinancingVariant, SourceKey } from '@entities/financing-variant/model/types';

interface BuildingPeriodsSectionProps {
  readonly variant: FinancingVariant;
}

// Набор датасетов графика затрат — копия legacy dataForCostsChart (steppedLine →
// stepped маппится в LinePanel; цвета из shared/config/chart-config).
const buildCostsChartData = (variant: FinancingVariant): LegacyLineData => ({
  labels: [...variant.buildingPeriods],
  datasets: [
    {
      label: CHART_DATASET_LABELS.planFinancing,
      fill: false,
      lineTension: 0,
      steppedLine: true,
      backgroundColor: CHART_DATASET_COLORS.planFinancing,
      borderColor: CHART_DATASET_COLORS.planFinancing,
      data: [...variant.buildingPeriods].map(() => variant.estimate.default),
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
  ],
});

const sourcePanel: { key: SourceKey; cssClass: string }[] = [
  { key: 'ownFunds', cssClass: 'ownFundsInput' },
  { key: 'bankCredit', cssClass: 'bankCreditInput' },
  { key: 'escrowCredit', cssClass: 'escrowCreditInput' },
  { key: 'investorA', cssClass: 'investorAInput' },
  { key: 'investorB', cssClass: 'investorBInput' },
];

// Подписи панели графика — дословно из legacy (вариант «под залог» для банковского кредита).
const PANEL_LABELS: Record<SourceKey, string> = {
  ownFunds: 'Собственные средства',
  bankCredit: 'Кредит банка под залог',
  escrowCredit: 'Эскроу-кредит банка',
  investorA: 'Инвестор А',
  investorB: 'Инвестор В',
};

// Секция «График и источники финансирования проекта» — порт render() legacy finPlanPage
// (раздел 8.2): SetPeriods или график затрат + панель остатков + внесение/вычитание средств.
export const BuildingPeriodsSection = ({ variant }: BuildingPeriodsSectionProps) => {
  const periods = useBuildingPeriods();
  const spending = useSpendingEntries();

  if (variant.buildingPeriods.length === 0) {
    return (
      <PeriodsForm
        firstSelectValue={periods.startOfBuildingMonth}
        firstSelectName="startOfBuildingMonth"
        firstInputValue={periods.startOfBuildingYear}
        firstInputName="startOfBuildingYear"
        secondSelectValue={periods.endOfBuildingMonth}
        secondSelectName="endOfBuildingMonth"
        secondInputValue={periods.endOfBuildingYear}
        secondInputName="endOfBuildingYear"
        onChange={event => {
          const { name, value } = event.target;
          switch (name) {
            case 'startOfBuildingMonth':
              periods.setStartOfBuildingMonth(value);
              break;
            case 'startOfBuildingYear':
              periods.setStartOfBuildingYear(value);
              break;
            case 'endOfBuildingMonth':
              periods.setEndOfBuildingMonth(value);
              break;
            case 'endOfBuildingYear':
              periods.setEndOfBuildingYear(value);
              break;
            default:
              break;
          }
        }}
        header={<p>Начало строительства</p>}
        middle={<p style={{ marginTop: '20px' }}>Конец строительства</p>}
        footer={
          <Button
            className="app_button big_button light_blue_button"
            onClick={() => periods.buildChart(variant)}
          >
            Построить график
          </Button>
        }
      />
    );
  }

  const dateOptions: SelectOption[] = [
    { value: '', label: 'Месяц' },
    ...variant.buildingPeriods.map(month => ({ value: month, label: month })),
  ];

  return (
    <div style={{ width: '100%' }}>
      <ChartPanel chart={<LinePanel data={buildCostsChartData(variant)} />}>
        <InputWrapper
          wrappingTagClass=""
          inputClass="app_input"
          inputValue={variant.estimate.default}
          disabled={true}
        >
          <label>Общий объём финансирования</label>
        </InputWrapper>
        {sourcePanel.map(({ key, cssClass }) => (
          <InputWrapper
            key={key}
            wrappingTagClass=""
            inputClass={`app_input ${cssClass}`}
            inputValue={variant.sources[key].current}
            disabled={true}
          >
            <label>{PANEL_LABELS[key]}</label>
            <div style={{ fontSize: '12px', marginTop: '5px' }}>
              На начало строительства: {variant.sources[key].default}
            </div>
          </InputWrapper>
        ))}
        <InputWrapper
          wrappingTagClass=""
          inputClass="app_input deficiteInput"
          inputValue={variant.deficit.current}
          disabled={true}
        >
          <label>Дефицит ресурсов</label>
        </InputWrapper>
      </ChartPanel>

      <div className="chart-ui_wrapper" style={{ marginTop: '20px', fontWeight: '600' }}>
        Объём средств и источник финансирования:
        <AmountInput
          chosenSource={spending.chosenSource}
          selectName="chosenSource"
          onSelectChange={event => spending.setChosenSource(event.target.value)}
          sum={spending.sum}
          inputName="sumOfCost"
          onInputChange={event => spending.setSum(event.target.value)}
        />
        <p style={{ marginTop: '20px' }}>Дата финансового вложения</p>
        <div className="chart-ui_input-wrapper">
          <Select
            className="app_input chart-ui_element chart-ui_select"
            value={spending.date}
            name="dateOfCost"
            onChange={event => spending.setDate(event.target.value)}
            options={dateOptions}
          />
        </div>
        <Button
          className="app_button add_cash_button chart-ui_element light_blue_button"
          onClick={() => {
            // legacy при пустом источнике падал ([...undefined] в addCashToChart) — этот креш
            // не воспроизводим 1:1 в строгих типах; пустой источник = no-op (см. отчёт этапа 8).
            if (spending.chosenSource === '') {
              return;
            }
            spending.applySpending(
              variant,
              spending.chosenSource as SpendingSourceKey,
              variant.buildingPeriods,
              '+',
            );
          }}
        >
          +
        </Button>
        <Button
          className="app_button add_cash_button chart-ui_element delete_button"
          onClick={() => {
            if (spending.chosenSource === '') {
              return;
            }
            spending.applySpending(
              variant,
              spending.chosenSource as SpendingSourceKey,
              variant.buildingPeriods,
              '-',
            );
          }}
        >
          -
        </Button>
      </div>
    </div>
  );
};
