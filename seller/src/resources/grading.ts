import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type { IdResponse, OkResponse } from '../generated/api-types.js';

// ─── Crossly Grading ────────────────────────────────────────────────────────
//
// A Grading Run is one bulk submission Crossly sends to a grader at one tier.
// Reserving a slot is free; when the run reaches the grader's minimum by its
// cutoff it LOCKS and every reserved card is charged on the seller's saved
// card. A run that misses rolls its cards into the next open run (or releases
// them) and nothing is charged. (Direct, a card sent on the seller's own grader
// account, was removed: grading only goes through Crossly. Old Direct rows
// still list with mode 'direct'.)

export type GradingSubmissionStatus =
  | 'reserved'
  | 'charged'
  | 'shipped_to_hub'
  | 'received'
  | 'prescreen_failed'
  | 'at_grader'
  | 'graded'
  | 'returning'
  | 'returned'
  | 'vaulted'
  | 'released'
  | 'refunded';

export type GradingMissMode = 'roll_over' | 'release';
/**
 * @deprecated `'return'` (send the graded card back to you) is no longer offered. Crossly still accepts it from an
 * old caller and stores `'vault'`. Send `'vault'`, then ship the card home from the vault after it is graded.
 */
export type DeprecatedGradingReturnMode = 'return';
/**
 * Where a graded card goes: always `'vault'`, the Crossly vault (ship it home from the vault afterwards).
 * `'return'` still compiles for old callers and is stored as `'vault'` (see {@link DeprecatedGradingReturnMode}).
 */
export type GradingReturnMode = 'vault' | DeprecatedGradingReturnMode;

export interface GradingRun {
  id: string;
  graderSlug: string;
  graderName: string;
  tierSlug: string;
  tierName: string;
  /** Per card at the grader, in cents. */
  priceCents: number;
  /** Crossly's handling fee per card, in cents. */
  handlingCents: number;
  /** Shipping for the whole run, in cents, split over its cards. */
  shippingCents: number;
  minCards: number;
  capacity: number;
  held: number;
  cutoffAt: string;
  status: string;
  /** Against sending the same card alone at the grader's cheapest single-card tier, in cents. */
  savingsCents: number | null;
  note: string | null;
}

export interface GradingRate {
  graderSlug: string;
  graderName: string;
  tierSlug: string;
  tierName: string;
  /** Per card, in cents. null = the grader has paused this tier. */
  priceCents: number | null;
  minCards: number;
  maxDeclaredCents: number | null;
  source: string;
}

export interface GradingInfo {
  graderSlug: string;
  grade: string;
  qualifier?: string;
  sealGrade?: string;
  certNumber?: string;
  gradeKey: string;
  verifiedAt?: string;
}

export interface GradingSubmission {
  id: string;
  mode: 'run' | 'direct';
  runId: string | null;
  runCutoffAt: string | null;
  runStatus: string | null;
  graderSlug: string;
  graderName: string;
  tierSlug: string | null;
  inventoryItemId: string | null;
  title: string;
  declaredValueCents: number;
  prescreen: boolean;
  status: GradingSubmissionStatus;
  missMode: string;
  returnMode: string;
  chargedCents: number;
  refundedCents: number;
  /** The label to mail the card to the hub, once the run has locked. */
  inboundLabelUrl: string | null;
  inboundTracking: string | null;
  returnTracking: string | null;
  prescreenNote: string | null;
  grading: GradingInfo | null;
  certVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GradingWorth {
  inventoryItemId: string;
  title: string;
  /** No catalog match = no market values; the costs are still there. */
  matched: boolean;
  graders: Array<{
    graderSlug: string;
    graderName: string;
    via: 'run' | 'single';
    runId: string | null;
    rawCents: number | null;
    costCents: number;
    outcomes: Array<{ gradeKey: string; cents: number; gainCents: number | null }>;
    breakEvenGradeKey: string | null;
  }>;
}

export interface ReserveGradingSlotBody {
  inventoryItemId?: string | null;
  /** Required when no inventoryItemId is given. */
  title?: string | null;
  /** What the card is worth, in cents. Some tiers cap it. */
  declaredValueCents: number;
  /** A person checks centering and surface first, for a fee. */
  prescreen?: boolean;
  missMode?: GradingMissMode;
  returnMode?: GradingReturnMode;
}


export type CertLookup = { found: false } | { found: true; [key: string]: unknown };

/**
 * The store a card belongs to (sent as `X-Storefront-Id`): cards are per
 * storefront. Omitted: the client's `storefrontId`, else the default store.
 */
export interface GradingStoreOpts {
  storefrontId?: string;
}

/** The Vault's grading settings (spec CN5): the defaults a new reservation starts with. */
export interface GradingSettings {
  /** null = ask each time. */
  defaultGrader: string | null;
  /** If a run doesn't fill: roll the card into the next run, or release the slot. */
  defaultMissMode: GradingMissMode;
  /** Always `vault`: every graded slab goes into the Crossly vault. */
  defaultReturnMode: 'vault';
  /** A person checks centering and surface before the grader sees it. */
  defaultPrescreen: boolean;
}

/** A settings update: any subset. `defaultReturnMode` takes `'vault'` (an old `'return'` is stored as `'vault'`). */
export type UpdateGradingSettingsBody = Partial<Omit<GradingSettings, 'defaultReturnMode'>> & {
  defaultReturnMode?: GradingReturnMode;
};

export class GradingResource {
  constructor(private http: HttpClient) {}

