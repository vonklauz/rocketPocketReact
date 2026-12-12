export { buildingObjectsSlice, buildingObjectsReducer } from './model/slice';
export {
  objectAdded,
  objectUpdated,
  objectDeleted,
  objectsLoaded,
} from './model/slice';
export type { BuildingObjectEntities } from './model/slice';
export {
  selectBuildingObjectEntities,
  selectBuildingObjects,
  selectBuildingObjectNames,
  selectBuildingObjectById,
} from './model/selectors';
export {
  buildingObjectSchema,
  buildingObjectEntitiesSchema,
  estateTypeInfoSchema,
  type ParsedBuildingObject,
} from './model/schema';
export { migrateLegacySavedState, type MigratedState } from './api/legacy-migration';
export {
  ESTATE_TYPE_KEYS,
  ESTATE_TYPE_LABELS,
  type EstateTypeKey,
  type EstateTypeInfo,
  type BuildingObject,
} from './model/types';
