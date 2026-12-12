import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { objectAdded, objectDeleted } from '@entities/building-object';
import { chosenObjectIdChanged } from '@entities/workspace';
import { STORAGE_KEYS } from '@shared/config/storage-keys';

import { buildV2Snapshot, v2SnapshotSchema } from '../app/providers/store/middleware/persistState';
import { loadPreloadedState } from '../app/providers/store/preloadedState';
import { configureAppStore, type RootState } from '../app/providers/store/store';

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

const makePreloaded = (): RootState => ({
  buildingObjects: { entities: {}, ids: [] },
  financingVariants: { entities: {}, ids: [] },
  workspace: { chosenObjectId: null, chosenVariantId: null },
});

describe('этап 6.3 — persist middleware интеграция', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('dispatch objectAdded → в localStorage появился валидный v2-снапшот', async () => {
    const store = configureAppStore(makePreloaded());
    store.dispatch(objectAdded({ id: goldenObject.id, object: goldenObject }));
    // debounce 300 мс → ждём микрозадания таймера
    await vi.waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.savedStateV2)).not.toBeNull();
    });

    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedStateV2) as string) as unknown;
    expect(() => v2SnapshotSchema.parse(raw)).not.toThrow();
    const parsed = v2SnapshotSchema.parse(raw);
    expect(parsed.schemaVersion).toBe(2);
    expect(parsed.objects.entities[goldenObject.id]?.name).toBe('Объект-1');
  });

  it('dispatch workspace → отдельный ключ rp.chosen.v2', async () => {
    const store = configureAppStore(makePreloaded());
    store.dispatch(chosenObjectIdChanged(goldenObject.id));
    await vi.waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.chosenV2)).not.toBeNull();
    });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.chosenV2) as string)).toEqual({
      chosenObjectId: goldenObject.id,
      chosenVariantId: null,
    });
  });

  it('NaN в состоянии нормализуется в 0 (JSON-граница), снапшот остаётся строгим', async () => {
    const store = configureAppStore(makePreloaded());
    const withNaN = { ...goldenObject, estimate: Number.NaN };
    store.dispatch(objectAdded({ id: 'x', object: withNaN }));
    await vi.waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.savedStateV2)).not.toBeNull();
    });
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedStateV2) as string) as unknown;
    const parsed = v2SnapshotSchema.parse(raw);
    expect(parsed.objects.entities['x']?.estimate).toBe(0);
  });

  it('объекты дебаунсятся: несколько подряд dispatch — одна финальная запись', async () => {
    vi.useFakeTimers();
    const store = configureAppStore(makePreloaded());
    store.dispatch(objectAdded({ id: 'a', object: goldenObject }));
    store.dispatch(objectAdded({ id: 'b', object: goldenObject }));
    store.dispatch(objectDeleted('a'));
    const state = store.getState() as RootState;
    // запись ещё не случилась до таймера
    expect(localStorage.getItem(STORAGE_KEYS.savedStateV2)).toBeNull();
    vi.advanceTimersByTime(350);
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.savedStateV2) as string) as unknown;
    expect(v2SnapshotSchema.parse(raw).objects.ids).toEqual(['b']);
    void state;
  });

  it('buildV2Snapshot — форма { schemaVersion: 2, objects: {entities, ids}, variants: {…} }', () => {
    const state = makePreloaded();
    state.buildingObjects = { entities: { [goldenObject.id]: goldenObject }, ids: [goldenObject.id] };
    const snapshot = buildV2Snapshot(state);
    expect(() => v2SnapshotSchema.parse(snapshot)).not.toThrow();
    expect(
      (snapshot as { objects: { ids: string[] } }).objects.ids,
    ).toEqual([goldenObject.id]);
  });
});

describe('этап 6.2 — loadPreloadedState (v2 | legacy+миграция | пусто)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('пустой storage → undefined', () => {
    expect(loadPreloadedState()).toBeUndefined();
  });

  it('v2-снапшот читается и проходит строгие схемы', () => {
    const state = makePreloaded();
    state.buildingObjects = { entities: { [goldenObject.id]: goldenObject }, ids: [goldenObject.id] };
    const snapshot = buildV2Snapshot(state);
    localStorage.setItem(STORAGE_KEYS.savedStateV2, JSON.stringify(snapshot));
    const loaded = loadPreloadedState();
    expect(loaded?.buildingObjects.ids).toEqual([goldenObject.id]);
    expect(loaded?.buildingObjects.entities[goldenObject.id]?.name).toBe('Объект-1');
  });

  it('битый v2-снапшот → undefined (с warn), а не падение приложения', () => {
    localStorage.setItem(STORAGE_KEYS.savedStateV2, '{"schemaVersion":2}');
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(loadPreloadedState()).toBeUndefined();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('legacy savedState мигрируется: данные видны, v2-ключ записан, savedState НЕ изменён', () => {
    const legacyJson = JSON.stringify({
      'objectOfBuilding0.123': {
        id: 'objectOfBuilding0.123',
        general: { name: { value: 'Из legacy' }, estimate: { value: '10000000' }, totalArea: { value: '1000' } },
        flats: { area: '700', markup: '20', price: '12000' },
        offices: { area: '200', markup: '10', price: '11000' },
        tradeArea: { area: '', markup: '', price: '' },
        storages: { area: '', markup: '', price: '' },
        parking: { area: '100', markup: '5', price: '10500' },
        variantsOfFinancing: {},
      },
    });
    localStorage.setItem(STORAGE_KEYS.legacySavedState, legacyJson);
    const loaded = loadPreloadedState();
    expect(loaded?.buildingObjects.entities[goldenObject.id]?.name).toBe('Из legacy');
    expect(loaded?.buildingObjects.entities[goldenObject.id]?.estimate).toBe(10_000_000);

    // v2-ключ создан
    expect(v2SnapshotSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEYS.savedStateV2) as string)).success).toBe(true);
    // legacy-ключ не перезаписан (read-only)
    expect(localStorage.getItem(STORAGE_KEYS.legacySavedState)).toBe(legacyJson);
  });
});
