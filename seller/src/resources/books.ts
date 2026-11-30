/**
 * `crossly.books`: Books & tax over /v1/books (docs/ANALYTICS-BOOKS.md). One P&L on the Schedule C lines, the sale
 * rows behind it, expenses, 1099-K reconciliation, sales-tax economic nexus for direct channels and the tax profile. Money is integer CENTS.
 *
 * Scopes: reads take `analytics:read` (or `tax:read`); the tax profile, which carries the EIN and business address,
 * takes `tax:read` (or `books:write`); every write takes `books:write`. Mileage stays on `crossly.tax` (/v1/mileage).
 *
 * Each call names its method and a literal path, and its response type is a single alias (no nested generics):
 * api `v1-parity.test.ts` reads these calls as text to prove every route has an SDK method.
 */
import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import { csvQuery } from './analytics-experiments.js';
import type {
  AnalyticsPage,
  BooksPayload,
  BooksPeriod,
  BooksQueryParams,
  DataEnvelope,
  ExpenseInput,
  Form1099kInput,
  TaxProfileInput,
} from '../types.js';
import type { GetBook1099kResponse } from '../generated/api-types.js';

export interface BooksTransactionsParams extends BooksQueryParams {
  platform?: string;
  /** completed = counted in income; pending = details not in yet (carry no money). Default all. */
  status?: 'completed' | 'cancelled' | 'refunded' | 'pending' | 'all';
  page?: number;
  /** At most 100. Default 50. */
  size?: number;
}

export interface BooksExpensesParams {
  year?: number;
  period?: BooksPeriod;
  /** An expense category id. */
  category?: string;
  page?: number;
  /** At most 100. Default 25. */
  size?: number;
}

export type BooksResponse = DataEnvelope<BooksPayload>;
export type BooksRowsResponse = DataEnvelope<{ rows: JsonObject[]; page: AnalyticsPage }>;
export type BooksRowResponse = DataEnvelope<JsonObject>;
export type BooksDeletedResponse = DataEnvelope<{ id: string; deleted: true }>;
export type Books1099kResponse = GetBook1099kResponse;

export type BooksNexusStatus = 'below' | 'approaching' | 'over';
export type BooksDirectChannel = 'storefront' | 'wholesale' | 'pos' | 'live';

export interface BooksNexusWindowTotals {
  /** Taxable direct sales into the state in the window, in cents. */
  salesCents: number;
  transactions: number;
  /** 1 = the threshold is reached; 0 where the state has none. */
  progress: number;
  status: BooksNexusStatus;
}

/** One ship-to state of GET /v1/books/nexus. */
export interface BooksNexusState {
  state: string;
  name: string;
  /** Null where there is no general sales tax (DE, MT, NH, OR). */
  threshold: { salesCents: number; transactions: number | null; requireBoth: boolean; localOnly?: boolean } | null;
  homeState: boolean;
  trailing12: BooksNexusWindowTotals;
  calendarYear: BooksNexusWindowTotals;
  /** The worse of the two windows. */
  status: BooksNexusStatus;
  progress: number;
  byChannel: Record<BooksDirectChannel, number>;
  exemptSalesCents: number;
  exemptTransactions: number;
}

export interface BooksNexusPayload {
  asOf: string;
  thresholdsAsOf: string;
  approachingRatio: number;
  homeState: string | null;
  windows: { trailing12: { from: string; to: string }; calendarYear: { from: string; to: string } };
  states: BooksNexusState[];
  unknownState: { salesCents: number; transactions: number };
  outsideUs: { salesCents: number; transactions: number };
  facilitated: { salesCents: number; transactions: number };
  insights: JsonObject[];
}

export type BooksNexusResponse = DataEnvelope<BooksNexusPayload>;
export interface BooksExpenseImportBody {
  /** The CSV text: headers date, amount, category, vendor, note (the dashboard's template). At most 1 MB, 2,000 rows. */
  csv: string;
  /** false (default) = preview only; true = import the valid rows that are not duplicates. */
  commit?: boolean;
  /** The category of a row whose category cell is empty. */
  defaultCategory?: string;
}
export interface BooksExpenseImportRow {
  line: number;
  date: string | null;
  amountCents: number | null;
  category: string | null;
  vendor: string | null;
  note: string | null;
  errors: string[];
  /** existing = the books already hold this date + amount + vendor; file = an earlier row does. */
  duplicate: 'existing' | 'file' | null;
}
export interface BooksExpenseImportResult {
  rows: BooksExpenseImportRow[];
  summary: { total: number; valid: number; invalid: number; duplicates: number; toImport: number };
  committed: boolean;
  imported: number;
}
export type BooksExpenseImportResponse = DataEnvelope<BooksExpenseImportResult>;

export interface BooksReceiptInbox {
  address: string;
  isActive: boolean;
  pendingCount: number;
  lastReceivedAt: string | null;
}
export type BooksReceiptInboxResponse = DataEnvelope<BooksReceiptInbox>;
export interface BooksReceiptsParams {
  status?: 'pending' | 'accepted' | 'dismissed';
  page?: number;
  /** At most 100. Default 25. */
  size?: number;
}
export type BooksReceiptsResponse = DataEnvelope<{ items: JsonObject[]; page: AnalyticsPage }>;
export interface BooksReceiptAcceptBody {
  date?: string;
  amountCents?: number;
  category?: string;
  vendor?: string | null;
  description?: string | null;
}
export type BooksReceiptAcceptResponse = DataEnvelope<{ receipt: JsonObject; expense: JsonObject }>;

