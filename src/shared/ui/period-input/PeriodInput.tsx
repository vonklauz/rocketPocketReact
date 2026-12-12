import { Select, type SelectOption } from '@shared/ui/select';
import { RU_MONTHS } from '@shared/lib/months';

interface PeriodInputProps {
  readonly selectValue: string;
  readonly selectName: string;
  readonly onSelectChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  readonly inputValue: string;
  readonly inputName: string;
  readonly onInputChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const MONTH_OPTIONS: SelectOption[] = [
  { value: '', label: 'Месяц' },
  ...RU_MONTHS.map(month => ({ value: month, label: month })),
];

// Паритет legacy finPlanPage/SetDateComponent.jsx: селект месяца + «Год: 20»
// + input maxLength=2 (двухзначный год сохранён как есть — решение №3 плана).
export const PeriodInput = ({
  selectValue,
  selectName,
  onSelectChange,
  inputValue,
  inputName,
  onInputChange,
}: PeriodInputProps) => (
  <div className="chart-ui_input-wrapper">
    <Select
      className="app_input chart-ui_element chart-ui_select"
      value={selectValue}
      name={selectName}
      onChange={onSelectChange}
      options={MONTH_OPTIONS}
    />
    <label htmlFor={inputName}>Год: 20</label>
    <input
      className="app_input chart-ui_element chart-ui_small-input"
      value={inputValue}
      id={inputName}
      name={inputName}
      onChange={onInputChange}
      maxLength={2}
    />
  </div>
);
