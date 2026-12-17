/**
 * The data-sync resources of CrosslyClient (Sync Crossly to Notion; the Supabase sync on branch feat/supabase-sync
 * belongs here too when it lands), split out of create-client.ts at the 650-line cap. CrosslyClient extends
 * DataSyncClient; createClient spreads dataSyncResources. eBay Business Policies sits here too: create-client.ts is at
 * its line cap, and the status a seller's eBay account syncs from eBay is account data like the rest.
 */
import type { HttpClient } from './client.js';
import { EbayBusinessPoliciesResource } from './resources/ebay-business-policies.js';
import { NotionResource } from './resources/notion.js';
import { QuickBooksResource } from './resources/quickbooks.js';

export interface DataSyncClient {
  /** Sync Crossly to Notion (per store): connect URL, parent page, Listings on/off, status (last sync, rows), Sync now, disconnect. */
  notion: NotionResource;
  /** QuickBooks Online (per store): connect URL, account mapping, start, status, Sync now, history, repost, disconnect. */
  quickbooks: QuickBooksResource;
  /** eBay Business Policies per eBay account: status (off / turning_on / on) and the one-click opt-in. */
  ebayBusinessPolicies: EbayBusinessPoliciesResource;
}

export function dataSyncResources(http: HttpClient): DataSyncClient {
  return {
    notion: new NotionResource(http),
    quickbooks: new QuickBooksResource(http),
    ebayBusinessPolicies: new EbayBusinessPoliciesResource(http),
  };
}
