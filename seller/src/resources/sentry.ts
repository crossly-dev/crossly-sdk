import type { HttpClient, StoreOpts } from './_shared.js';

/**
 * The store's Sentry integration over /v1 (Settings › Integrations › Sentry): whether it is installed and linked, the
 * Sentry issues linked to listings, orders and workflow runs, the Alert Action log, and disconnect. Installing happens
 * in Sentry (the install link is in `status().installUrl`) and on the signed-in setup page. Per store:
 * `storefrontId`, else the client's store, else the default store. A token is never returned.
 */

export type SentryRecordType = 'listing' | 'order' | 'workflow_run';

export interface SentryInstallation {
  id: string;
  orgSlug: string;
  status: 'installed' | 'disconnected' | 'uninstalled' | string;
  linkedAt: string | null;
  lastEventAt: string | null;
  /** The org's integrations page in Sentry, where the app is uninstalled. */
  sentryUrl: string;
}

export interface SentryStatus {
  /** False when this Crossly deployment has no Sentry app credentials. */
  configured: boolean;
  installUrl: string | null;
  installation: SentryInstallation | null;
  linkedIssues: number;
}

export interface SentryIssueLink {
  id: string;
  sentryIssueId: string;
  sentryIssueUrl: string | null;
  projectSlug: string | null;
  title: string | null;
  recordType: SentryRecordType;
  recordId: string;
  /** The record's short id shown in Sentry: L-…, O-…, R-…. */
  identifier: string;
  /** `note`: made with Sentry's Create, carrying the issue title and link as a note on the record. */
  kind: 'link' | 'note';
  note: string | null;
  issueStatus: 'unresolved' | 'resolved' | 'ignored' | string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SentryAlertAction {
  id: string;
  resource: 'event_alert' | 'metric_alert' | string;
  action: 'notify' | 'pause_automations' | string;
  status: 'running' | 'done' | 'failed' | string;
  alertTitle: string | null;
  alertUrl: string | null;
  result: Record<string, unknown> | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface SentryLinksQuery extends StoreOpts {
  recordType?: SentryRecordType;
  recordId?: string;
  limit?: number;
}

export class SentryResource {
  constructor(private readonly http: HttpClient) {}

  /** Configured?, the install link, the linked Sentry org and its status. */
  status(opts: StoreOpts = {}) {
    return this.http.request<SentryStatus>({
      method: 'GET',
      path: '/v1/integrations/sentry',
      storefrontId: opts.storefrontId,
    });
  }
  /** Linked Sentry issues: the store's, or one record's (`recordType` + `recordId`). */
  links(q: SentryLinksQuery = {}) {
    const { storefrontId, ...query } = q;
    return this.http.request<{ data: SentryIssueLink[] }>({
      method: 'GET',
      path: '/v1/integrations/sentry/links',
      query,
      storefrontId,
    });
  }
  /** Unlink one Sentry issue from its record. */
  unlink(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ success: true }>({
      method: 'DELETE',
      path: `/v1/integrations/sentry/links/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }
  /** The Alert Action log: each alert event Crossly acted on and what it did. */
  alertActions(opts: StoreOpts = {}) {
    return this.http.request<{ data: SentryAlertAction[] }>({
      method: 'GET',
      path: '/v1/integrations/sentry/actions',
      storefrontId: opts.storefrontId,
    });
  }
  /** Disconnect: the installation's tokens are deleted. Uninstall the app in Sentry too (`installation.sentryUrl`). */
  disconnect(opts: StoreOpts = {}) {
    return this.http.request<{ success: true; orgSlug: string }>({
      method: 'DELETE',
      path: '/v1/integrations/sentry',
      storefrontId: opts.storefrontId,
    });
  }
}
