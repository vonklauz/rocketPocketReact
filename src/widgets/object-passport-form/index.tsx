import type { ReactNode } from 'react';

import { ObjectPassportForm, type ObjectPassportController } from '@features/object-passport';
import { Button } from '@shared/ui/button';

interface ObjectPassportSectionProps {
  readonly passport: ObjectPassportController;
  // Селект объектов рендерится страницей (pages/objects) и приходит через children —
  // widget→widget импорты запрещены планом §2.4.
  readonly children: ReactNode;
}

// Первая секция legacy objectsPage (id="firstHalf"): селект объектов + форма паспорта
// + кнопка «Далее» (видна только пока не открыта вторая часть).
export const ObjectPassportSection = ({ passport, children }: ObjectPassportSectionProps) => (
  <section className="objects-page__half" id="firstHalf">
    {children}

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
