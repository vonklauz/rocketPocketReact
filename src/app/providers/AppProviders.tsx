import { Provider } from 'react-redux';

import { Router } from './router/router';
import { store } from './store/store';

export const AppProviders = () => (
  <Provider store={store}>
    <Router />
  </Provider>
);