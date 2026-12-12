export { financingVariantsSlice, financingVariantsReducer } from './model/slice';
export {
  variantAdded,
  variantUpdated,
  variantDeleted,
  variantsLoaded,
} from './model/slice';
export type { FinancingVariantEntities } from './model/slice';
export {
  selectFinancingVariantEntities,
  selectFinancingVariants,
  selectVariantsByObjectId,
  selectVariantById,
  getSpendingCumulative,
} from './model/selectors';
export {
  financingVariantSchema,
  financingVariantEntitiesSchema,
  revenueSchema,
  escrowSchema,
  type ParsedFinancingVariant,
} from './model/schema';
export {
  SOURCE_KEYS,
  SOURCE_LABELS,
  RATE_KEYS,
  type SourceKey,
  type RateKey,
  type Source,
  type RevenueData,
  type EscrowData,
  type FinancingVariant,
} from './model/types';
