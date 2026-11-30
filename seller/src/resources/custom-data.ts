import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/**
 * Custom channels and custom listing fields, per store (`storefrontId`, else the client's store, else the default
 * store), over /api/v1/custom-channels, /api/v1/custom-fields and /api/v1/listings/:id/custom-*.
 */

/** A marketplace or shop Crossly has no integration for, whose listing status the seller sets by hand. */
export interface CustomChannel {
  id: string;
  name: string;
  /** `#rrggbb`, or null for the neutral chip. */
  iconColor: string | null;
  /** e.g. `https://sellercentral.amazon.com/inventory?sku={sku}`; tokens {sku} and {listing_id}. */
  urlTemplate: string | null;
  /** The platform key its listing rows and sales carry: `custom:<id>`. */
  platform: string;
  storefrontId: string;
  listingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomChannelInput {
  name: string;
  iconColor?: string | null;
  urlTemplate?: string | null;
}

export type CustomFieldType = 'text' | 'number' | 'select' | 'date';

/** A store's own listing field. `key` is the `cf` filter and `custom_<key>` CSV name; key and type are fixed. */
export interface CustomField {
  id: string;
  key: string;
  label: string;
  type: CustomFieldType;
  options: string[];
  showInGrid: boolean;
  position: number;
  storefrontId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomFieldInput {
  key: string;
  label: string;
  type: CustomFieldType;
  /** A select's choices (required for a select). */
  options?: string[];
  showInGrid?: boolean;
  position?: number;
}

export interface CustomFieldPatch {
  label?: string;
  options?: string[];
  showInGrid?: boolean;
  position?: number;
}

export type CustomChannelStatus = 'listed' | 'sold' | 'ended';

export interface ListingCustomChannel {
  channelId: string;
  name: string;
  iconColor: string | null;
  platform: string;
  /** null = the listing is not on this channel. */
  status: CustomChannelStatus | null;
  url: string | null;
  price: number | null;
  platformListingId: string | null;
  soldAt: string | null;
  updatedAt: string | null;
}

export interface ListingCustomData {
  listingId: string;
  /** Values by field key (set ones only). */
  values: Record<string, string>;
  fields: CustomField[];
  channels: ListingCustomChannel[];
}

export interface ListingCustomChannelResult {
  channel: ListingCustomChannel;
  /** The manual sale a first `sold` recorded; null when nothing was recorded. */
  sale: { saleId: string; orderId: string; delistJobsCreated: number } | null;
}

export class CustomChannelsResource {
  constructor(private http: HttpClient) {}

  list(opts: StoreOpts = {}) {
    return this.http.request<{ data: CustomChannel[] }>({ method: 'GET', path: '/v1/custom-channels', storefrontId: opts.storefrontId });
  }

  get(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: CustomChannel }>({
      method: 'GET',
      path: `/v1/custom-channels/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }

  create(body: CustomChannelInput, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: CustomChannel }>({
      method: 'POST',
      path: '/v1/custom-channels',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  update(id: string, body: Partial<CustomChannelInput>, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: CustomChannel }>({
      method: 'PATCH',
      path: `/v1/custom-channels/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Listings' live and ended rows on it go; sold rows stay as sale history. */
  delete(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: { deleted: true; id: string; removedListings: number } }>({
      method: 'DELETE',
      path: `/v1/custom-channels/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Mark a listing listed / sold / ended there. A first `sold` records a manual sale and ends it elsewhere. */
  setListing(
    listingId: string,
    channelId: string,
    body: { status: CustomChannelStatus; url?: string | null; price?: number | null },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<{ data: ListingCustomChannelResult }>({
      method: 'PUT',
      path: `/v1/listings/${encodeURIComponent(listingId)}/custom-channels/${encodeURIComponent(channelId)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

export class CustomFieldsResource {
  constructor(private http: HttpClient) {}

  list(opts: StoreOpts = {}) {
    return this.http.request<{ data: CustomField[] }>({ method: 'GET', path: '/v1/custom-fields', storefrontId: opts.storefrontId });
  }

  get(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: CustomField }>({
      method: 'GET',
      path: `/v1/custom-fields/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }

  create(body: CustomFieldInput, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: CustomField }>({
      method: 'POST',
      path: '/v1/custom-fields',
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  update(id: string, body: CustomFieldPatch, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: CustomField }>({
      method: 'PATCH',
      path: `/v1/custom-fields/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Every listing's value of it goes too. */
  delete(id: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: { deleted: true; id: string; removedValues: number } }>({
      method: 'DELETE',
      path: `/v1/custom-fields/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** A listing's channel rows and field values. */
  forListing(listingId: string) {
    return this.http.request<{ data: ListingCustomData }>({
      method: 'GET',
      path: `/v1/listings/${encodeURIComponent(listingId)}/custom-data`,
    });
  }

  /** Set a listing's values by key; null or '' clears one. Keys not sent are kept. */
  setValues(listingId: string, values: Record<string, string | number | null>, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: ListingCustomData }>({
      method: 'PUT',
      path: `/v1/listings/${encodeURIComponent(listingId)}/custom-fields`,
      body: { values },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
