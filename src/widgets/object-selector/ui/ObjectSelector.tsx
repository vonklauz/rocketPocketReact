import { useSelector } from 'react-redux';

import { selectBuildingObjectNames } from '@entities/building-object';
import { selectChosenObjectId } from '@entities/workspace';
import { Button } from '@shared/ui/button';
import { Select, type SelectOption } from '@shared/ui/select';

import type { ObjectPassportController } from '@features/object-passport';

interface ObjectSelectorProps {
  readonly passport: ObjectPassportController;
}

// Порт legacy objectsPage/ObjectsPageSelectWrapper.jsx: селект объектов + «Удалить вариант»
// (только при выбранном объекте) + «+ Новый объект». Контроллер приходит со страницы —
// состояние машины паспорта живёт в ровно одном экземпляре хука.
export const ObjectSelector = ({ passport }: ObjectSelectorProps) => {
  const names = useSelector(selectBuildingObjectNames);
  const selectedObjectId = useSelector(selectChosenObjectId);

  const options: SelectOption[] = [
    {
      value: '',
      label: names.length > 0 ? 'Выберите объект' : 'Нет сохранённых объектов',
    },
    ...names.map(name => ({ value: name.id, label: name.name })),
  ];

  return (
    <div className="fin-plan__create-variant-menu">
      {selectedObjectId !== null ? (
        <Button className="app_button delete_button" onClick={passport.remove}>
          Удалить вариант
        </Button>
      ) : null}

      <Select
        className="app_input app_select"
        value={selectedObjectId ?? ''}
        onChange={event => {
          const value = event.target.value;
          // Пустое значение — заглушка («Выберите/Нет сохранённых объектов»).
          // id старых объектов ('objectOfBuilding0.123…') и новых (UUID) не различаем:
          // любые непустые значения — это id объекта.
          if (value === '') {
            passport.resetSelection();
          } else {
            passport.choose(value);
          }
        }}
        options={options}
      />

      <Button className="app_button simple_button" onClick={passport.startCreation}>
        + Новый объект
      </Button>
    </div>
  );
};
