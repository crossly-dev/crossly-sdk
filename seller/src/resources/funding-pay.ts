/**
 * Crossly Funding — paying Crossly with restricted funding CBX (api routes/v1/write/funding-pay.ts, docs/FUNDING.md
 * §4.A9): shipping labels (a shipping-wallet top-up), Crossly plan invoices and Vault fees.
 *
 * Reads need `funding:read`, pays `funding:write` (first-party only). A pay over your approval threshold with no
 * approved draw for the use is refused 403 `funding_approval_required` with `details.approvalsNeeded`; a balance that
 * does not cover it, 402 `funding_insufficient`.
 */
import type { HttpClient } from './_shared.js';
import type { FundingUse } from './funding-controls.js';
import type { GetFundingSpendableResponse, GetFundingSpendableResponseData } from '../generated/api-types.js';

export type FundingSpendable = GetFundingSpendableResponseData;

export interface FundingReceipt {
  id: string;
  use: FundingUse;
  subjectType: 'shipping_wallet_topup' | 'crossly_invoice' | 'vault_withdraw_fee';
  subjectRef: string | null;
  idempotencyKey: string;
  amountCents: number;
  chargedCents: number;
  drawId: string | null;
  status: 'pending' | 'paid' | 'failed';
  error: string | null;
  memo: string | null;
  actorUserId: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface FundingPayResult {
  receipt: FundingReceipt;
  duplicate: boolean;
}

export class FundingPayResource {
  constructor(private readonly http: HttpClient) {}
  /** What funding can pay right now, per Crossly use (0 = none, or your controls refuse it). */
  spendable() {
    return this.http.request<GetFundingSpendableResponse>({ method: 'GET', path: '/v1/funding/spendable' });
  }
  /** Your funding payments to Crossly, newest first. */
  receipts(query?: { limit?: number }) {
    return this.http.request<{ data: FundingReceipt[] }>({ method: 'GET', path: '/v1/funding/receipts', query });
  }
  /** Top up your shipping wallet with funding (labels debit it). Idempotent on `idempotencyKey`. */
  shippingLabels(input: { amountCents: number; idempotencyKey: string }) {
    return this.http.request<{ data: FundingPayResult & { balanceAfterCents: number | null } }>({
      method: 'POST',
      path: '/v1/funding/pay/shipping-labels',
      body: input,
    });
  }
  /** Pay an open invoice of your Crossly plan with funding. Idempotent per invoice. */
  crosslyFees(input: { invoiceId: string }) {
    return this.http.request<{ data: FundingPayResult }>({ method: 'POST', path: '/v1/funding/pay/crossly-fees', body: input });
  }
  /** Ship a stored Vault unit home, its fee paid with funding instead of your card. */
  vaultFees(input: { vaultItemId: string; speed?: 'standard' | 'expedited' }) {
    return this.http.request<{ data: { ok: true; feeCents: number; earlyWithdrawCents: number } }>({
      method: 'POST',
      path: '/v1/funding/pay/vault-fees',
      body: input,
    });
  }
}
