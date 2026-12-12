import styles from './Footer.module.css';

// Тексты — дословно из legacy Footer.jsx.
export const Footer = () => (
  <footer className={styles.footer}>
    <p>&#169; 2023 IT-Finance Instrument.</p>
    <p>
      <small>Версия 0.9.3 (Beta).</small>
    </p>
  </footer>
);
