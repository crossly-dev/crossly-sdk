/**
 * Crossly Funding — spend controls, approvals, draws for an approved use, the pool and pool staking
 * (api routes/v1/write/funding-controls.ts, docs/FUNDING.md §4.A8–A11).
 *
 * Reads need `funding:read`; changing controls, drawing and staking `funding:write`; deciding a held draw
 * `funding:approve`. Every write scope is first-party only: your own tokens, never a third-party app.
 */
import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type {
  DeleteFundingMemberResponse,
  DeleteFundingMemberResponseDataMembers,
  UpdateFundingMemberResponse,
} from '../generated/api-types.js';

export type FundingUse =
  | 'wholesale_on_crossly'
  | 'verified_wholesaler'
  | 'shipping_labels'
  | 'crossly_fees'
  | 'ads'
  | 'vault_fees';

export type FundingDrawStage = 'requested' | 'approved' | 'rejected' | 'disbursed' | 'spent' | 'repaid' | 'reversed';

export interface FundingPoolState {
  live: boolean;
  /** Why it is not live: no_mint (no CBX token yet), no_pool, no_price, no_capacity. */
  reason: 'no_mint' | 'no_pool' | 'no_price' | 'no_capacity' | null;
  capacityCents: number;
  lineCapCents: number;
  poolValueCents: number;
  outstandingCents: number;
  utilisationBps: number;
  reserveRatioBps: number;
  maxUtilisationBps: number;
  defaultReserveCents: number;
  sourceLabel: string;
  stakingOpen: boolean;
  drawableBaseUnits: string;
  stakedBaseUnits: string;
  allowedUses: FundingUse[] | null;
  supplierAllowlist: string[] | null;
  centsPerToken: number | null;
  asOf: string;
}

export interface FundingSpendPolicy {
  allowedUses: FundingUse[] | null;
  allowedCounterpartyIds: string[];
  blockedCounterpartyIds: string[];
  approvalThresholdCents: number | null;
  twoPersonRule: boolean;
  updatedAt: string | null;
}

export type FundingMemberLimit = DeleteFundingMemberResponseDataMembers;

export interface FundingControls {
  policy: FundingSpendPolicy;
  members: FundingMemberLimit[];
  effectiveUses: FundingUse[];
  uses: Array<{ id: FundingUse; label: string; description: string; channel: string; operatorCounterparty: boolean; kind: string }>;
  pool: { live: boolean; reason: FundingPoolState['reason']; allowedUses: FundingUse[] | null };
}

export interface FundingTimelineStep {
  stage: FundingDrawStage;
  label: string;
  at: string | null;
  state: 'done' | 'current' | 'upcoming' | 'skipped';
}

export interface FundingUseDraw {
  id: string;
  amountCents: number;
  aprBps: number;
  dueAt: string | null;
  stage: FundingDrawStage;
  stageLabel: string;
  use: FundingUse | null;
  counterpartyUserId: string | null;
  requestedByUserId: string | null;
  spentCents: number;
  timeline: FundingTimelineStep[];
  createdAt: string;
  [key: string]: unknown;
}

export interface FundingUseDrawInput {
  cents: number;
  use: FundingUse;
  /** The supplier (a wholesale use); not needed for labels, fees, ads or Vault. */
  counterpartyUserId?: string;
  forMemberUserId?: string;
  note?: string;
  /** The APR you were shown (`funding.quoteDraw`). */
  acceptedAprBps: number;
  idempotencyKey: string;
}

export interface FundingPoolStakeView {
  pool: FundingPoolState;
  message: string;
  disclosure: string[];
  /** A trailing reading of what the pool realised, never a promise. Null with nothing to read. */
  apyBps: number | null;
  apyWindowDays: number;
  lockupOptions: number[];
  position: { shares: string; principalBaseUnits: string; lockupDays: number; lockedUntil: string | null; createdAt: string } | null;
  unstakeRequests: Array<{ id: string; shares: string; status: 'queued' | 'paid' | 'cancelled'; requestedAt: string; paidBaseUnits: string | null; paidAt: string | null }>;
  history: Array<{ id: string; kind: string; deltaBaseUnits: string; memo: string | null; createdAt: string }>;
  waitlist: { position: number; joinedAt: string } | null;
}

