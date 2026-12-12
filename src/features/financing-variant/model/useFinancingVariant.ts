import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useDispatch, useSelector } from 'react-redux';

import type { BuildingObject, EstateTypeKey } from '@entities/building-object/model/types';
import { selectBuildingObjectById } from '@entities/building-object';
import { countM2CostPrice, countRevenueOfObject } from '@entities/building-object/lib/object-calcs';
import {
  SOURCE_KEYS,
  selectVariantById,
  variantAdded,
  variantDeleted,
  type FinancingVariant,
  type SourceKey,
} from '@entities/financing-variant';
import { getDeficitUpdate } from '@entities/financing-variant/lib/deficit';
import { chosenObjectIdChanged, chosenVariantIdChanged, selectChosenObjectId, selectChosenVariantId } from '@entities/workspace';
import { createId } from '@shared/lib/id';
import { parseNumericInput } from '@shared/lib/numbers';

import {
  emptySources,
  emptyFormValues,
  financingVariantFormSchema,
  type FinancingVariantFormValues,
} from './schema';

// Хук-состояния машины страницы финансовых планов — порт finPlanPage/index.jsx:
// создание/выбор/сохранение/удаление варианта, форма источников с дефицитом (№11),
// общий объём финансирования и проценты от сметы. TanStack Form + zod (Standard Schema) — 8.1.

export const countPercentsOfEstimate = (value: number, estimateDefault: number): string =>
  (value / (estimateDefault / 100)).toFixed(2);

const zeroSpendings = () =>
  Object.fromEntries(SOURCE_KEYS.map(key => [key, [] as number[]])) as Record<SourceKey, number[]>;

const zeroRates = (): FinancingVariant['rates'] => ({
  escrowCredit: 0,
  bankCredit: 0,
  investorA: 0,
  investorB: 0,
});

