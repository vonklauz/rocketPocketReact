import { useFinancingVariant } from '@features/financing-variant';
import { BuildingPeriodsSection } from '@widgets/building-periods-widget';
import { CostOfResourcesTable } from '@widgets/cost-of-resources-table';
import { CostPriceCorrectionTable } from '@widgets/cost-price-correction-table';
import { FinancingSourcesForm } from '@widgets/financing-sources-form';
import { FinancingVariantSelector } from '@widgets/financing-variant-selector';
import { SourcesDoughnut } from '@widgets/sources-doughnut';

import './ui/fin-plan.css';

// Страница «Объём и источники финансирования проекта (план)» — порт legacy finPlanPage/index.jsx.
// 8.1: селектор объекта/варианта + форма источников + doughnut;
// 8.2: период строительства + график затрат; 8.3–8.4 добираются следующими секциями.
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

      {controller.chosenVariant && controller.activeVariant ? (
        <section id="finPlanPageSecondPart" className="fin-plan-page_section">
          <h1>График и источники финансирования проекта</h1>
          <BuildingPeriodsSection variant={controller.activeVariant} />
          {controller.activeVariant.buildingPeriods.length ? (
            <>
              <CostOfResourcesTable variant={controller.activeVariant} />
              <CostPriceCorrectionTable variant={controller.activeVariant} />
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
};

export default FinPlanPage;
