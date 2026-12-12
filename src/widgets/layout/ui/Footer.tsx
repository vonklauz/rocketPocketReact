import styles from './Footer.module.css';

// Тексты — дословно из legacy Footer.jsx, кроме года копирайта: по запросу пользователя
// вместо «2023» — диапазон «2018 - текущий год», текущий год вычисляется через JS.
const currentYear = new Date().getFullYear();

export const Footer = () => (
  <footer className={styles.footer}>
    <p>&#169; 2018 - {currentYear} IT-Finance Instrument.</p>
    <p>
      <small>Версия 0.9.3 (Beta).</small>
    </p>
  </footer>
);