const numberFrom = (raw: string | undefined): number => {
  const parsed = Number(raw ?? '');
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Черновик варианта на моменте «+ Вариант финансирования» (legacy setDefaultState). */
const draftFromObject = (
  object: BuildingObject | null,
  name: string,
  sourcesDefaults: Record<SourceKey, string>,
  deficitDefault: number,
): FinancingVariant | null => {
  if (object === null) {
    return null;
  }
  const m2 = Number(countM2CostPrice(object.estimate, object.totalArea));
  const revenue = countRevenueOfObject(m2, object.estateTypes).revenue;
  return {
    id: '', // у черновика нет id
    objectId: object.id,
    name,
    buildingPeriods: [],
    periodsOfSalesArr: [],
    sources: Object.fromEntries(
      SOURCE_KEYS.map(key => [
        key,
        { default: numberFrom(sourcesDefaults[key]), current: numberFrom(sourcesDefaults[key]) },
      ]),
    ) as Record<SourceKey, { default: number; current: number }>,
    deficit: { default: deficitDefault, current: deficitDefault },
    estimate: { default: object.estimate, current: object.estimate },
    buildingArea: object.totalArea,
    estateTypes: Object.fromEntries(
      Object.entries(object.estateTypes).map(([key, value]) => [
        key,
        { ...value, price: 0 },
      ]),
    ) as Record<EstateTypeKey, { area: number; markup: number; price: number }>,
    // legacy: revenue.default = budget выручки объекта; notFinalRevenue передавался тем же значением (8.1).
    revenue: {
      default: revenue,
      withCostOfAttractiveResources: revenue,
      current: 0,
      autoSalesStep: 0,
      cumulative: [],
    },
    availableEscrow: { percentOfSales: 100, cumulative: [] },
    cumulativeSpendings: zeroSpendings(),
    costsArr: [],
    costOfAttractiveResources: 0,
    finalCostOfAttractiveResources: 0,
    rates: zeroRates(),
    interestRateReductionStep: 0,
    salesIncreaseStep: 0,
  };
};

const variantToFormValues = (variant: FinancingVariant): FinancingVariantFormValues => ({
  name: variant.name,
  sources: Object.fromEntries(
    SOURCE_KEYS.map(key => [
      key,
      variant.sources[key].default ? String(variant.sources[key].default) : '',
    ]),
  ) as Record<SourceKey, string>,
});

export const useFinancingVariant = () => {
  const dispatch = useDispatch();
  const chosenObjectId = useSelector(selectChosenObjectId);
  const currentChosenVariantId = useSelector(selectChosenVariantId);
  const chosenObject = useSelector(state =>
    chosenObjectId ? selectBuildingObjectById(state, chosenObjectId) : null,
  );
  const chosenVariant = useSelector(
    state => (currentChosenVariantId ? selectVariantById(state, currentChosenVariantId) : null),
  );

  const [isCreating, setIsCreating] = useState(false);
  const [deficit, setDeficit] = useState({ default: 0, current: 0 });

  const form = useForm({
    defaultValues: emptyFormValues(),
    validators: { onChange: financingVariantFormSchema },
  });

  // Синхронизация формы с выбранным вариантом (legacy chooseData → variantData = loaded).
  useEffect(() => {
    if (!isCreating && chosenVariant !== null) {
      // keepDefaultValues: сброс не подменяет options.defaultValues — иначе следующий
      // update(opts) (defaultValues хука — свежий пустой объект каждый рендер) считает
      // форму «нетронутой» (нет form.Field → isTouched=false) и заливает пустые значения
      // (root cause №2 багфикса objects-form-blocked-inputs-fix).
      form.reset(variantToFormValues(chosenVariant), { keepDefaultValues: true });
      setDeficit({ ...chosenVariant.deficit });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- реакция на смену выбранного варианта
  }, [chosenVariant, isCreating]); // form стабилен

  /** Смена объекта в селекте (legacy chooseData chosenObject): выбор варианта сбрасывается workspace'ом. */
  const chooseObject = useCallback(
    (objectId: string | null) => {
      dispatch(chosenObjectIdChanged(objectId));
      setIsCreating(false);
      if (objectId === null) {
        form.reset(emptyFormValues());
        setDeficit({ default: 0, current: 0 });
      }
      // при выборе объекта источники пусты (legacy setDefaultState), дефицит = смета объекта;
      // числа объекта подтянутся в effect после обновления стора:
      setDeficit({ default: 0, current: 0 });
    },
    [dispatch, form],
  );

  /** Смена варианта в селекте (legacy chooseData chosenVariant). */
  const chooseVariant = useCallback(
    (variantId: string | null) => {
      dispatch(chosenVariantIdChanged(variantId));
      setIsCreating(false);
    },
    [dispatch],
  );

  /** «+ Вариант финансирования» (legacy createVariant): пустые источники, дефицит = смета. */
  const startCreation = useCallback(() => {
    form.reset(emptyFormValues());
    setDeficit({ default: chosenObject?.estimate ?? 0, current: chosenObject?.estimate ?? 0 });
    setIsCreating(true);
  }, [chosenObject, form]);

  /** Источник: санитизация [^0-9.] + взаимный пересчёт дефицита (golden №11, getDefaultValue). */
  const getSourceValueHandler = useCallback(
    (sourceKey: SourceKey) => (rawValue: string) => {
      const sanitized = parseNumericInput(rawValue);
      const oldDefault = numberFrom(form.state.values.sources[sourceKey]);
      form.setFieldValue(`sources.${sourceKey}`, sanitized);
      setDeficit(getDeficitUpdate(deficit.default, oldDefault, sanitized).deficit);
    },
    [deficit.default, form],
  );

  /** Имя варианта (legacy getVariantName — редактирование НЕ персистится, паритет). */
  const getNameHandler = useCallback(
    (rawValue: string) => {
      form.setFieldValue('name', rawValue);
    },
    [form],
  );

  /** «Сохранить объект» (legacy saveVariant): UUID + выбранный вариант. */
  const saveVariant = useCallback(() => {
    if (!chosenObject) {
      return;
    }
    const formValues: FinancingVariantFormValues = form.state.values;
    const variant = draftFromObject(chosenObject, formValues.name, formValues.sources, deficit.default);
    if (variant === null) {
      return;
    }
    const id = createId();
    dispatch(variantAdded({ id, variant: { ...variant, id } }));
    dispatch(chosenVariantIdChanged(id));
    setIsCreating(false);
  }, [chosenObject, deficit.default, dispatch, form]);

  /** «Удалить вариант финансирования» (legacy deleteVariant). */
  const deleteVariant = useCallback(() => {
    if (currentChosenVariantId) {
      dispatch(variantDeleted(currentChosenVariantId));
      dispatch(chosenVariantIdChanged(null));
      setIsCreating(false);
    }
  }, [currentChosenVariantId, dispatch]);

  /**
   * Активная модель: при создании — черновик из объекта + форма;
   * иначе — выбранный вариант; без выбранного варианта — пустой черновик (legacy render).
   */
  const activeVariant = useMemo<FinancingVariant | null>(() => {
    if (!chosenObject) {
      return null;
    }
    if (isCreating) {
      const values = form.state.values;
      return draftFromObject(chosenObject, values.name, values.sources, deficit.default);
    }
    if (chosenVariant !== null) {
      return chosenVariant;
    }
    return draftFromObject(chosenObject, '', emptySources(), chosenObject.estimate);
  }, [chosenObject, chosenVariant, deficit.default, form, isCreating]);

  return {
    form,
    chosenObjectId,
    chosenVariantId: currentChosenVariantId,
    chosenObject,
    chosenVariant,
    isCreating,
    deficit,
    activeVariant,
    chooseObject,
    chooseVariant,
    startCreation,
    getSourceValueHandler,
    getNameHandler,
    saveVariant,
    deleteVariant,
    countPercentsOfEstimate,
  };
};

export type FinancingVariantController = ReturnType<typeof useFinancingVariant>;
