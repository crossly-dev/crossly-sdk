import type { HttpClient, JsonObject, Platform, IdempotencyOpts } from './_shared.js';

// ─── Imports (moved out of catalog.ts for the 650-line cap) ─────────────────

/** GET /v1/imports/sites — which eBay sites an account's listings are on. Named (not inline) so the
 *  v1-parity scanner, which reads `request<…>(` up to the first `>`, can see the call. */
export interface ImportSites {
  data: { platform: string; home: string | null; sites: Array<{ marketplaceId: string; name: string; domain: string; count: number }>; source: string };
}

/** The crosslisters `imports.competitor` reads an export from. */
export type CompetitorTool = 'vendoo' | 'list_perfectly' | 'crosslist' | 'nifty' | 'primelister';

/** One row's state: what it will do on a dry run, what it did after a commit. */
export type CompetitorRowState = 'will_create' | 'will_merge' | 'already_in' | 'over_limit' | 'problem';

/** POST /v1/imports/competitor. Named (not inline) so the v1-parity scanner can see the call. */
export interface CompetitorImportResult {
  tool: CompetitorTool;
  toolName: string;
  detected: boolean;
  dryRun: boolean;
  totalRows: number;
  rowsNotRead: number;
  counts: Record<CompetitorRowState, number>;
  linksRegistered: number;
  listingsCreated: number;
  capacity: { limit: number | null; used: number; remaining: number | null; tier: string };
  columns: { mapped: Record<string, string>; linkHeaders: string[]; unmapped: string[] };
  rows: Array<{
    line: number;
    state: CompetitorRowState;
    title: string | null;
    sku: string | null;
    price: string | null;
    links: Array<{ platform: string; url: string }>;
    message?: string;
    itemId?: string;
    listingId?: string;
  }>;
  maxRows: number;
}

export class ImportsResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/imports' });
  }
  get(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/imports/${encodeURIComponent(id)}`,
    });
  }
  /**
   * Which sites the account's listings are on (eBay lists one item per site:
   * ebay.co.uk, ebay.com, …), with counts. More than one → pass the ones to
   * import as `start({ marketplaces })`.
   */
  sites(params: { platform?: Platform } = {}) {
    return this.http.request<ImportSites>({
      method: 'GET', path: '/v1/imports/sites', query: params,
    });
  }
  /** mode: 'inventory' (default) creates inventory items too; 'listings_only' leaves inventoryItemId null.
   *  marketplaces: eBay sites to import (EBAY_GB, …); omit for every site. */
  start(body: { platform: Platform; mode?: 'inventory' | 'listings_only'; marketplaces?: string[]; listOnCrossly?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/imports',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Switch from another crosslister: import a CSV exported from Vendoo, List Perfectly, Crosslist, Nifty or
   * PrimeLister. Omit `tool` to read it from the header. Call with `dryRun: true` first: every row comes back
   * as will_create / will_merge (its SKU is on file) / already_in (a marketplace link in it is already one of
   * the seller's listings) / over_limit / problem. Marketplace links become already-listed records; nothing is
   * relisted or published.
   */
  competitor(body: { csv: string; tool?: CompetitorTool; dryRun?: boolean }, opts: IdempotencyOpts = {}) {
    return this.http.request<CompetitorImportResult>({
      method: 'POST',
      path: '/v1/imports/competitor',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Returns ────────────────────────────────────────────────────────────────

