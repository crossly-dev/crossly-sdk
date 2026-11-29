/**
 * Typed shapes of the v1 Activity Log (`/v1/action-log*`). Hand-written mirrors of the server contract
 * (api-kit lib/action-log/contract.ts + shared/activity-log/model.ts): the SDK depends on no internal package.
 *
 * Read `view` to show an event: it is the server's plain-words rendering (title, one sentence, the fields that
 * matter for that action, failure advice with a next step, who did it). `detail` is the typed per-action data
 * behind it; `debug` is free-form support context and not a contract.
 */

export type ActionLogStatus = 'pending' | 'success' | 'failure' | 'partial' | 'skipped';

/** The seller areas the dashboard groups actions by (`area` filter). */
export type ActionLogArea =
  | 'listings'
  | 'inventory'
  | 'orders'
  | 'shipping'
  | 'messages'
  | 'automations'
  | 'connections'
  | 'settings'
  | 'billing'
  | 'account'
  | 'emails';

/** Who or what caused an action. */
export type ActionLogInitiatedByKind = 'person' | 'rule' | 'sale' | 'bulk' | 'schedule' | 'app' | 'system';

export interface ActionLogInitiatedBy {
  kind: ActionLogInitiatedByKind;
  id?: string;
  name?: string;
}

export interface ActionLogLink {
  /** An app route (`/listings/…/edit`) or an external URL (`external: true`). */
  href: string;
  label: string;
  external: boolean;
}

/** One display value. Every kind carries `text`, its plain rendering (what a CLI or chat prints). */
export type ActionLogFieldValue =
  | { kind: 'text'; text: string }
  | { kind: 'money'; amount: number; currency: string; text: string }
  | { kind: 'count'; count: number; noun?: string; text: string }
  | { kind: 'date'; iso: string; text: string }
  | { kind: 'platform'; platform: string; name: string; text: string }
  | { kind: 'link'; link: ActionLogLink; text: string }
  | { kind: 'tracking'; number: string; carrier?: string; href?: string; text: string }
  | { kind: 'list'; items: string[]; more: number; text: string }
  | { kind: 'change'; from?: ActionLogFieldValue; to: ActionLogFieldValue; text: string }
  | { kind: 'yesno'; value: boolean; text: string };

export interface ActionLogField {
  label: string;
  value: ActionLogFieldValue;
}

export interface ActionLogFailure {
  /** "Mercari signed you out". */
  headline: string;
  /** "Reconnect Mercari, then try again." */
  advice?: string;
  cta?: {
    kind: 'reconnect' | 'retry' | 'edit_listing' | 'open_job' | 'upgrade' | 'open_settings' | 'open_link';
    label: string;
    href?: string;
  };
}

/** The server's rendering of one event: what every Crossly surface shows. Plain words, no ids outside `technical`. */
export interface ActionLogView {
  /** Canonical action key (`listing.delist`; see the public action catalog). */
  key: string;
  area: ActionLogArea | 'internal';
  areaLabel: string;
  /** Status-aware, without the item: "Delisted from Mercari", "Couldn't list on eBay". */
  title: string;
  /** The item title, when the event has one. */
  subtitle?: string;
  thumbUrl?: string;
  subjectLink?: ActionLogLink;
  /** One full sentence with the item: "Delisted Nike Air Max 90 from Mercari because it sold on eBay". */
  sentence: string;
  status: ActionLogStatus;
  statusLabel: 'Done' | 'Running' | 'Partly done' | 'Failed' | 'Skipped';
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  icon: string;
  platform?: { id: string; name: string; account?: string };
  /** "You", "Sam (team member)", "Rule “Weekly drop”", "Crossly, automatically". */
  by: { label: string; kind: ActionLogInitiatedByKind | 'unknown' };
  /** ISO time the action happened. */
  at: string;
  fields: ActionLogField[];
  failure?: ActionLogFailure;
  /** Only on a single event (`actionLog.get`): the marketplace steps it took. */
  steps?: Array<{ label: string; ok: boolean; reason?: string }>;
  /** Only on a single bulk/rule-run event: its first children and the full count. */
  children?: {
    count: number;
    sample: Array<{
      id: string;
      title: string;
      subtitle?: string;
      status: ActionLogStatus;
      statusLabel: string;
      platform?: string;
    }>;
    href?: string;
  };
  notes?: string[];
  /** Ids, codes, hosts and latency, for support. */
  technical: Array<{ label: string; value: string }>;
  /** A support-only event; never returned to a seller's token, kept for completeness. */
  internal: boolean;
}

