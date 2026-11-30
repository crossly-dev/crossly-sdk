import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';
import type { FundingUse } from './funding-controls.js';
import type {
  CreateFundingDrawQuoteResponse,
  CreateFundingDrawQuoteResponseData,
  UpdateFundingAutorepayResponse,
} from '../generated/api-types.js';

/**
 * Crossly Funding — inventory financing on your Crossly sales history.
 *
 * Needs `funding:read` for reads and `funding:write` to apply, draw, repay or
 * change auto-repay. A draw is a debt: simple interest at your line's APR,
 * due after the term (30 days); part of every Crossly payout repays it
 * automatically (10–100%, default 20%). A late balance pauses new draws — it
 * is never called early.
 */
export type FundingCriterionStatus = 'pass' | 'fail' | 'review';
export interface FundingCriterion {
  id: string;
  label: string;
  status: FundingCriterionStatus;
  detail: string;
  href?: string;
}
export interface FundingApplication {
  id: string;
  status: 'submitted' | 'approved' | 'declined' | 'needs_review';
  requestedCents: number;
  intendedUse: string;
  previewLimitCents: number;
  decisionReasons: string[];
  creditLineId: string | null;
  reviewNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}
export interface FundingOffer {
  criteria: FundingCriterion[];
  /** `waitlisted`: every seller check passes but the funding pool has no capacity yet. */
  decision: 'approved' | 'declined' | 'needs_review' | 'waitlisted';
  reasons: string[];
  /** The waitlist position when waitlisted, else null. */
  waitlist?: { position: number; joinedAt: string } | null;
  /** The funding terms version an application must accept. */
  termsVersion?: string;
  previewLimitCents: number;
  previewRateBps: number;
  hasLine: boolean;
  lineStatus: string | null;
  latestApplication: FundingApplication | null;
}
export interface FundingScheduleItem {
  movementId: string;
  kind: 'draw' | 'interest';
  amountCents: number;
  remainingCents: number;
  createdAt: string;
  dueAt: string;
  memo: string | null;
}
export interface FundingLine {
  merchantId: string;
  line: {
    id: string;
    status: string;
    frozenReason: string | null;
    limitCents: number;
    earnedLimitCents: number;
    stakeBonusCents: number;
    availableCents: number;
    rateBps: number;
    termDays: number;
    limitComputedAt: string | null;
    createdAt: string;
  } | null;
  outstandingCents: number;
  principalOutstandingCents: number;
  interestOutstandingCents: number;
  accruedInterestCents: number;
  payoffCents: number;
  utilizationBps: number;
  nextDue: { dueAt: string; cents: number } | null;
  overdue: { oldestDueAt: string; cents: number; daysOverdue: number } | null;
  schedule: FundingScheduleItem[];
  autorepayPct: number;
}
export type FundingDisclosure = CreateFundingDrawQuoteResponseData;
export interface FundingDraw {
  id: string;
  purpose: 'supplier_order' | 'checkout';
  channel: string;
  amountCents: number;
  aprBps: number;
  estFeeCents: number;
  dueAt: string;
  supplierName: string | null;
  invoiceRef: string | null;
  invoiceUrl: string | null;
  /** The uploaded invoice, when one was attached (read it with `drawInvoice`). */
  invoiceFile: FundingInvoiceFileRef | null;
  paymentRef: string | null;
  status: string;
  reversedCents: number;
  createdAt: string;
}
export interface FundingInvoiceFileRef {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}
export interface FundingInvoiceFile extends FundingInvoiceFileRef {
  status: 'pending' | 'attached';
  createdAt: string;
}
/** Sign an upload: PDF or image, at most 15 MB. */
export interface FundingInvoiceUploadInput {
  fileName: string;
  contentType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp' | 'image/heic' | 'image/heif';
  contentLength: number;
}
/** One open wholesale invoice in the Funding advance view. */
export interface FundingInvoiceAdvanceRow {
  invoiceId: string;
  invoiceNumber: string;
  buyerUserId: string | null;
  balanceDueCents: number;
  dueAt: string | null;
  /** The advance at the rate, before the line's headroom. */
  potentialCents: number;
  /** What the line can advance on it now. */
  advanceCents: number;
  reason: 'eligible' | 'overdue' | 'no_line' | 'line_unavailable' | 'over_headroom';
}

