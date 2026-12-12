import { useCallback, useEffect, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useDispatch, useSelector } from 'react-redux';

import {
  ESTATE_TYPE_KEYS,
  objectAdded,
  objectDeleted,
  selectBuildingObjectById,
  type BuildingObject,
  type EstateTypeKey,
} from '@entities/building-object';
import {
  checkEstateAreas,
  countM2CostPrice,
  countRevenueOfObject,
  sanitizeNumberField,
  sumEstateAreas,
} from '@entities/building-object/lib/object-calcs';
import { selectVariantsByObjectId, variantDeleted, type FinancingVariant } from '@entities/financing-variant';
import { chosenObjectIdChanged, selectChosenObjectId } from '@entities/workspace';
import { createId } from '@shared/lib/id';

import { objectPassportSchema, type ObjectPassportValues } from './schema';

// Хук-состояние машины паспорта объекта — порт state-логики legacy objectsPage/index.jsx
// (раздел 7.1/7.4 плана). UI-флаги (isCreating/isShownSecondPart/isAreaError) — локальный
// стейт, НЕ персистятся (решение 6.1). TanStack-форма держит строковые значения полей
// и валидирует их zod-схемой (Standard Schema).

const zeroStrings = () =>
  Object.fromEntries(ESTATE_TYPE_KEYS.map(key => [key, ''])) as Record<EstateTypeKey, string>;

const emptyValues = (): ObjectPassportValues => ({
  name: '',
  estimate: '',
  totalArea: '',
  detailedDescription: '',
  areas: zeroStrings(),
  markups: zeroStrings(),
});

const zeroPrices = (): Record<EstateTypeKey, string> => zeroStrings();

// Стабильная ссылка «нет вариантов» для селектора (fallback `[]` в useSelector создавал
// новую ссылку на каждый вызов — react-redux печатал dev-warning «Selector unknown returned
// a different result» и дёргал лишние ререндеры).
const EMPTY_VARIANTS: FinancingVariant[] = [];

const objectToFormValues = (object: BuildingObject): ObjectPassportValues => ({
  name: object.name,
  estimate: String(object.estimate),
  totalArea: String(object.totalArea),
  detailedDescription: object.description,
  areas: Object.fromEntries(
    ESTATE_TYPE_KEYS.map(key => [key, object.estateTypes[key].area ? String(object.estateTypes[key].area) : '']),
  ) as Record<EstateTypeKey, string>,
  markups: Object.fromEntries(
    ESTATE_TYPE_KEYS.map(key => [key, object.estateTypes[key].markup ? String(object.estateTypes[key].markup) : '']),
  ) as Record<EstateTypeKey, string>,
});

