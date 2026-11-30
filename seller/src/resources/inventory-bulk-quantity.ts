/** Types of `InventoryResource.bulkQuantity` (catalog.ts), kept here so catalog.ts stays under the file cap. */

/** `POST /v1/inventory/bulk-quantity`: one value for every id, or a stock per item. Never both in one body. */
export type BulkQuantityBody =
  | {
      ids: string[];
      mode: 'set' | 'increase' | 'decrease';
      value: number;
      /** False to change Crossly only, leaving live listings alone. */
      syncMarketplaces?: boolean;
    }
  | {
      mode: 'set';
      /** 1-5000 items, each id once; `quantity` is the new available stock. */
      items: Array<{ id: string; quantity: number }>;
      syncMarketplaces?: boolean;
    };

/** `affected` moved, `skipped` did not (already there, or not yours); `bulkJobId` tracks the marketplace push. */
export interface BulkQuantityResult {
  affected: number;
  skipped: number;
  bulkJobId?: string;
}
