// ── Monitors ─────────────────────────────────────────────────────────
//
// On the buyer client as `monitors` (moved from the seller SDK's
// `client.buyer.listMonitors()` / `createMonitor()` / ...). A monitor watches a
// search for you, which is what to use instead of polling the catalogue.
// Requires `buyer:monitors:read` / `buyer:monitors:write`.

import type { HttpClient } from './_shared.js';
import type { Monitor, MonitorKind, MonitorMatch } from './types.js';

export class MonitorsResource {
  constructor(private http: HttpClient) {}

  /** Your monitors. */
  list() {
    return this.http.request<{ data: Monitor[] }>({
      method: 'GET',
      path: '/v1/buyer/monitors',
    });
  }

  /**
   * Watch a search.
   *
   * Works immediately — there is no review step. Two things worth knowing:
   *
   *   - `webhookSecret` comes back HERE and nowhere else.
   *   - The first sweep SEEDS without notifying. A restock alert created while
   *     the item is in stock has not observed a restock, and a new-listing
   *     monitor would otherwise deliver the entire back catalogue at once.
   *
   * `back_in_stock` must name one listing via `query.slug`.
   */
  create(input: {
    name: string;
    kind: MonitorKind;
    query?: Record<string, unknown>;
    delivery?: 'webhook' | 'poll';
    webhookUrl?: string;
  }) {
    return this.http.request<Monitor>({
      method: 'POST',
      path: '/v1/buyer/monitors',
      body: input,
    });
  }

  /**
   * What a monitor has matched.
   *
   * The read side of a `poll` monitor, and an audit trail for a `webhook` one
   * — a delivery you missed is not data you lost.
   */
  matches(id: string) {
    return this.http.request<{ data: MonitorMatch[] }>({
      method: 'GET',
      path: `/v1/buyer/monitors/${encodeURIComponent(id)}/matches`,
    });
  }

  /** Pause, resume or rename. Resuming clears a delivery-failure pause. */
  update(id: string, patch: { name?: string; active?: boolean }) {
    return this.http.request<Monitor>({
      method: 'PATCH',
      path: `/v1/buyer/monitors/${encodeURIComponent(id)}`,
      body: patch,
    });
  }

  /** Delete a monitor. Answers 204. */
  delete(id: string) {
    return this.http.request<void>({
      method: 'DELETE',
      path: `/v1/buyer/monitors/${encodeURIComponent(id)}`,
    });
  }
}
