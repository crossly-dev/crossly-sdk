import type { HttpClient, IdempotencyOpts } from './_shared.js';

// ─── Word alerts ────────────────────────────────────────────────────────────
//
// The store's prohibited and risky words per marketplace (X-Storefront-Id, else the default store). Crossly ships a
// built-in list (ids `default:<key>`: replica, counterfeit, off-site payment on marketplaces that take payment…);
// a store switches one off or changes what a hit does, and adds its own. A `block` hit stops that marketplace's
// publish on every path; a `warn` hit is shown in the editors.

export type WordRuleSeverity = 'warn' | 'block';
export type WordRuleMatch = 'word' | 'regex';
export type WordRuleField = 'title' | 'description' | 'tags' | 'brand';

export interface WordRule {
  /** A custom rule's uuid, or `default:<key>` for a built-in. */
  id: string;
  /** A marketplace id, or 'all'. */
  platform: string;
  pattern: string;
  match: WordRuleMatch;
  /** [] = every field. */
  fields: WordRuleField[];
  severity: WordRuleSeverity;
  note: string | null;
  enabled: boolean;
  builtIn: boolean;
}

export interface WordRuleInput {
  /** A marketplace id or 'all' (default). */
  platform?: string;
  /** The word, phrase (match: 'word') or regular expression (match: 'regex'); at most 200 characters. */
  pattern: string;
  match?: WordRuleMatch;
  fields?: WordRuleField[];
  severity?: WordRuleSeverity;
  note?: string | null;
  enabled?: boolean;
}

/** A built-in takes only `enabled` and `severity`. */
export type WordRulePatch = Partial<WordRuleInput>;

export interface WordCheckBody {
  title?: string | null;
  description?: string | null;
  tags?: string[] | null;
  brand?: string | null;
  /** Marketplace ids; omitted = only the rules that apply everywhere (reported as 'all'). */
  platforms?: string[];
  /** A marketplace's own fields, checked instead for it. */
  overrides?: Record<string, { title?: string; description?: string; tags?: string[]; brand?: string }>;
}

export interface WordHit {
  ruleId: string;
  pattern: string;
  match: string;
  field: WordRuleField;
  tagIndex?: number;
  start: number;
  end: number;
  severity: WordRuleSeverity;
  note: string | null;
}

export interface WordCheckResult {
  blocked: string[];
  results: Array<{ platform: string; blocked: boolean; reason: string | null; hits: WordHit[] }>;
}

export class ListingWordRulesResource {
  constructor(private http: HttpClient) {}

  /** The store's rules, built-ins first. Envelope: `{ data: { rules } }`. */
  list() {
    return this.http.request<{ data: { rules: WordRule[] } }>({ method: 'GET', path: '/v1/listing-word-rules' });
  }

  /** Add a rule of the store's own. Envelope: `{ data }` (the rule). */
  create(body: WordRuleInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WordRule }>({
      method: 'POST',
      path: '/v1/listing-word-rules',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Change a rule; only the fields sent change. Envelope: `{ data }` (the rule). */
  update(id: string, body: WordRulePatch, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WordRule }>({
      method: 'PATCH',
      path: `/v1/listing-word-rules/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Remove the store's rule; for a built-in, back to Crossly's own. Envelope: `{ data: { deleted, rule } }`. */
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { deleted: boolean; rule: WordRule | null } }>({
      method: 'DELETE',
      path: `/v1/listing-word-rules/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Which rules a title / description / tags / brand hit, per marketplace. Nothing is saved. Envelope: `{ data }`. */
  check(body: WordCheckBody) {
    return this.http.request<{ data: WordCheckResult }>({ method: 'POST', path: '/v1/listings/word-check', body });
  }
}
