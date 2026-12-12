// Модель v2 «объект строительства» (раздел 6.1 плана).
// Пять типов недвижимости legacy: flats, offices, tradeArea, storages, parking.
export const ESTATE_TYPE_KEYS = ['flats', 'offices', 'tradeArea', 'storages', 'parking'] as const;

export type EstateTypeKey = (typeof ESTATE_TYPE_KEYS)[number];

// Подписи типов недвижимости — дословно из legacy ObjectPageUl.jsx / ObjectPageDynamicUl.jsx.
export const ESTATE_TYPE_LABELS: Record<EstateTypeKey, string> = {
  flats: 'Квартиры',
  offices: 'Офисы',
  tradeArea: 'Торговые площади',
  storages: 'Склад. помещения',
  parking: 'Парковка',
};

export interface EstateTypeInfo {
  /** Площадь, м² (0 — «не заполнено»). */
  area: number;
  /** Рентабельность/наценка, % (0 — «не заполнено»). */
  markup: number;
  /** Цена реализации 1 м² — производная (считается, не редактируется); 0 — «не рассчитано». */
  price: number;
}

export interface BuildingObject {
  // id legacy сохраняется как есть («objectOfBuilding" + Math.random()», раздел 2.3 п.10).
  id: string;
  name: string;
  /** detailedDescription — краткое описание объекта. */
  description: string;
  /** Сметная стоимость. */
  estimate: number;
  /** Объём м² к реализации. */
  totalArea: number;
  estateTypes: Record<EstateTypeKey, EstateTypeInfo>;
  // m2CostPrice и revenueExcludingCostOfBorrowedResources — производные, НЕ храним:
  // считаются через lib/object-calcs на лету (решение 6.1).
}
