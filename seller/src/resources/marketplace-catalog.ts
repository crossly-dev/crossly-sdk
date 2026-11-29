/**
 * Marketplaces as the Platforms page shows them (spec CN2), "Connect with your own app", and the StockX catalog
 * a StockX listing is picked from.
 *
 *   client.marketplaces.list()                     GET    /v1/platforms
 *   client.marketplaces.ownApps()                  GET    /v1/connections/own-apps
 *   client.marketplaces.saveOwnApp(platform, b)    PUT    /v1/connections/own-apps/:platform
 *   client.marketplaces.removeOwnApp(platform)     DELETE /v1/connections/own-apps/:platform
 *   client.marketplaces.stockxSearch(q)            GET    /v1/stockx/catalog
 *   client.marketplaces.stockxVariants(productId)  GET    /v1/stockx/catalog/:productId/variants
 *   client.marketplaces.stockxMarketData(p, v)     GET    /v1/stockx/catalog/:productId/variants/:variantId/market-data
 *
 * Every marketplace is in exactly one of three states: `connect`, `own_app` (connect with your own developer
 * app or seller keys) or `coming_soon`. There is no request-access state.
 */
import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  DeleteConnectionOwnAppResponse,
  GetStockxCatalogResponse,
  GetStockxCatalogVariantMarketDataResponse,
  ListConnectionOwnAppsResponse,
  ListStockxCatalogVariantsResponse,
  UpdateConnectionOwnAppResponse,
} from '../generated/api-types.js';

export type MarketplaceAvailability = 'connect' | 'own_app' | 'coming_soon';

export interface MarketplaceRow {
  id: string;
  name: string;
  track: 'api' | 'cookie';
  availability: MarketplaceAvailability;
  /** The button label: "Connect", "Connect with your own app" or "Coming soon". */
  action: string;
  /** Small capability notes ("Beta", "Listing soon"), only when a verb is genuinely not wired. */
  chips: Array<{ id: string; label: string; detail: string }>;
  multiAccount: boolean;
  /** How an own_app marketplace connects: a saved developer app, or the seller's own keys. */
  ownApp: 'developer_app' | 'seller_keys' | null;
  connectFlow: string;
}

export interface SaveOwnAppBody {
  clientId: string;
  /** Required the first time; omit to keep the saved one. */
  clientSecret?: string;
  /** Public app parameters (TikTok Shop `service_id`). */
  params?: Record<string, string>;
  /** Secret app parameters (StockX `api_key`); omit one to keep the saved value. */
  secretParams?: Record<string, string>;
}

export class MarketplaceCatalogResource {
  constructor(private http: HttpClient) {}

  /** Every connectable marketplace with its availability state and capability chips. */
  list() {
    return this.http.request<{ data: MarketplaceRow[] }>({ method: 'GET', path: '/v1/platforms' });
  }

  /** The marketplaces that take your own developer app, and what you saved (never secrets). */
  ownApps() {
    return this.http.request<ListConnectionOwnAppsResponse>({ method: 'GET', path: '/v1/connections/own-apps' });
  }

  /** Save your own developer app; then `connections.oauthInitUrl(platform)` authorizes on it. */
  saveOwnApp(platform: string, body: SaveOwnAppBody, opts: IdempotencyOpts = {}) {
    return this.http.request<UpdateConnectionOwnAppResponse>({
      method: 'PUT',
      path: `/v1/connections/own-apps/${encodeURIComponent(platform)}`,
      body: { ...body },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Remove your own app; connections it authorized are switched off. */
  removeOwnApp(platform: string, opts: IdempotencyOpts = {}) {
    return this.http.request<DeleteConnectionOwnAppResponse>({
      method: 'DELETE',
      path: `/v1/connections/own-apps/${encodeURIComponent(platform)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Search the StockX catalog (style code, SKU or words). */
  stockxSearch(q: string, params: { page?: number; pageSize?: number } = {}) {
    return this.http.request<GetStockxCatalogResponse>({
      method: 'GET',
      path: '/v1/stockx/catalog',
      query: { q, ...params },
    });
  }

  /** The sizes of a StockX product; put the picked `variantId` with the `productId` in platformOverrides.stockx. */
  stockxVariants(productId: string) {
    return this.http.request<ListStockxCatalogVariantsResponse>({
      method: 'GET',
      path: `/v1/stockx/catalog/${encodeURIComponent(productId)}/variants`,
    });
  }

  /** Lowest ask, highest bid and suggested prices for one StockX size. */
  stockxMarketData(productId: string, variantId: string, params: { currency?: string } = {}) {
    return this.http.request<GetStockxCatalogVariantMarketDataResponse>({
      method: 'GET',
      path: `/v1/stockx/catalog/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}/market-data`,
      query: params,
    });
  }
}
