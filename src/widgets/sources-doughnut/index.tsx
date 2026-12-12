import type { FinancingVariant } from '@entities/financing-variant/model/types';
import { DoughnutPanel } from '@shared/ui/chart';
import {
  DOUGHNUT_BACKGROUND_COLORS,
  DOUGHNUT_BORDER_COLORS,
  DOUGHNUT_HOVER_COLORS,
  DOUGHNUT_LABELS,
} from '@shared/config/chart-config';

interface SourcesDoughnutProps {
  readonly variant: FinancingVariant;
}

// Порт Doughnut legacy finPlanPage/index.jsx (структура источников + дефицит),
// цвета/labels — копия legacy (вне скоупа редизайн).
export const SourcesDoughnut = ({ variant }: SourcesDoughnutProps) => (
  <div style={{ position: 'relative', width: '100%', marginTop: '40px' }}>
    <DoughnutPanel
      data={{
        labels: [...DOUGHNUT_LABELS],
        datasets: [
          {
            data: [
              variant.sources.ownFunds.default,
              variant.sources.bankCredit.default,
              variant.sources.escrowCredit.default,
              variant.sources.investorA.default,
              variant.sources.investorB.default,
              variant.deficit.default,
            ],
            backgroundColor: [...DOUGHNUT_BACKGROUND_COLORS],
            borderColor: [...DOUGHNUT_BORDER_COLORS],
            hoverBackgroundColor: [...DOUGHNUT_HOVER_COLORS],
          },
        ],
      }}
    />
  </div>
);
