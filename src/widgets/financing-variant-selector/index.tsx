import { useSelector } from 'react-redux';

import { selectBuildingObjectNames } from '@entities/building-object';
import { selectVariantsByObjectId } from '@entities/financing-variant';
import { selectChosenObjectId, selectChosenVariantId } from '@entities/workspace';
import { Button } from '@shared/ui/button';
import { Select, type SelectOption } from '@shared/ui/select';

import type { FinancingVariantController } from '@features/financing-variant';

interface FinancingVariantSelectorProps {
  readonly controller: FinancingVariantController;
}

// Порт legacy finPlanPage/FinPlanPageSelectWrapper.jsx: селект объекта, селект варианта,
// «+ Вариант финансирования», «Удалить вариант финансирования».
export const FinancingVariantSelector = ({ controller }: FinancingVariantSelectorProps) => {
  const objectNames = useSelector(selectBuildingObjectNames);
  const chosenObjectId = useSelector(selectChosenObjectId);
  const chosenVariantId = useSelector(selectChosenVariantId);
  const variants = useSelector(state =>
    chosenObjectId ? selectVariantsByObjectId(state, chosenObjectId) : [],
  );

  const objectOptions: SelectOption[] = [
    {
      value: '',
      label: objectNames.length > 0 ? 'Выберите строительный объект' : 'Нет сохранённых объектов',
    },
    ...objectNames.map(name => ({ value: name.id, label: name.name })),
  ];

  const variantOptions: SelectOption[] = [
    {
      value: '',
      label:
        variants.length > 0
          ? 'Выберите вариант финансирования'
          : 'Нет сохранённых вариантов финансирования',
    },
    ...variants.map(variant => ({ value: variant.id, label: variant.name })),
  ];

  return (
    <div className="fin-plan__create-variant-menu">
      <Select
        name="chosenObject"
        className="app_input app_select"
        value={chosenObjectId ?? ''}
        onChange={event => controller.chooseObject(event.target.value === '' ? null : event.target.value)}
        options={objectOptions}
      />
      {chosenObjectId !== null ? (
        <Select
          name="chosenVariant"
          className="app_input app_select"
          value={chosenVariantId ?? ''}
          onChange={event => controller.chooseVariant(event.target.value === '' ? null : event.target.value)}
          options={variantOptions}
        />
      ) : null}
      {chosenObjectId !== null ? (
        <Button className="app_button simple_button" onClick={controller.startCreation}>
          + Вариант финансирования
        </Button>
      ) : null}
      {chosenVariantId !== null ? (
        <Button className="app_button delete_button" onClick={controller.deleteVariant}>
          Удалить вариант финансирования
        </Button>
      ) : null}
    </div>
  );
};
