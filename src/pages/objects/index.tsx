import { useSelector } from 'react-redux';

import { selectBuildingObjectById } from '@entities/building-object';
import { selectChosenObjectId } from '@entities/workspace';

import { useObjectPassport } from '@features/object-passport';
import { ObjectMarkupSection } from '@widgets/object-markup-form';
import { ObjectPassportSection } from '@widgets/object-passport-form';
import { ObjectSelector } from '@widgets/object-selector';

import './ui/objects-page.css';

// Порт legacy objectsPage/index.jsx: две секции паспорта, общая state-машина в feature.
// Композиция виджетов (7.3 плана): объект-селект + форма паспорта собираются страницей.
export const ObjectsPage = () => {
  const passport = useObjectPassport();
  const chosenObjectId = useSelector(selectChosenObjectId);
  const chosenName = useSelector(state => selectBuildingObjectById(state, chosenObjectId ?? '')?.name ?? '');

  return (
    <div className="objects-page">
      <h1 className="page_header">
        Информация о строительном объекте {chosenName || passport.form.state.values.name}
      </h1>

      <ObjectPassportSection passport={passport}>
        <ObjectSelector passport={passport} />
      </ObjectPassportSection>
      {passport.isShownSecondPart ? <ObjectMarkupSection passport={passport} /> : null}
    </div>
  );
};

export default ObjectsPage;
