import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

// ─── Sync Crossly to Notion (Settings › Integrations › Notion) ─────────────
//
// Crossly keeps databases in the seller's Notion workspace up to date: Crossly Sales and Crossly Inventory, plus
// Crossly Listings when turned on, under one page the seller shared. New sales arrive within about a minute; a full
// reconcile runs nightly. One connection per store: every call takes `storefrontId` (X-Storefront-Id), omitted =
// the default store. Connecting is a browser step: open the `connectUrl()` URL, share a page in Notion's picker;
// if several pages were shared, pick one with `setPage(pageId)`.

export type NotionSyncKind = 'sales' | 'inventory' | 'listings';

export interface NotionSyncStatus {
  /** False when this Crossly has no Notion connection configured. */
  configured: boolean;
  status: 'not_connected' | 'choose_page' | 'active' | 'revoked';
  storefrontId: string | null;
  workspace: { id: string | null; name: string | null; icon: string | null } | null;
  parentPage: { id: string; title: string | null; url: string | null } | null;
  databases: { kind: NotionSyncKind; title: string; databaseId: string; url: string }[];
  listingsEnabled: boolean;
  connectedAt: string | null;
  lastSyncAt: string | null;
  lastFullSyncAt: string | null;
  lastSyncMode: 'incremental' | 'full' | null;
  /** Rows mirrored per database after the last sync. */
  counts: Partial<Record<NotionSyncKind, number>> | null;
  lastError: string | null;
  lastErrorAt: string | null;
}

export interface NotionSharedPage {
  id: string;
  title: string;
  url: string | null;
  icon: string | null;
}

export class NotionResource {
  constructor(private http: HttpClient) {}

  /** Status: workspace, parent page, the Crossly databases, last sync, rows per database, the last error. */
  status(opts: StoreOpts = {}) {
    return this.http.request<{ data: NotionSyncStatus }>({ method: 'GET', path: '/v1/integrations/notion', storefrontId: opts.storefrontId });
  }

  /** The Notion consent URL to open in a browser (Notion shows its page picker there). */
  connectUrl(opts: StoreOpts = {}) {
    return this.http.request<{ data: { url: string } }>({
      method: 'POST',
      path: '/v1/integrations/notion/connect-url',
      storefrontId: opts.storefrontId,
    });
  }

  /** The pages shared with Crossly, to pick the one the databases go under. */
  pages(opts: StoreOpts = {}) {
    return this.http.request<{ data: NotionSharedPage[] }>({ method: 'GET', path: '/v1/integrations/notion/pages', storefrontId: opts.storefrontId });
  }

  /** Sync under this page: makes the Crossly databases there and queues the first full sync. */
  setPage(pageId: string, opts: StoreOpts = {}) {
    return this.http.request<{ data: NotionSyncStatus }>({
      method: 'PUT',
      path: '/v1/integrations/notion/page',
      body: { pageId },
      storefrontId: opts.storefrontId,
    });
  }

  /** Turn the optional Crossly Listings database on or off. */
  updateSettings(settings: { listings: boolean }, opts: StoreOpts = {}) {
    return this.http.request<{ data: NotionSyncStatus }>({
      method: 'PATCH',
      path: '/v1/integrations/notion/settings',
      body: settings,
      storefrontId: opts.storefrontId,
    });
  }

  /** Sync now: queue a full sync. */
  syncNow(opts: IdempotencyOpts & StoreOpts = {}) {
    return this.http.request<{ data: { queued: true } }>({
      method: 'POST',
      path: '/v1/integrations/notion/sync',
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }

  /** Disconnect: Crossly revokes and forgets its token and stops syncing. The databases stay in Notion. */
  disconnect(opts: StoreOpts = {}) {
    return this.http.request<{ data: { disconnected: boolean } }>({ method: 'DELETE', path: '/v1/integrations/notion', storefrontId: opts.storefrontId });
  }
}
