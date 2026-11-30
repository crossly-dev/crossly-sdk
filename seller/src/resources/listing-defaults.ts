import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

/** How the AI writes the store's listings. */
export type ListingAiTone = 'neutral' | 'friendly' | 'professional' | 'humorous';
export type ListingAiLength = 'standard' | 'concise';
/** crop = fill the frame; pad_white / pad_black = the whole photo with a border; none = as uploaded. */
export type ListingPhotoFit = 'none' | 'crop' | 'pad_white' | 'pad_black';

export interface ListingAiTemplateInput {
  /** Omit on a new template: the api gives it one. */
  id?: string;
  /** At most 60 characters. */
  name: string;
  /** At most 10,000 characters. */
  prompt: string;
}

export interface ListingDefaultsInput {
  /** Merged one level deep: `{ ai: { tone: 'friendly' } }` keeps the rest. */
  ai?: {
    tone?: ListingAiTone;
    length?: ListingAiLength;
    /** Fill with AI writes the optional details too (material, style, package…). */
    fillOptionalFields?: boolean;
    /** The seller's own instructions per field (title / condition 1,000 characters, description 10,000). */
    instructions?: { title?: string; description?: string; condition?: string };
    /** Replaces the list: at most 10 named prompts picked in Fill with AI. */
    templates?: ListingAiTemplateInput[];
  };
  /** Appended to every published description; '' = none. */
  descriptionFooter?: string;
  /** Replaces the map: a marketplace's own footer (`{ ebay: '…' }`), used instead of `descriptionFooter`. */
  marketplaceFooters?: Record<string, string>;
  /** Marketplace ids a new listing starts switched on for; [] = every listable one. */
  defaultMarketplaces?: string[];
  /**
   * Replaces the map: how each marketplace's photos are fitted to its frame when published (`{ depop: 'crop',
   * poshmark: 'pad_white' }`); a marketplace left out, or 'none', gets its photos as uploaded.
   */
  photoFit?: Record<string, ListingPhotoFit>;
  /** Days listed after which a live listing shows as stale (1–3650). */
  staleAfterDays?: number;
  /** A listing without a SKU is a listing issue. */
  requireSku?: boolean;
  /** The `version` you read; a newer stored one refuses the save (409). */
  expectedVersion?: number;
}

// ─── Listing defaults ───────────────────────────────────────────────────────
//
// Settings › Listing defaults of the store (X-Storefront-Id, else the default store): the AI's tone, length and
// per-field instructions, prompt templates, the description footer (and one per marketplace) every publish ends
// with, the marketplaces a new listing starts on, and how each marketplace's photos are fitted (`photoFit`).

export class ListingDefaultsResource {
  constructor(private http: HttpClient) {}

  /** The store's listing defaults. Envelope: `{ data }`. */
  get() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/listing-defaults' });
  }

  /** Change only the fields sent. Envelope: `{ data }` (the saved listing defaults). */
  update(body: ListingDefaultsInput, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'PUT', path: '/v1/listing-defaults', body, idempotencyKey: opts.idempotencyKey });
  }
}
