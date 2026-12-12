// Подписи источников финансирования для селекта AmountInput — дословно из legacy
// AddCashComponent.jsx. Пустое значение — вариант-заглушка «Источник».
// Значения совпадают с ключами источников модели v2 (SourceKey, entities/financing-variant).
export const AMOUNT_SOURCE_OPTIONS = [
  { value: '', label: 'Источник' },
  { value: 'ownFunds', label: 'Собственные средства' },
  { value: 'bankCredit', label: 'Кредит банка под залог' },
  { value: 'escrowCredit', label: 'Эскроу-кредит банка' },
  { value: 'investorA', label: 'Инвестор А' },
  { value: 'investorB', label: 'Инвестор В' },
] as const;
