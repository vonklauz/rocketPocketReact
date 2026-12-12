import {
  EstateTypeFields,
  type ObjectPassportController,
} from '@features/object-passport';
import { Button } from '@shared/ui/button';
import { InputWrapper } from '@shared/ui/input-wrapper';

interface ObjectMarkupSectionProps {
  readonly passport: ObjectPassportController;
}

// Вторая секция legacy objectsPage (id="secondHalf"): себестоимость м², наценки
// по типам + «Рассчитать», цены реализации (disabled) и бюджет выручки (disabled),
// кнопка «Сохранить новый объект» (до сохранения и после расчёта выручки).
export const ObjectMarkupSection = ({ passport }: ObjectMarkupSectionProps) => (
  <section className="objects-page__half" id="secondHalf">
    <InputWrapper
      wrappingTagClass="objects-page__form__input-wrapper centered-content"
      inputClass="app_input objects-page__form__input"
      inputId="m2OwnCostInput"
      inputValue={passport.m2CostPrice}
      disabled={true}
    >
      <label htmlFor="m2OwnCostInput">
        Себестоимость 1 м2 (площадь общая) без(!) затрат на привлечение
        финансовых ресурсов
      </label>
    </InputWrapper>

    {/* form.Subscribe: useForm не подписывает компонент — без подписки ввод наценок
        (setFieldValue) откатывался React'ом (см. багфикс objects-form-blocked-inputs-fix). */}
    <passport.form.Subscribe selector={state => state.values.areas}>
      {areas => (
        <form action="" className="objects-page__form">
          <div className="objects-page__form__half flex-end_half">
            <passport.form.Subscribe selector={state => state.values.markups}>
              {markups => (
                <EstateTypeFields
                  include="withArea"
                  areaValues={areas}
                  values={markups}
                  disabled={passport.isChosenObject}
                  title={'Рентабельность, %'}
                  onChange={(key, value) =>
                    passport.form.setFieldValue(
                      `markups.${key}`,
                      passport.sanitizeNumberField(value),
                    )
                  }
                  footer={
                    !passport.isChosenObject ? (
                      <Button
                        className="app_button small_button simple_button"
                        id="countPriceButton"
                        onClick={passport.calculate}
                      >
                        Рассчитать
                      </Button>
                    ) : null
                  }
                />
              )}
            </passport.form.Subscribe>
          </div>

          <div className="objects-page__form__half">
            <EstateTypeFields
              include="withArea"
              areaValues={areas}
              values={passport.prices}
              disabled={true}
              title={'Цена реализации 1 м2'}
            />
          </div>
        </form>
      )}
    </passport.form.Subscribe>

    <InputWrapper
      wrappingTagClass="objects-page__form__input-wrapper centered-content"
      inputClass="app_input objects-page__form__input"
      inputId="totalRevenue"
      inputValue={passport.revenueBudget}
      disabled={true}
    >
      <label htmlFor="totalRevenue">
        Бюджет выручки без(!) затрат на привлечение финансовых ресурсов
      </label>
    </InputWrapper>

    {!passport.isChosenObject && passport.revenueBudget !== '' ? (
      <Button
        className="app_button big_button light_blue_button"
        id="volumesOfCashSaveButton"
        onClick={passport.save}
      >
        Сохранить новый объект
      </Button>
    ) : null}
  </section>
);
