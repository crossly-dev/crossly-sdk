import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type {
  CreateDetectedEventRuleCopyResponse,
  CreateDetectedEventRuleCopyResponseData,
  CreateDetectedEventStartingPointPreviewResponse,
  CreateDetectedEventStartingPointPreviewResponseData,
  GetDetectedEventStartingPointResponse,
} from '../generated/api-types.js';

/**
 * The Detected-Event Matrix's wire types, kept loose on purpose: the full contract (every axis, condition field and
 * action param) lives in the server's shared package and grows; these name what a client reads and writes.
 */
/** `dismissed`: an ask the seller closed without acting. */
export type DetectedEventStatus =
  | 'acted'
  | 'held'
  | 'asked'
  | 'confirmed'
  | 'ignored'
  | 'undone'
  | 'failed'
  | 'dismissed';
export type DetectedEventStatusFilter = DetectedEventStatus | 'received' | 'corrected';
export type DetectionExecutionMode = 'direct' | 'relay' | 'ask' | 'skip';

/** One action: `{ type, params? }` (e.g. `{ type: 'record_sale' }`, `{ type: 'notify', params: { urgency: 'high' } }`). */
export interface DetectionActionInput {
  type: string;
  params?: Record<string, unknown>;
}

/** Condition AST over event axes: `{ and }`, `{ or }`, `{ not }`, `{ const }`, or `{ field, op, value? }`. */
export type DetectionCondition =
  | { and: DetectionCondition[] }
  | { or: DetectionCondition[] }
  | { not: DetectionCondition }
  | { const: boolean }
  | { field: string; op: string; value?: unknown; orMissing?: boolean };

export interface DetectionRuleInput {
  name: string;
  enabled?: boolean;
  /** Evaluation position, lowest first. Omit on create to auto-place most-specific-first. */
  order?: number;
  filter: {
    kinds: string[];
    platforms?: string[];
    accounts?: string[];
    apps?: string[];
    tags?: string[];
    itemIds?: string[];
  };
  when?: DetectionCondition;
  then: DetectionActionInput[];
  else?: DetectionActionInput[];
  continue?: boolean;
  allowWeakEvidence?: boolean;
  loosen?: { backfill?: boolean; staleCatchUp?: boolean };
  target?: { pick: 'best' } | { pick: 'best_if_margin'; margin: number } | { pick: 'ask_on_tie' };
  candidatePool?: { statuses: string[]; minStock: number; platforms?: string[]; imagePass?: boolean };
  /** Client-owned data stored with the rule as is (the dashboard grid keeps `meta.grid` here). */
  meta?: Record<string, unknown>;
}

export interface DetectionRule extends DetectionRuleInput {
  /** A uuid, or `default:<key>` for a shipped default. */
  id: string;
  enabled: boolean;
  order: number;
  source?: 'seller' | 'default' | 'legacy';
  defaultKey?: string;
}

export interface DetectionPlanStep {
  action: string;
  target: string;
  targetLabel: string;
  verb?: string;
  mode: DetectionExecutionMode | null;
  subRuleIndex?: number | null;
}

export interface DetectionGuardNote {
  guard: string;
  message: string;
  held: string[];
  loosen: string | null;
}

export interface DetectionSimulation {
  resolution: {
    matched: { ruleId: string; branch: 'then' | 'else'; actions: DetectionActionInput[] }[];
    winnerId: string | null;
    shadowed: { ruleId: string; by: string }[];
    trace: { ruleId: string; outcome: string }[];
  };
  guards: { actions: DetectionActionInput[]; notes: DetectionGuardNote[] };
  plan: DetectionPlanStep[];
}

