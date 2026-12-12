import { RU_MONTHS } from '@shared/lib/months';
import { failure, success, type Result } from '@shared/lib/result';

// Golden №1 (6.4): buildPeriodsForChart — перенос 1:1 из legacy containers/buildPeriodsForChart.js.
// alert() заменён на Result (квирк №5); периоды — строки вида «Январь 24»,
// год конкатенируется как есть (в т.ч. двухзначный, квирк №3).

const MONTHS = RU_MONTHS as readonly string[];

/** Ошибка legacy: «Введите корректные данные.» (alert → Result). */
export const PERIODS_ERROR_MESSAGE = 'Введите корректные данные.';

const countOneYearInPeriodsArr = (
  startMonth: string,
  endMonth: string,
  year: number,
): string[] => {
  const periodsArr: string[] = [];
  for (let i = MONTHS.indexOf(startMonth); i < MONTHS.indexOf(endMonth) + 1; i++) {
    periodsArr.push(MONTHS[i] + ' ' + year);
  }
  return periodsArr;
};

/**
 * buildPeriodsForChart(startMonth, startYear, endMonth, endYear):
 * startYear > endYear || (равные годы && startMonth > endMonth) → Result-ошибка.
 * Много лет: первый год от startMonth до «Декабрь», средние — «Январь..Декабрь»,
 * последний — «Январь»..endMonth.
 */
export const buildPeriodsForChart = (
  startMonth: string,
  startYear: number,
  endMonth: string,
  endYear: number,
): Result<string[]> => {
  if (startYear > endYear || (startYear === endYear && startMonth > endMonth)) {
    return failure(PERIODS_ERROR_MESSAGE);
  }

  let emptyPeriodsArr = countOneYearInPeriodsArr(startMonth, 'Декабрь', startYear);

  if (startYear < endYear) {
    let currentYear = startYear + 1;
    while (currentYear < endYear + 1) {
      if (currentYear === endYear) {
        emptyPeriodsArr = [
          ...emptyPeriodsArr,
          ...countOneYearInPeriodsArr('Январь', endMonth, currentYear),
        ];
      } else {
        emptyPeriodsArr = [
          ...emptyPeriodsArr,
          ...countOneYearInPeriodsArr('Январь', 'Декабрь', currentYear),
        ];
      }
      currentYear++;
    }
  }

  return success(emptyPeriodsArr);
};
