import type { HttpClient } from './_shared.js';
import type {
  ActionLogArea,
  ActionLogCall,
  ActionLogEvent,
  ActionLogExport,
  ActionLogExportFormat,
  ActionLogFacets,
  ActionLogHistogram,
  ActionLogPage,
  ActionLogStatus,
} from './action-log-types.js';
import type { CreateActionLogSearchTranslateResponse } from '../generated/api-types.js';

export type * from './action-log-types.js';

/** Filters shared by `actionLog.list`, `actionLog.histogram` and (in part) `actionLog.createExport`. */
export interface ActionLogFilters {
  platform?: string;
  /** A canonical action key (`listing.delist`; see the public action catalog) or a legacy action word. */
  action?: string;
  category?: string;
  /** Every action of one seller area. */
  area?: ActionLogArea;
  status?: ActionLogStatus;
  source?: string;
  /** With `targetId`: events about that object (a listing, inventory item, order...). */
  targetType?: string;
  targetId?: string;
  /** Only what one team member did. */
  actorUserId?: string;
  /**
   * A search in the activity query language (`action:listing.* -outcome:failure "free text"`, up to 512
   * characters), ANDed with the other filters. `translateSearch` turns a question in words into one.
   */
  q?: string;
  /** ISO lower bound (inclusive) on when the action happened. */
  since?: string;
  /** ISO upper bound (exclusive). */
  until?: string;
}

/** Filters and paging for `actionLog.list`. Mirror the v1 `/action-log` querystring. */
export interface ActionLogListParams extends ActionLogFilters {
  /** `pagination.nextCursor` of the previous page. */
  cursor?: string;
  /** Jump to a time: the page starts at the newest event at or before it (ISO). */
  at?: string;
  /** 1–200, default 50. */
  limit?: number;
  /** @deprecated Use `cursor`. `offset + limit` may reach at most 1000 events. */
  offset?: number;
}

export interface ActionLogExportParams {
  format: ActionLogExportFormat;
  /** `events` (every event; csv, ndjson, pdf) or `summary` (a report; pdf, ndjson). Default `events`. */
  report?: 'events' | 'summary';
  /** Which events: the list filters, applied as the list applies them, for every format and report. */
  filters?: Pick<
    ActionLogFilters,
    | 'action'
    | 'actorUserId'
    | 'targetType'
    | 'targetId'
    | 'area'
    | 'platform'
    | 'category'
    | 'source'
    | 'q'
    | 'since'
    | 'until'
  > & {
    status?: 'success' | 'failure';
  };
}

/** `actionLog.translateSearch`: a question in words as an Activity Log search. */
export type ActionLogSearchTranslation = CreateActionLogSearchTranslateResponse;

/**
 * Activity Log: the record of every action across marketplaces, in plain words. Answers "what happened / who did
 * it / what went wrong / what do I do now". Read-only (exports aside). Requires the `activity:read` scope.
 *
 * Show `event.view` (title, sentence, fields, failure advice, who did it); `event.detail` is the typed data behind
 * it. Page with `cursor` / `pagination.nextCursor`.
 */
export class ActionLogResource {
  constructor(private http: HttpClient) {}

  /** Events, newest first. `pagination.total` counts every match (exact up to 100 000). */
  list(params: ActionLogListParams = {}) {
    return this.http.request<ActionLogPage>({
      method: 'GET',
      path: '/v1/action-log',
      query: params,
    });
  }

  /** Every page of `list` from the newest, following `nextCursor` until `max` events (default 1000). */
  async *iterate(
    params: Omit<ActionLogListParams, 'cursor' | 'offset'> = {},
    max = 1000,
  ): AsyncGenerator<ActionLogEvent> {
    let cursor: string | undefined;
    let seen = 0;
    do {
      const page = await this.list({ ...params, ...(cursor ? { cursor } : {}) });
      for (const e of page.data) {
        if (seen++ >= max) return;
        yield e;
      }
      cursor = page.pagination.nextCursor ?? undefined;
    } while (cursor);
  }

  /** Filter options of the last 90 days: areas with their actions and counts, team members, platforms, outcomes. */
  facets() {
    return this.http.request<ActionLogFacets>({ method: 'GET', path: '/v1/action-log/facets' });
  }

  /** Events per UTC day for the same filters (default the last 30 days; at most 366). */
  histogram(params: ActionLogFilters = {}) {
    return this.http.request<ActionLogHistogram>({ method: 'GET', path: '/v1/action-log/histogram', query: params });
  }

  /** One event by id (ownership-checked), with `view.steps` and, for bulk jobs, `view.children`. */
  get(id: string) {
    return this.http.request<ActionLogEvent>({
      method: 'GET',
      path: `/v1/action-log/${encodeURIComponent(id)}`,
    });
  }

  /** The outbound marketplace calls under an event, oldest first (host, status, timing; never paths or bodies). */
  calls(id: string) {
    return this.http.request<{ data: ActionLogCall[] }>({
      method: 'GET',
      path: `/v1/action-log/${encodeURIComponent(id)}/calls`,
    });
  }

  /** Queue an export of the log. Poll `getExport` until `state` is `done`, then `downloadExport`. */
  createExport(params: ActionLogExportParams) {
    return this.http.request<ActionLogExport>({ method: 'POST', path: '/v1/action-log/exports', body: params });
  }

  /**
   * Turn a question in words ("failed delists on Mercari last week") into a search of the log. Nothing is run: pass
   * the returned `q` to `list`. A 404 (`details.code === 'not_enabled'`) means it is off for this account.
   */
  translateSearch(text: string) {
    return this.http.request<ActionLogSearchTranslation>({
      method: 'POST',
      path: '/v1/action-log/search/translate',
      body: { text },
    });
  }

  /** The state of one export. */
  getExport(exportId: string) {
    return this.http.request<ActionLogExport>({
      method: 'GET',
      path: `/v1/action-log/exports/${encodeURIComponent(exportId)}`,
    });
  }

  /**
   * A finished csv or ndjson export, as text (for 24 hours after it completes). A PDF is binary: fetch
   * `/v1/action-log/exports/{exportId}/download` with your token instead (this client decodes bodies as text).
   */
  downloadExport(exportId: string) {
    return this.http.request<string>({
      method: 'GET',
      path: `/v1/action-log/exports/${encodeURIComponent(exportId)}/download`,
    });
  }
}
