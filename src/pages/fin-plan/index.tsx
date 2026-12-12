import { useFinancingVariant } from '@features/financing-variant';
import { FinancingSourcesForm } from '@widgets/financing-sources-form';
import { FinancingVariantSelector } from '@widgets/financing-variant-selector';
import { SourcesDoughnut } from '@widgets/sources-doughnut';

import './ui/fin-plan.css';

// Страница «Объём и источники финансирования проекта (план)» — порт legacy finPlanPage/index.jsx.
// Этап 8.1: селектор объекта/варианта + форма источников + doughnut.
// Этапы 8.2–8.4 (график затрат, ставки/коррекция, продажи/консолидация) добираются ниже.
export const FinPlanPage = () => {
  const controller = useFinancingVariant();

  return (
    <div className="financial-plan-page">
      <h1 className="page_header">
        Объём и источники финансирования проекта (план)
      </h1>

      <FinancingVariantSelector controller={controller} />

      <FinancingSourcesForm controller={controller} variant={controller.activeVariant} />

      {/* Паритет legacy: doughnut по chosenVariant и ЧИТАЕТ activeVariant (черновик/выбранный) */}
      {controller.chosenVariantId && controller.activeVariant ? (
        <SourcesDoughnut variant={controller.activeVariant} />
      ) : null}
    </div>
  );
};

export default FinPlanPage;
