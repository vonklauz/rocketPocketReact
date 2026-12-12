// Генератор id сущностей v2 (раздел 2.3 п.10):
// старые id («objectOfBuilding0.123…» / «variantOfFinancing0.4…») при миграции
// сохраняются как есть; новые сущности получают crypto.randomUUID().
export const createId = (): string => crypto.randomUUID();
