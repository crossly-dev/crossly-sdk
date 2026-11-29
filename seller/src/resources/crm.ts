import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type {
  CreateCrmIntegrationResponse,
  CreateCrmIntegrationTestResponse,
  ListCrmIntegrationsResponse,
} from '../generated/api-types.js';

// ─── CRM connections (Settings › Integrations › CRM) ─────────────────────────

export type CrmProvider = 'custom' | 'hubspot' | 'salesforce' | 'pipedrive' | 'zoho' | 'mailchimp';
export type CrmSyncSource = 'orders' | 'wholesale_buyers' | 'lookbook_optins' | 'group_buys' | 'loyalty';

export interface CrmSyncSettings {
  /** Which buyers flow in automatically. Empty = manual exports only. */
  sources?: CrmSyncSource[];
  /** Only buyers who agreed to marketing. Always on for Mailchimp. */
  marketingConsentOnly?: boolean;
  /** Crossly field → the CRM's field name (handle, email, name, phone, platforms, total_orders, total_spent, first_order_at, last_order_at). */
  fieldMap?: Record<string, string>;
}

export interface CrmIntegrationCreate {
  /** HubSpot, Salesforce, Pipedrive and Zoho connect by signing in from the dashboard. */
  provider: 'custom' | 'mailchimp';
  name: string;
  enabled?: boolean;
  /** custom: { url, method?, headers?, bodyTemplate?, hmacSecret? } · mailchimp: { apiKey, listId } */
  config: JsonObject;
  sync?: CrmSyncSettings;
}

export interface CrmIntegrationUpdate {
  name?: string;
  enabled?: boolean;
  config?: JsonObject;
  sync?: CrmSyncSettings;
}

export class CrmResource {
  constructor(private http: HttpClient) {}

  /** The store's CRM connections (secrets redacted). */
  list() {
    return this.http.request<ListCrmIntegrationsResponse>({ method: 'GET', path: '/v1/crm/integrations' });
  }

  create(body: CrmIntegrationCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateCrmIntegrationResponse>({ method: 'POST', path: '/v1/crm/integrations', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Blank secrets keep the stored ones. */
  update(id: string, body: CrmIntegrationUpdate) {
    return this.http.request<CreateCrmIntegrationResponse>({ method: 'PATCH', path: `/v1/crm/integrations/${encodeURIComponent(id)}`, body });
  }

  delete(id: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/crm/integrations/${encodeURIComponent(id)}` });
  }

  /** Sends a sample buyer; the result is one sanitized line. */
  test(id: string) {
    return this.http.request<CreateCrmIntegrationTestResponse>({ method: 'POST', path: `/v1/crm/integrations/${encodeURIComponent(id)}/test` });
  }

  /** The delivery log, newest first. */
  logs(id: string, params: { page?: number; pageSize?: number; status?: 'pending' | 'sent' | 'failed' | 'retrying' } = {}) {
    return this.http.request<{ data: JsonObject[]; pagination: JsonObject }>({ method: 'GET', path: `/v1/crm/integrations/${encodeURIComponent(id)}/logs`, query: params });
  }
}