export interface DetectedEventRecord {
  id: string;
  /** Every axis the rules saw (kind, channel, timing, actor, scope, match, item, siblings, payload…). */
  event: Record<string, unknown> & { kind: string };
  status: DetectedEventStatus;
  ruleId: string | null;
  ruleName: string | null;
  reports: {
    id: string;
    channel: string;
    receivedAt: string;
    correlation: 'exact' | 'fuzzy' | 'first';
    score?: number | null;
    enriched?: string[];
    contradicts: boolean;
  }[];
  guards: DetectionGuardNote[];
  plan: DetectionPlanStep[];
  actions: {
    id: string;
    type: string;
    targetLabel: string;
    mode: DetectionExecutionMode | null;
    outcome: 'done' | 'failed' | 'skipped' | 'pending' | 'asked' | 'undone';
    detail?: string | null;
    reversible: boolean;
  }[];
  canConfirm: boolean;
  canUndo: boolean;
  candidateTitles?: Record<string, string>;
  title?: string | null;
  /** A row from before the rules update (the event-policy log): read-only, no actions. */
  legacy?: boolean;
  dismissedAt?: string | null;
  orderId?: string | null;
  createdAt: string;
}

export interface DetectionImpactReport {
  since: string;
  scanned: number;
  changed: number;
  truncated: boolean;
  items: {
    eventId: string;
    kind: string;
    platform: string;
    title: string | null;
    createdAt: string;
    recorded: { ruleId: string | null; status: string };
    before: { ruleId: string | null; actions: string[] };
    after: { ruleId: string | null; actions: string[] };
    changed: boolean;
  }[];
}

// ─── Situations, the Overview and starting points (per store) ─────────────────────────────────────────────

export type DetectionTopic = 'sales' | 'orders' | 'listings' | 'buyers' | 'account';
export type DetectionStartingPoint = 'hands_on' | 'balanced' | 'hands_off';

/** A complete rule body offered for a situation (the recommended one first). Pick one: PUT it to default:<key>. */
export interface DetectionChoiceCard {
  id: string;
  label: string;
  description: string;
  recommended: boolean;
  body: Omit<DetectionRuleInput, 'name' | 'order' | 'meta'>;
}

export interface DetectionSituation {
  /** The default key (the rule `default:<key>`). */
  key: string;
  topic: DetectionTopic;
  topicLabel: string;
  title: string;
  /** A headline row of the Overview. */
  common: boolean;
  /** Explained only, never changed (Crossly's own change coming back). */
  readOnly: boolean;
  /** Why the recommended default is what it is. */
  why: string | null;
  /** `default.<key>`. */
  ruleRef: string;
  choices: DetectionChoiceCard[];
}

export interface DetectionRuleDetail {
  rule: DetectionRule;
  /** A stored id, or `default.<key>`. */
  ref: string;
  situation: DetectionSituation | null;
  /** The choice card the rule is, or 'custom'. */
  choice: string;
}

export interface DetectedEventsOverview {
  situations: {
    key: string;
    topic: DetectionTopic;
    title: string;
    common: boolean;
    readOnly: boolean;
    /** What happens today, in words. */
    sentence: string;
    ruleRef: string;
    /** Differs from the recommended default. */
    changed: boolean;
    /** Narrower rules (one marketplace, account or app) that decide it differently there. */
    overrides: { ruleRef: string; scopeLabel: string; sentence: string }[];
  }[];
  headlines: Record<DetectionTopic, string[]>;
  startingPoint: DetectionStartingPoint | 'custom';
  ownRules: number;
  needsYou: number;
  tuned: number;
}

export type DetectionStartingPointPreview = CreateDetectedEventStartingPointPreviewResponseData;

export type DetectionCopyRuleResult = CreateDetectedEventRuleCopyResponseData;

type RuleList = { data: DetectionRule[]; pagination: { limit: number; nextCursor: null; hasMore: false } };

/**
 * Detected events: the seller's detection rules (first match top-down, the shipped defaults below them), the
 * simulator, and every event Crossly detected with what it did. Reading rules needs `orders:read`, the events feed
 * `activity:read`, writing rules / confirming / undoing `orders:write`.
 *
 * Per store (opts.storefrontId, sent as X-Storefront-Id; omitted: the client's store, else the default store): the
 * Overview, one rule by ref, the starting point, dismiss / reject, and copying a rule to other stores. Store
 * settings writes take `automation:write` (or `orders:write`).
 */
export class DetectedEventsResource {
  constructor(private readonly http: HttpClient) {}

