import { useFinancingVariant } from '@features/financing-variant';
import { useSalesPlanning } from '@features/sales-planning';
import { BuildingPeriodsSection } from '@widgets/building-periods-widget';
import { ConsolidatedSection } from '@widgets/consolidated-chart';
import { CostOfResourcesTable } from '@widgets/cost-of-resources-table';
import { CostPriceCorrectionTable } from '@widgets/cost-price-correction-table';
import { DeficitTable } from '@widgets/deficit-table';
import { FinancingSourcesForm } from '@widgets/financing-sources-form';
import { FinancingVariantSelector } from '@widgets/financing-variant-selector';
import { SalesPeriodsSection } from '@widgets/sales-periods-widget';
import { SourcesDoughnut } from '@widgets/sources-doughnut';

import './ui/fin-plan.css';

// Страница «Объём и источники финансирования проекта (план)» — порт legacy finPlanPage/index.jsx:
// 8.1 селектор/источники/doughnut; 8.2 период строительства и график затрат;
// 8.3 ставки и коррекция цен; 8.4 продажи/эскроу/консолидация/дефицит.
// Условия видимости секций — паритет legacy render().
export const FinPlanPage = () => {
  const controller = useFinancingVariant();
  const sales = useSalesPlanning();
  const activeVariant = controller.activeVariant;

  return (
    <div className="financial-plan-page">
      <h1 className="page_header">
        Объём и источники финансирования проекта (план)
      </h1>

      <FinancingVariantSelector controller={controller} />

      <FinancingSourcesForm controller={controller} variant={activeVariant} />

      {/* Паритет legacy: doughnut по chosenVariant и ЧИТАЕТ activeVariant (черновик/выбранный) */}
      {controller.chosenVariantId && activeVariant ? (
        <SourcesDoughnut variant={activeVariant} />
      ) : null}

      {controller.chosenVariant && activeVariant ? (
        <section id="finPlanPageSecondPart" className="fin-plan-page_section">
          <h1>График и источники финансирования проекта</h1>
          <BuildingPeriodsSection variant={activeVariant} />
          {activeVariant.buildingPeriods.length ? (
            <>
              <CostOfResourcesTable variant={activeVariant} />
              <CostPriceCorrectionTable variant={activeVariant} />
            </>
          ) : null}
        </section>
      ) : null}

      {activeVariant && activeVariant.buildingPeriods.length ? (
        <section className="fin-plan-page_section">
          <h1>Продажи / формирование эскроу-ресурса</h1>
          <SalesPeriodsSection variant={activeVariant} sales={sales} />
        </section>
      ) : null}

      {activeVariant && activeVariant.periodsOfSalesArr.length ? (
        <section className="fin-plan-page_section">
          <h1>Доходы / расходы в заданном режиме продаж</h1>
          <ConsolidatedSection variant={activeVariant} sales={sales} />
          <DeficitTable variant={activeVariant} />
          {activeVariant.interestRateReductionStep && activeVariant.salesIncreaseStep ? (
            <>
              <CostOfResourcesTable variant={activeVariant} isDynamicEscrowRate={true} />
              <CostPriceCorrectionTable variant={activeVariant} isFinalCostCorrection={true} />
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
};

export default FinPlanPage;

