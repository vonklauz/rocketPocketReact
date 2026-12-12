import { NavLink } from 'react-router-dom';

import { ROUTES } from '@shared/config/routes';

import styles from './Header.module.css';

interface MenuItem {
  readonly to: string;
  readonly label: string;
  readonly end: boolean;
}

// Тексты и порядок меню — дословно из legacy Header.jsx.
const MENU_ITEMS: MenuItem[] = [
  { to: ROUTES.objects, label: 'Строительные объекты', end: true },
  { to: ROUTES.finPlan, label: 'Финансовый план', end: false },
  { to: ROUTES.consolidation, label: 'Консолидация', end: false },
  { to: ROUTES.underConstruction, label: 'Модель продаж', end: false },
];

// Паритет activeClassName react-router v5 → className({isActive}) v7.
const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.menuItem} chosen_menu_point` : styles.menuItem;

const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `header__menu__list__point chosen_menu_point` : 'header__menu__list__point';

export const Header = () => (
  <header className={`shadow ${styles.header}`}>
    <nav className={styles.hamburgerMenu}>
      <input id="menu__toggle" type="checkbox" className={styles.menuToggle} />
      <label className={styles.menuBtn} htmlFor="menu__toggle">
        <span />
      </label>
      <ul className={styles.menuBox}>
        {MENU_ITEMS.map(item => (
          <li key={item.to}>
            <NavLink end={item.end} to={item.to} className={mobileLinkClass}>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
    <NavLink to={ROUTES.objects} className={styles.headerLogo}>
      <img src="/img/Logo.svg" alt="RocketPocket by IT-Finance Instrument" />
    </NavLink>
    <nav className={styles.headerMenu}>
      <ul className={styles.menuList}>
        {MENU_ITEMS.map(item => (
          <li key={item.to}>
            <NavLink end={item.end} to={item.to} className={desktopLinkClass}>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  </header>
);
