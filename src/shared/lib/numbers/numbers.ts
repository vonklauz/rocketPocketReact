// Утилиты для работы с числами строкового ввода — перенос квирков legacy
// (раздел 2.3 плана: числа хранятся как строки, санитизация и форматирование
// должны давать побитово тот же результат).

// Санитизация ввода (legacy getNumberInputValue/getDefaultValue):
// вырезаем всё, кроме цифр и точки. Точка после первой валидна как в legacy
// (дополнительные точки фильтруются на этапе Number() — поведение сохранено).
export const parseNumericInput = (raw: string): string => raw.replace(/[^0-9.]/g, '');

// Форматирование больших чисел для отображения (по всему legacy): пробел-разделитель тысяч.
export const formatThousands = (value: string | number): string =>
  String(value).replace(/(\d)(?=(\d{3})+(\D|$))/g, '$1 ');

// Квирк-фикс №6 (раздел 2.3): в legacy `revenue.changesArr.slice(-1)` возвращал массив,
// который коэрцировался через `[v] → v`. Явная замена семантики «последний элемент или 0».
export const takeLastNumber = (arr: readonly number[]): number => Number(arr.at(-1) ?? 0);

// Число из строкового значения поля; пустая/невалидная строка → '' (для UI-состояния).
export const toNumberOrEmpty = (raw: string): number | '' => {
  if (raw === '') {
    return '';
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : '';
};

// Округления legacy (раздел 2.3 п.4): toFixed(0) для цен/затрат, toFixed(2) для ставок.
export const roundFixed0 = (value: number): string => value.toFixed(0);
export const roundFixed2 = (value: number): string => value.toFixed(2);
