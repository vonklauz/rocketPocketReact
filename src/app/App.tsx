import { Outlet } from 'react-router-dom';

import { Footer, Header } from '@widgets/layout';

// Layout legacy App.js: Header + <main>{children}</main> + Footer.
// Отступ main (margin-top: 90px) задаёт глобальный common.css — как в legacy.
export const App = () => (
  <>
    <Header />
    <main>
      <Outlet />
    </main>
    <Footer />
  </>
);

export default App;
