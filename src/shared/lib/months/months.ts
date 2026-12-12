// Русские месяцы и «периоды» вида «Месяц Год» — перенос из legacy
// (buildPeriodsForChart.js и селекты SetDateComponent). Месяцы всегда в им. падеже.
export const RU_MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const;

export type RuMonth = (typeof RU_MONTHS)[number];

// Индекс месяца (0–11); -1 для неизвестного месяца — как в legacy (months.indexOf).
export const monthIndex = (month: string): number =>
  (RU_MONTHS as readonly string[]).indexOf(month);

// Название месяца по индексу; для некорректного индекса → null.
export const monthAt = (index: number): RuMonth | null => {
  if (index < 0 || index >= RU_MONTHS.length) {
    return null;
  }
  return RU_MONTHS[index] ?? null;
};

// Строка периода: «Месяц Год», год конкатенируется КАК ЕСТЬ (в т.ч. двухзначный «24» — квирк №3).
export const formatPeriod = (month: string, year: number | string): string =>
  `${month} ${year}`;

// Парс «Месяц Год» → { month, year }; год остаётся строкой (в данных legacy он двухзначный).
export const parsePeriod = (period: string): { month: string; year: string | null } => {
  const separatorIndex = period.lastIndexOf(' ');
  if (separatorIndex < 0) {
    return { month: period, year: null };
  }
  return {
    month: period.slice(0, separatorIndex),
    year: period.slice(separatorIndex + 1),
  };
};
