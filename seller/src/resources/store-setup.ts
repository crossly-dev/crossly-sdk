/**
 * `crossly.storeSetup`: the store readiness checklist (the block on the Settings home and the Dashboard).
 *
 *   status()            GET  /v1/setup/store                    `storefronts:read`
 *   dismiss(stepId)     POST /v1/setup/store/{stepId}/dismiss   `storefronts:write`
 *
 * Both read the store `X-Storefront-Id` names (no header = the default store). Each step is derived from live state
 * (a marketplace connected, a ship-from address, default policies, a plan, the extension, detected-events rules;
 * optional: the desktop app, an email inbox, a teammate). A dismissed step counts as handled. Each call names its
 * method and a literal path, and its response type is a single alias: api `v1-parity.test.ts` reads these calls as
 * text to prove every route has an SDK method.
 */
import type { HttpClient } from './_shared.js';
import type { DataEnvelope } from '../types.js';

export type StoreSetupStepId =
  | 'marketplace'
  | 'ship-from'
  | 'policies'
  | 'plan'
  | 'extension'
  | 'detected-events'
  | 'desktop'
  | 'email'
  | 'teammate';

export interface StoreSetupStep {
  id: StoreSetupStepId;
  label: string;
  /** One line on why it matters or how to finish it. */
  hint: string;
  /** The Crossly web page that completes the step. */
  href: string;
  /** Optional steps never keep the checklist open. */
  optional: boolean;
  /** What the store's live state says. */
  done: boolean;
  /** The seller hid it; counts as handled. */
  dismissed: boolean;
}

export interface StoreSetup {
  /** The store the checklist describes; null for an account with no store yet. */
  storefrontId: string | null;
  steps: StoreSetupStep[];
  /** Required steps done or dismissed, of `requiredTotal` ("3 of 6 done"). */
  requiredDone: number;
  requiredTotal: number;
  /** Every required step is done or dismissed. */
  complete: boolean;
  /** The seller hid the checklist for this store in the dashboard (it can be shown again there). */
  hidden?: boolean;
}

export type StoreSetupResponse = DataEnvelope<StoreSetup>;

export class StoreSetupResource {
  constructor(private http: HttpClient) {}

  /** The store's setup checklist: each step, whether it is done or dismissed, and the page that completes it. */
  status() {
    return this.http.request<StoreSetupResponse>({ method: 'GET', path: '/v1/setup/store' });
  }

  /** Dismiss one step (staying on Free, keeping the default detection rules). Idempotent; answers the checklist. */
  dismiss(stepId: StoreSetupStepId) {
    return this.http.request<StoreSetupResponse>({
      method: 'POST',
      path: `/v1/setup/store/${encodeURIComponent(stepId)}/dismiss`,
    });
  }
}
