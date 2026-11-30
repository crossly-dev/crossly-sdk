/**
 * `POST /v1/listings/search/parse` (Ask search): one sentence → the listings filters in the saved-view shape the
 * dashboard and the seller app share, a one-line summary and a suggested saved-view name. Invalid keys the AI
 * returned are dropped and named in `dropped`. Runs on your AI key (`listings-search` in Settings › Integrations).
 */
export interface ListingsSearchFilters {
  search?: string;
  /** '' = every status. */
  statusTab?: '' | 'active' | 'sold' | 'draft' | 'archived';
  platformFilter?: string[];
  platformMode?: 'listed' | 'not_listed';
  tagFilter?: string[];
  scheduled?: boolean;
  publishState?: 'failed';
  /** `<created_at|updated_at|price|health>:<asc|desc>`. */
  sort?: string;
  /** Dates YYYY-MM-DD, prices decimal strings, flags `true`. */
  advanced?: {
    createdFrom?: string;
    createdTo?: string;
    modifiedFrom?: string;
    modifiedTo?: string;
    soldFrom?: string;
    soldTo?: string;
    lastListedFrom?: string;
    lastListedTo?: string;
    brand?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    importOrigin?: 'imported' | 'manual' | 'orphan';
    missingSaleDetails?: boolean;
    duplicates?: boolean;
    listedOutOfStock?: boolean;
    stillLive?: boolean;
    managedByApp?: boolean;
    promotedOn?: string;
    boosted?: boolean;
  };
}

export interface ListingsSearchParse {
  filters: ListingsSearchFilters;
  summary: string;
  suggestedViewName: string;
  dropped: string[];
}
