import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** A marketplace account's settings panel (which ones an account has depends on its marketplace). */
export type ConnectionPanelId =
  | 'offer_defaults'
  | 'mercari_smart_pricing'
  | 'ebay_offers_and_policies'
  | 'poshmark_listing_defaults'
  | 'bump_defaults'
  | 'whatnot_defaults';

export type ConnectionPanelActionId = 'sync_business_policies';

/** One panel of one account: every field's saved value, else its default (plus what the server wrote, read-only). */
export interface ConnectionPanel {
  accountId: string;
  platform: string;
  panelId: ConnectionPanelId;
  values: Record<string, boolean | number | string | null | unknown>;
}

/** A partial update: each field to its new value, null to put it back to its default. */
export type ConnectionPanelPatch = Record<string, boolean | number | string | null>;

export interface ConnectionPanelActionResult {
  panel: ConnectionPanel;
  result: Record<string, unknown>;
}

const path = (accountId: string, panelId: ConnectionPanelId) =>
  `/v1/connections/${encodeURIComponent(accountId)}/settings/${encodeURIComponent(panelId)}`;

/**
 * A marketplace account's settings panels: offer defaults (net-payout auto-accept / auto-decline), Mercari Smart
 * Pricing, eBay Best Offer + business-policy import, Poshmark listing defaults, the bump schedule, Whatnot defaults.
 * New listings on the account get the saved defaults at publish wherever they do not set them.
 */
export class ConnectionPanelsResource {
  constructor(private http: HttpClient) {}

  get(accountId: string, panelId: ConnectionPanelId) {
    return this.http.request<{ data: ConnectionPanel }>({ method: 'GET', path: path(accountId, panelId) });
  }

  update(accountId: string, panelId: ConnectionPanelId, patch: ConnectionPanelPatch, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: ConnectionPanel }>({
      method: 'PATCH',
      path: path(accountId, panelId),
      body: patch,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Run a panel action, e.g. `sync_business_policies` on `ebay_offers_and_policies` (imports eBay's policies as Crossly policies). */
  runAction(accountId: string, panelId: ConnectionPanelId, actionId: ConnectionPanelActionId, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: ConnectionPanelActionResult }>({
      method: 'POST',
      path: `${path(accountId, panelId)}/actions/${encodeURIComponent(actionId)}`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
