import type { HttpClient, IdempotencyOpts, JsonObject, Platform } from './_shared.js';
import type {
  AiImageDetection,
  GeneratedListingImage,
  GenerateListingImageBody,
  ListingImagePrompt,
  ListingImagePromptBody,
} from './ai-images.js';
import type { ChannelListingFields } from './categories.js';
import type { ListingRowAge, ListingsListParams } from './listing-list.js';
import type { ListingRowPricing } from './listing-pricing.js';
import type { ListingsSearchParse } from './listings-search.js';
import type { BulkDuplicateListingsBody, BulkDuplicateListingsResult, DuplicateListingOptions, DuplicateListingResult } from './listing-duplicate.js';
export type { BulkQuantityBody, BulkQuantityResult } from './inventory-bulk-quantity.js';

/** A GET /v1/listings page; each row carries `pricing`. (An alias: the parity scanner reads `request<…>` without nested generics.) */
type ListingsPage = JsonObject & { data?: Array<JsonObject & Partial<ListingRowAge> & { pricing?: ListingRowPricing }> };

// ─── Inventory (its own file) ───────────────────────────────────────────────

export { InventoryResource } from './inventory.js';

export type { StaleDays, StaleListingRow, StaleListingsPage, StaleListingsParams } from './inventory-stale.js';


// ─── Listings ───────────────────────────────────────────────────────────────

export class ListingsResource {
  constructor(private http: HttpClient) {}