export const useObjectPassport = () => {
  const dispatch = useDispatch();
  const chosenObjectId = useSelector(selectChosenObjectId);
  const chosenObject = useSelector(state =>
    selectBuildingObjectById(state, chosenObjectId ?? ''),
  );
  const variantsOfChosen = useSelector(state =>
    chosenObjectId ? selectVariantsByObjectId(state, chosenObjectId) : EMPTY_VARIANTS,
  );

  const [isCreating, setIsCreating] = useState(false);
  const [isShownSecondPart, setIsShownSecondPart] = useState(false);
  const [isAreaError, setIsAreaError] = useState(false);
  const [m2CostPrice, setM2CostPrice] = useState('');
  const [revenueBudget, setRevenueBudget] = useState('');
  const [prices, setPrices] = useState<Record<EstateTypeKey, string>>(zeroPrices);

  const form = useForm({
    defaultValues: emptyValues(),
    validators: { onChange: objectPassportSchema },
  });

  // Паритет chooseObject/saveObject legacy: при выборе объекта (в т.ч. только что
  // сохранённого) поля формы наполняются значениями объекта, isCreating = false,
  // производные (себестоимость м², бюджет выручки, цены) пересчитываются по формулам v2.
  useEffect(() => {
    if (chosenObject !== null) {
      // keepDefaultValues: сброс не подменяет options.defaultValues — иначе следующий
      // update(opts) (defaultValues хука — свежий пустой объект каждый рендер) считает
      // форму «нетронутой» (isTouched=false без ввода) и заливает пустые значения
      // (root cause №2 багфикса objects-form-blocked-inputs-fix).
      form.reset(objectToFormValues(chosenObject), { keepDefaultValues: true });
      setIsCreating(false);
      setIsShownSecondPart(false);
      const m2 = countM2CostPrice(chosenObject.estimate, chosenObject.totalArea);
      setM2CostPrice(m2);
      setRevenueBudget(String(countRevenueOfObject(Number(m2), chosenObject.estateTypes).revenue));
      setPrices(
        Object.fromEntries(
          ESTATE_TYPE_KEYS.map(key => [key, String(chosenObject.estateTypes[key].price)]),
        ) as Record<EstateTypeKey, string>,
      );
      setIsAreaError(sumEstateAreas(chosenObject.estateTypes) !== chosenObject.totalArea);
    }
  }, [chosenObject, form]);

  /** «+ Новый объект» (legacy setDefaultState с isCreating: true). */
  const startCreation = useCallback(() => {
    dispatch(chosenObjectIdChanged(null));
    form.reset(emptyValues());
    setIsCreating(true);
    setIsShownSecondPart(false);
    setIsAreaError(false);
    setM2CostPrice('');
    setRevenueBudget('');
    setPrices(zeroPrices());
  }, [dispatch, form]);

  /** Выбор «пустой» опции селекта (legacy setDefaultState без создания). */
  const resetSelection = useCallback(() => {
    dispatch(chosenObjectIdChanged(null));
    form.reset(emptyValues());
    setIsCreating(false);
    setIsShownSecondPart(false);
    setIsAreaError(false);
    setM2CostPrice('');
    setRevenueBudget('');
    setPrices(zeroPrices());
  }, [dispatch, form]);

  /** «Далее» (legacy: checkRequiredFields + countM2CostPrice — всегда вызывается). */
  const nextStep = useCallback(() => {
    const values = form.state.values;
    const estimate = Number(values.estimate ?? '0');
    const totalArea = Number(values.totalArea ?? '0');
    if (values.name && values.estimate && values.totalArea) {
      const areas = ESTATE_TYPE_KEYS.map(key => Number(values.areas[key] || '0'));
      const isCorrectArea = checkEstateAreas(totalArea, areas);
      setIsAreaError(!isCorrectArea);
      setIsShownSecondPart(isCorrectArea);
    }
    setM2CostPrice(countM2CostPrice(estimate, totalArea));
  }, [form]);

  /** «Рассчитать» (legacy countRevenueOfObject: цены по заполненным типам + бюджет выручки). */
  const calculate = useCallback(() => {
    const values = form.state.values;
    const m2 = Number(m2CostPrice ?? '0');
    const estateTypes = ESTATE_TYPE_KEYS.reduce(
      (acc, key) => {
        acc[key] = {
          area: Number(values.areas[key] ?? '0'),
          markup: Number(values.markups[key] ?? '0'),
          price: 0,
        };
        return acc;
      },
      {} as Record<EstateTypeKey, { area: number; markup: number; price: number }>,
    );
    const { revenue, prices: computedPrices } = countRevenueOfObject(m2, estateTypes);
    setPrices(computedPrices);
    setRevenueBudget(String(revenue));
  }, [form, m2CostPrice]);

  /** Выбор объекта из селекта (legacy chooseObject): загрузка значений происходит в effect. */
  const choose = useCallback(
    (objectId: string) => {
      dispatch(chosenObjectIdChanged(objectId));
    },
    [dispatch],
  );

  /** «Сохранить новый объект» (legacy saveObject): новые объекты получают UUID (2.3 п.10). */
  const save = useCallback(() => {
    const values = form.state.values;
    const id = createId();
    const object: BuildingObject = {
      id,
      name: values.name,
      description: values.detailedDescription,
      estimate: Number(values.estimate ?? '0'),
      totalArea: Number(values.totalArea ?? '0'),
      estateTypes: ESTATE_TYPE_KEYS.reduce(
        (acc, key) => {
          acc[key] = {
            area: Number(values.areas[key] ?? '0'),
            markup: Number(values.markups[key] ?? '0'),
            price: Number(prices[key] ?? '0'),
          };
          return acc;
        },
        {} as BuildingObject['estateTypes'],
      ),
    };
    dispatch(objectAdded({ id, object }));
    // Выбранность объекта после сохранения — через workspace-slice (7.4 плана).
    dispatch(chosenObjectIdChanged(id));
  }, [dispatch, form, prices]);

  /** «Удалить вариант» (legacy deleteObject): сначала варианты объекта, затем объект. */
  const remove = useCallback(() => {
    if (chosenObjectId === null) {
      return;
    }
    // v2-изменение: варианты живут отдельным словарём — при удалении объекта убираем их.
    for (const variant of variantsOfChosen) {
      dispatch(variantDeleted(variant.id));
    }
    dispatch(objectDeleted(chosenObjectId));
    resetSelection();
  }, [chosenObjectId, dispatch, resetSelection, variantsOfChosen]);

  return {
    form,
    isCreating,
    isShownSecondPart,
    isAreaError,
    isChosenObject: chosenObjectId !== null,
    chosenObjectId,
    m2CostPrice,
    revenueBudget,
    prices,
    sanitizeNumberField,
    startCreation,
    choose,
    resetSelection,
    nextStep,
    calculate,
    save,
    remove,
  };
};

export type ObjectPassportController = ReturnType<typeof useObjectPassport>;
