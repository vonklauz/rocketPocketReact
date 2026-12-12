// Палитра/подписи chart.js-датасетов — дословно из legacy (finPlanPage/index.jsx render,
// ConsolidateChartComponent.jsx). Цвета не менять (вне скоупа — без редизайна).

export const CHART_DATASET_COLORS = {
  planFinancing: 'rgb(255, 99, 132)',
  currentSpending: 'rgba(0, 0, 0, 0.2)',
  currentSpendingBorder: 'rgb(0, 0, 0)',
  ownFundsFill: 'rgba(255, 99, 132, 0.1)',
  ownFundsBorder: 'rgba(255, 99, 132, 0.3)',
  bankCreditFill: 'rgba(54, 162, 235, 0.2)',
  bankCreditBorder: 'rgb(54, 162, 235)',
  escrowCreditFill: 'rgba(255, 206, 86, 0.2)',
  escrowCreditBorder: 'rgb(255, 206, 86)',
  investorAFill: 'rgba(125, 192, 192, 0.2)',
  investorABorder: 'rgb(125, 192, 192)',
  investorBFill: 'rgba(153, 102, 255, 0.2)',
  investorBBorder: 'rgb(153, 102, 255)',
  revenueFill: 'rgba(99, 199, 99, .2)',
  revenueBorder: 'rgb(99, 199, 99)',
  escrowAvailableFill: 'rgba(99, 99, 199, .2)',
  escrowAvailableBorder: 'rgb(99, 99, 199)',
} as const;

export const CHART_DATASET_LABELS = {
  planFinancing: 'Общий объём финансирования (план)',
  currentSpending: 'Текущий объём затрат',
  ownFunds: 'Собственные средства',
  bankCredit: 'Кредит банка под залог',
  escrowCredit: 'Кредит банка / эскроу ресурс',
  investorA: 'Инвестор  А',
  investorB: 'Инвестор  "B"',
  revenue: 'Текущий объём выручки (план)',
  escrowAvailable: 'Доступный эскроу ресурс',
} as const;

// Подписи Doughnut (структура источников) — копия legacy.
export const DOUGHNUT_LABELS = [
  'Собственные средства',
  'Кредит банка под залог',
  'Эскроу-кредит',
  'Инвестор А',
  'Инвестор В',
  'Дефицит ресурсов',
] as const;

export const DOUGHNUT_BACKGROUND_COLORS = [
  'rgba(255, 99, 132, 0.2)',
  'rgba(54, 162, 235, 0.2)',
  'rgba(255, 206, 86, 0.2)',
  'rgba(125, 192, 192, 0.2)',
  'rgba(153, 102, 255, 0.2)',
  'rgba(240, 52, 52, 0.8)',
] as const;

export const DOUGHNUT_BORDER_COLORS = [
  'rgba(255, 99, 132, 1)',
  'rgba(54, 162, 235, 1)',
  'rgba(255, 206, 86, 1)',
  'rgba(125, 192, 192, 1)',
  'rgba(153, 102, 255, 1)',
  'rgba(240, 52, 52, 1)',
] as const;

export const DOUGHNUT_HOVER_COLORS = [
  'rgba(255, 99, 132, 1)',
  'rgba(54, 162, 235, 1)',
  'rgba(255, 206, 86, 1)',
  'rgba(125, 192, 192, 1)',
  'rgba(153, 102, 255, 1)',
  'rgba(240, 52, 52, 1)',
] as const;
