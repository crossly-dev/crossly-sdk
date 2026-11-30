/**
 * Workflows — Crossly's one automation engine (docs/WORKFLOWS.md). A workflow is a graph: trigger nodes emit
 * items, actions / lookups / flow nodes (if, switch, wait, approval, loop…) pass them on through ports. An
 * "automation" is just a small workflow (trigger → action), a sale is a `sale.start` node.
 *
 * Every method maps to one /v1 endpoint: /v1/workflows*, /v1/workflow-runs*, /v1/workflow-approvals*, /v1/approvals*
 * (the unified Waiting-for-you queue: listWaiting / decideWaiting). Build graphs
 * from `catalog()` (node types, params, output fields, which platforms each node can act on), or start from
 * `templates()` + `useTemplate()`.
 *
 * The pre-workflow chain methods (`listChains`, `getChain`, `createChain`, `replace`, `deleteChain`, `toggle`,
 * `runNow`) still call the deprecated /v1/workflow-chains* facade, which now reads and writes workflows of the
 * converted shape. New code should use the workflow methods.
 */
import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type { ActiveWorkflowSale, CreateWorkflowBody, DecideWaitingBody, DraftWorkflowFromPromptBody, WorkflowDraft, ListWaitingParams, WaitingItem, WaitingKind, EndedWorkflowSale, ListWorkflowApprovalsParams, ListWorkflowRunsParams, ListWorkflowsParams, PreviewExpressionBody, PreviewExpressionResult, RotatedWorkflowWebhook, TestWorkflowBody, UpdateWorkflowBody, UseTemplateBody, WorkflowApproval, WorkflowGraph, WorkflowListItem, WorkflowNodeRunsResponse, WorkflowPagination, WorkflowRecord, WorkflowRunDetail, WorkflowRunSummary, WorkflowSaveResult, WorkflowSelection, WorkflowTemplate, WorkflowTestRunResult, WorkflowValidationIssue } from './workflows-types.js';
import type {
  CreateWorkflowRunCancelResponse,
  CreateWorkflowRunOnResponse,
  CreateWorkflowRunResponse,
  CreateWorkflowRunRetryResponse,
  GetWorkflowCatalogResponse,
  ListWorkflowVersionsResponse,
} from '../generated/api-types.js';

export type * from './workflows-types.js';

const enc = encodeURIComponent;

/** The server takes multi-value filters comma-separated (`status=failed,waiting`). */
function csv(v: string | string[] | undefined): string | undefined {
  if (v === undefined) return undefined;
  return Array.isArray(v) ? v.join(',') : v;
}

export class WorkflowsResource {
  constructor(private http: HttpClient) {}

  // ─── Workflows ──────────────────────────────────────────────────────────────────────────────────────────────

  /** List workflows (no graphs), newest change first. */
  list(params: ListWorkflowsParams = {}) {
    return this.http.request<{ data: WorkflowListItem[]; pagination?: WorkflowPagination }>({
      method: 'GET',
      path: '/v1/workflows',
      query: { ...params, active: params.active === undefined ? undefined : String(params.active) },
    });
  }

  /** One workflow with its graph and current `version`. */
  get(id: string) {
    return this.http.request<{ data: WorkflowRecord }>({ method: 'GET', path: `/v1/workflows/${enc(id)}` });
  }