/** The typed per-action detail. Base fields are fixed; each action adds its own flat, display-ready values. */
export interface ActionLogDetail {
  detail_v: 1;
  subject?: {
    title: string;
    thumbUrl?: string;
    listingId?: string;
    inventoryItemId?: string;
    orderId?: string;
    saleId?: string;
  };
  initiatedBy?: ActionLogInitiatedBy;
  parentEventId?: string;
  changes?: Array<{ field: string; from?: string | number | boolean | null; to: string | number | boolean | null }>;
  currency?: string;
  [key: string]: unknown;
}

/** One Activity Log event. Never an IP address or user agent. */
export interface ActionLogEvent {
  id: string;
  correlationId: string;
  userId: string | null;
  /** The team member who acted, when a person did. */
  actorUserId: string | null;
  actorDisplayName: string | null;
  actorType: ActionLogInitiatedByKind | string | null;
  oauthAppId: string | null;
  source: string;
  category: string;
  action: string;
  platform: string | null;
  track: string | null;
  accountSlot: number | null;
  targetType: string | null;
  targetId: string | null;
  status: ActionLogStatus | string;
  httpStatus: number | null;
  errorClass: string | null;
  errorMessage: string | null;
  latencyMs: number | null;
  visibility: 'seller' | 'internal';
  /** The bulk job or rule run this event belongs to. */
  parentEventId: string | null;
  detail: ActionLogDetail | null;
  /** Free-form support context (formerly requestSummary / resultSummary). Not a contract. */
  debug: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  /** On a coalesced summary event: how many repeats it stands for. */
  coalescedCount: number | null;
  /** ISO 8601. */
  createdAt: string;
  finishedAt: string | null;
  view: ActionLogView;
}

export interface ActionLogPage {
  data: ActionLogEvent[];
  pagination: {
    limit: number;
    /** Matching events, counted exactly up to 100 000 (`totalExact` false beyond). */
    total: number;
    totalExact: boolean;
    /** Pass as `cursor` for the next (older) page; null on the last page. */
    nextCursor: string | null;
    /** Deprecated `offset` echo. */
    offset?: number;
  };
  meta: {
    /** Events older than this are archived (ask support to restore them). Null when everything is searchable. */
    hotFrom: string | null;
    /** Actor ids on this page that left the team. */
    removedActors: string[];
  };
}

/** One outbound marketplace call under an event. The host only: never the path, bodies or query hash. */
export interface ActionLogCall {
  id: string;
  correlationId: string;
  actionEventId: string | null;
  userId: string | null;
  platform: string;
  action: string;
  step: number | null;
  method: string;
  host: string | null;
  statusCode: number | null;
  ok: boolean;
  latencyMs: number | null;
  errorClass: string | null;
  errorMessage: string | null;
  proxyId: string | null;
  recipeId: string | null;
  createdAt: string;
}

export interface ActionLogFacets {
  /** Older keys, kept: distinct values of the last 90 days. */
  platforms: string[];
  actions: string[];
  categories: string[];
  areas: Array<{
    area: string;
    label: string;
    count: number;
    actions: Array<{ key: string; label: string; count: number }>;
  }>;
  /** Team members who acted (removed ones flagged). */
  actors: Array<{ id: string; label: string; count: number; removed: boolean }>;
  outcomes: Array<{ value: string; count: number }>;
  platformCounts: Array<{ platform: string; count: number }>;
}

export interface ActionLogHistogram {
  /** One bucket per UTC day, oldest first; days without events are 0. */
  data: Array<{ at: string; count: number }>;
  meta: { from: string; to: string };
}

export type ActionLogExportFormat = 'csv' | 'pdf' | 'ndjson';

export interface ActionLogExport {
  id: string;
  /** `queued` / `running` / `done` / `failed` (Watchtower's words). */
  state: string;
  format: string;
  report: string;
  empty: boolean;
  rows: number | null;
  error: string | null;
  createdAt: string;
  /** The file can be downloaded until then. */
  expiresAt: string | null;
}
