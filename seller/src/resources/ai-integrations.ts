import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type { CreateAiKeyTestResponse } from '../generated/api-types.js';

/**
 * Settings › Integrations over /v1 (spec IN2/IN8): a store's AI provider keys with scopes and priority, its AI
 * routing (which provider serves each feature, in order), and the uniform list of every connected integration.
 * Per store: `storefrontId`, else the client's store, else the default store. A key is never returned.
 */

/** One scope a key serves: an AI action id, `image-generate` (Images), or `*` (All). */
export interface AiScopeGrant {
  scope: string;
  /** Lower runs first: 1 = primary, 2 = first fallback… */
  priority: number;
  model?: string | null;
}

export interface AiKey {
  id: string;
  provider: string;
  label: string | null;
  ownerKind: 'store' | 'personal';
  last4: string | null;
  grants: AiScopeGrant[];
  status: 'ok' | 'failing' | 'untested';
  lastTestedAt: string | null;
  lastTestError: string | null;
  lastUsedAt: string | null;
  storefrontId: string | null;
  /** The custom OpenAI-compatible endpoint's settings, null for a named provider. */
  customConfig: AiCustomConfig | null;
  createdAt: string;
}

export interface AiKeyList {
  storefrontId: string | null;
  ownerKind: 'store' | 'personal';
  keys: AiKey[];
}

export type AiKeyTest = CreateAiKeyTestResponse;

export interface AiCustomConfig {
  baseUrl: string;
  textModel: string;
  visionModel?: string | null;
  supportsVision?: boolean;
  supportsJsonMode?: boolean;
}

export interface AiKeyInput {
  provider: string;
  apiKey: string;
  label?: string | null;
  customConfig?: AiCustomConfig;
  /** Omitted: the key serves All (`*`) at the next priority. */
  grants?: AiScopeGrant[];
  /** Test the key before saving it (a failing key is refused). */
  test?: boolean;
}

export interface AiKeyEdit {
  apiKey?: string;
  label?: string | null;
  customConfig?: AiCustomConfig;
  grants?: AiScopeGrant[];
}

export interface AiChainStep {
  keyId: string;
  provider: string;
  model: string | null;
  /** True when the step comes from an All (`*`) grant. */
  viaAll: boolean;
}

export interface AiScopeRouting {
  /** An AI action id or `image-generate`. */
  id: string;
  label: string;
  description: string;
  capability: 'text' | 'vision' | 'image';
  group: string;
  /** Runs on its own (inbox triage, attendants…), not only when someone clicks. */
  autoRuns: boolean;
  defaultEnabled: boolean;
  enabled: boolean;
  enabledSetting: boolean | null;
  model: string | null;
  chain: AiChainStep[];
  resolvedProvider: string | null;
  problem: string | null;
}

export interface AiRouting {
  storefrontId: string | null;
  ownerKind: 'store' | 'personal';
  configured: boolean;
  groups: Array<{ id: string; label: string; scopes: AiScopeRouting[] }>;
  image: Record<string, unknown>;
}

export interface AiRoutingInput {
  /** The scope's own chain, first = primary; [] = only the All keys serve it. */
  chain?: Array<{ keyId: string; model?: string | null }>;
  enabled?: boolean | null;
  model?: string | null;
}

/** Who runs an AI feature: the store's providers, your personal key, Crossly's credits, nobody (off), or nothing can. */
export type AiKeySource = 'store' | 'personal' | 'crossly' | 'off' | 'none';

export interface AiFeatureResolution {
  /** An AI action id or `image-generate`. */
  scope: string;
  label: string;
  group: string;
  capability: 'text' | 'vision' | 'image';
  enabled: boolean;
  source: AiKeySource;
  /** The key that would run it; null for Crossly, off and none. */
  keyId: string | null;
  provider: string | null;
  model: string | null;
  /** Crossly first: the key that takes over when the plan's allowance is used up. */
  fallback: { source: 'store' | 'personal'; keyId: string | null; provider: string } | null;
  /** Calls in the last `windowDays` days. */
  calls30d: number;
  problem: string | null;
}

export interface AiKeyResolution {
  storefrontId: string | null;
  windowDays: number;
  personalKey: boolean;
  groups: Array<{ id: string; label: string }>;
  features: AiFeatureResolution[];
}

