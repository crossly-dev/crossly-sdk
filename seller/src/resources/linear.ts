/**
 * `crossly.linear`: the store's Linear integration over /v1 (Settings › Integrations › Linear).
 *
 *   status()                     GET    /v1/integrations/linear                          `integrations:read`
 *   teams()                      GET    /v1/integrations/linear/teams                    `integrations:read`
 *   projects(teamId)             GET    /v1/integrations/linear/teams/{teamId}/projects  `integrations:read`
 *   labels(teamId)               GET    /v1/integrations/linear/teams/{teamId}/labels    `integrations:read`
 *   update(patch)                PATCH  /v1/integrations/linear                          `integrations:write`
 *   disconnect()                 DELETE /v1/integrations/linear                          `integrations:write`
 *   issues(filter?)              GET    /v1/integrations/linear/issues                   `integrations:read`
 *   createIssue(input)           POST   /v1/integrations/linear/issues                   `integrations:write`
 *
 * Connecting a workspace needs a person in a browser (Linear's consent screen): `status().settingsUrl` is the page.
 * Per store: `storefrontId`, else the client's store, else the default store. A token is never returned.
 */
import type { HttpClient, StoreOpts } from './_shared.js';

export type LinearEventKey =
  | 'publish_failed'
  | 'connection_lost'
  | 'return_requested'
  | 'automation_failed'
  | 'low_stock';

export type LinearRecordType = 'listing' | 'order' | 'inventory_item' | 'workflow' | 'connection';

export interface LinearConnection {
  id: string;
  status: 'active' | 'revoked' | string;
  organizationName: string | null;
  organizationUrlKey: string | null;
  workspaceUrl: string | null;
  team: { id: string; name: string | null; key: string | null } | null;
  project: { id: string; name: string | null } | null;
  labelIds: string[];
  events: Record<LinearEventKey, boolean>;
  scopes: string[];
  openIssues: number;
  lastIssueAt: string | null;
  lastError: string | null;
  connectedAt: string;
  updatedAt: string;
}

export interface LinearEventRule {
  key: LinearEventKey;
  label: string;
  description: string;
  events: string[];
  defaultOn: boolean;
}

export interface LinearStatus {
  /** False when this Crossly deployment has no Linear OAuth app. */
  configured: boolean;
  storefrontId: string;
  connection: LinearConnection | null;
  eventRules: LinearEventRule[];
  callbackUrl: string;
  webhookUrl: string;
  /** Settings › Integrations › Linear, where a person connects the workspace. */
  settingsUrl: string;
}

export interface LinearTeam {
  id: string;
  name: string;
  key: string;
}
export interface LinearProject {
  id: string;
  name: string;
}
export interface LinearLabel {
  id: string;
  name: string;
  color: string | null;
}

export interface LinearIssue {
  id: string;
  /** A LinearEventKey, or `manual`. */
  eventKey: string;
  recordType: LinearRecordType | null;
  recordId: string | null;
  state: 'open' | 'resolved' | string;
  title: string;
  linearIssueId: string | null;
  /** e.g. `OPS-123`. */
  identifier: string | null;
  url: string | null;
  /** How many times the problem happened while the issue was open. */
  occurrences: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface LinearSettingsPatch extends StoreOpts {
  teamId?: string | null;
  projectId?: string | null;
  labelIds?: string[];
  events?: Partial<Record<LinearEventKey, boolean>>;
}

export interface LinearIssuesFilter extends StoreOpts {
  recordType?: LinearRecordType;
  recordId?: string;
  state?: 'open' | 'resolved';
  limit?: number;
}

export interface CreateLinearIssueInput extends StoreOpts {
  recordType: LinearRecordType;
  recordId: string;
  title?: string;
  description?: string;
  /** 0 none, 1 urgent, 2 high, 3 medium, 4 low. */
  priority?: 0 | 1 | 2 | 3 | 4;
  /** A team of the connected workspace; default the connection's team. */
  teamId?: string;
}

export type LinearStatusResponse = LinearStatus;
export type LinearTeamList = { data: LinearTeam[] };
export type LinearProjectList = { data: LinearProject[] };
export type LinearLabelList = { data: LinearLabel[] };
export type LinearConnectionResponse = { connection: LinearConnection };
export type LinearDisconnectResponse = { disconnected: boolean; revokedAtLinear: boolean };
export type LinearIssueList = { data: LinearIssue[] };
export type LinearIssueResponse = { issue: LinearIssue };

export class LinearResource {
  constructor(private http: HttpClient) {}

  /** Whether Linear is connected for the store, the team/project/labels, the event toggles and the open issues. */
  status(opts: StoreOpts = {}) {
    return this.http.request<LinearStatusResponse>({
      method: 'GET',
      path: '/v1/integrations/linear',
      storefrontId: opts.storefrontId,
    });
  }

  /** Teams in the connected workspace. */
  teams(opts: StoreOpts = {}) {
    return this.http.request<LinearTeamList>({
      method: 'GET',
      path: '/v1/integrations/linear/teams',
      storefrontId: opts.storefrontId,
    });
  }

  /** A team's projects. */
  projects(teamId: string, opts: StoreOpts = {}) {
    return this.http.request<LinearProjectList>({
      method: 'GET',
      path: `/v1/integrations/linear/teams/${encodeURIComponent(teamId)}/projects`,
      storefrontId: opts.storefrontId,
    });
  }

  /** A team's labels plus the workspace's labels. */
  labels(teamId: string, opts: StoreOpts = {}) {
    return this.http.request<LinearLabelList>({
      method: 'GET',
      path: `/v1/integrations/linear/teams/${encodeURIComponent(teamId)}/labels`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Set the team, project, labels and event toggles. */
  update(patch: LinearSettingsPatch) {
    const { storefrontId, ...body } = patch;
    return this.http.request<LinearConnectionResponse>({
      method: 'PATCH',
      path: '/v1/integrations/linear',
      body,
      storefrontId,
    });
  }

  /** Disconnect the workspace: the token is revoked at Linear. Issues already filed stay in Linear. */
  disconnect(opts: StoreOpts = {}) {
    return this.http.request<LinearDisconnectResponse>({
      method: 'DELETE',
      path: '/v1/integrations/linear',
      storefrontId: opts.storefrontId,
    });
  }

  /** Issues Crossly filed for the store, newest first. */
  issues(filter: LinearIssuesFilter = {}) {
    const { storefrontId, ...query } = filter;
    return this.http.request<LinearIssueList>({
      method: 'GET',
      path: '/v1/integrations/linear/issues',
      query,
      storefrontId,
    });
  }

  /** Create a Linear issue from a record; the description links back to it in Crossly. */
  createIssue(input: CreateLinearIssueInput) {
    const { storefrontId, ...body } = input;
    return this.http.request<LinearIssueResponse>({
      method: 'POST',
      path: '/v1/integrations/linear/issues',
      body,
      storefrontId,
    });
  }
}