  /** Create a paused workflow from a name and (optionally) a graph. */
  create(body: CreateWorkflowBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowSaveResult }>({
      method: 'POST',
      path: '/v1/workflows',
      body: { from: 'blank', ...body },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Save. `version` is the one you read; a newer save on the server is a 409 (re-read and merge). */
  update(id: string, body: UpdateWorkflowBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowSaveResult }>({
      method: 'PUT',
      path: `/v1/workflows/${enc(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Archive: triggers stop, open runs are cancelled, history stays readable. */
  delete(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { id: string; deleted: true; cancelledRuns: number } }>({
      method: 'DELETE',
      path: `/v1/workflows/${enc(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Start firing. A graph with blocking issues is refused (422, `error.details.issues`). */
  activate(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowSaveResult }>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/activate`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Stop firing; runs already started finish. */
  deactivate(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowSaveResult }>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/deactivate`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  duplicate(id: string, body: { name?: string } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: { workflow: WorkflowRecord } }>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/duplicate`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Saved versions, newest first. */
  listVersions(id: string) {
    return this.http.request<ListWorkflowVersionsResponse>({
      method: 'GET',
      path: `/v1/workflows/${enc(id)}/versions`,
    });
  }

  /** Restore version `v` as a new version; pass `version` (current) to refuse when someone saved meanwhile. */
  restoreVersion(id: string, v: number, body: { version?: number } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowSaveResult }>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/versions/${enc(String(v))}/restore`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** A portable `crossly.workflow` document (secrets and account handles stripped) that `import` accepts. */
  export(id: string, params: { pinnedData?: boolean } = {}) {
    return this.http.request<JsonObject>({
      method: 'GET',
      path: `/v1/workflows/${enc(id)}/export`,
      query: { pinnedData: params.pinnedData === undefined ? undefined : String(params.pinnedData) },
    });
  }

  /** Import an export document as a new paused workflow; cleared references are listed in `stripped`. */
  import(document: JsonObject, opts: IdempotencyOpts & { name?: string } = {}) {
    return this.http.request<{ data: WorkflowSaveResult & { stripped: string[] } }>({
      method: 'POST',
      path: '/v1/workflows/import',
      body: opts.name ? { document, name: opts.name } : document,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Validate a graph without saving; `blocking` means activation would be refused. */
  validate(graph: WorkflowGraph) {
    return this.http.request<{ data: { issues: WorkflowValidationIssue[]; blocking: boolean } }>({
      method: 'POST',
      path: '/v1/workflows/validate',
      body: { graph },
    });
  }

  /**
   * Draft a workflow from a plain-language description on the store's AI provider. Saves and activates nothing:
   * show `data.steps` to the seller, then `create({ name: data.name, graph: data.graph })` (it starts paused),
   * `test(id, { mode: 'dry' })` to preview, and `activate(id)` once they agree.
   */
  draftFromPrompt(body: DraftWorkflowFromPromptBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowDraft }>({
      method: 'POST',
      path: '/v1/workflows/draft-from-prompt',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Resolve one param value (`{{ … }}` expressions) against an item / trigger / stored run. Changes nothing. */
  previewExpression(body: PreviewExpressionBody) {
    return this.http.request<{ data: PreviewExpressionResult }>({
      method: 'POST',
      path: '/v1/workflows/expressions/preview',
      body,
    });
  }

  /** Issue a new inbound URL (and optional signing secret) for an `on.webhook` node. Shown ONCE. */
  rotateWebhook(id: string, nodeId: string, body: { withSecret?: boolean } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: RotatedWorkflowWebhook }>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/webhooks/${enc(nodeId)}/rotate`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Catalog + templates ────────────────────────────────────────────────────────────────────────────────────

  /** Node types (params, ports, output fields, risk), capability → platforms, expression helpers, operators. */
  catalog() {
    return this.http.request<GetWorkflowCatalogResponse>({ method: 'GET', path: '/v1/workflows/catalog' });
  }

  templates(params: { category?: string; q?: string } = {}) {
    return this.http.request<{ data: WorkflowTemplate[]; pagination?: WorkflowPagination }>({
      method: 'GET',
      path: '/v1/workflows/templates',
      query: params,
    });
  }

  /** Create a workflow from a template; `setup` values are keyed `nodeId.paramKey`. */
  useTemplate(templateId: string, body: UseTemplateBody = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowSaveResult & { activated: boolean } }>({
      method: 'POST',
      path: `/v1/workflows/templates/${enc(templateId)}/use`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Live and upcoming sales with the workflow running each. */
  activeSales() {
    return this.http.request<{ data: ActiveWorkflowSale[]; pagination?: WorkflowPagination }>({
      method: 'GET',
      path: '/v1/workflows/sales/active',
    });
  }

  /**
   * Sales run by workflows (`sale.start` nodes). `end(saleEventId)` ends one now: a sale that has not started is
   * cancelled; a live one closes and every discounted price is put back (`reverted` listings).
   */
  readonly sales = {
    active: () => this.activeSales(),
    end: (saleEventId: string, opts: IdempotencyOpts = {}) =>
      this.http.request<{ data: EndedWorkflowSale }>({
        method: 'POST',
        path: `/v1/workflows/sales/${enc(saleEventId)}/end`,
        body: {},
        idempotencyKey: opts.idempotencyKey,
      }),
  };

  // ─── Runs ───────────────────────────────────────────────────────────────────────────────────────────────────

  /** Test the saved graph (or a draft). `mode: 'dry'` changes nothing. Asynchronous: poll `getRun`. */
  test(id: string, body: TestWorkflowBody = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WorkflowTestRunResult }>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/test`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Run live now on items or selected listings / orders / inventory items (one kind per call). */
  run(id: string, selection: WorkflowSelection, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateWorkflowRunResponse>({
      method: 'POST',
      path: `/v1/workflows/${enc(id)}/run`,
      body: selection,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** "Run workflow on…" with the workflow named in the body. */
  runOn(workflowId: string, selection: WorkflowSelection, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateWorkflowRunOnResponse>({
      method: 'POST',
      path: '/v1/workflows/run-on',
      body: { workflowId, ...selection },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Runs, newest first; pass `workflowId` for one workflow's history. */
  listRuns(params: ListWorkflowRunsParams = {}) {
    const { workflowId, status, ...rest } = params;
    const query = { ...rest, status: csv(status) };
    if (workflowId) {
      return this.http.request<{ data: WorkflowRunSummary[]; pagination?: WorkflowPagination }>({
        method: 'GET',
        path: `/v1/workflows/${enc(workflowId)}/runs`,
        query,
      });
    }
    return this.http.request<{ data: WorkflowRunSummary[]; pagination?: WorkflowPagination }>({
      method: 'GET',
      path: '/v1/workflow-runs',
      query,
    });
  }

  /** A run's summary, the graph it ran and every node execution (no item data). */
  getRun(runId: string) {
    return this.http.request<{ data: WorkflowRunDetail }>({ method: 'GET', path: `/v1/workflow-runs/${enc(runId)}` });
  }

  /**
   * Every execution of one node in a run, with its (truncated) input and output items. Data no longer kept reads
   * `pruned: true` (per execution, and `data: null` when every execution is pruned).
   */
  getNodeRun(runId: string, nodeId: string) {
    return this.http.request<WorkflowNodeRunsResponse>({
      method: 'GET',
      path: `/v1/workflow-runs/${enc(runId)}/nodes/${enc(nodeId)}`,
    });
  }

  /** Cancel a queued / running / waiting run (409 when it already finished). */
  cancelRun(runId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateWorkflowRunCancelResponse>({
      method: 'POST',
      path: `/v1/workflow-runs/${enc(runId)}/cancel`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Retry a failed run from the node that failed. */
  retryRun(runId: string, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateWorkflowRunRetryResponse>({
      method: 'POST',
      path: `/v1/workflow-runs/${enc(runId)}/retry`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Approvals ──────────────────────────────────────────────────────────────────────────────────────────────

  /** Approval requests from `flow.approval` nodes (pending unless `status` says otherwise). */
  listApprovals(params: ListWorkflowApprovalsParams = {}) {
    const { status, ...rest } = params;
    return this.http.request<{ data: WorkflowApproval[]; pagination?: WorkflowPagination }>({
      method: 'GET',
      path: '/v1/workflow-approvals',
      query: { ...rest, status: csv(status) },
    });
  }

  /** Approve or reject: the waiting run resumes down the matching port (409 when already decided). */
  decideApproval(
    approvalId: string,
    body: { decision: 'approved' | 'rejected'; note?: string | null },
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<{ data: WorkflowApproval }>({
      method: 'POST',
      path: `/v1/workflow-approvals/${enc(approvalId)}/decide`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /**
   * Everything waiting on the seller in one queue (GET /v1/approvals): workflow approvals, reprice proposals and
   * detected events that asked first, newest first. Each item has a `kind`; decide it with `decideWaiting`.
   */
  listWaiting(params: ListWaitingParams = {}) {
    const { kinds, ...rest } = params;
    return this.http.request<{ data: WaitingItem[]; pagination?: WorkflowPagination; meta?: { unavailable?: WaitingKind[] } }>({
      method: 'GET',
      path: '/v1/approvals',
      query: { ...rest, kinds: csv(kinds) },
    });
  }

  /** Approve or reject one queue item (POST /v1/approvals/:kind/:id/decide); 409 when already decided. */
  decideWaiting(kind: WaitingKind, id: string, body: DecideWaitingBody, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: WaitingItem }>({
      method: 'POST',
      path: `/v1/approvals/${enc(kind)}/${enc(id)}/decide`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  // ─── Deprecated: the pre-workflow chain facade (/v1/workflow-chains*) ───────────────────────────────────────

  /** @deprecated Chains are workflows now: use `list()`. Calls the /v1/workflow-chains compatibility facade. */
  listChains() {
    return this.http.request<JsonObject>({ method: 'GET', path: '/v1/workflow-chains' });
  }

  /** @deprecated Use `get()`. Calls the /v1/workflow-chains compatibility facade. */
  getChain(id: string) {
    return this.http.request<JsonObject>({ method: 'GET', path: `/v1/workflow-chains/${enc(id)}` });
  }

  /**
   * @deprecated Use `create()` with a graph. Body: `{ name, triggerId, triggerConfig, steps: [{ stepType, actionId?,
   * actionConfig?, waitMs? }], isActive }`.
   */
  createChain(body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: '/v1/workflow-chains',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** @deprecated Use `update()`. Replaces a chain wholesale — same body shape as `createChain`. */
  replace(id: string, body: JsonObject, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'PUT',
      path: `/v1/workflow-chains/${enc(id)}`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** @deprecated Use `delete()`. */
  deleteChain(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'DELETE',
      path: `/v1/workflow-chains/${enc(id)}`,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** @deprecated Use `activate()` / `deactivate()`. Flips a chain between active and inactive. */
  toggle(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/workflow-chains/${enc(id)}/toggle`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** @deprecated Use `run()`. Enqueues an ad-hoc run of a chain. */
  runNow(id: string, opts: IdempotencyOpts = {}) {
    return this.http.request<JsonObject>({
      method: 'POST',
      path: `/v1/workflow-chains/${enc(id)}/run-now`,
      body: {},
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
