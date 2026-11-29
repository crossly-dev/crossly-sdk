import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';

export type FieldRuleTarget = 'title' | 'description' | 'attribute' | 'item_specific';

/** A per-channel field rule. `conditions` / `actions` shapes are the server's. */
export interface FieldRule {
  id: string;
  userId: string;
  platform: string;
  accountSlot: number | null;
  name: string;
  position: number;
  enabled: boolean;
  target: FieldRuleTarget;
  targetKey: string | null;
  conditions: Record<string, unknown>;
  actions: Array<Record<string, unknown>>;
  stopAfter: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FieldRuleCreate {
  platform: string;
  name: string;
  target: FieldRuleTarget;
  actions: Array<Record<string, unknown>>;
  accountSlot?: number | null;
  position?: number;
  enabled?: boolean;
  targetKey?: string | null;
  conditions?: Record<string, unknown>;
  stopAfter?: boolean;
}

export type FieldRuleUpdate = Partial<Omit<FieldRuleCreate, 'platform'>>;

export interface FieldRulePreviewRequest {
  platform: string;
  accountSlot?: number | null;
  /** Preview against a real listing… */
  listingId?: string;
  /** …or an inline sample. */
  sample?: Record<string, unknown>;
  /** Unsaved draft rules to preview instead of the stored ones. */
  rules?: FieldRuleCreate[];
}

// ─── Per-channel field rules (title/description/attribute transforms) ───────

export class FieldRulesResource {
  constructor(private http: HttpClient) {}

  /** List rules, optionally for one platform. Envelope: `{ data }`. */
  list(params: { platform?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/field-rules', query: params });
  }
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/field-rules/${encodeURIComponent(id)}` });
  }
  create(body: FieldRuleCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/field-rules', body, idempotencyKey: opts.idempotencyKey });
  }
  update(id: string, body: FieldRuleUpdate, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'PATCH', path: `/v1/field-rules/${encodeURIComponent(id)}`, body, idempotencyKey: opts.idempotencyKey });
  }
  /** Set the run order of several rules at once. */
  reorder(order: Array<{ id: string; position: number }>, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/field-rules/reorder', body: { order }, idempotencyKey: opts.idempotencyKey });
  }
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({ method: 'DELETE', path: `/v1/field-rules/${encodeURIComponent(id)}`, idempotencyKey: opts.idempotencyKey });
  }
  /** What the rules would produce for a listing on one channel (before/after + trace). */
  preview(body: FieldRulePreviewRequest) {
    return this.http.request<JsonObject>({ method: 'POST', path: '/v1/field-rules/preview', body });
  }
}