  /** Runs taking reservations now. `meta.open` is false while runs are switched off. */
  listRuns() {
    return this.http.request<{ data: GradingRun[]; meta?: { open?: boolean } }>({
      method: 'GET',
      path: '/v1/grading/runs',
    });
  }

  /**
   * The price book: every grader, its services (per-card price, minimum cards, max declared value, turnaround),
   * its add-ons and Crossly's handling. Submissions price from it (`client.vaultMarkets.gradingOrders`).
   */
  priceBook() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/grading/price-book' });
  }

  /** Every grader and tier Crossly can send to. */
  rateCard() {
    return this.http.request<{ data: GradingRate[] }>({ method: 'GET', path: '/v1/grading/rate-card' });
  }

  /** Your cards out for grading, newest first. `active: true` keeps only those in flight. */
  listSubmissions(params: { active?: boolean } = {}, opts: GradingStoreOpts = {}) {
    const query = params.active == null ? {} : { active: params.active ? '1' : '0' };
    return this.http.request<{ data: GradingSubmission[] }>({
      method: 'GET',
      path: '/v1/grading/submissions',
      query,
      storefrontId: opts.storefrontId,
    });
  }

  /** Worth grading? Raw value vs each grade's value at each grader, against the cost. */
  worth(inventoryItemId: string) {
    return this.http.request<{ worth: GradingWorth }>({
      method: 'GET',
      path: `/v1/grading/worth/${encodeURIComponent(inventoryItemId)}`,
    });
  }

  /**
   * Hold a slot in a run. Charged only if the run locks. Needs a full-access
   * token, and an idempotencyKey derived from the card (reuse it on retries).
   */
  reserve(runId: string, body: ReserveGradingSlotBody, opts: IdempotencyOpts & GradingStoreOpts = {}) {
    return this.http.request<IdResponse>({
      method: 'POST',
      path: `/v1/grading/runs/${encodeURIComponent(runId)}/reserve`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Pull a reserved card out of its run. Only while it is still reserved. */
  cancel(submissionId: string, opts: GradingStoreOpts = {}) {
    return this.http.request<OkResponse>({
      method: 'POST',
      path: `/v1/grading/submissions/${encodeURIComponent(submissionId)}/cancel`,
      storefrontId: opts.storefrontId,
    });
  }

  /** You mailed a charged card to the hub. */
  markShipped(submissionId: string, body: { tracking?: string | null } = {}, opts: GradingStoreOpts = {}) {
    return this.http.request<OkResponse>({
      method: 'POST',
      path: `/v1/grading/submissions/${encodeURIComponent(submissionId)}/shipped`,
      body,
      storefrontId: opts.storefrontId,
    });
  }


  /** Look a cert number up with its grader. */
  verifyCert(body: { graderSlug: string; certNumber: string }) {
    return this.http.request<CertLookup>({ method: 'POST', path: '/v1/grading/verify-cert', body });
  }

  /** Your grading defaults (spec CN5). */
  getSettings() {
    return this.http.request<{ data: GradingSettings }>({ method: 'GET', path: '/v1/grading/settings' });
  }

  /** Change any of your grading defaults; logged to Activity. Returns the saved defaults. */
  updateSettings(body: UpdateGradingSettingsBody) {
    return this.http.request<{ data: GradingSettings }>({ method: 'PUT', path: '/v1/grading/settings', body });
  }
}
