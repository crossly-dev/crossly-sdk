/**
 * `crossly.books`: Books & tax over /v1/books (docs/ANALYTICS-BOOKS.md). One P&L on the Schedule C lines, the sale
 * rows behind it, expenses, 1099-K reconciliation and the tax profile. Money is integer CENTS.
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
  /** Delete one (`books:write`). It leaves the P&L and the exports. */
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<BooksDeletedResponse>({
      method: 'DELETE',
      path: `/v1/books/expenses/${encodeURIComponent(id)}`,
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

  constructor(private http: HttpClient) {
    this.expenses = new BooksExpensesResource(http);
    this.form1099k = new Books1099kResource(http);
    this.taxProfile = new BooksTaxProfileResource(http);
  }

  /** The P&L for a year (default this year) and period (default fy): Schedule C lines, monthly, by marketplace, tax. */
  get(params: BooksQueryParams = {}) {
    return this.http.request<BooksResponse>({ method: 'GET', path: '/v1/books', query: csvQuery(params) });
  }
  /** The sale rows behind any line, newest first, paged. */
  transactions(params: BooksTransactionsParams = {}) {
    return this.http.request<BooksRowsResponse>({ method: 'GET', path: '/v1/books/transactions', query: csvQuery(params) });
  }
}
