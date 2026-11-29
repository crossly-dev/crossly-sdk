import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/**
 * The "who can reach my store" audit surface.
 *
 * Read is available to any credential with `accounts:read`. REVOKE is not
 * available to an OAuth app at all, whatever scopes it holds — otherwise an
 * app could disconnect its competitors and the seller would experience it as
 * the other integration mysteriously breaking. An app relinquishing its OWN
 * access uses POST /api/oauth/revoke with its client credentials instead.
 */
export class ConnectedAppsResource {
  constructor(private http: HttpClient) {}

  /**
   * Envelope: `{ data }` — the canonical /v1 collection shape — grantId, app name, publisher (the store that owns
   * the app), scopes, lastUsedAt. Optional filters (`q`, `scope`, `lastUsed`: 7d|30d|90d|never|stale) and paging
   * (`page`, `pageSize`); `meta.scopes` lists every scope granted across them.
   */
  list(params: { q?: string; scope?: string; lastUsed?: string; page?: number; pageSize?: number } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/connected-apps', query: { ...params } });
  }

  /** Disconnect by GRANT id (from `list()`), not app id. Immediate. */
  disconnect(grantId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/connected-apps/${encodeURIComponent(grantId)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
