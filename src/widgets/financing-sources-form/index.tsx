import { SOURCE_LABELS, SOURCE_KEYS } from '@entities/financing-variant/model/types';
import type { FinancingVariant } from '@entities/financing-variant/model/types';
import type { FinancingVariantController } from '@features/financing-variant';
import { Button } from '@shared/ui/button';
import { InputWrapper } from '@shared/ui/input-wrapper';

interface FinancingSourcesFormProps {
  readonly controller: FinancingVariantController;
  readonly variant: FinancingVariant | null;
}

// Порт формы источников legacy finPlanPage/index.jsx (раздел fin-plan__create-variant-form):
// общий объём финансирования, имя варианта, 5 источников с процентами и дефицитом,
// кнопка «Сохранить объект» (name + дефицит ≥ 0 + creatingVariant).
export const FinancingSourcesForm = ({ controller, variant }: FinancingSourcesFormProps) => {
  const { form, isCreating, deficit, activeVariant } = controller;
  const estimateDefault = variant?.estimate.default ?? 0;
  const deficitDefault = variant?.deficit.default ?? deficit.default;
  const isOverrun = 0 > deficitDefault;
  void activeVariant;

  return (
    <form action="" className="fin-plan__create-variant-form">
      {controller.chosenObject ? (
        <InputWrapper
          wrappingTagClass="create-variant-form__sum-of-financing-wrapper"
          inputClass={isOverrun ? 'app_input required_to_fill' : 'app_input light_blue_color'}
          inputValue={estimateDefault}
          disabled={true}
        >
          <label className={isOverrun ? 'required_to_fill' : undefined}>
            Общий объём финансирования
          </label>
          {isOverrun ? (
            <p className="required_to_fill" style={{ marginTop: '5px' }}>
              Превышен общий объём финансирования
            </p>
          ) : null}
        </InputWrapper>
      ) : null}

      {/* form.Subscribe: useForm не подписывает компонент — без подписки ввод имени
          (setFieldValue) откатывался React'ом (см. багфикс objects-form-blocked-inputs-fix).
          Кнопка «Сохранить объект» в общей подписке: её условие должно переоцениваться
          именно по вводу имени. */}
      <form.Subscribe selector={state => state.values.name}>
        {name => (
          <>
            <InputWrapper
              wrappingTagClass="create-variant-form__input-wrapper"
              inputClass="app_input"
              inputValue={name}
              onChange={event => controller.getNameHandler(event.target.value)}
              disabled={!isCreating}
            >
              <label>Название варианта финансирования</label>
              <small className="percents-of-totalValue required_to_fill">обязательно к заполнению</small>
            </InputWrapper>
            {name && deficitDefault >= 0 && isCreating ? (
              <Button
                className="app_button big_button light_blue_button"
                onClick={controller.saveVariant}
              >
                Сохранить объект
              </Button>
            ) : null}
          </>
        )}
      </form.Subscribe>

      <form.Subscribe selector={state => state.values.sources}>
        {sources => (
          <>
            {SOURCE_KEYS.map(key => {
              const defaultNumber = Number(sources[key] ?? '');
              const percent = defaultNumber
                ? controller.countPercentsOfEstimate(defaultNumber, estimateDefault)
                : null;
              return (
                <InputWrapper
                  key={key}
                  wrappingTagClass="create-variant-form__input-wrapper"
                  inputClass="app_input"
                  inputValue={sources[key] ?? ''}
                  onChange={event => controller.getSourceValueHandler(key)(event.target.value)}
                  disabled={!isCreating}
                >
                  <label>{SOURCE_LABELS[key]}</label>
                  {/* паритет legacy FinPlanPageInputWrapper: small всегда, percent может быть null */}
                  <small className="percents-of-totalValue">{percent}% от общего объёма</small>
                </InputWrapper>
              );
            })}
          </>
        )}
      </form.Subscribe>

      <InputWrapper
        wrappingTagClass="create-variant-form__input-wrapper required_to_fill"
        inputClass="app_input deficite-of-resources_input"
        inputValue={deficitDefault}
        disabled={true}
      >
        <label>Дефицит ресурсов</label>
        <small className="percents-of-totalValue">
          {deficitDefault
            ? controller.countPercentsOfEstimate(deficitDefault, estimateDefault)
            : null}
          % от общего объёма
        </small>
      </InputWrapper>
    </form>
  );
};
