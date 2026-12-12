import { Route, Routes } from 'react-router-dom';
import { BrowserRouter } from 'react-router-dom';

import { ROUTES } from '@shared/config/routes';
import App from '@app/App';

import FinPlanPage from '@pages/fin-plan';
import ConsolidationPage from '@pages/consolidation';
import NotFoundPage from '@pages/not-found';
import ObjectsPage from '@pages/objects';
import UnderConstructionPage from '@pages/under-construction';

export const RoutesTree = () => (
  <Routes>
    <Route element={<App />}>
      <Route path={ROUTES.objects} element={<ObjectsPage />} />
      <Route path={ROUTES.finPlan} element={<FinPlanPage />} />
      <Route path={ROUTES.consolidation} element={<ConsolidationPage />} />
      <Route path={ROUTES.underConstruction} element={<UnderConstructionPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);

export const Router = () => (
  <BrowserRouter>
    <RoutesTree />
  </BrowserRouter>
);
