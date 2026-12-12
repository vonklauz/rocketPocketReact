import { TextArea } from '@shared/ui/input';
import { InputWrapper } from '@shared/ui/input-wrapper';

import type { ObjectPassportController } from '../model/useObjectPassport';
import { EstateTypeFields } from './EstateTypeFields';

const firstErrorMessage = (errors: ReadonlyArray<unknown>): string | null => {
  const first = errors[0];
  if (first === undefined) {
    return null;
  }
  if (typeof first === 'string') {
    return first;
  }
  if (typeof first === 'object' && first !== null && 'message' in first) {
    const message = first['message'];
    return typeof message === 'string' ? message : null;
  }
  return null;
};

interface ObjectPassportFormProps {
  readonly passport: ObjectPassportController;
}

/**
 * Шаг 1 паспорта (порт render() первой половины legacy objectsPage/index.jsx):
 * название/смета/объём м²/площади по типам + описание. TanStack Form + zod — 7.1 плана.
 */
export const ObjectPassportForm = ({ passport }: ObjectPassportFormProps) => {
  const { form, isCreating } = passport;

  return (
    <form action="" className="objects-page__form">
      <div className="objects-page__form__half">
        <form.Field name="name">
          {field => {
            const error = firstErrorMessage(field.state.meta.errors);
            const showRequired = field.state.meta.isDirty && !field.state.value;
            return (
              <InputWrapper
                wrappingTagClass="objects-page__form__input-wrapper"
                inputClass="app_input objects-page__form__input"
                inputId="objectName"
                inputValue={field.state.value}
                onChange={e => field.handleChange(e.target.value)}
                disabled={!isCreating}
              >
                <label htmlFor="objectName">
                  Название объекта<span className="required_to_fill">*</span> :{' '}
                </label>
                {showRequired || error ? (
                  <small className="required_to_fill">Данное поле обязательно к заполнению</small>
                ) : null}
              </InputWrapper>
            );
          }}
        </form.Field>

        <form.Field name="estimate">
          {field => {
            const showRequired = field.state.meta.isDirty && !field.state.value;
            return (
              <InputWrapper
                wrappingTagClass="objects-page__form__input-wrapper"
                inputClass="app_input objects-page__form__input"
                inputId="objectEstimate"
                inputValue={field.state.value}
                onChange={e => field.handleChange(passport.sanitizeNumberField(e.target.value))}
                disabled={!isCreating}
              >
                <label htmlFor="objectEstimate">
                  Сметная стоимость объекта
                  <span className="required_to_fill">*</span> :{' '}
                </label>
                {showRequired ? (
                  <small className="required_to_fill">Данное поле обязательно к заполнению</small>
                ) : null}
              </InputWrapper>
            );
          }}
        </form.Field>

        <form.Field name="totalArea">
          {field => {
            const showRequired = field.state.meta.isDirty && !field.state.value;
            return (
              <InputWrapper
                wrappingTagClass="objects-page__form__input-wrapper"
                inputClass="app_input objects-page__form__input"
                inputId="objectArea"
                inputValue={field.state.value}
                onChange={e => field.handleChange(passport.sanitizeNumberField(e.target.value))}
                disabled={!isCreating}
              >
                <label htmlFor="objectArea">
                  Объём м2 к реализации
                  <span className="required_to_fill">*</span>
                </label>
                {showRequired ? (
                  <small className="required_to_fill">Данное поле обязательно к заполнению</small>
                ) : null}
              </InputWrapper>
            );
          }}
        </form.Field>

        {/* form.Subscribe — единственный канал ре-рендеров (useForm не подписывает компонент):
            изменение через setFieldValue само по себе ре-рендер не даёт (см. багфикс
            objects-form-blocked-inputs-fix). */}
        <form.Subscribe selector={state => state.values.areas}>
          {areas => (
            <EstateTypeFields
              include="always"
              values={areas}
              isAreaError={passport.isAreaError}
              disabled={!isCreating}
              title={
                <>
                  В том числе (м<sup>2</sup>)<span className="required_to_fill">*</span> :
                </>
              }
              onChange={(key, value) => {
                form.setFieldValue(`areas.${key}`, passport.sanitizeNumberField(value));
              }}
            />
          )}
        </form.Subscribe>
      </div>

      <div className="objects-page__form__half">
        <form.Subscribe selector={state => state.values.detailedDescription}>
          {description => (
            <>
              <TextArea
                id="detailedDescription"
                className="app_input"
                placeholder="Краткое описание объекта"
                maxLength={1000}
                value={description}
                onChange={event => form.setFieldValue('detailedDescription', event.target.value)}
                name="detailedDescription"
                disabled={!isCreating}
              />
              <small id="areaSmall">{description.length}/1000</small>
            </>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
};
