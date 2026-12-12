import { parseNumericInput } from '@shared/lib/numbers';

// Golden №11 (6.4): дефицит источников — формула legacy getDefaultValue
// (finPlanPage/index.jsx): newDeficite = deficit.default + source.default − newData
// (числа через коэрцицию '+', newData — санитизированная строка из поля ввода).
// Записывается и в default, и в current.
// Квирк: Number('.') → NaN — NaN-течение сохранено (паритет 1:1, задокументировано).

export const parseInputValue = (raw: string): string => parseNumericInput(raw);

export const countDeficitOfFinancing = (
  deficitDefault: number,
  sourceDefault: number,
  newData: string,
): number => deficitDefault + sourceDefault - Number(newData);

export interface DeficitUpdate {
  deficit: { default: number; current: number };
  sourceDefault: number;
}

export const getDeficitUpdate = (
  deficitDefault: number,
  sourceDefault: number,
  rawSourceValue: string,
): DeficitUpdate => {
  // Санитизация ввода как в legacy getDefaultValue: value.replace(/[^0-9.]/g, '').
  const newData = parseNumericInput(rawSourceValue);
  const newDeficite = deficitDefault + sourceDefault - Number(newData);
  return {
    deficit: { default: newDeficite, current: newDeficite },
    sourceDefault: Number(newData),
  };
};