/** `books.expenses`: logged business expenses. */
export class BooksExpensesResource {
  constructor(private http: HttpClient) {}

  /** Expenses in a year and period (recurring ones expanded), paged. */
  list(params: BooksExpensesParams = {}) {
    return this.http.request<BooksRowsResponse>({ method: 'GET', path: '/v1/books/expenses', query: csvQuery(params) });
  }
  /** Log one (`books:write`). */
  create(body: ExpenseInput, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksRowResponse>({
      method: 'POST',
      path: '/v1/books/expenses',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Change one (`books:write`). */
  update(id: string, patch: Partial<ExpenseInput>, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksRowResponse>({
      method: 'PATCH',
      path: `/v1/books/expenses/${encodeURIComponent(id)}`,
      body: patch,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /**
   * Import a CSV of expenses (`books:write`): `commit: false` (default) previews every row with its errors and
   * duplicates; `commit: true` imports the valid new rows. Deduped by date + amount + vendor.
   */
  importCsv(body: BooksExpenseImportBody, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksExpenseImportResponse>({
      method: 'POST',
      path: '/v1/books/expenses/import',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Delete one (`books:write`). It leaves the P&L and the exports. */
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksDeletedResponse>({
      method: 'DELETE',
      path: `/v1/books/expenses/${encodeURIComponent(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/** `books.receiptInbox`: the receipts+<token>@ address and the receipts emailed to it, to accept or dismiss. */
export class BooksReceiptInboxResource {
  constructor(private http: HttpClient) {}

  /** The address, whether it is on, and how many receipts wait. */
  get() {
    return this.http.request<BooksReceiptInboxResponse>({ method: 'GET', path: '/v1/books/receipt-inbox' });
  }
  /** The receipts, newest first (default status pending), paged. */
  receipts(params: BooksReceiptsParams = {}) {
    return this.http.request<BooksReceiptsResponse>({ method: 'GET', path: '/v1/books/receipt-inbox/receipts', query: csvQuery(params) });
  }
  /** Book one as an expense; fields given replace the pre-fill (`books:write`). */
  accept(id: string, body: BooksReceiptAcceptBody = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksReceiptAcceptResponse>({
      method: 'POST',
      path: `/v1/books/receipt-inbox/receipts/${encodeURIComponent(id)}/accept`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
  /** Keep one out of the books (`books:write`). */
  dismiss(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksRowResponse>({
      method: 'POST',
      path: `/v1/books/receipt-inbox/receipts/${encodeURIComponent(id)}/dismiss`,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/** `books.form1099k`: what each marketplace reported on its 1099-K, beside what Crossly computed. */
export class Books1099kResource {
  constructor(private http: HttpClient) {}

  /** Per marketplace for a year: recorded gross, computed gross, difference, and whether a form is expected. */
  get(params: { year?: number } = {}) {
    return this.http.request<Books1099kResponse>({ method: 'GET', path: '/v1/books/1099k', query: params });
  }
  /** Record (or replace) one marketplace's 1099-K for a year (`books:write`); answers that year's reconciliation. */
  put(body: Form1099kInput, opts: IdempotencyOpts = {}) {
    return this.http.request<Books1099kResponse>({
      method: 'PUT',
      path: '/v1/books/1099k',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/** `books.taxProfile`: time zone, filing status, set-aside, business name / EIN / address. */
export class BooksTaxProfileResource {
  constructor(private http: HttpClient) {}

  get() {
    return this.http.request<BooksRowResponse>({ method: 'GET', path: '/v1/books/tax-profile' });
  }
  /** Fields left out are unchanged (`books:write`). */
  put(body: TaxProfileInput, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksRowResponse>({
      method: 'PUT',
      path: '/v1/books/tax-profile',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

export class BooksResource {
  readonly expenses: BooksExpensesResource;
  readonly form1099k: Books1099kResource;
  readonly taxProfile: BooksTaxProfileResource;
  readonly receiptInbox: BooksReceiptInboxResource;

  constructor(private http: HttpClient) {
    this.expenses = new BooksExpensesResource(http);
    this.form1099k = new Books1099kResource(http);
    this.taxProfile = new BooksTaxProfileResource(http);
    this.receiptInbox = new BooksReceiptInboxResource(http);
  }

  /** The P&L for a year (default this year) and period (default fy): Schedule C lines, monthly, by marketplace, tax. */
  get(params: BooksQueryParams = {}) {
    return this.http.request<BooksResponse>({ method: 'GET', path: '/v1/books', query: csvQuery(params) });
  }
  /**
   * Sales-tax economic nexus for direct channels (storefront, wholesale, POS, live, own web stores): taxable sales
   * per ship-to state over the trailing 12 months and the calendar year, against each state threshold, with status.
   */
  nexus() {
    return this.http.request<BooksNexusResponse>({ method: 'GET', path: '/v1/books/nexus' });
  }
  /** The sale rows behind any line, newest first, paged. */
  transactions(params: BooksTransactionsParams = {}) {
    return this.http.request<BooksRowsResponse>({ method: 'GET', path: '/v1/books/transactions', query: csvQuery(params) });
  }
}