  /** `kind`: physical goods or Web3 assets (NFT listings, platforms `web3_*`); omit for both.
   *  `stillLive`: only listings still active on at least one marketplace — with `status: 'sold'`,
   *  sold items still buyable somewhere (a delist failed, is pending or never ran).
   *  `sku`: exact SKU lookup, variants (chain children) included. `updatedSince` (ISO 8601): only listings
   *  created or changed since then, oldest change first.
   *  Each row carries `pricing` (ListingRowPricing): average asking across its live marketplaces and average
   *  sale price, each null when absent, and `daysListed` / `stale` (ListingRowAge). Sort and age filters:
   *  ListingsListParams (sortBy days_listed / likes / watchers / views / last_price_change / health, listedDaysMin…). */
  list(params: ListingsListParams = {}) {
    return this.http.request<ListingsPage>({ method: 'GET', path: '/v1/listings', query: params });
  }
  /** Ask search: a sentence ("sold Nike over $50 this month") → listings filters, a summary and a view name. */
  parseQuery(body: { q: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ListingsSearchParse>({ method: 'POST', path: '/v1/listings/search/parse', body, idempotencyKey: opts.idempotencyKey });
  }
  /** The lowest price an offer may be accepted or countered at on `platform` (listing floor, item floor, break-even). */
  offerFloor(id: string, platform: string) {
    return this.http.request<{
      grossCents: number | null;
      origin: 'listing' | 'item' | 'break_even' | null;
      text: string | null;
      /** The same floor under the names offer responses use (floorCents = grossCents, floorSource = origin). */
      floorCents: number | null;
      floorSource: 'listing' | 'item' | 'break_even' | null;
      /**
       * What `grossCents` and `floorCents` are in: the currency of the listing on that platform. With no exchange
       * rate into it the floor comes back in your store currency, and this says so.
       */
      currency?: string;
    }>({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(id)}/offer-floor`,
      query: { platform },
    });
  }
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/listings/${encodeURIComponent(id)}` });
  }
  /**
   * Generate a product photo with the caller's OWN image-provider key (BYOK:
   * OpenAI, Google, xAI or Together — set in Settings → AI). Stored on the
   * Crossly CDN and recorded as AI-generated: with `listingId` it is added to
   * that listing's `aiMediaUrls`, so the shop shows the AI tag while it is on
   * the listing. 400 with `details.settingsPath` when no image-capable key.
   */
  generateImage(body: GenerateListingImageBody, opts: IdempotencyOpts = {}) {
    return this.http.request<GeneratedListingImage>({
      method: 'POST',
      path: '/v1/listings/ai-image',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Crossly's AI-image detections for this listing's photos (which were flagged, and why). */
  aiDetections(id: string) {
    return this.http.request<{ data: AiImageDetection[] }>({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(id)}/ai-detections`,
    });
  }
  /** "Not AI?" — send a flagged photo to Crossly review. The flag stays until reviewed. */
  disputeAiDetection(detectionId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ detection: AiImageDetection }>({
      method: 'POST',
      path: `/v1/ai-detections/${encodeURIComponent(detectionId)}/dispute`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** The prompt `generateImage` would use for these fields — no image is generated, nothing is spent. */
  imagePrompt(body: ListingImagePromptBody) {
    return this.http.request<ListingImagePrompt>({
      method: 'POST',
      path: '/v1/listings/ai-image/prompt',
      body,
    });
  }
  /**
   * Does the seller already own something matching this title/photo?
   *
   * Call before `create` when listing in bulk — an automated caller is the one
   * most likely to list the same item twice without noticing. Each match comes
   * back with a `suggested` action: `restock` (same item, bump its stock),
   * `variation` (another size, chain them) or `duplicate` (already listed).
   *
   * Never blocks anything and never throws on a matcher outage — an empty
   * `matches` array means "nothing found".
   */
  checkDuplicates(body: { title?: string | null; images?: string[]; size?: string | null }) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/check-duplicates',
      body,
    });
  }

  /** Duplicate / list similar: 1-50 drafts titled like the original (`duplicatedFromId` links back). Works on sold
   *  and archived listings. 404 unknown id, 402 plan item cap, 403 for an app token (seller tokens only). */
  duplicate(id: string, body: DuplicateListingOptions = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<DuplicateListingResult>({
      method: 'POST',
      path: `/v1/listings/${encodeURIComponent(id)}/duplicate`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** One draft of each of 1-100 listings; a listing that cannot be copied is reported on its row. */
  bulkDuplicate(body: BulkDuplicateListingsBody, opts: IdempotencyOpts = {}) {
    return this.http.request<BulkDuplicateListingsResult>({
      method: 'POST',
      path: '/v1/listings/bulk-duplicate',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Fold duplicate listings into one, summing their stock.
   *
   * For listings of the SAME item — not for sizes/colours, which are a
   * variation group. The keeper survives with everyone's stock; the rest are
   * delisted from their marketplaces and ARCHIVED, never deleted, so their
   * sales history stays intact.
   *
   * Refuses with 409 and a `code` when a prerequisite isn't met:
   * `reserved_stock` (ship or cancel the open order first), `chained`
   * (dissolve the bundle/variation group first), `no_inventory_item`,
   * `sold`, `keeper_in_sources`, `not_found`.
   */
  combine(body: { keepListingId: string; mergeListingIds: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/combine',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * The same item listed on DIFFERENT marketplaces → one listing; every
   * marketplace stays live. The rest are archived, never deleted. 409
   * `same_platform_live` when two are live on one marketplace (use `combine`).
   */
  merge(body: { keepListingId: string; mergeListingIds: string[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/merge',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Create (crosspost) a listing to one or more platforms.
   *
   * Body needs `platforms` and the listing fields under `data`.
   *
   * Pass EITHER `inventoryItemId` (an item you already have) or
   * `createInventoryItem: true`. Without one of the two the listing has no
   * inventory row behind it — nothing decrements on a sale, there is no cost
   * basis or aging, and it is invisible to every inventory report. Creating a
   * catalogue this way produces a shelf that reads as empty.
   *
   * `storefrontId` (optional, Crossly only): which of your stores the Crossly
   * copy publishes into; omitted = your default store. Fails with
   * `storefront_requirements_missing` (details.missing: ship_from,
   * shipping_policy, return_policy, payouts) when that store is not set up yet.
   * `supplier` (optional): the item's supplier source, stored on its inventory item; platforms whose marketplace
   * bans dropshipping it come back in `skipped` with `code: 'dropship_not_allowed_on_platform'`.
   *
   * Channel apps: `categoryId` (taxonomy.canonical.search), `itemSpecifics`
   * (checked against taxonomy.canonical.aspects; soft problems in `warnings`),
   * `condition`, `brand` and per-marketplace `overrides` — see ChannelListingFields.
   *
   * An HTML `data.description` (or `descriptionHtml`) that ends mid-tag or with elements still open is saved
   * and reported in `warnings` as `{ code: 'description_truncated', field, message }`: it looks cut off
   * (often a 4,000-character limit in the sending tool), and buyers see only what comes before the cut.
   */
  create(body: JsonObject & ChannelListingFields, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Up to 50 creates, one result per item (created | existing | error); `clientReferenceId` per item makes retries safe. */
  bulkCreate(
    items: Array<JsonObject & ChannelListingFields & { clientReferenceId: string }>,
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk',
      body: { items },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Edit a listing. The fields to change go in `changes` (e.g. `{ changes: { price: 24.99 } }`); `data` is
   * accepted as an alias, the name `create` / `bulkCreate` use. Sending both is a 400. A cut-off HTML
   * description comes back as a `description_truncated` entry in `warnings`, as on `create`.
   */
  update(
    id: string,
    body: JsonObject & ChannelListingFields & ({ changes: JsonObject } | { data: JsonObject }),
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/listings/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Delist from selected platforms (or all if `platforms` omitted in the body). */
  /** `platformListingIds`: end only those copies (one eBay site's copy of an item live on several). */
  delist(id: string, body: { platforms?: Platform[]; platformListingIds?: string[] } = {}, opts: IdempotencyOpts = {}) {
    const query: Record<string, unknown> = {};
    if (body.platforms) query.platforms = body.platforms;
    if (body.platformListingIds?.length) query.platformListingIds = body.platformListingIds.join(',');
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/listings/${encodeURIComponent(id)}`,
      query: Object.keys(query).length ? query : undefined,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** One marketplace copy's price, in its own currency (e.g. the ebay.com copy of a listing also on ebay.co.uk). */
  setSitePrice(id: string, platformListingId: string, price: number, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/listings/${encodeURIComponent(id)}/platform-listings/${encodeURIComponent(platformListingId)}`,
      body: { price },
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Attach a real platform listing to this listing by pasting its live URL — fetches
   *  the actual title/price/images/condition from the marketplace (not a URL-only stub). */
  importByUrl(id: string, body: { platform: string; url: string; accountSlot?: number }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/${encodeURIComponent(id)}/import-by-url`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Auto-fill empty fields on one platform tab from the master listing +
   *  AI/deterministic taxonomy resolution. Never overwrites a value already set.
   *
   *  `body.note` is the seller's own words about the item ("it's the 1968
   *  reissue, not the 1964"). It is passed to the category AND facet pickers
   *  as authoritative — a hand-made listing never went through a scan, so
   *  this is the only place to correct them before taxonomy is resolved. */
  magicFill(id: string, body: { platform: string; note?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/${encodeURIComponent(id)}/magic-fill`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Detected marketplace-drift fields for a listing — where Crossly's stored
   *  value diverges from what the platform's own detail fetch currently reports. */
  listDiscrepancies(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(id)}/discrepancies`,
    });
  }
  /** Resolve a detected discrepancy. `accept_remote`/`push_ours` apply to a
   *  'remote_drift' row (platform's live value wins, or re-push Crossly's
   *  value to the platform); `sync_from_master` applies to an
   *  'override_vs_master' row (clears the stale per-platform override so
   *  the effective value falls through to master, and re-pushes live if
   *  already published). `relist` applies to a 'remote_drift' or
   *  'sync_failed' row and is the escape hatch for a value the platform
   *  refuses to edit in place at all (e.g. Grailed will not raise a price
   *  after a price drop, for the life of the listing) — it delists and posts
   *  a fresh listing, which mints a NEW listing id and URL and loses the
   *  original's age, watchers and saves. `dismiss` applies to either — keeps
   *  it around but stops nagging unless it drifts further. */
  resolveDiscrepancy(
    id: string,
    discrepancyId: string,
    body: { action: 'accept_remote' | 'push_ours' | 'sync_from_master' | 'relist' | 'dismiss' },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/listings/${encodeURIComponent(id)}/discrepancies/${encodeURIComponent(discrepancyId)}/resolve`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Bulk listing operations ──────────────────────────────────────────────
  bulkRelist(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk-relist',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Crosspost a selection to marketplaces: `{ listingIds, platforms, filters?, confirmOverFreeQuota?, textMode?:
   * 'keep' | 'shorten_ai' | 'write_ai', policyPresetId?, drip?: { perDay, startAt, tz? }, skipListed? }`. A drip
   * schedules each listing (`schedule` in the reply) instead of a `bulkJobId`.
   */
  bulkCrosspost(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/listings/bulk-crosspost', body, ...opts });
  }
  /** Per marketplace: can `{ listingIds, filters?, platforms? }` go there, and what fixes it. Writes nothing. */
  bulkCrosspostPreflight(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/listings/bulk-crosspost/preflight', body, ...opts });
  }
  bulkDelist(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/listings/bulk-delist', body, ...opts });
  }
  bulkDelete(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/listings/bulk-delete', body, ...opts });
  }
  /**
   * Permanently delete listings. `{ listingIds, filters?, allowLive? }`.
   * Archived/sold delete freely; a live listing 409s `listings_live` (with
   * per-marketplace counts) unless `allowLive: true` — it then stays live on
   * the marketplaces and Crossly stops tracking it. Archive to delist.
   */
  bulkHardDelete(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk-hard-delete',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkUpdate(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk-update',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** bulkUpdate's rows variant: each listing its own ops, `[{ id, fields }]` (fields = bulkUpdate's `updates`). */
  bulkUpdateRows(rows: Array<{ id: string; fields: JsonObject }>, opts: IdempotencyOpts = {}) {
    return this.bulkUpdate({ rows }, opts);
  }
  bulkUpdatePreview(body: JsonObject) { // bulkUpdate's before / after + marketplace refusals; writes nothing
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/listings/bulk-update/preview', body });
  }
  bulkCheckStatus(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk-check-status',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  bulkDelistPreview(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/bulk-delist-preview',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  byIds(ids: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/listings/by-ids',
      body: { ids },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Discovery helpers (facets / ids / sku dedupe) ────────────────────
  /** Distinct brands + main categories across listings + inventory. */
  facets() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/facets' });
  }
  /** Filter → matching id list (no pagination). Drives bulk actions. */
  ids(params: { status?: string; platform?: Platform; search?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/ids', query: params });
  }
  /** Check whether a SKU is already used on one of this user's items. */
  skuExists(sku: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listings/sku-exists', query: { sku } });
  }
}

// ─── Templates and Imports (their own files) ────────────────────────────────

export { TemplatesResource } from './templates.js';
export { type CompetitorImportResult, type CompetitorRowState, type CompetitorTool, type ImportSites, ImportsResource } from './imports.js';
