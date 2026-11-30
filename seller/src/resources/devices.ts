import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/**
 * How a connected marketplace account is doing.
 *
 * `unknown` is a first-class value, not a placeholder. No sync has been seen,
 * no jar is stored, or the stored jar could not be read — none of which are
 * evidence of a problem. Treat it as "not measured", never as a failure.
 */
export type ConnectionHealthState =
  | 'unknown'
  | 'unmonitored'
  | 'disconnected'
  | 'healthy'
  | 'stale'
  | 'partial_blank'
  | 'blank_credential'
  | 'signed_out'
  | 'anchor_drift'
  | 'no_cookies';

/**
 * Who a diagnosis is FOR.
 *
 * `crossly` means the finding is about our own coverage — a platform renamed a
 * cookie and our expectations have not caught up. Showing it to a seller as
 * something they must fix sends them to do work that cannot help.
 */
export type ConnectionHealthAudience = 'seller' | 'crossly' | 'nobody';

export interface ConnectionHealth {
  platform: string;
  accountSlot: number;
  state: ConnectionHealthState;
  severity: string;
  audience: ConnectionHealthAudience;
  /** One sentence on what is wrong. Written server-side so every client agrees. */
  summary: string;
  /** What to do about it. Already specific — render it, do not paraphrase it. */
  action: string;
  lastBrowserPushAt: string | null;
}

export interface PairedDevice {
  id: string;
  name: string;
  os: string | null;
  version: string | null;
  /**
   * What this machine declared at pairing: `print`, `scan_watch`,
   * `scan_direct`, `browser`, `cookie_jar`, `proxy_bind`, `scale`.
   *
   * `scale` is only ever declared when a scale actually answered — never
   * speculatively — so its presence means a weight can really be read.
   */
  capabilities: string[];
  /**
   * Last contact. A timestamp rather than an `online` boolean on purpose:
   * a dashboard and a script queueing work disagree about how fresh is fresh
   * enough, so the threshold is the caller's to pick.
   */
  lastSeenAt: string | null;
  createdAt: string | null;
}

/** One browser profile the extension runs in. */
export interface ExtensionProfile {
  id: string;
  /** chrome | edge | brave | opera | firefox | other */
  browser: string;
  version: string | null;
  lastSeenAt: string;
}

export interface DevicesOverviewComputer {
  id: string;
  name: string;
  os: string | null;
  capabilities: string[];
  printers: string[];
  defaultPrinter: string | null;
  lastSeenAt: string | null;
  online: boolean;
}

/** GET /v1/devices/overview (Settings › Apps & devices). */
export interface DevicesOverview {
  extension: {
    latestVersion: string;
    minVersion: string;
    chromeWebStoreUrl: string;
    firefoxAddonsUrl: string | null;
    online: boolean;
    profiles: ExtensionProfile[];
    keptAccounts: Array<{
      id: string;
      platform: string;
      label: string | null;
      username: string | null;
      status: string;
      lastBrowserPushAt: string | null;
    }>;
  };
  desktop: { computers: DevicesOverviewComputer[] };
  phones: {
    /** Where the seller app is installed from, and that link as a QR code (PNG data URL; null when not drawn). */
    appUrl: string;
    appQr: string | null;
    appSessions: Array<{ id: string; device: string; location: string | null; lastActiveAt: string | null; isCurrent: boolean }> | null;
    pushTokens: Array<{ id: string; platform: string; createdAt: string; lastUsedAt: string }>;
  };
  print: { agents: DevicesOverviewComputer[] };
}

/** Change any subset of a computer's controls; `null` resets a field to Crossly's default. */
export interface DeviceSettingsPatch {
  /** Accounts this computer keeps signed in. `null` = every eligible connected account, `[]` = none. */
  keepWarmAccountIds?: string[] | null;
  backupSchedule?: 'off' | 'daily' | 'weekly' | null;
  /** How many local backups stay on disk (1–90). */
  backupRetention?: number | null;
  /** One of the computer's reported printers. */
  defaultLabelPrinter?: string | null;
  defaultLabelSize?: '4x6' | 'letter' | 'a4' | '2x2' | '1x1' | '2x3.5' | null;
}

// ─── Connection health + paired machines ────────────────────────────────────

export class DevicesResource {
  constructor(private http: HttpClient) {}

  /**
   * Health of each connected marketplace account. Envelope: `{ data }` — the canonical /v1 collection shape.
   *
   * One entry per ACCOUNT, not per platform — a healthy slot 1 does not speak
   * for a dead slot 2.
   */
  health(params: { includeUnconnected?: boolean } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/connection-health',
      query: params,
    });
  }

  /** Machines paired to this account. Envelope: `{ data }` — the canonical /v1 collection shape. */
  list() {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: '/v1/devices',
    });
  }

  /**
   * Everything Crossly runs on, in one read (Settings › Apps & devices): the browser extension (newest release,
   * whether a browser is talking to Crossly now, each browser profile's last heartbeat and build, the cookie accounts
   * it keeps signed in), the paired computers, the seller-app sign-ins and phones with alerts on, and the print
   * agents. Envelope: `{ data }`. `phones.appSessions` is null when the sign-ins could not be read — not "none".
   */
  overview() {
    return this.http.request<{ data: DevicesOverview }>({
      method: 'GET',
      path: '/v1/devices/overview',
    });
  }

  /** Rename a paired machine (scope accounts:write). */
  rename(id: string, name: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/devices/${encodeURIComponent(id)}`,
      body: { name },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Unpair a machine: its access ends at once and waiting print jobs are cancelled (scope accounts:write). */
  unpair(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/devices/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** A paired computer's controls and what each may choose from (scope accounts:read). Envelope: `{ data }`. */
  settings(id: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/devices/${encodeURIComponent(id)}/settings`,
    });
  }

  /** Change a paired computer's controls (scope accounts:write). Picked up on its next policy refresh. */
  updateSettings(id: string, patch: DeviceSettingsPatch, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/devices/${encodeURIComponent(id)}/settings`,
      body: { ...patch },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** What a paired computer did: keep-warm visits, backups, print jobs (scope accounts:read). Envelope: `{ data }`. */
  activity(id: string, params: { kind?: 'keep_warm' | 'backup' | 'print'; limit?: number } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/devices/${encodeURIComponent(id)}/activity`,
      query: params,
    });
  }
}