/** GET /v1/funding/invoice-advance-eligibility. */
export interface FundingInvoiceAdvance {
  rateBps: number;
  line: { status: string; availableCents: number } | null;
  totalAdvanceCents: number;
  totalPotentialCents: number;
  invoices: FundingInvoiceAdvanceRow[];
  drawsAvailable: false;
}

/** PUT the bytes to `uploadUrl` with `headers`, exactly `contentLength` bytes; then draw with `invoiceFileId: file.id`. */
export interface FundingInvoiceUpload {
  file: FundingInvoiceFile;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  maxBytes: number;
}
/** A 15-minute signed link to the invoice. */
export interface FundingInvoiceDownload {
  file: FundingInvoiceFile;
  url: string;
  expiresInSeconds: number;
}
export interface FundingRepayResult {
  repayment: FundingRepayment;
  clientSecret: string | null;
  paymentIntentId: string | null;
  checkoutUrl: string | null;
}
export interface FundingRepayment {
  id: string;
  source: 'card' | 'balance' | 'cbx';
  amountCents: number;
  appliedCents: number;
  refundedCents: number;
  status: string;
  stripePaymentIntentId: string | null;
  failure: string | null;
  createdAt: string;
  settledAt: string | null;
}
export interface FundingStatement {
  months: string[];
  statement: {
    month: string;
    periodStart: string;
    periodEnd: string;
    openingBalanceCents: number;
    drawsCents: number;
    interestCents: number;
    paymentsCents: number;
    creditsCents: number;
    closingBalanceCents: number;
    movements: Array<{
      id: string;
      kind: string;
      label: string;
      deltaCents: number;
      memo: string | null;
      dueAt: string | null;
      createdAt: string;
    }>;
  } | null;
  line: { limitCents: number; rateBps: number; termDays: number; status: string; outstandingCents: number } | null;
}
export interface FundingApplyInput {
  requestedCents: number;
  /** What the money is for: funding is spent only on these uses, never withdrawn. Send with `attest` + `acceptedTermsVersion`. */
  uses?: FundingUse[];
  useBreakdown?: Array<{ use: FundingUse; cents: number }>;
  legalName?: string;
  entityType?: 'llc' | 'corporation' | 'partnership' | 'non_profit' | 'other';
  yearsOperating?: number;
  monthlyRevenueCrosslyCents?: number;
  monthlyRevenueOtherCents?: number;
  termDays?: 30 | 60 | 90;
  autorepayPct?: number;
  documentFileIds?: string[];
  attest?: boolean;
  acceptedTermsVersion?: string;
  /** @deprecated the old single-use field; send `uses`. */
  intendedUse?: 'wholesale_inventory' | 'supplier_order' | 'bulk_sourcing' | 'other';
  note?: string;
}
export interface FundingSupplierDrawInput {
  amountCents: number;
  supplierName: string;
  invoiceRef?: string;
  invoiceUrl?: string;
  /** From `createInvoiceUpload` (after the PUT). */ invoiceFileId?: string;
  acceptedAprBps: number;
  idempotencyKey: string;
}
export interface FundingRepayInput {
  amountCents: number;
  idempotencyKey: string;
  source?: 'balance' | 'card' | 'checkout' | 'cbx';
}

/** Your "notify me when Funding opens" entry (POST /v1/funding/waitlist). */
export interface FundingWaitlistEntry {
  joinedAt: string;
  /** The amount you said you had in mind (cents), or null. */
  requestedAmountCents: number | null;
  /** When you were told Funding opened; null while waiting. */
  notifiedAt: string | null;
}