export interface IntegrationRow {
  kind: 'ai' | 'crm' | 'email' | 'design' | string;
  id: string;
  provider: string;
  name: string;
  status: 'connected' | 'failing' | 'needs_attention' | 'off';
  /** One sanitized line when status is failing or needs_attention. */
  statusNote: string | null;
  uses: string[];
  /** AI keys: the scope chips ("All", "Listing copy"). */
  chips: string[];
  lastUsedAt: string | null;
  connectedAt: string;
  detailPath: string | null;
}

export interface IntegrationsOverview {
  storefrontId: string | null;
  groups: Array<{ kind: string; rows: IntegrationRow[] }>;
}

type OwnerOpts = StoreOpts & { owner?: 'store' | 'personal' };

function ownerQuery(opts: OwnerOpts) {
  return opts.owner ? { owner: opts.owner } : undefined;
}

export class AiIntegrationsResource {
  constructor(private readonly http: HttpClient) {}

  /** The store's AI keys (or `owner: 'personal'`: your own). */
  listKeys(opts: OwnerOpts = {}) {
    return this.http.request<AiKeyList>({ method: 'GET', path: '/v1/ai/keys', query: ownerQuery(opts), storefrontId: opts.storefrontId });
  }
  /** Test a key before saving it. */
  testNewKey(body: { provider: string; apiKey: string; customConfig?: AiCustomConfig }, opts: StoreOpts = {}) {
    return this.http.request<AiKeyTest>({ method: 'POST', path: '/v1/ai/keys/test', body, storefrontId: opts.storefrontId });
  }
  /** Connect a key to the store with scopes and priority. */
  addKey(body: AiKeyInput, opts: OwnerOpts & IdempotencyOpts = {}) {
    return this.http.request<{ key: AiKey | null; test: AiKeyTest | null }>({
      method: 'POST',
      path: '/v1/ai/keys',
      body,
      query: ownerQuery(opts),
      idempotencyKey: opts.idempotencyKey,
      storefrontId: opts.storefrontId,
    });
  }
  /** Replace, rename, or change a key's scopes, priority and models. */
  editKey(id: string, body: AiKeyEdit, opts: OwnerOpts = {}) {
    return this.http.request<{ key: AiKey | null; test: AiKeyTest | null }>({
      method: 'PATCH',
      path: `/v1/ai/keys/${encodeURIComponent(id)}`,
      body,
      query: ownerQuery(opts),
      storefrontId: opts.storefrontId,
    });
  }
  /** Disconnect a key. */
  removeKey(id: string, opts: OwnerOpts = {}) {
    return this.http.request<{ success: true }>({
      method: 'DELETE',
      path: `/v1/ai/keys/${encodeURIComponent(id)}`,
      query: ownerQuery(opts),
      storefrontId: opts.storefrontId,
    });
  }
  /** Re-test a saved key. */
  testKey(id: string, opts: OwnerOpts = {}) {
    return this.http.request<AiKeyTest>({
      method: 'POST',
      path: `/v1/ai/keys/${encodeURIComponent(id)}/test`,
      query: ownerQuery(opts),
      storefrontId: opts.storefrontId,
    });
  }
  /** Which provider serves each AI feature, in order, and whether it is on; plus Images. */
  routing(opts: OwnerOpts = {}) {
    return this.http.request<AiRouting>({ method: 'GET', path: '/v1/ai/routing', query: ownerQuery(opts), storefrontId: opts.storefrontId });
  }
  /** Set one feature's chain, model or on/off (`scope` = an AI action id or `image-generate`). */
  setRouting(scope: string, body: AiRoutingInput, opts: OwnerOpts = {}) {
    return this.http.request<{ success: true; routing: AiRouting }>({
      method: 'PUT',
      path: `/v1/ai/routing/${encodeURIComponent(scope)}`,
      body,
      query: ownerQuery(opts),
      storefrontId: opts.storefrontId,
    });
  }
  /** Which key runs each AI feature (store providers, your personal key, Crossly credits) and its last-30-day calls. */
  resolution(opts: StoreOpts = {}) {
    return this.http.request<AiKeyResolution>({ method: 'GET', path: '/v1/ai/keys/resolution', storefrontId: opts.storefrontId });
  }
  /** Every connected integration of the store (AI, CRM, email senders, design apps), uniform rows by kind. */
  overview(opts: StoreOpts = {}) {
    return this.http.request<IntegrationsOverview>({ method: 'GET', path: '/v1/integrations', storefrontId: opts.storefrontId });
  }
}
