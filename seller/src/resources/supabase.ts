import type { HttpClient, IdempotencyOpts } from './_shared.js';

// ─── Sync Crossly to Supabase (Settings › Integrations › Supabase) ──────────
//
// Crossly keeps a `crossly` schema in one of the seller's Supabase projects up to date: inventory_items, listings,
// platform_listings, orders and sales (RLS on, service role only). Connecting is a browser step: open the
// `connectUrl()` URL, consent in Supabase, then pick a project with `setProject(ref)`.

export type SupabaseSyncTable = 'inventory_items' | 'listings' | 'platform_listings' | 'orders' | 'sales';

export interface SupabaseSyncStatus {
  /** False when this Crossly has no Supabase OAuth app configured. */
  configured: boolean;
  status: 'not_connected' | 'choose_project' | 'active' | 'revoked';
  project: { ref: string; name: string | null; region: string | null } | null;
  schema: 'crossly';
  schemaVersion: number | null;
  connectedAt: string | null;
  lastSyncAt: string | null;
  lastFullSyncAt: string | null;
  lastSyncMode: 'incremental' | 'full' | null;
  /** Rows per table in the project after the last sync. */
  counts: Partial<Record<SupabaseSyncTable, number>> | null;
  lastError: string | null;
  lastErrorAt: string | null;
}

export interface SupabaseProject {
  ref: string;
  name: string;
  region: string | null;
  organizationId: string | null;
  status: string | null;
}

export class SupabaseResource {
  constructor(private http: HttpClient) {}

  /** Status: the project, the crossly schema version, last sync, row counts, the last error. */
  status() {
    return this.http.request<{ data: SupabaseSyncStatus }>({ method: 'GET', path: '/v1/integrations/supabase' });
  }

  /** The Supabase consent URL to open in a browser; after consent the seller picks a project. */
  connectUrl() {
    return this.http.request<{ data: { url: string } }>({ method: 'POST', path: '/v1/integrations/supabase/connect-url' });
  }

  /** The connected Supabase account's projects. */
  projects() {
    return this.http.request<{ data: SupabaseProject[] }>({ method: 'GET', path: '/v1/integrations/supabase/projects' });
  }

  /** Sync into this project: creates the crossly schema there and queues the first full sync. */
  setProject(ref: string) {
    return this.http.request<{ data: SupabaseSyncStatus }>({ method: 'PUT', path: '/v1/integrations/supabase/project', body: { ref } });
  }

  /** Sync now: queue a full sync. */
  syncNow(opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { queued: true } }>({
      method: 'POST',
      path: '/v1/integrations/supabase/sync',
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Disconnect: Crossly forgets its tokens and stops syncing. The crossly tables stay in the project. */
  disconnect() {
    return this.http.request<{ data: { disconnected: boolean } }>({ method: 'DELETE', path: '/v1/integrations/supabase' });
  }
}
