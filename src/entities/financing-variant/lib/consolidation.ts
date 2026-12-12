// Golden №9 (6.4): connectCostsAndRevenue — перенос 1:1 из legacy
// ConsolidateChartComponent.jsx (строки 104–154), функция извлечена из вида в lib
// (квирк №7: countDynamicEscrowRate теперь импортирует чистую функцию).
// Внимание: поведение при пустых/не пересекающихся осях — квирки NaN/undefined
// исходного кода (свойство '-1', длина > оси), зафиксированы тестами.

export type CompatNumberArray = Array<number | undefined>;
export type ConsolidationChartPair = [CompatNumberArray, CompatNumberArray];

export const connectCostsAndRevenue = (
  variant: {
    buildingPeriods: readonly string[];
    periodsOfSalesArr: readonly string[];
    /** Читается только revenue.cumulative (структурная типизация: полный RevenueData совместим). */
    revenue: { readonly cumulative: readonly number[] };
    availableEscrow: { readonly cumulative: readonly number[] };
  },
): ConsolidationChartPair => {
  const { buildingPeriods, periodsOfSalesArr, revenue, availableEscrow } = variant;

  const revenueArr: CompatNumberArray = [];
  const availableEscrowArr: CompatNumberArray = [];

  let startIndex = periodsOfSalesArr.indexOf(buildingPeriods[0] ?? '');

  if (startIndex > -1) {
    buildingPeriods.forEach((_item, i) => {
      revenueArr[i] =
        revenue.cumulative[startIndex] === undefined
          ? revenue.cumulative[revenue.cumulative.length - 1]
          : revenue.cumulative[startIndex];

      availableEscrowArr[i] =
        availableEscrow.cumulative[startIndex] === undefined
          ? availableEscrow.cumulative[availableEscrow.cumulative.length - 1]
          : availableEscrow.cumulative[startIndex];

      startIndex++;
    });
  } else {
    startIndex = buildingPeriods.indexOf(periodsOfSalesArr[0] ?? '');
    buildingPeriods.forEach((_item, i) => {
      if (i < buildingPeriods.indexOf(periodsOfSalesArr[0] ?? '')) {
        revenueArr[i] = 0;
      }
      revenueArr[startIndex] =
        revenue.cumulative[i] === undefined
          ? revenue.cumulative[revenue.cumulative.length - 1]
          : revenue.cumulative[i];

      availableEscrowArr[startIndex] =
        availableEscrow.cumulative[i] === undefined
          ? availableEscrow.cumulative[availableEscrow.cumulative.length - 1]
          : availableEscrow.cumulative[i];

      startIndex++;
    });
  }

  return [revenueArr, availableEscrowArr];
};
