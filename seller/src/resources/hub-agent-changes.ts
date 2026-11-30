import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/**
 * Agent changes (`client.agentChanges`, Hub › Agent changes): approval-gated writes for AI agents. Instead of calling
 * a Hub route directly, `stage()` a change; the seller approves or rejects it in the Crossly app (never through the
 * API); then `apply()` it with the same token, which runs the route. Past the store's agent guardrails (the biggest
 * discount, the price floor, the most items at once) a change is refused at staging (400 agent_guardrail).
 * Store-scoped (`storefrontId`, else the client's, else the default store).
 */
export type AgentChangeTool =
  | 'discount_code_create'
  | 'discount_code_update'
  | 'discount_code_archive'
  | 'promo_rule_create'
  | 'sale_create'
  | 'sale_end'
  | 'drop_create'
  | 'drop_schedule'
  | 'live_show_create'
  | 'campaign_send'
  | 'gift_card_issue'
  | 'review_reply'
  | 'brand_kit_update'
  | 'wholesale_lot_create';

export type AgentChangeStatus = 'pending' | 'approved' | 'rejected' | 'applied' | 'failed' | 'cancelled' | 'expired';

export interface AgentChange {
  id: string;
  storefrontId: string | null;
  tool: AgentChangeTool;
  toolLabel: string;
  summary: string;
  reason: string | null;
  /** The /v1 call it runs when applied: `POST /api/v1/discount-codes`. */
  target: string;
  diff: Array<{ field: string; to: string }>;
  agent: { label: string; patId: string | null; oauthAppId: string | null; actorUserId: string | null };
  status: AgentChangeStatus;
  decidedAt: string | null;
  decidedVia: string | null;
  note: string | null;
  appliedAt: string | null;
  result: unknown;
  error: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface AgentChangeStageInput {
  tool: AgentChangeTool;
  /** Path ids the tool needs: `id` (code, drop, review, store), `templateId` (sale_create), `saleEventId` (sale_end). */
  params?: Record<string, string>;
  /** The body the tool's own /v1 route takes. */
  fields?: Record<string, unknown>;
  /** One line the seller reads on the approval. */
  summary: string;
  reason?: string;
}

export interface AgentGuardrails {
  maxDiscountPct: number;
  offerFloorPct: number;
  maxBatchItems: number;
  expiryHours: number;
}

export class AgentChangesResource {
  constructor(private http: HttpClient) {}

  /** Stage a change for the seller to approve. */
  stage(input: AgentChangeStageInput, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: AgentChange }>({ method: 'POST', path: '/v1/hub/agent-changes', body: input, ...opts });
  }

  /** The store's agent changes, newest first: `status` open (default) | all | one status. */
  list(params?: { status?: 'open' | 'all' | AgentChangeStatus; page?: number; pageSize?: number }, opts?: StoreOpts) {
    return this.http.request<{ data: AgentChange[]; meta: { total: number; page: number; pageSize: number } }>({
      method: 'GET', path: '/v1/hub/agent-changes', query: params, ...opts,
    });
  }

  get(id: string) {
    return this.http.request<{ data: AgentChange }>({ method: 'GET', path: `/v1/hub/agent-changes/${encodeURIComponent(id)}` });
  }

  /** Run an approved change (only the token that staged it). `response` is the route's own answer. */
  apply(id: string) {
    return this.http.request<{ data: { change: AgentChange; statusCode: number; response: unknown } }>({
      method: 'POST', path: `/v1/hub/agent-changes/${encodeURIComponent(id)}/apply`, body: {},
    });
  }

  /** Withdraw a change nobody applied yet. */
  withdraw(id: string) {
    return this.http.request<{ data: AgentChange }>({ method: 'POST', path: `/v1/hub/agent-changes/${encodeURIComponent(id)}/withdraw`, body: {} });
  }

  /** The store's agent guardrails (set by the seller in the app). */
  guardrails(opts?: StoreOpts) {
    return this.http.request<{ data: AgentGuardrails }>({ method: 'GET', path: '/v1/hub/agent-guardrails', ...opts });
  }
}
