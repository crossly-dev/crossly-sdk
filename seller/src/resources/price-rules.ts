import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** 'none' | '99' | '95' | 'whole' — always rounds UP so a rule never undercuts its own markup. */
export type PriceRuleRounding = 'none' | '99' | '95' | 'whole';

/**
 * 'adjust' (default) = the percent / fixed adjustment; 'net_equalize' = the platform lists at the price whose payout
 * after its fees equals the payout of the main price on `primaryPlatform` (percent / fixed ignored; currency,
 * rounding and floor/ceiling still apply).
 */
export type PriceRuleMode = 'adjust' | 'net_equalize';

/**
 * A per-channel price rule. Evaluation order: a per-listing per-platform
 * price override wins outright; otherwise the master price is converted to
 * `targetCurrency` at the ECB rate × (1 + fxBufferPercent/100), then
 * × (1 + adjustPercent/100), then + adjustFixed, then rounded, then clamped
 * to maxPrice then minPrice (the floor wins). adjustFixed / minPrice /
 * maxPrice are in the output currency.
 */
export interface PriceRule {
  id: string;
  platform: string;
  /** One of your accounts on the platform; null = every account. */
  accountSlot: number | null;
  /** Category branch ("Women > Shoes"), case-insensitive prefix; null = every category. */
  categoryPrefix: string | null;
  enabled: boolean;
  adjustPercent: number | null;
  adjustFixed: number | null;
  rounding: PriceRuleRounding;
  minPrice: number | null;
  maxPrice: number | null;
  /** ISO 4217; null = list in the listing's own currency. */
  targetCurrency: string | null;
  fxBufferPercent: number;
  /** Present only on a net_equalize rule. */
  mode?: 'net_equalize';
  /** net_equalize: the marketplace whose payout this platform's price matches. */
  primaryPlatform?: string;
  createdAt: string;
  updatedAt: string;
}

/** Create-or-replace body. The scope (platform, accountSlot, categoryPrefix) identifies the rule. */
export interface PriceRuleUpsert {
  platform: string;
  accountSlot?: number | null;
  categoryPrefix?: string | null;
  enabled?: boolean;
  adjustPercent?: number | null;
  adjustFixed?: number | null;
  rounding?: PriceRuleRounding;
  minPrice?: number | null;
  maxPrice?: number | null;
  targetCurrency?: string | null;
  fxBufferPercent?: number;
  mode?: PriceRuleMode;
  /** Required with mode 'net_equalize'. */
  primaryPlatform?: string | null;
}

export type PriceRuleUpdate = Omit<PriceRuleUpsert, 'platform' | 'accountSlot' | 'categoryPrefix'>;

/** Preview input: a saved listing, unsaved values, or both (explicit values win). */
export interface PriceRulePreviewInput {
  platforms: string[];
  listingId?: string;
  price?: number | string;
  currency?: string | null;
  category?: unknown;
  platformOverrides?: Record<string, Record<string, unknown>>;
  accountSlot?: number;
  /** A pricing policy body to preview instead of your saved policies (e.g. `{ mode: 'net_equalize', primaryPlatform: 'ebay' }`). */
  policy?: Record<string, unknown>;
}

export interface ChannelPricePreview {
  platform: string;
  source: 'override' | 'ruled' | 'unruled' | 'refused';
  price: number | null;
  currency: string | null;
  ruleId: string | null;
  steps: Array<Record<string, unknown>>;
  message: string | null;
  /** The platform's fee on `price`, and the payout after it, in `currency`; null without a price. */
  fee: number | null;
  net: number | null;
}

// ─── Channel price rules (markup, rounding, floors, automatic FX) ──────────

export class PriceRulesResource {
  constructor(private http: HttpClient) {}

  /** List your price rules, optionally for one platform. Envelope: `{ data }`. */
  list(params: { platform?: string } = {}) {
    return this.http.request<{ data: PriceRule[] }>({
      method: 'GET',
      path: '/v1/price-rules',
      query: params,
    });
  }
  /** Create the rule for this scope, or replace the one already there (201 created / 200 replaced). */
  upsert(body: PriceRuleUpsert, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceRule>({
      method: 'PUT',
      path: '/v1/price-rules',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  update(id: string, body: PriceRuleUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<PriceRule>({
      method: 'PATCH',
      path: `/v1/price-rules/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/price-rules/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** The price each platform would list at — the same computation publish uses. Envelope: `{ data }`. */
  preview(body: PriceRulePreviewInput) {
    return this.http.request<{ data: ChannelPricePreview[] }>({
      method: 'POST',
      path: '/v1/price-rules/preview',
      body,
    });
  }
}
