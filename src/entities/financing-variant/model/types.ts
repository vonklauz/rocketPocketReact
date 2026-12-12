import type { EstateTypeInfo, EstateTypeKey } from '@entities/building-object/model/types';

// Модель v2 «вариант финансирования» (раздел 6.1 плана; семантика legacy сохранена).
export const SOURCE_KEYS = ['ownFunds', 'bankCredit', 'escrowCredit', 'investorA', 'investorB'] as const;

export type SourceKey = (typeof SOURCE_KEYS)[number];

// Подписи источников — дословно из legacy (InputWrapper'ы и селект AmountInput).
export const SOURCE_LABELS: Record<SourceKey, string> = {
  ownFunds: 'Собственные средства',
  bankCredit: 'Кредит банка под залог',
  escrowCredit: 'Эскроу-кредит банка',
  investorA: 'Инвестор А',
  investorB: 'Инвестор В',
};

// Ставки в v2 вынесены из источников (legacy escrowCredit.rate и т.д.) в variant.rates.
export const RATE_KEYS = ['escrowCredit', 'bankCredit', 'investorA', 'investorB'] as const;

export type RateKey = (typeof RATE_KEYS)[number];

export interface Source {
  /** Значение по умолчанию (ввод на странице источников). */
  default: number;
  /** Остаток после внесения средств в график затрат. */
  current: number;
}

export interface RevenueData {
  /** Бюджет выручки без(!) затрат на привлечение ресурсов (из паспорта объекта). */
  default: number;
  /** Выручка с учётом затрат на привлечение ресурсов (countTotalSalePrice). */
  withCostOfAttractiveResources: number;
  /** Остаток к выручке. */
  current: number;
  /** Средний объём продаж/мес (авто-режим). */
  autoSalesStep: number;
  /** КУМУЛЯТИВ выручки на конец месяца (legacy revenue.changesArr, квирк №2). */
  cumulative: number[];
}

export interface EscrowData {
  /** Доступный эскроу-ресурс, % от выручки (legacy «100»). */
  percentOfSales: number;
  /** КУМУЛЯТИВ на конец месяца (legacy availableEscrowResource.changesArr). */
  cumulative: number[];
}

export interface FinancingVariant {
  // id legacy сохраняется как есть («variantOfFinancing» + Math.random()); новые — UUID.
  id: string;
  objectId: string;
  name: string;
  /** Период строительства: «Январь 24» (двухзначный год — квирк №3). */
  buildingPeriods: string[];
  periodsOfSalesArr: string[];

  sources: Record<SourceKey, Source>;
  /** legacy deficiteOfFinancing. */
  deficit: { default: number; current: number };
  /** Снапшот сметной стоимости объекта (estimate.default). */
  estimate: { default: number; current: number };
  /** Объём м² к реализации — снапшот объекта (legacy buildingArea). */
  buildingArea: number;
  /** Снапшот типов недвижимости: наценки редактируются по варианту (таблица коррекции). */
  estateTypes: Record<EstateTypeKey, EstateTypeInfo>;

  revenue: RevenueData;
  /** legacy availableEscrowResource. */
  availableEscrow: EscrowData;
  /** КУМУЛЯТИВ затрат по источникам (legacy <source>.changesArr). */
  cumulativeSpendings: Record<SourceKey, number[]>;
  /** «Текущий объём затрат» по месяцам (суммарный, countCurrentSpending). */
  costsArr: number[];

  costOfAttractiveResources: number;
  finalCostOfAttractiveResources: number;
  rates: Record<RateKey, number>;
  interestRateReductionStep: number;
  salesIncreaseStep: number;

  // Из legacy НЕ переносим (UI-флаги/состояние форм, решение 6.1):
  // chosenSource, sumOfCost, dateOfCost, sumOfSales, dateOfSales,
  // startOfBuilding*/endOfBuilding*/startOfSales*/endOfSales* (скрыты после построения графика),
  // doughnutChart/expensesChart/… (видимость блоков), estimate.changesArr/deficiteOfFinancing.changesArr (мёртвые),
  // secondCostCorrectionChart.
}
