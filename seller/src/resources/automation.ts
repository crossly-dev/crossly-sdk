import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type { AIImageConfigBody, AIImageConfigResult } from './ai-images.js';

export class AutomationResource {
  constructor(private http: HttpClient) {}

  listRules() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/rules' });
  }
  createRule(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/automation/rules',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  deleteRule(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/automation/rules/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Returns the live trigger/action/condition catalog. */
  getCatalog() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/catalog' });
  }

  // Recipe import/export — the file format used by the
  // github.com/crossly-dev/crossly-automations community library.
  exportRule(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/automation/rules/${encodeURIComponent(id)}/export`,
    });
  }
  exportRules() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/automation/rules/export' });
  }
  /** Back-compat alias for exportRules. */
  exportAll() {
    return this.exportRules();
  }
  importRecipes(payload: JsonObject, opts: { activate?: boolean; idempotencyKey?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/automation/rules/import',
      query: opts.activate ? { activate: true } : undefined,
      body: payload,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  validateRecipe(payload: JsonObject) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/automation/rules/validate-recipe',
      body: payload,
    });
  }

  /** Get a single automation rule by id. */
  getRule(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/automation/rules/${encodeURIComponent(id)}`,
    });
  }
  /** Full-replace update of an automation rule. */
  updateRule(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/automation/rules/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Flip an automation rule between active and inactive. */
  toggleRule(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/automation/rules/${encodeURIComponent(id)}/toggle`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Enqueue an immediate one-off run of a rule. */
  runRuleNow(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/automation/rules/${encodeURIComponent(id)}/run-now`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Recent rule + chain fire history. Filter by `ruleId` or `chainId`. */
  listRuns(params: { ruleId?: string; chainId?: string; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/automation/runs',
      query: params,
    });
  }

  /**
   * Every decision a reprice rule made — applied, held at a floor, or
   * `approval: 'pending'` for a rule with `requireApproval`. `pending: true`
   * lists only those waiting. Each event carries `currency`: what its
   * `oldPriceCents`, `newPriceCents` and `floorCents` are in (the currency of
   * the price that marketplace listing showed), or null for an event from
   * before this was recorded.
   */
  listRepriceEvents(params: { pending?: boolean; listingId?: string; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/reprice-events',
      query: { ...params, pending: params.pending === undefined ? undefined : String(params.pending) },
    });
  }
  /** Apply a pending proposal: its recorded price goes to its platform listing. Older than three days expires instead. */
  approveReprice(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/reprice-events/${encodeURIComponent(id)}/approve`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  skipReprice(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/reprice-events/${encodeURIComponent(id)}/skip`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // Repricing assignments: reprice a listing set, a saved view or a category with one strategy, on a schedule.

  /** The strategies with the settings each takes, the settings every strategy takes, check intervals, approval modes. */
  listRepricingStrategies() {
    return this.http.request<{ data: RepricingStrategyCatalog }>({ method: 'GET', path: '/v1/repricing/strategies' });
  }
  /** Every assignment with its last price move, next check and how many changes wait for approval. */
  listRepricingAssignments() {
    return this.http.request<{ data: RepricingAssignment[] }>({ method: 'GET', path: '/v1/repricing/assignments' });
  }
  createRepricingAssignment(body: RepricingAssignmentInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: RepricingAssignment }>({
      method: 'POST',
      path: '/v1/repricing/assignments',
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Any field; a new strategy starts from the params sent with it. `enabled: false` pauses it. */
  updateRepricingAssignment(id: string, body: Partial<RepricingAssignmentInput>, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: RepricingAssignment }>({
      method: 'PATCH',
      path: `/v1/repricing/assignments/${encodeURIComponent(id)}`,
      body: body as unknown as JsonObject,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Stops it; its past decisions stay in listRepriceEvents. */
  deleteRepricingAssignment(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { id: string; deleted: true } }>({
      method: 'DELETE',
      path: `/v1/repricing/assignments/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

export type RepricingStrategy = 'undercut_lowest' | 'match_market' | 'scheduled_decay' | 'raise_back' | 'sold_median';

/** What an assignment reprices. A saved view is sent by id; the server copies its filters. */
export type RepricingScopeInput =
  | { kind: 'listings'; listingIds: string[] }
  | { kind: 'category'; category: string }
  | { kind: 'saved_view'; savedViewId: string };

export interface RepricingAssignmentInput {
  name?: string;
  scope: RepricingScopeInput;
  strategy: RepricingStrategy;
  /** The strategy's settings (undercutByCents, percentOfMedian, decayPct, raisePct, percentile) + ceilingCents, minChangeCents, minSampleSize. */
  params?: Record<string, unknown>;
  floorCents?: number | null;
  breakEvenFloor?: boolean;
  approvalMode?: 'auto' | 'ask';
  checkEveryHours?: 6 | 12 | 24 | 48 | 168;
  enabled?: boolean;
}

export interface RepricingAssignment {
  id: string;
  name: string;
  scope:
    RepricingScopeInput | { kind: 'saved_view'; savedViewId: string; name?: string; filters?: Record<string, unknown> };
  scopeLabel: string;
  strategy: RepricingStrategy;
  strategyLabel: string;
  params: Record<string, unknown>;
  floorCents: number | null;
  /** What `floorCents` is in: your store currency. Null when the assignment has no floor. */
  floorCurrency?: string | null;
  breakEvenFloor: boolean;
  approvalMode: 'auto' | 'ask';
  checkEveryHours: number;
  enabled: boolean;
  workflowId: string;
  lastRunAt: string | null;
  nextCheckAt: string | null;
  lastMove: {
    eventId: string;
    listingId: string | null;
    platform: string | null;
    oldPriceCents: number | null;
    newPriceCents: number | null;
    /**
     * What both prices are in: the currency of the price that marketplace listing showed, recorded with the change.
     * Null for a change from before this was recorded. Not your store currency.
     */
    currency?: string | null;
    at: string;
  } | null;
  waiting: number;
  createdAt: string;
  updatedAt: string;
}

export interface RepricingStrategyParam {
  key: string;
  label: string;
  type: 'cents' | 'percent' | 'number' | 'integer' | 'select';
  min?: number;
  max?: number;
  default?: number | string;
  options?: Array<{ value: string; label: string }>;
  description?: string;
}

export interface RepricingStrategyCatalog {
  items: Array<{
    kind: RepricingStrategy;
    label: string;
    description: string;
    usesComps: boolean;
    direction: 'down' | 'up' | 'both';
    params: RepricingStrategyParam[];
  }>;
  common: RepricingStrategyParam[];
  checkEveryHours: number[];
  approvalModes: string[];
}

// Workflows: `WorkflowsResource` in ./workflows.ts (the /v1/workflows engine API, docs/WORKFLOWS.md §11).
// The /v1/workflow-chains client that lived here is gone; chains are workflows.

// ─── Notification integrations (Slack / Discord / Webhook) ──────────────────

export class SourcingResource {
  constructor(private http: HttpClient) {}

  /** List parsed sourcing receipts in this user's ledger. */
  listReceipts() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/sourcing/receipts' });
  }
  /**
   * What buyers looked for on other sites that Crossly did not have.
   *
   * The one market signal a crossposting tool cannot get from its own sellers:
   * every other number here — what sold, what is listed, what a comp fetched —
   * is a record of things somebody already decided to buy. This is demand that
   * went unmet, keyed to a checksummed identifier rather than a fuzzy title.
   *
   * Ranked by MISSES, not by looks. An item we stock and sell well would top a
   * looks-ranked list forever and is the least actionable row on it.
   * `medianPageCents` is what the retailers were charging — the number to
   * source against.
   *
   * Aggregate and anonymous. There is no per-buyer view of this and there will
   * not be one.
   */
  demand(params: { days?: number; minLooks?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/sourcing/demand',
      query: params,
    });
  }

  /**
   * The same demand, narrowed to what YOU can act on today.
   *
   *   'in_stock'    — you are holding one and people are hunting for it
   *   'sold_before' — you have sold one, so you know the source and the margin
   *
   * Joined on a barcode both sides carry, never on a title: telling somebody
   * seven people want their item on the strength of a fuzzy match is a
   * sourcing decision made on a coincidence.
   */
  myDemand(params: { days?: number; minLookers?: number; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/sourcing/demand/mine',
      query: params,
    });
  }

  /**
   * Price a retail product link: the product behind it (Amazon, Walmart, Target, Best Buy, any Shopify store and
   * ~190 more stores; other sites through their own product tags), its resale comps on every marketplace, and per
   * marketplace the median resale price, that platform's selling fees, what you keep and the profit against the
   * store price (`estimates`, best first; `bestProfitCents`). A link that cannot be read fails with
   * `error.code` one of `invalid_link`, `not_a_product_page`, `unsupported_store`, `product_not_found`,
   * `store_unavailable`.
   */
  link(body: { url: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/sourcing/link',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Append a parsed receipt to the sourcing ledger (capped at 200 entries). */
  logReceipt(
    body: {
      vendor: string | null;
      dateIso: string | null;
      items: Array<{ description: string; priceCents: number }>;
      sourceImageUrl: string | null;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/sourcing/receipts',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

export class AIResource {
  constructor(private http: HttpClient) {}
  enhanceListing(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/enhance-listing',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  extractReceipt(body: { imageUrl?: string; imageBase64?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/extract-receipt',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  categorizeFromImage(body: { imageUrl?: string; imageBase64?: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/categorize-from-image',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── BYO-key plumbing ──────────────────────────────────────────────────
  /** Current BYO-key state: which providers have keys, which is active, capability flags. */
  status() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/ai/status' });
  }
  /** Static catalog of supported AI providers. No auth needed. */
  providers() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/ai/providers' });
  }
  /** Save an encrypted BYO-key for an AI provider (also activates it). */
  setKey(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: '/v1/ai/key',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Remove the saved BYO-key for one provider. */
  deleteKey(opts: IdempotencyOpts & { provider?: string } = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: '/v1/ai/key',
      query: opts.provider ? { provider: opts.provider } : undefined,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Choose the AI image provider/model (for `listings.generateImage`), independently of the text provider. */
  setImageConfig(body: AIImageConfigBody, opts: IdempotencyOpts = {}) {
    return this.http.request<AIImageConfigResult>({
      method: 'PUT',
      path: '/v1/ai/image-config',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Live-ping a candidate BYO-key to check validity before saving. */
  testKey(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/test-key',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Content generation ───────────────────────────────────────────────
  enhanceTitle(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/enhance-title',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  enhanceDescription(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/enhance-description',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  generateListing(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/generate-listing',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  magicListing(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/magic-listing',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  help(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/help',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  categorize(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/ai/categorize',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Draft store copy on your AI key (spec IN7): ad copy, brand copy, policy wording or lookbook copy, written only
   * from the facts you pass. Drafts only; nothing is saved. A scope switched off in Settings > Integrations is a 422.
   */
  copy(
    body: {
      action: 'ads-copy' | 'branding-copy' | 'policy-wording' | 'lookbook-copy' | 'email-copy';
      kind: string;
      facts?: Record<string, string>;
      current?: string | null;
      tone?: 'friendly' | 'professional' | 'playful' | 'minimal' | null;
      variants?: number;
      maxChars?: number;
    },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<{ variants: string[]; dropped: number }>({
      method: 'POST',
      path: '/v1/ai/copy',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

// ─── Tax + mileage ──────────────────────────────────────────────────────────
