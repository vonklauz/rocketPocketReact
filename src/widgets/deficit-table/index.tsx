import { connectCostsAndRevenue } from '@entities/financing-variant/lib/consolidation';
import type { FinancingVariant } from '@entities/financing-variant/model/types';
import { formatThousands } from '@shared/lib/numbers';
import { AppTable } from '@shared/ui/table';

interface DeficitTableProps {
  readonly variant: FinancingVariant;
}

// Порт legacy finPlanPage/DeficiteTable.jsx: «Профицит / дефицит эскроу-ресурса
// в заданном режиме продаж», 3 столбца, выравнивание осей connectCostsAndRevenue.
export const DeficitTable = ({ variant }: DeficitTableProps) => {
  const salesArr = connectCostsAndRevenue(variant)[0];
  const escrowCum = variant.availableEscrow.cumulative;

  return (
    <>
      <h2 style={{ marginTop: '20px' }}>
        Профицит / дефицит эскроу-ресурса в заданном режиме продаж
      </h2>
      <AppTable small style={{ marginTop: '20px' }}>
        <tbody>
          <tr>
            <th>Месяц</th>
            <th>Разница между доступным и необходимым</th>
            <th>Нарастающий итог</th>
          </tr>
          {variant.buildingPeriods.map((month, i) => {
            // legacy: ((salesArr[i]||0) - (salesArr[i-1]||0)) - ((escrowCum[i]||0) - (escrowCum[i-1]||0))
            const monthDiff =
              ((salesArr[i] || 0) - (salesArr[i - 1] || 0)) -
              ((escrowCum[i] || 0) - (escrowCum[i - 1] || 0));
            const totalDeficite = (salesArr[i] || 0) - (escrowCum[i] || 0);

            return (
              <tr key={`${month}-${i}`}>
                <td className="app_table_td">{month}</td>
                <td
                  className={
                    monthDiff >= 0
                      ? 'revenue_input centered-td-content app_table_td'
                      : 'deficiteInput centered-td-content app_table_td'
                  }
                >
                  {formatThousands(String(monthDiff))}
                </td>
                <td
                  className={
                    totalDeficite >= 0
                      ? 'revenue_input centered-td-content app_table_td'
                      : 'deficiteInput centered-td-content app_table_td'
                  }
                >
                  {formatThousands(String(totalDeficite))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </AppTable>
    </>
  );
};