export class FundingResource {
  constructor(private readonly http: HttpClient) {}
  /** Your pre-qualified limit and the eligibility checklist. */
  offer() {
    return this.http.request<{ data: FundingOffer }>({ method: 'GET', path: '/v1/funding/offer' });
  }
  /** Apply; decided at once (approved / declined / needs_review). */
  apply(input: FundingApplyInput, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: FundingApplication }>({
      method: 'POST',
      path: '/v1/funding/apply',
      body: input,
      idempotencyKey: opts?.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }
  /** Limit, available, outstanding, APR, accrued interest, payoff, schedule. */
  line() {
    return this.http.request<{ data: FundingLine }>({ method: 'GET', path: '/v1/funding/line' });
  }
  /**
   * What the line could advance against the store's open wholesale invoices (eligibility only: `drawsAvailable` is
   * false, an advance cannot be drawn against an invoice yet).
   */
  invoiceAdvance(opts?: StoreOpts) {
    return this.http.request<{ data: FundingInvoiceAdvance }>({
      method: 'GET',
      path: '/v1/funding/invoice-advance-eligibility',
      storefrontId: opts?.storefrontId,
    });
  }
  /**
   * Ask to be told when Crossly Funding opens (while the funding pool holds no capital). Idempotent: the first ask
   * keeps its place; `requestedAmountCents` is the amount you have in mind, never a limit. `funding:write`.
   */
  joinWaitlist(input: { requestedAmountCents?: number | null } = {}, opts?: StoreOpts) {
    return this.http.request<{ data: FundingWaitlistEntry }>({
      method: 'POST',
      path: '/v1/funding/waitlist',
      body: input,
      storefrontId: opts?.storefrontId,
    });
  }
  /** The draws the store made (`opts.storefrontId`; default: the client's store, else the default store, which also owns pre-store draws). */
  draws(opts?: StoreOpts) {
    return this.http.request<{ data: FundingDraw[] }>({
      method: 'GET',
      path: '/v1/funding/draws',
      storefrontId: opts?.storefrontId,
    });
  }
  /** The disclosure for a draw: APR, fee for the term, total, due date. Draws nothing. */
  quoteDraw(amountCents: number) {
    return this.http.request<CreateFundingDrawQuoteResponse>({
      method: 'POST',
      path: '/v1/funding/draws/quote',
      body: { amountCents },
    });
  }
  /** Draw for a supplier order. Echo the quote's `aprBps` as `acceptedAprBps`. */
  draw(input: FundingSupplierDrawInput, opts?: StoreOpts) {
    return this.http.request<{ data: { draw: FundingDraw; duplicate: boolean } }>({
      method: 'POST',
      path: '/v1/funding/draws',
      body: input,
      idempotencyKey: input.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }
  /** Sign an upload for a supplier invoice (PDF / image, ≤ 15 MB); PUT the bytes, then `draw({ invoiceFileId })`. */
  createInvoiceUpload(input: FundingInvoiceUploadInput, opts?: StoreOpts) {
    return this.http.request<{ data: FundingInvoiceUpload }>({
      method: 'POST',
      path: '/v1/funding/invoice-files',
      body: input,
      storefrontId: opts?.storefrontId,
    });
  }
  /** A 15-minute signed link to a draw's uploaded invoice. */
  drawInvoice(drawId: string) {
    return this.http.request<{ data: FundingInvoiceDownload }>({
      method: 'GET',
      path: `/v1/funding/draws/${encodeURIComponent(drawId)}/invoice`,
    });
  }
  repayments(opts?: StoreOpts) {
    return this.http.request<{ data: FundingRepayment[] }>({
      method: 'GET',
      path: '/v1/funding/repayments',
      storefrontId: opts?.storefrontId,
    });
  }
  /** Repay from your payout balance (default), get a card PaymentIntent to confirm, or a hosted Checkout page (`checkoutUrl`). */
  /** `source: 'balance'` debits the store's payout balance (its own account once active, else the owner's). */
  repay(input: FundingRepayInput, opts?: StoreOpts) {
    return this.http.request<{ data: FundingRepayResult }>({
      method: 'POST',
      path: '/v1/funding/repay',
      body: input,
      idempotencyKey: input.idempotencyKey,
      storefrontId: opts?.storefrontId,
    });
  }
  /** Share of each payout that repays your line: 10–100. */
  setAutorepay(pct: number) {
    return this.http.request<UpdateFundingAutorepayResponse>({
      method: 'PUT',
      path: '/v1/funding/autorepay',
      body: { pct },
    });
  }
  /** A monthly statement; omit `month` (YYYY-MM) for the latest. */
  statements(month?: string) {
    return this.http.request<{ data: FundingStatement }>({
      method: 'GET',
      path: '/v1/funding/statements',
      query: month ? { month } : undefined,
    });
  }
}
