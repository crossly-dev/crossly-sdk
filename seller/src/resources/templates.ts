import type { HttpClient, JsonObject, IdempotencyOpts } from './_shared.js';
import type { CreateMeTemplateImportResponse, TokenObject } from '../generated/api-types.js';

/**
 * Templates — one unified store for full-listing templates AND
 * description snippets. `scope` distinguishes them.
 *
 * Fields:
 *   - Description-scope: description, descriptionVariants
 *   - Listing-scope: title/titleVariants + master-form typed fields
 *     (brand, condition, color, material, size, weightOz, dimensions,
 *     categoryPath, tags, platformOverrides) + defaultForCategory + isDefault
 *     + defaultForAll (the one template every new listing starts from)
 *
 * `suggest({ category })` returns the seller's default template for
 * that category — one HTTP call for "hydrate the form with my default".
 * `share(id)` mints a public read-only URL. `importJson(items)` bulk-
 * imports from a JSON blob.
 */
export class TemplatesResource {
  constructor(private http: HttpClient) {}

  /** List. Optional scope filter and defaultForCategory filter. */
  list(query: { scope?: 'listing' | 'description'; category?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/me/templates', query });
  }
  get(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/me/templates/${encodeURIComponent(id)}` });
  }
  /** Seller's default template for a category (`null` when unset). Without a category: the template every new
   *  listing starts from (`defaultForAll`). */
  suggest(query: { category?: string } = {}) {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/me/templates/suggest', query });
  }

  /**
   * Render a template's title + description against a listing's context.
   *
   * Read-only despite the POST — the context is a body, not a query string.
   *
   * `missingTokens` is the point: warn "this template wants a Year and this
   * item has none" BEFORE applying, rather than after a title reads oddly on
   * a live listing.
   *
   * Tokens are SINGLE braces (`{brand}`, not `{{brand}}`), and anything in
   * braces that isn't a known token is left alone — `{50% off}` is copy the
   * seller typed, not a token we failed to fill.
   *
   * `variantIndex`: 0 is the base title, 1..n index into the stashed A/B
   * variants. Past the end falls back to the base rather than rendering empty.
   */
  render(
    id: string,
    body: { context?: Record<string, unknown>; variantIndex?: number } = {},
  ) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/me/templates/${encodeURIComponent(id)}/render`,
      body,
    });
  }
  create(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/me/templates',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  patch(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PATCH',
      path: `/v1/me/templates/${encodeURIComponent(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  remove(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/me/templates/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  share(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<TokenObject>({
      method: 'POST',
      path: `/v1/me/templates/${encodeURIComponent(id)}/share`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  revokeShare(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/me/templates/${encodeURIComponent(id)}/share`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Apply a template to many listings (up to 500). `mode` 'fill_empty' (the default) fills only the fields a
   * listing has no value for; 'overwrite' replaces every field the template fills. Title + description render
   * against each listing and are pushed to its live marketplaces through a bulk job (`bulkJobId`).
   */
  applyBulk(id: string, body: { ids: string[]; mode?: 'fill_empty' | 'overwrite' }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ matched: number; updated: number; unchanged: number; bulkJobId: string | null }>({
      method: 'POST',
      path: `/v1/me/templates/${encodeURIComponent(id)}/apply-bulk`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  importJson(items: JsonObject | JsonObject[], opts: IdempotencyOpts = {}) {
    return this.http.request<CreateMeTemplateImportResponse>({
      method: 'POST',
      path: '/v1/me/templates/import',
      body: items,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Public share view (no auth). */
  fetchShared(token: string) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/public/templates/${encodeURIComponent(token)}`,
    });
  }
}
