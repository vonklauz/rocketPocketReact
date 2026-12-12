import { Fragment } from 'react';

import type { FinancingVariant } from '@entities/financing-variant/model/types';
import {
  countCostOfAttractiveResources,
  countDynamicEscrowRate,
} from '@entities/financing-variant/lib/attractive-resources';
import { useResourceRates } from '@features/resource-rates';
import { formatThousands } from '@shared/lib/numbers';
import { AppTable } from '@shared/ui/table';

interface CostOfResourcesTableProps {
  readonly variant: FinancingVariant;
  readonly isDynamicEscrowRate?: boolean;
}

// Порт legacy finPlanPage/CountCostOfResourcesTable.jsx: «Определение стоимости привлечения
// ресурсов» + ставки; режим isDynamicEscrowRate — колонка «Коррекция % ставки эскроу-кредита»
// между эскроу и банком (порядок колонок паритета сохранён).
export const CostOfResourcesTable = ({ variant, isDynamicEscrowRate = false }: CostOfResourcesTableProps) => {
  const { updateSourceRate } = useResourceRates();

  let totalCostOfAttractiveRes = 0;
  let totalCostOfEscrowCredit = 0;
  let totalCostOfBankCredit = 0;
  let totalCostOfInvestorA = 0;
  let totalCostOfInvestorB = 0;

  const monthRows = variant.buildingPeriods.map((month, i) => {
    let escrowMonth: number;
    let correctionRate: string | undefined;
    if (isDynamicEscrowRate) {
      const [payment, rate] = countDynamicEscrowRate(
        variant,
        variant.cumulativeSpendings.escrowCredit[i] || 0,
        i,
      );
      escrowMonth = Number(payment);
      correctionRate = rate;
    } else {
      escrowMonth = Number(
        countCostOfAttractiveResources(variant.rates.escrowCredit, variant.cumulativeSpendings.escrowCredit[i]),
      );
    }
    const bankMonth = Number(countCostOfAttractiveResources(variant.rates.bankCredit, variant.cumulativeSpendings.bankCredit[i]));
    const investorAMonth = Number(countCostOfAttractiveResources(variant.rates.investorA, variant.cumulativeSpendings.investorA[i]));
    const investorBMonth = Number(countCostOfAttractiveResources(variant.rates.investorB, variant.cumulativeSpendings.investorB[i]));
    const totalMonthly = escrowMonth + bankMonth + investorAMonth + investorBMonth;

    totalCostOfEscrowCredit += escrowMonth;
    totalCostOfBankCredit += bankMonth;
    totalCostOfInvestorA += investorAMonth;
    totalCostOfInvestorB += investorBMonth;
    totalCostOfAttractiveRes += totalMonthly;

    return { month, escrowMonth, correctionRate, bankMonth, investorAMonth, investorBMonth, totalMonthly };
  });

  return (
    <Fragment>
      <h2 style={{ marginTop: '40px' }}>Определение стоимости привлечения ресурсов</h2>
      <AppTable style={{ marginTop: '10px' }}>
        <tbody>
          <tr>
            <th>Источник:</th>
            <th className="escrowCreditInput">Эскроу-кредит банка</th>
            {isDynamicEscrowRate ? (
              <th className="escrowCreditInput">Коррекция % ставки эскроу-кредита</th>
            ) : null}
            <th className="bankCreditInput">Кредит банка под залог</th>
            <th className="investorAInput">Инвестор А</th>
            <th className="investorBInput">Инвестор В</th>
            <th>Сумма ежемесячных выплат по %</th>
          </tr>
          <tr>
            <th className="app_table_td">Ставка, %:</th>
            <th className="escrowCreditInput">
              <input
                className="app_input"
                maxLength={4}
                onChange={event => updateSourceRate(variant, 'escrowCredit', event.target.value)}
                name="escrowCredit"
                value={variant.rates.escrowCredit || ''}
                disabled={isDynamicEscrowRate}
              />
            </th>
            {isDynamicEscrowRate ? (
              <td className="app_table_td escrowCreditInput centered-td-content" />
            ) : null}
            <th className="bankCreditInput">
              <input
                className="app_input"
                maxLength={4}
                onChange={event => updateSourceRate(variant, 'bankCredit', event.target.value)}
                name="bankCredit"
                value={variant.rates.bankCredit || ''}
                disabled={isDynamicEscrowRate}
              />
            </th>
            <th className="investorAInput">
              <input
                className="app_input"
                maxLength={4}
                onChange={event => updateSourceRate(variant, 'investorA', event.target.value)}
                name="investorA"
                value={variant.rates.investorA || ''}
                disabled={isDynamicEscrowRate}
              />
            </th>
            <th className="investorBInput">
              <input
                className="app_input"
                maxLength={4}
                onChange={event => updateSourceRate(variant, 'investorB', event.target.value)}
                name="investorB"
                value={variant.rates.investorB || ''}
                disabled={isDynamicEscrowRate}
              />
            </th>
            <th />
          </tr>
          <tr>
            <th className="app_table_td">Месяц</th>
            <th className="escrowCreditInput" />
            {isDynamicEscrowRate ? (
              <td className="app_table_td escrowCreditInput centered-td-content" />
            ) : null}
            <th className="bankCreditInput" />
            <th className="investorAInput" />
            <th className="investorBInput" />
            <th />
          </tr>
          {monthRows.map(row => (
            <tr key={row.month}>
              <td className="app_table_td">{row.month}</td>
              <td className="app_table_td escrowCreditInput centered-td-content">
                {formatThousands(String(row.escrowMonth))}
              </td>
              {isDynamicEscrowRate ? (
                <td className="app_table_td escrowCreditInput centered-td-content">
                  {row.correctionRate}
                </td>
              ) : null}
              <td className="app_table_td bankCreditInput centered-td-content">
                {formatThousands(String(row.bankMonth))}
              </td>
              <td className="app_table_td investorAInput centered-td-content">
                {formatThousands(String(row.investorAMonth))}
              </td>
              <td className="app_table_td investorBInput centered-td-content">
                {formatThousands(String(row.investorBMonth))}
              </td>
              <td className="app_table_td centered-td-content">
                {formatThousands(String(row.totalMonthly))}
              </td>
            </tr>
          ))}
          <tr>
            <th className="app_table_td">Итого по отдельным источникам:</th>
            <th className="escrowCreditInput">{formatThousands(String(totalCostOfEscrowCredit))}</th>
            {isDynamicEscrowRate ? (
              <td className="app_table_td escrowCreditInput centered-td-content" />
            ) : null}
            <th className="bankCreditInput">{formatThousands(String(totalCostOfBankCredit))}</th>
            <th className="investorAInput">{formatThousands(String(totalCostOfInvestorA))}</th>
            <th className="investorBInput">{formatThousands(String(totalCostOfInvestorB))}</th>
            <th />
          </tr>
          <tr>
            <th />
            <th />
            <th>Итого по всем источникам:</th>
            <th>{formatThousands(String(totalCostOfAttractiveRes))}</th>
            <th />
            <th />
          </tr>
        </tbody>
      </AppTable>
    </Fragment>
  );
};
