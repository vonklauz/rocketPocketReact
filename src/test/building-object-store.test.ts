import { describe, expect, it } from 'vitest';

import {
  buildingObjectEntitiesSchema,
  buildingObjectSchema,
  objectAdded,
  objectDeleted,
  objectsLoaded,
  objectUpdated,
  selectBuildingObjectById,
  selectBuildingObjectNames,
} from '@entities/building-object';
import {
  countEstateTypePrice,
  countM2CostPrice,
  countRevenueOfObject,
} from '@entities/building-object/lib/object-calcs';

import { configureAppStore, type RootState } from '../app/providers/store/store';

// Золотой сценарий 6.4: смета 10 000 000, площадь 1000, кв. 700/оф. 200/парк. 100, наценки 20/10/5.
const goldenObject = {
  id: 'objectOfBuilding0.123',
  name: 'Объект-1',
  description: '',
  estimate: 10_000_000,
  totalArea: 1000,
  estateTypes: {
    flats: { area: 700, markup: 20, price: 0 },
    offices: { area: 200, markup: 10, price: 0 },
    tradeArea: { area: 0, markup: 0, price: 0 },
    storages: { area: 0, markup: 0, price: 0 },
    parking: { area: 100, markup: 5, price: 0 },
  },
};

describe('entities/building-object: slice + store (smoke, этап 4.3)', () => {
  it('objectAdded → селектор видит объект; objectDeleted убирает (чистые редьюсеры, без side-effects)', () => {
    const store = configureAppStore();
    store.dispatch(objectAdded({ id: goldenObject.id, object: goldenObject }));
    expect(selectBuildingObjectNames(store.getState() as RootState)).toEqual([
      { id: goldenObject.id, name: 'Объект-1' },
    ]);

    store.dispatch(objectDeleted(goldenObject.id));
    expect(store.getState().buildingObjects.ids).toHaveLength(0);
  });

  it('objectUpdated заменяет объект целиком (паритет legacy UPDATE_OBJECT)', () => {
    const store = configureAppStore();
    store.dispatch(objectAdded({ id: goldenObject.id, object: goldenObject }));
    store.dispatch(
      objectUpdated({ id: goldenObject.id, object: { ...goldenObject, name: 'Новое имя' } }),
    );
    expect(store.getState().buildingObjects.entities[goldenObject.id]?.name).toBe('Новое имя');
    expect(store.getState().buildingObjects.ids).toHaveLength(1); // дубль id не появляется
  });

  it('objectsLoaded принимает legacy-подобный словарь', () => {
    const store = configureAppStore();
    store.dispatch(objectsLoaded({ [goldenObject.id]: goldenObject }));
    expect(store.getState().buildingObjects.ids).toEqual([goldenObject.id]);
  });

  it('store/dispatch smoke: add → расчёты по золотому сценарию 6.4', () => {
    const store = configureAppStore();
    store.dispatch(objectAdded({ id: goldenObject.id, object: goldenObject }));

    const m2 = Number(countM2CostPrice(10_000_000, 1000)); // 10000
    const { revenue } = countRevenueOfObject(m2, goldenObject.estateTypes);
    expect(m2).toBe(10_000);
    expect(revenue).toBe(11_650_000);
    expect(countEstateTypePrice(m2, 20)).toBe('12000');
  });
});

describe('entities/building-object: zod v2-схема', () => {
  it('валидный объект парсится', () => {
    expect(buildingObjectSchema.parse(goldenObject)).toBeTruthy();
  });

  it('строки вместо чисел и NaN отклоняются', () => {
    expect(() =>
      buildingObjectSchema.parse({ ...goldenObject, estimate: '10000000' }),
    ).toThrow();
    expect(() => buildingObjectSchema.parse({ ...goldenObject, estimate: Number.NaN })).toThrow();
  });

  it('ids обязаны присутствовать в entities', () => {
    expect(() =>
      buildingObjectEntitiesSchema.parse({ entities: { a: goldenObject }, ids: ['b'] }),
    ).toThrow();
    expect(() =>
      buildingObjectEntitiesSchema.parse({ entities: { a: goldenObject }, ids: ['a'] }),
    ).not.toThrow();
  });
});

describe('selectors', () => {
  it('selectBuildingObjectById возвращает null для отсутствующего id', () => {
    const store = configureAppStore();
    const state: RootState = store.getState();
    expect(selectBuildingObjectById(state, goldenObject.id)).toBeNull();
  });
});
