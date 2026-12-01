/**
 * The data-sync resources of CrosslyClient (Sync Crossly to Notion; the Supabase sync on branch feat/supabase-sync
 * belongs here too when it lands), split out of create-client.ts at the 650-line cap. CrosslyClient extends
 * DataSyncClient; createClient spreads dataSyncResources.
 */
import type { HttpClient } from './client.js';
import { NotionResource } from './resources/notion.js';
import { QuickBooksResource } from './resources/quickbooks.js';

export interface DataSyncClient {
  /** Sync Crossly to Notion (per store): connect URL, parent page, Listings on/off, status (last sync, rows), Sync now, disconnect. */
  notion: NotionResource;
  /** QuickBooks Online (per store): connect URL, account mapping, start, status, Sync now, history, repost, disconnect. */
  quickbooks: QuickBooksResource;
}

export function dataSyncResources(http: HttpClient): DataSyncClient {
  return {
    notion: new NotionResource(http),
    quickbooks: new QuickBooksResource(http),
  };
}