  /** The rules in evaluation order, shipped defaults included (ids `default:<key>`). */
  listRules() {
    return this.http.request<RuleList>({ method: 'GET', path: '/v1/detected-events/rules' });
  }

  createRule(rule: DetectionRuleInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: DetectionRule }>({
      method: 'POST',
      path: '/v1/detected-events/rules',
      body: rule,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Full replace. `default:<key>` stores your edit of that shipped default. */
  updateRule(id: string, rule: DetectionRuleInput) {
    return this.http.request<{ data: DetectionRule }>({
      method: 'PUT',
      path: `/v1/detected-events/rules/${encodeURIComponent(id)}`,
      body: rule,
    });
  }

  /** A seller rule goes; your edit of a default reverts to the shipped one. */
  deleteRule(id: string) {
    return this.http.request<{ data: { id: string; deleted: true } }>({
      method: 'DELETE',
      path: `/v1/detected-events/rules/${encodeURIComponent(id)}`,
    });
  }

  /** Every rule id top-down (defaults included); re-numbered 10, 20, 30…. */
  reorderRules(ids: string[]) {
    return this.http.request<RuleList>({ method: 'POST', path: '/v1/detected-events/rules/reorder', body: { ids } });
  }

  /** Drop your edits of the shipped defaults (these keys, or all). */
  resetDefaults(keys?: string[]) {
    return this.http.request<RuleList>({
      method: 'POST',
      path: '/v1/detected-events/rules/reset-defaults',
      body: keys ? { keys } : {},
    });
  }

  /**
   * Save one rule and the whole order atomically. `rule.id` is an existing id (replace) or any new client id
   * (create); `ids` is every rule id top-down, naming the rule by that id.
   */
  placeRule(rule: DetectionRuleInput & { id: string }, ids: string[], opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { rule: DetectionRule; items: DetectionRule[] } }>({
      method: 'POST',
      path: '/v1/detected-events/rules/place',
      body: { rule, ids },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The last `days` (1-30, default 30; at most 500 events) re-resolved against a draft list vs the stored rules. */
  simulateImpact(rules: DetectionRule[], days?: number) {
    return this.http.request<{ data: DetectionImpactReport }>({
      method: 'POST',
      path: '/v1/detected-events/simulate/impact',
      body: days ? { rules, days } : { rules },
    });
  }

  /** One event through the rules, nothing executed. `event` needs only `kind`; `rules` = an unsaved draft list. */
  simulate(event: Record<string, unknown> & { kind: string }, rules?: DetectionRule[]) {
    return this.http.request<{ data: DetectionSimulation }>({
      method: 'POST',
      path: '/v1/detected-events/simulate',
      body: rules ? { event, rules } : { event },
    });
  }

  /** Newest first, per store (opts.storefrontId); pass `pagination.nextCursor` back as `cursor`. List filters are comma-separated. */
  listEvents(
    query: {
      kinds?: string;
      platforms?: string;
      /** Comma-separated platform account ids (scope.account). */
      accounts?: string;
      /** Comma-separated; `asked` = waiting for you, `dismissed` = an ask closed without acting. */
      statuses?: string;
      /** Comma-separated: how it was reported (platform_webhook, platform_poll, cookie_poll, health_probe, listing_discovery, app_push, email, extension, manual). */
      channels?: string;
      /** Only events about this inventory item / platform listing / order. */
      itemId?: string;
      listingId?: string;
      orderId?: string;
      /** Only events this rule decided (a rule id, or default:<key>). */
      ruleId?: string;
      /** Comma-separated: who manages the item (crossly, imported, app_managed, other_tool, untracked). */
      ownership?: string;
      /** ISO time: only events detected since. */
      since?: string;
      cursor?: string;
      limit?: number;
    } = {},
    opts: StoreOpts = {},
  ) {
    return this.http.request<{
      data: DetectedEventRecord[];
      pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
    }>({ method: 'GET', path: '/v1/detected-events/events', query, storefrontId: opts.storefrontId });
  }

  getEvent(id: string) {
    return this.http.request<{ data: DetectedEventRecord }>({
      method: 'GET',
      path: `/v1/detected-events/events/${encodeURIComponent(id)}`,
    });
  }

  /** Answer an open ask (canConfirm): which item it is and/or which actions to run. 409 when not waiting. */
  confirmEvent(
    id: string,
    choice: { itemId?: string; actions?: DetectionActionInput[] } = {},
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<{ data: { event: DetectedEventRecord } }>({
      method: 'POST',
      path: `/v1/detected-events/events/${encodeURIComponent(id)}/confirm`,
      body: choice,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Run the stored inverses of everything Crossly did for this event (canUndo). 409 when nothing is reversible. */
  undoEvent(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { event: DetectedEventRecord } }>({
      method: 'POST',
      path: `/v1/detected-events/events/${encodeURIComponent(id)}/undo`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** One rule by ref (a stored id, or `default.<key>`): the rule, its situation and choice cards, the card it is. */
  getRule(ref: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: DetectionRuleDetail }>({
      method: 'GET',
      path: `/v1/detected-events/rules/${encodeURIComponent(ref)}`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Every situation with its topic, title, why-this-default and choice cards (the same for every seller). */
  listSituations() {
    return this.http.request<{
      data: DetectionSituation[];
      pagination: { limit: number; nextCursor: null; hasMore: false };
    }>({ method: 'GET', path: '/v1/detected-events/situations' });
  }

  /** What Crossly does today in each situation for the store, with overrides, starting point and needs-you count. */
  overview(opts: StoreOpts = {}) {
    return this.http.request<{ data: DetectedEventsOverview }>({
      method: 'GET',
      path: '/v1/detected-events/overview',
      storefrontId: opts.storefrontId,
    });
  }

  /** The store's starting point (hands_on / balanced / hands_off, or custom once a default was edited). */
  getStartingPoint(opts: StoreOpts = {}) {
    return this.http.request<GetDetectedEventStartingPointResponse>({
      method: 'GET',
      path: '/v1/detected-events/starting-point',
      storefrontId: opts.storefrontId,
    });
  }

  /** What applying a starting point would change, per situation; nothing is saved. */
  previewStartingPoint(startingPoint: DetectionStartingPoint, opts: StoreOpts = {}) {
    return this.http.request<CreateDetectedEventStartingPointPreviewResponse>({
      method: 'POST',
      path: '/v1/detected-events/starting-point/preview',
      body: { startingPoint },
      storefrontId: opts.storefrontId,
    });
  }

  /** Apply a starting point: rewrites only untouched defaults; your edits and own rules stay. */
  applyStartingPoint(startingPoint: DetectionStartingPoint, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<GetDetectedEventStartingPointResponse>({
      method: 'PUT',
      path: '/v1/detected-events/starting-point',
      body: { startingPoint },
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Close an open ask without acting (status dismissed). 409 when the event is not waiting. */
  dismissEvent(id: string, reason?: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: { event: DetectedEventRecord } }>({
      method: 'POST',
      path: `/v1/detected-events/events/${encodeURIComponent(id)}/dismiss`,
      body: reason ? { reason } : {},
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** "Not this item": drop one suggested candidate (itemId) or all of them; the ask stays open. */
  rejectEventMatch(id: string, itemId?: string, opts: StoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: { event: DetectedEventRecord } }>({
      method: 'POST',
      path: `/v1/detected-events/events/${encodeURIComponent(id)}/reject`,
      body: itemId ? { itemId } : {},
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Copy one rule (id or `default.<key>`) into other stores; a store with its own rule is skipped unless overwrite. */
  copyRuleToStores(
    ref: string,
    input: { storefrontIds: string[]; overwrite?: boolean },
    opts: StoreOpts & IdempotencyOpts = {},
  ) {
    const body = input.overwrite ? { ...input, overwrite: true } : { storefrontIds: input.storefrontIds };
    return this.http.request<CreateDetectedEventRuleCopyResponse>({
      method: 'POST',
      path: `/v1/detected-events/rules/${encodeURIComponent(ref)}/copy`,
      body,
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
}
