import { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { variantUpdated, type FinancingVariant } from '@entities/financing-variant';
import { buildPeriodsForChart } from '@entities/financing-variant/lib/periods';
import { selectChosenVariantId } from '@entities/workspace';

// Требование 8.2: построение периода строительства (PeriodInput×2 + «Построить график»)
// с Result-обработкой ошибки (alert-текст паритета, квирк №5). Поля месяца/года —
// UI-состояние, не персистятся (решение 6.1: inputs скрыты после построения графика).

export const useBuildingPeriods = () => {
  const dispatch = useDispatch();
  const chosenVariantId = useSelector(selectChosenVariantId);

  const [startOfBuildingMonth, setStartOfBuildingMonth] = useState('');
  const [startOfBuildingYear, setStartOfBuildingYear] = useState('');
  const [endOfBuildingMonth, setEndOfBuildingMonth] = useState('');
  const [endOfBuildingYear, setEndOfBuildingYear] = useState('');

  /** «Построить график» (legacy createChart): periods → dispatch выбранного варианта. */
  const buildChart = useCallback(
    (variant: FinancingVariant) => {
      const asYear = (raw: string): number =>
        Number(raw === '' ? '0' : raw); // legacy +startOfBuildingYear
      const result = buildPeriodsForChart(
        startOfBuildingMonth,
        asYear(startOfBuildingYear),
        endOfBuildingMonth,
        asYear(endOfBuildingYear),
      );
      if (!result.ok) {
        window.alert(result.error);
        return;
      }
      dispatch(
        variantUpdated({
          id: variant.id,
          variant: { ...variant, buildingPeriods: [...result.value] },
        }),
      );
    },
    [
      dispatch,
      endOfBuildingMonth,
      endOfBuildingYear,
      startOfBuildingMonth,
      startOfBuildingYear,
    ],
  );

  return {
    chosenVariantId,
    startOfBuildingMonth,
    startOfBuildingYear,
    endOfBuildingMonth,
    endOfBuildingYear,
    setStartOfBuildingMonth,
    setStartOfBuildingYear,
    setEndOfBuildingMonth,
    setEndOfBuildingYear,
    buildChart,
  };
};

export type BuildingPeriodsController = ReturnType<typeof useBuildingPeriods>;
