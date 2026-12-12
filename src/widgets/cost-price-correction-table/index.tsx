import { Fragment } from 'react';

import type { EstateTypeKey } from '@entities/building-object/model/types';
import { ESTATE_TYPE_KEYS } from '@entities/building-object/model/types';
import type { FinancingVariant } from '@entities/financing-variant/model/types';
import { countEstateTypeSalePrice } from '@entities/financing-variant/lib/sales';
import { useResourceRates } from '@features/resource-rates';
import { formatThousands } from '@shared/lib/numbers';
import { AppTable } from '@shared/ui/table';

interface CostPriceCorrectionTableProps {
  readonly variant: FinancingVariant;
  readonly isFinalCostCorrection?: boolean;
}

// Подписи колонок — дословно из legacy CostPriceCorrectionTable.jsx
// (отличаются от подписей паспорта: «Торг. площади», «Склады»).
const COLUMN_LABELS: Record<EstateTypeKey, string> = {
  flats: 'Квартиры',
  offices: 'Офисы',
  tradeArea: 'Торг. площади',
  storages: 'Склады',
  parking: 'Парковка',
};

// Порт legacy finPlanPage/CostPriceCorrectionTable.jsx: «Коррекция себестоимости
// и цены реализации» (наценки → «Рассчитать» не нужен — цепочка updateEstateTypeMarkup),
// две версии таблицы (обычная и isFinalCostCorrection).
export const CostPriceCorrectionTable = ({ variant, isFinalCostCorrection = false }: CostPriceCorrectionTableProps) => {
  const { updateEstateTypeMarkup } = useResourceRates();
  const {
    buildingArea,
    estateTypes,
    estimate,
    costOfAttractiveResources,
    finalCostOfAttractiveResources,
    revenue,
  } = variant;

  const defaultCostPriceM2 = (estimate.default / buildingArea).toFixed(0);
  const correctedCostPriceM2 = isFinalCostCorrection
    ? ((estimate.default + finalCostOfAttractiveResources) / buildingArea).toFixed(0)
    : ((estimate.default + costOfAttractiveResources) / buildingArea).toFixed(0);

  // Цены БЕЗ учёта стоимости привлечённых ресурсов
  const basePrices = ESTATE_TYPE_KEYS.reduce(
    (acc, key) => {
      acc[key] = countEstateTypeSalePrice(estateTypes[key], Number(defaultCostPriceM2));
      return acc;
    },
    {} as Record<EstateTypeKey, string>,
  );
  const totalSales = ESTATE_TYPE_KEYS.reduce(
    (sum, key) => sum + Number(basePrices[key]) * estateTypes[key].area,
    0,
  ).toFixed(0);

  // Цены С учётом стоимости привлечённых ресурсов
  const finalTotals = (() => {
    if (!isFinalCostCorrection) {
      return null;
    }
    const prices = ESTATE_TYPE_KEYS.reduce(
      (acc, key) => {
        acc[key] = countEstateTypeSalePrice(estateTypes[key], Number(correctedCostPriceM2));
        return acc;
      },
      {} as Record<EstateTypeKey, string>,
    );
    const totalRevenue = ESTATE_TYPE_KEYS.reduce(
      (sum, key) => sum + Number(prices[key]) * estateTypes[key].area,
      0,
    );
    const investment = estimate.default + finalCostOfAttractiveResources;
    const totalProfit = totalRevenue - investment;
    const profitInPercents = (totalProfit / (investment / 100)).toFixed(2);
    return { prices, totalRevenue, totalProfit, profitInPercents };
  })();

  const defaultM2PriceToShow = formatThousands(defaultCostPriceM2);
  const correctedM2PriceToShow = formatThousands(correctedCostPriceM2);
  const estimateValue = estimate.default;

  return (
    <Fragment>
      <h2 style={{ marginTop: '40px' }}>Коррекция себестоимости и цены реализации</h2>
      <AppTable className="test" style={{ marginTop: '10px' }}>
        <tbody>
          <tr>
            <th />
            {ESTATE_TYPE_KEYS.map(key => (
              <th key={key}>{COLUMN_LABELS[key]}</th>
            ))}
            <th>По объекту</th>
          </tr>
          <tr>
            <th>Себестоимость м2</th>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} />
            ))}
            <td />
          </tr>
          <tr>
            <td className="app_table_td">Без учёта стоимости привлечения фин. рес.</td>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} className="app_table_td centered-td-content">{defaultM2PriceToShow}</td>
            ))}
            <td className="app_table_td centered-td-content">{formatThousands(String(estimateValue))}</td>
          </tr>
          <tr>
            <td className="app_table_td">С учётом стоимости привлечения фин. рес.</td>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} className="app_table_td centered-td-content">{correctedM2PriceToShow}</td>
            ))}
            <td className="app_table_td centered-td-content">
              {formatThousands(
                String(
                  isFinalCostCorrection
                    ? estimate.default + finalCostOfAttractiveResources
                    : estimate.default + costOfAttractiveResources,
                ),
              )}
            </td>
          </tr>
          <tr>
            <th>Планируемая рентабельность, %</th>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} />
            ))}
            <td />
          </tr>
          <tr>
            <td className="app_table_td centered-td-content">По типам недвижимости</td>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} className="app_table_td">
                <input
                  className="td_input"
                  name="estateTypes"
                  data-type={key}
                  onChange={event => updateEstateTypeMarkup(variant, key, event.target.value)}
                  value={estateTypes[key].markup || ''}
                  maxLength={4}
                  disabled={isFinalCostCorrection}
                />
              </td>
            ))}
            <td className="app_table_td" />
          </tr>
          <tr>
            <th>Цена реализации м2</th>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} />
            ))}
            <td />
          </tr>
          <tr>
            <td className="app_table_td">Без учёта стоимости привлечения фин. рес.</td>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} className="app_table_td centered-td-content">
                {formatThousands(basePrices[key])}
              </td>
            ))}
            <td className="app_table_td centered-td-content">{formatThousands(totalSales)}</td>
          </tr>
          <tr>
            <td className="app_table_td">С учётом стоимости привлечения фин. рес.</td>
            {ESTATE_TYPE_KEYS.map(key => (
              <td key={key} className="app_table_td centered-td-content">
                {formatThousands(
                  String(
                    isFinalCostCorrection && finalTotals !== null
                      ? finalTotals.prices[key]
                      : estateTypes[key].price,
                  ),
                )}
              </td>
            ))}
            <td className="app_table_td centered-td-content">
              {formatThousands(
                String(
                  isFinalCostCorrection && finalTotals !== null
                    ? finalTotals.totalRevenue
                    : revenue.withCostOfAttractiveResources,
                ),
              )}
            </td>
          </tr>
          <tr>
            <th>Эффект</th>
          </tr>
          <tr>
            <th className="app_table_td">Прибыль застройщика</th>
            <th className="app_table_td">
              {formatThousands(
                String(
                  isFinalCostCorrection && finalTotals !== null
                    ? finalTotals.totalProfit
                    : revenue.withCostOfAttractiveResources -
                        (estimate.default + costOfAttractiveResources),
                ),
              )}
            </th>
          </tr>
          <tr>
            <th className="app_table_td">Фактическая рентабельность, %</th>
            <th className="app_table_td">
              {isFinalCostCorrection && finalTotals !== null
                ? finalTotals.profitInPercents
                : (
                    revenue.withCostOfAttractiveResources /
                      ((estimate.default + costOfAttractiveResources) / 100) -
                    100
                  ).toFixed(2)}
            </th>
          </tr>
        </tbody>
      </AppTable>
    </Fragment>
  );
};
