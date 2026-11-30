/**
 * Types of `listings.duplicate` / `listings.bulkDuplicate` (catalog.ts ListingsResource): POST
 * /v1/listings/{id}/duplicate and /v1/listings/bulk-duplicate. The copies are drafts titled like the original.
 */

/** How a copy is made. Every flag defaults to the copy-everything-but-the-SKU behaviour. */
export interface DuplicateListingCopyOptions {
  /** Copy the photos and video (default true). */
  keepPhotos?: boolean;
  /** Copy the per-marketplace overrides (default true). */
  keepPlatformOverrides?: boolean;
  /** Leave the copy's SKU empty (default true); false keeps the original's. */
  resetSku?: boolean;
  /** 'none' (default): no inventory item; 'same': share the original's stock; 'new': a new item per copy. */
  inventory?: 'same' | 'new' | 'none';
}

export interface DuplicateListingOptions extends DuplicateListingCopyOptions {
  /** Drafts to make, 1-50 (default 1). */
  count?: number;
}

export interface DuplicateListingResult {
  sourceListingId: string;
  /** The new drafts, in creation order. */
  listingIds: string[];
  copies: Array<{ listingId: string; inventoryItemId: string | null }>;
}

export interface BulkDuplicateListingsBody extends DuplicateListingCopyOptions {
  /** 1-100 listing ids; one draft of each. */
  ids: string[];
}

export interface BulkDuplicateListingsResult {
  duplicated: number;
  failed: number;
  results: Array<{
    sourceListingId: string;
    listingIds: string[];
    /** Why this one was not copied (`not_found`, `plan_limit_reached`); absent on success. */
    error?: { code: string; message: string };
  }>;
}
