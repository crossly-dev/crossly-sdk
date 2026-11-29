// ─── Developer app health (GET /v1/developer/apps/{appId}/health, apps:read) ──
//
// Your OAuth app's API health: write-request counts by status class over the
// last 24 hours and 7 days across every seller using the app, the top error
// codes with what to do about each, a retry-storm flag (one error repeated
// steadily for the last hour), and the last 50 failed requests.
//
// Privacy: counts and error codes cover every seller. A failed request's
// message and correlation id are shown only when it was made with your own
// account (`yours: true`); for other sellers an error's `latestMessage` is a
// redacted template, and only when several sellers got the same one
// (`messageSource: 'shared'`). Read requests are not recorded one by one, so
// they are not counted. `atlas` adds what the sign-in server knows: how many
// people authorized the app and with which scopes (counts, never who) and the
// token endpoint's OAuth errors by code.

export type DeveloperAppStatusClass = '2xx' | '3xx' | '4xx' | '5xx';

export interface DeveloperAppHealthWindow {
  total: number;
  byClass: Record<DeveloperAppStatusClass, number>;
  /** 4xx + 5xx. */
  failed: number;
  /** failed / total, 0..1. */
  errorRate: number;
  /** 429s, including Crossly's `retry_storm` refusals. */
  rateLimited: number;
  /** 402s (`plan_limit_reached`): a seller at a plan limit. */
  planLimited: number;
}

export interface DeveloperAppTopError {
  code: string;
  httpStatus: number;
  count7d: number;
  count24h: number;
  lastSeenAt: string;
  /** A route template, e.g. `POST /api/v1/inventory`. */
  sampleRoute: string;
  latestMessage: string | null;
  messageSource: 'yours' | 'shared' | null;
  affectedInstalls: number;
  advice: string;
}

export interface DeveloperAppRetryStorm {
  code: string;
  route: string;
  httpStatus: number;
  countLastHour: number;
  perMinute: number;
  bucketsHit: number;
  bucketsTotal: number;
  firstSeenAt: string;
  lastSeenAt: string;
  advice: string;
}

export interface DeveloperAppFailedRequest {
  at: string;
  route: string;
  httpStatus: number;
  code: string;
  /** True when made with your own account: only then are `message` and `correlationId` set. */
  yours: boolean;
  correlationId: string | null;
  message: string | null;
}

export interface DeveloperAppHealth {
  appId: string;
  generatedAt: string;
  coverage: string;
  last24h: DeveloperAppHealthWindow;
  last7d: DeveloperAppHealthWindow;
  topErrors: DeveloperAppTopError[];
  retryStorm: DeveloperAppRetryStorm | null;
  recentFailures: DeveloperAppFailedRequest[];
  /** From Atlas: who authorized the app (counts) and the token endpoint's OAuth errors. Null when unavailable (see `atlasNote`). */
  atlas: DeveloperAppAtlasHealth | null;
  atlasNote: string | null;
  privacy: string;
}

/** People who authorized the app at Atlas. Counts only, never who. */
export interface DeveloperAppConsents {
  /** Everyone who ever authorized it (active + revoked). */
  total: number;
  active: number;
  /** Active consents used in the last 7 days. */
  activeLast7d: number;
  /** Per scope, how many active consents include it, most granted first. */
  scopes: Array<{ scope: string; users: number }>;
  lastUsedAt: string | null;
  /** Very large apps: the counts are a floor. */
  truncated: boolean;
}

/** The token endpoint over the last `days` days: OAuth errors your app got there never reach the request counts. */
export interface DeveloperAppTokenEndpoint {
  days: number;
  calls: number;
  tokenIssuances: number;
  errors: number;
  rateLimited: number;
  /** e.g. `invalid_grant`; errors recorded before codes existed are `unknown`. */
  errorsByCode: Array<{ code: string; count: number; advice: string }>;
  latestError: { code: string; endpoint: string; at: string } | null;
  /** Day by day (UTC, oldest first): token requests, errors and that day's errors by code. */
  daily: Array<{ day: string; calls: number; errors: number; errorsByCode: Array<{ code: string; count: number }> }>;
}

export interface DeveloperAppAtlasHealth {
  consents: DeveloperAppConsents | null;
  tokenEndpoint: DeveloperAppTokenEndpoint | null;
}
