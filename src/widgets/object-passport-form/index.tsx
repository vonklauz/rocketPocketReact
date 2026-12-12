import { ObjectPassportForm, type ObjectPassportController } from '@features/object-passport';
import { Button } from '@shared/ui/button';

import { ObjectSelector } from '@widgets/object-selector';

interface ObjectPassportSectionProps {
  readonly passport: ObjectPassportController;
}

// Первая секция legacy objectsPage (id="firstHalf"): селект объектов + форма паспорта
// + кнопка «Далее» (видна только пока не открыта вторая часть).
export const ObjectPassportSection = ({ passport }: ObjectPassportSectionProps) => (
  <section className="objects-page__half" id="firstHalf">
    <ObjectSelector passport={passport} />

    <ObjectPassportForm passport={passport} />

    {!passport.isShownSecondPart ? (
      <Button
        className="app_button big_button light_blue_button"
        id="objectPassportNextStepButton"
        onClick={passport.nextStep}
      >
        Далее
      </Button>
    ) : null}
  </section>
);