export class FundingControlsResource {
  constructor(private readonly http: HttpClient) {}
  /** The pool: live or not and why, capacity, utilisation, reserve. */
  pool() {
    return this.http.request<{ data: FundingPoolState }>({ method: 'GET', path: '/v1/funding/pool' });
  }
  /** Your spend controls and member limits. */
  get() {
    return this.http.request<{ data: FundingControls }>({ method: 'GET', path: '/v1/funding/controls' });
  }
  /** Change your spend controls (only what you pass). */
  update(patch: Partial<Omit<FundingSpendPolicy, 'updatedAt'>>) {
    return this.http.request<{ data: FundingSpendPolicy }>({ method: 'PUT', path: '/v1/funding/controls', body: patch });
  }
  /** Set a team member's funding limit. */
  setMemberLimit(memberUserId: string, input: { limitCents: number; period?: 'draw' | 'month' }) {
    return this.http.request<UpdateFundingMemberResponse>({
      method: 'PUT',
      path: `/v1/funding/members/${encodeURIComponent(memberUserId)}`,
      body: input,
    });
  }
  /** Remove a member's funding limit (they can no longer draw). */
  removeMemberLimit(memberUserId: string) {
    return this.http.request<DeleteFundingMemberResponse>({
      method: 'DELETE',
      path: `/v1/funding/members/${encodeURIComponent(memberUserId)}`,
    });
  }
  /** Request a draw for an approved use: held for approval, or disbursed now. A debt with interest. */
  requestDraw(input: FundingUseDrawInput, opts?: StoreOpts & IdempotencyOpts) {
    return this.http.request<{ data: { draw: FundingUseDraw; duplicate: boolean; approvalsNeeded?: number } }>({
      method: 'POST',
      path: '/v1/funding/draws/use',
      body: input,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }
  /** One draw with its timeline. */
  getDraw(id: string) {
    return this.http.request<{ data: FundingUseDraw }>({ method: 'GET', path: `/v1/funding/draws/${encodeURIComponent(id)}` });
  }
  /** Draws waiting on an approver. */
  approvals() {
    return this.http.request<{ data: (FundingUseDraw & { approvalsNeeded: number })[] }>({ method: 'GET', path: '/v1/funding/approvals' });
  }
  /** Approve a held draw (never one you requested). */
  approve(id: string, note?: string) {
    return this.http.request<{ data: { draw: FundingUseDraw } }>({
      method: 'POST',
      path: `/v1/funding/draws/${encodeURIComponent(id)}/approve`,
      body: note ? { note } : {},
    });
  }
  /** Reject a held draw. */
  reject(id: string, note?: string) {
    return this.http.request<{ data: { draw: FundingUseDraw } }>({
      method: 'POST',
      path: `/v1/funding/draws/${encodeURIComponent(id)}/reject`,
      body: note ? { note } : {},
    });
  }
  /** Your pool position, the APY reading, lockup, queue and the risk disclosure. */
  stakeView() {
    return this.http.request<{ data: FundingPoolStakeView }>({ method: 'GET', path: '/v1/funding/pool/stake' });
  }
  /** Stake earned CBX into the pool. Refused, with the reason, until staking opens. */
  stake(input: { baseUnits: string; lockupDays?: 30 | 90 | 180; acceptedDisclosure: true; idempotencyKey: string }) {
    return this.http.request<{ data: { duplicate: boolean; view: FundingPoolStakeView } }>({
      method: 'POST',
      path: '/v1/funding/pool/stake',
      body: input,
    });
  }
  /** Queue an unstake (paid FIFO after the lockup). */
  unstake(input: { shares: string; idempotencyKey: string }) {
    return this.http.request<{ data: FundingPoolStakeView }>({ method: 'POST', path: '/v1/funding/pool/unstake', body: input });
  }
  /** Cancel a queued unstake that has not been paid yet. */
  cancelUnstake(requestId: string) {
    return this.http.request<{ data: FundingPoolStakeView }>({
      method: 'POST',
      path: `/v1/funding/pool/unstake/${encodeURIComponent(requestId)}/cancel`,
      body: {},
    });
  }
  /** A place in the staker waitlist: told when staking into the pool opens. */
  joinStakingWaitlist() {
    return this.http.request<{ data: FundingPoolStakeView }>({ method: 'POST', path: '/v1/funding/pool/waitlist', body: {} });
  }
}
