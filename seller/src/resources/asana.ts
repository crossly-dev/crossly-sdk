/**
 * `crossly.asana`: the store's Asana integration over /v1 (Settings › Integrations › Asana).
 *
 *   status()                     GET    /v1/integrations/asana                                      `integrations:read`
 *   workspaces()                 GET    /v1/integrations/asana/workspaces                           `integrations:read`
 *   projects(workspaceId)        GET    /v1/integrations/asana/workspaces/{workspaceId}/projects    `integrations:read`
 *   sections(projectId)          GET    /v1/integrations/asana/projects/{projectId}/sections        `integrations:read`
 *   update(patch)                PATCH  /v1/integrations/asana                                      `integrations:write`
 *   disconnect()                 DELETE /v1/integrations/asana                                      `integrations:write`
 *   tasks(filter?)               GET    /v1/integrations/asana/tasks                                `integrations:read`
 *   sendTestTask()               POST   /v1/integrations/asana/test-task                            `integrations:write`
 *
 * Connecting an account needs a person in a browser (Asana's consent screen): `status().settingsUrl` is the page.
 * Per store: `storefrontId`, else the client's store, else the default store. A token is never returned.
 */
import type { HttpClient, StoreOpts } from './_shared.js';

export type AsanaEventKey = 'new_order' | 'order_cancelled' | 'return_requested' | 'sold_out' | 'low_stock';

export type AsanaRecordType = 'order' | 'inventory_item';

/** A workspace, project or section. `id` is Asana's gid. */
export interface AsanaOption {
  id: string;
  name: string;
}

export interface AsanaConnection {
  id: string;
  status: 'active' | 'revoked' | string;
  /** The Asana account that connected: tasks and comments appear as this person. */
  accountName: string | null;
  workspace: AsanaOption | null;
  project: AsanaOption | null;
  section: AsanaOption | null;
  events: Record<AsanaEventKey, boolean>;
  /** Completing an order task in Asana marks the order shipped in Crossly. Off unless turned on. */
  completeMarksShipped: boolean;
  /** A task added to the project in Asana becomes an unlisted item in Crossly. Off unless turned on. */
  tasksCreateDrafts: boolean;
  /** Whether Asana can reach Crossly for this project (completed and added tasks). */
  webhookActive: boolean;
  scopes: string[];
  openTasks: number;
  lastTaskAt: string | null;
  lastError: string | null;
  connectedAt: string;
  updatedAt: string;
}

export interface AsanaEventRule {
  key: AsanaEventKey;
  label: string;
  description: string;
  events: string[];
  defaultOn: boolean;
}

export interface AsanaStatus {
  /** False when this Crossly deployment has no Asana OAuth app. */
  configured: boolean;
  storefrontId: string;
  connection: AsanaConnection | null;
  eventRules: AsanaEventRule[];
  callbackUrl: string;
  /** Settings › Integrations › Asana, where a person connects the account. */
  settingsUrl: string;
}

export interface AsanaTask {
  id: string;
  /** An AsanaEventKey, `task_added` for a task that came from Asana, or `test_task` for a test task. */
  eventKey: string;
  recordType: AsanaRecordType | null;
  recordId: string | null;
  state: 'open' | 'resolved' | string;
  title: string;
  asanaTaskId: string | null;
  url: string | null;
  /** How many times the record's event happened while the task was open. */
  occurrences: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AsanaSettingsPatch extends StoreOpts {
  workspaceId?: string | null;
  /** The project tasks go to; null stops automatic tasks. */
  projectId?: string | null;
  sectionId?: string | null;
  events?: Partial<Record<AsanaEventKey, boolean>>;
  completeMarksShipped?: boolean;
  tasksCreateDrafts?: boolean;
}

export interface AsanaTasksFilter extends StoreOpts {
  recordType?: AsanaRecordType;
  recordId?: string;
  state?: 'open' | 'resolved';
  limit?: number;
}

export type AsanaStatusResponse = AsanaStatus;
export type AsanaOptionList = { data: AsanaOption[] };
export type AsanaConnectionResponse = { connection: AsanaConnection };
export type AsanaDisconnectResponse = { disconnected: boolean; revokedAtAsana: boolean };
export type AsanaTaskList = { data: AsanaTask[] };
export type AsanaTestTaskResponse = {
  /** The test task in Asana. */
  permalinkUrl: string;
  task: AsanaTask;
};

export class AsanaResource {
  constructor(private http: HttpClient) {}

  /** Whether Asana is connected for the store, where tasks go, the event toggles, the opt-in switches, open tasks. */
  status(opts: StoreOpts = {}) {
    return this.http.request<AsanaStatusResponse>({
      method: 'GET',
      path: '/v1/integrations/asana',
      storefrontId: opts.storefrontId,
    });
  }

  /** Workspaces the connected account can see. */
  workspaces(opts: StoreOpts = {}) {
    return this.http.request<AsanaOptionList>({
      method: 'GET',
      path: '/v1/integrations/asana/workspaces',
      storefrontId: opts.storefrontId,
    });
  }

  /** A workspace's projects that are not archived. */
  projects(workspaceId: string, opts: StoreOpts = {}) {
    return this.http.request<AsanaOptionList>({
      method: 'GET',
      path: `/v1/integrations/asana/workspaces/${encodeURIComponent(workspaceId)}/projects`,
      storefrontId: opts.storefrontId,
    });
  }

  /** A project's sections. */
  sections(projectId: string, opts: StoreOpts = {}) {
    return this.http.request<AsanaOptionList>({
      method: 'GET',
      path: `/v1/integrations/asana/projects/${encodeURIComponent(projectId)}/sections`,
      storefrontId: opts.storefrontId,
    });
  }

  /** Set the workspace, project, section, event toggles and the two opt-in switches. */
  update(patch: AsanaSettingsPatch) {
    const { storefrontId, ...body } = patch;
    return this.http.request<AsanaConnectionResponse>({
      method: 'PATCH',
      path: '/v1/integrations/asana',
      body,
      storefrontId,
    });
  }

  /** Disconnect the account: the webhook is deleted and the token revoked at Asana. Tasks already created stay. */
  disconnect(opts: StoreOpts = {}) {
    return this.http.request<AsanaDisconnectResponse>({
      method: 'DELETE',
      path: '/v1/integrations/asana',
      storefrontId: opts.storefrontId,
    });
  }

  /** Asana tasks linked to the store, newest first. */
  tasks(filter: AsanaTasksFilter = {}) {
    const { storefrontId, ...query } = filter;
    return this.http.request<AsanaTaskList>({
      method: 'GET',
      path: '/v1/integrations/asana/tasks',
      query,
      storefrontId,
    });
  }

  /**
   * Create one sample task ("Crossly test task") in the chosen project and section, to check the connection. It is
   * about no order or item, and completing it changes nothing in Crossly. At most one a minute per store.
   */
  sendTestTask(opts: StoreOpts = {}) {
    return this.http.request<AsanaTestTaskResponse>({
      method: 'POST',
      path: '/v1/integrations/asana/test-task',
      storefrontId: opts.storefrontId,
    });
  }
}
