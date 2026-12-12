import type { ReactNode } from 'react';

import {
  ESTATE_TYPE_KEYS,
  ESTATE_TYPE_LABELS,
  type EstateTypeKey,
} from '@entities/building-object/model/types';
import { InputWrapper } from '@shared/ui/input-wrapper';

interface EstateTypeFieldsProps {
  /** Значения полей для рендера (площади / наценки / цены реализации). */
  readonly values: Record<EstateTypeKey, string>;
  /**
   * Критерий включения типа: 'always' — все 5 (шаг 1, legacy ObjectPageUl),
   * 'withArea' — только типы с заполненной площадью (шаг 2, legacy ObjectPageDynamicUl).
   */
  readonly include: 'always' | 'withArea';
  readonly areaValues?: Record<EstateTypeKey, string>;
  readonly disabled: boolean;
  readonly title: ReactNode;
  readonly isAreaError?: boolean;
  readonly onChange?: (key: EstateTypeKey, value: string) => void;
  /** Слот legacy ObjectPageDynamicUl children (кнопка «Рассчитать» внутри списка). */
  readonly footer?: ReactNode;
}

// Порт legacy ObjectPageUl.jsx + ObjectPageDynamicUl.jsx (5.2 плана).
// Размещение в features/object-passport (а не widgets/object-passport-form/ui, как в карте)
// — осознанное отклонение: список используют оба виджета шага 1 и 2, а cross-widget-импорт
// между виджетами запрещён направлением FSD; общий UI-слой шагов — это feature.
export const EstateTypeFields = ({
  values,
  include,
  areaValues,
  disabled,
  title,
  isAreaError = false,
  onChange,
  footer = null,
}: EstateTypeFieldsProps) => {
  const keys =
    include === 'always'
      ? ESTATE_TYPE_KEYS
      : ESTATE_TYPE_KEYS.filter(
          key => Boolean(areaValues?.[key]) && Number(areaValues?.[key]) !== 0,
        );

  return (
    <ul className="objects-page__form__estate-types-list">
      <p>{title}</p>
      {isAreaError && (
        <small className="required_to_fill">Указана некорректная площадь</small>
      )}
      {keys.map(key => (
        <li key={key}>
          <InputWrapper
            wrappingTagClass="objects-page__form__input-wrapper"
            inputClass="app_input objects-page__form__input"
            inputValue={values[key] ?? ''}
            onChange={event => onChange?.(key, event.target.value)}
            disabled={disabled}
          >
            <label>{ESTATE_TYPE_LABELS[key]}:</label>
          </InputWrapper>
        </li>
      ))}
      {footer ? <li className="objects-page__form__input-wrapper">{footer}</li> : null}
    </ul>
  );
};
