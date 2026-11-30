import type { HttpClient } from './_shared.js';

/**
 * Store email campaigns and flows (/v1/marketing/campaigns, /v1/marketing/flows; Hub → Marketing → Campaigns and
 * Flows). Reading needs `customers:read`, writing `customers:write`. `storefrontId` picks the store (default store
 * when omitted). Campaigns go out from the store's own email sender, to its subscribed list or one of its segments.
 * Agents should stage `campaigns_create` / `campaigns_send` as agent changes (`agentChanges`) for a person to approve.
 */

export type StoreCampaignBlock =
  | { type: 'hero'; heading: string; body?: string | null; imageUrl?: string | null; buttonLabel?: string | null; buttonUrl?: string | null }
  | { type: 'text'; body: string }
  | {
      type: 'listings';
      title?: string | null;
      source: { kind: 'picks'; ids: string[] } | { kind: 'newest'; limit?: number } | { kind: 'saved_view'; viewId: string; limit?: number };
    }
  | { type: 'discount'; code: string; headline?: string | null }
  | { type: 'live'; showId: string }
  | { type: 'drop'; dropId: string }
  | { type: 'button'; label: string; url: string };

export type StoreCampaignAudience = { kind: 'subscribers' } | { kind: 'segment'; segmentId: string };
export type StoreCampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'partial' | 'failed' | 'canceled';

export interface StoreCampaignInput {
  name: string;
  subject?: string;
  preheader?: string | null;
  blocks?: StoreCampaignBlock[];
  audience?: StoreCampaignAudience | null;
  /** The postal address every marketing email carries in its footer. */
  footerAddress?: string | null;
  /** Which of the store's email senders; omitted = the store's default for marketing. */
  credentialId?: string | null;
}

export interface StoreCampaign {
  id: string;
  name: string;
  subject: string;
  preheader: string | null;
  blocks: StoreCampaignBlock[];
  audience: StoreCampaignAudience | null;
  footerAddress: string | null;
  credentialId: string | null;
  status: StoreCampaignStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  counts: { recipients: number; sent: number; failed: number; skipped: number; opened: number; clicked: number; unsubscribed: number };
  createdAt: string;
  updatedAt: string;
}

export interface StoreCampaignPreview {
  audience: { total: number; eligible: number; skipped: number };
  subject: string;
  from: string | null;
  html: string;
  text: string;
  problems: Array<{ index: number; problem: string }>;
}

export interface StoreCampaignSend {
  id: string;
  email: string;
  name: string | null;
  status: 'queued' | 'sent' | 'failed' | 'skipped';
  skipReason: string | null;
  error: string | null;
  sentAt: string | null;
  openedAt: string | null;
  clickedAt: string | null;
  discountCode: string | null;
  createdAt: string;
}

export type MarketingFlowKind = 'abandoned_cart' | 'browse_abandon' | 'win_back' | 'back_in_stock' | 'post_purchase';

export interface MarketingFlow {
  kind: MarketingFlowKind;
  label: string;
  description: string;
  trigger: string;
  enabled: boolean;
  delay: number;
  delayUnit: 'hours' | 'days';
  autoCode: { enabled: boolean; percentOff: number };
  subject: string;
  intro: string;
  footerAddress: string | null;
  updatedAt: string | null;
}

export interface MarketingFlowSettings {
  enabled?: boolean;
  delay?: number;
  autoCode?: { enabled: boolean; percentOff: number };
  subject?: string;
  intro?: string;
  footerAddress?: string;
}

type Store = { storefrontId?: string };
type List<T> = { data: T[]; meta: { total: number; page?: number; pageSize?: number } };
const enc = encodeURIComponent;

export class StoreCampaignsResource {
  constructor(private http: HttpClient) {}

  list(query: { q?: string; status?: StoreCampaignStatus; page?: number; pageSize?: number } = {}, opts: Store = {}) {
    return this.http.request<List<StoreCampaign>>({ method: 'GET', path: '/v1/marketing/campaigns', query, storefrontId: opts.storefrontId });
  }
  get(id: string, opts: Store = {}) {
    return this.http.request<{ data: StoreCampaign }>({ method: 'GET', path: `/v1/marketing/campaigns/${enc(id)}`, storefrontId: opts.storefrontId });
  }
  /** A draft; nothing is sent until `send`. */
  create(input: StoreCampaignInput, opts: Store & { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: StoreCampaign }>({
      method: 'POST',
      path: '/v1/marketing/campaigns',
      body: input,
      storefrontId: opts.storefrontId,
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }
  update(id: string, patch: Partial<StoreCampaignInput>, opts: Store = {}) {
    return this.http.request<{ data: StoreCampaign }>({ method: 'PUT', path: `/v1/marketing/campaigns/${enc(id)}`, body: patch, storefrontId: opts.storefrontId });
  }
  delete(id: string, opts: Store = {}) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/marketing/campaigns/${enc(id)}`, storefrontId: opts.storefrontId });
  }
  /** Unsaved content (`edits`), or a saved campaign (`id`) with `edits` on top. */
  preview(id: string | null, edits: Partial<StoreCampaignInput> = {}, opts: Store = {}) {
    return this.http.request<{ data: StoreCampaignPreview }>({
      method: 'POST',
      path: id ? `/v1/marketing/campaigns/${enc(id)}/preview` : '/v1/marketing/campaigns/preview',
      body: { edits },
      storefrontId: opts.storefrontId,
    });
  }
  testSend(id: string, email: string, opts: Store = {}) {
    return this.http.request<{ data: { ok: true; to: string } }>({ method: 'POST', path: `/v1/marketing/campaigns/${enc(id)}/test`, body: { email }, storefrontId: opts.storefrontId });
  }
  /** Send now, or at `scheduledAt` (ISO, at most 60 days ahead). Emails real people. */
  send(id: string, input: { scheduledAt?: string | null } = {}, opts: Store = {}) {
    return this.http.request<{ data: StoreCampaign }>({ method: 'POST', path: `/v1/marketing/campaigns/${enc(id)}/send`, body: input, storefrontId: opts.storefrontId });
  }
  /** Unschedule (back to draft) or stop a send in progress. */
  cancel(id: string, opts: Store = {}) {
    return this.http.request<{ data: StoreCampaign }>({ method: 'POST', path: `/v1/marketing/campaigns/${enc(id)}/cancel`, storefrontId: opts.storefrontId });
  }
  sends(id: string, query: { status?: StoreCampaignSend['status']; page?: number; pageSize?: number } = {}, opts: Store = {}) {
    return this.http.request<List<StoreCampaignSend>>({ method: 'GET', path: `/v1/marketing/campaigns/${enc(id)}/sends`, query, storefrontId: opts.storefrontId });
  }

  // ── Flows ──────────────────────────────────────────────────────────
  listFlows(opts: Store = {}) {
    return this.http.request<List<MarketingFlow>>({ method: 'GET', path: '/v1/marketing/flows', storefrontId: opts.storefrontId });
  }
  updateFlow(kind: MarketingFlowKind, settings: MarketingFlowSettings, opts: Store = {}) {
    return this.http.request<{ data: MarketingFlow }>({ method: 'PUT', path: `/v1/marketing/flows/${enc(kind)}`, body: settings, storefrontId: opts.storefrontId });
  }
}
