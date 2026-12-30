/**
 * Public types of the workflow API (/v1/workflows*, docs/WORKFLOWS.md). A workflow is a graph of nodes: triggers
 * emit items `{ json }`, every other node takes items in and sends items out of ports, edges connect ports. Node
 * types, their params and output fields come from `workflows.catalog()`.
 *
 * These mirror the server's shapes (packages/shared/src/workflows/types.ts) without depending on it: the SDK is a
 * standalone public package. Money is integer cents everywhere (`priceCents`, `amountCents`).
 */
import type { JsonObject } from './_shared.js';
import type {
  CreateWorkflowExpressionPreviewRequest,
  CreateWorkflowRunResponseData,
  CreateWorkflowTemplateUseRequest,
  Pagination,
  UpdateWorkflowRequest,
} from '../generated/api-types.js';

export interface WorkflowItem {
  json: JsonObject;
  /** Index of the input item this one came from. */
  pairedItem?: number;
}

export interface WorkflowNode {
  /** Stable id, `[A-Za-z0-9_-]{1,40}`, unique in the graph. */
  id: string;
  /** A node type key from the catalog, e.g. `on.listing.sold`, `listing.price_drop`, `flow.if`. */
  type: string;
  /** Display name, unique in the graph; expressions reference it: `$node("Price drop")`. */
  name: string;
  /** Param values; a string may hold `{{ … }}` expressions. */
  params: JsonObject;
  position: { x: number; y: number };
  disabled?: boolean;
  notes?: string;
  retry?: { maxAttempts: number; backoffMs: number };
  timeoutMs?: number;
  onError?: 'inherit' | 'stop' | 'continue' | 'error_output';
  executeOnce?: boolean;
  /** Test data: test runs use it instead of executing the node. Never used by live runs. */
  pinnedData?: WorkflowItem[];
}

export interface WorkflowEdge {
  id: string;
  source: string;
  /** `main`, `true`/`false`, `case_<n>`/`fallback`, `loop`/`done`, `approved`/`rejected`/`timeout`, `error`… */
  sourcePort: string;
  target: string;
  /** `main`; merge nodes have `in_0`, `in_1`, … */
  targetPort: string;
}

export interface WorkflowSettings {
  timezone?: string;
  onError?: 'stop' | 'continue';
  errorWorkflowId?: string;
  maxConcurrentRuns?: number;
  vars?: JsonObject;
  saveSuccessData?: boolean;
  /** Push the seller when a live run fails. Default true. */
  notifyOnFailure?: boolean;
}

export interface WorkflowGraph {
  version: 1;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  notes?: Array<{
    id: string;
    text: string;
    position: { x: number; y: number };
    size: { width: number; height: number };
    color?: string;
  }>;
  settings?: WorkflowSettings;
}

export type WorkflowRunStatus = 'queued' | 'running' | 'waiting' | 'succeeded' | 'failed' | 'cancelled';
export type WorkflowRunMode = 'live' | 'test' | 'dry';
export type WorkflowApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface WorkflowValidationIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  nodeId?: string;
  edgeId?: string;
  paramKey?: string;
}

/** Body of POST /v1/workflows/draft-from-prompt. */
export interface DraftWorkflowFromPromptBody {
  /** What the automation should do, in plain words (8–2000 characters). */
  prompt: string;
  /** IANA zone the drafted schedules run in, unless the draft names one. Default UTC. */
  timezone?: string;
}

/** One drafted step, in plain words. */
export interface WorkflowDraftStep {
  nodeId: string;
  type: string;
  label: string;
  name: string;
  kind: 'trigger' | 'action' | 'read' | 'flow' | 'data';
  risk: 'read' | 'write' | 'destructive' | 'money';
  explain: string;
  /** The node this step follows; null for the trigger. */
  after: string | null;
  port: string | null;
}

/** A workflow drafted from a prompt. Nothing is saved: create it with `create({ name, graph })`. */
export interface WorkflowDraft {
  name: string;
  summary: string;
  graph: WorkflowGraph;
  steps: WorkflowDraftStep[];
  issues: WorkflowValidationIssue[];
  /** true = activation would be refused until the issues are fixed. */
  blocking: boolean;
  warnings: string[];
  /** What was asked for that no step can do. */
  unsupported: string[];
  ai: { provider: string; model: string };
  attempts: number;
}

export interface WorkflowRecord {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  graph: WorkflowGraph;
  /** Bumps on every save; pass it back to `update` (409 when someone saved since). */
  version: number;
  templateId: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  lastRunAt: string | null;
  lastRunStatus: WorkflowRunStatus | null;
  triggerTypes: string[];
  nodeTypes: string[];
}

/** A list row: the record without its graph, plus the last 7 days of live runs. */
export type WorkflowListItem = Omit<WorkflowRecord, 'graph'> & {
  runCount: number;
  /** Set on workflows converted from an old rule / chain / sales event. */
  legacyRef: string | null;
  /** Live runs per UTC day, oldest first. */
  sparkline: Array<{ date: string; runs: number; failed: number }>;
};

export interface WorkflowSaveResult {
  workflow: WorkflowRecord;
  issues: WorkflowValidationIssue[];
}

export interface WorkflowRunSummary {
  id: string;
  workflowId: string;
  workflowName?: string | null;
  status: WorkflowRunStatus;
  mode: WorkflowRunMode;
  triggerNodeId: string;
  triggerType: string;
  queuedAt?: string;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
  nodes: Record<string, { status: string; items: Record<string, number>; ms?: number; error?: string }>;
}

export interface WorkflowNodeRun {
  id: string;
  seq: number;
  nodeId: string;
  nodeType: string;
  attempt: number;
  status: string;
  startedAt: string;
  finishedAt: string | null;
  /** null when the data is no longer kept (`pruned`). */
  input: WorkflowItem[] | null;
  /** null when the data is no longer kept (`pruned`). */
  output: Record<string, WorkflowItem[]> | null;
  /**
   * true when this execution's item data was dropped: by retention (successful live runs after 30 days, failed
   * after 90) or because the workflow's `settings.saveSuccessData` is false. Counts and errors are still there.
   */
  pruned?: boolean;
  truncated?: boolean;
  error?: { message: string; code?: string; itemIndex?: number };
  [key: string]: unknown;
}

/**
 * `getNodeRun()`: the node's executions, or `data: null` with `meta.pruned: true` when every execution's item data is no
 * longer kept (never an empty list, which would read as "ran on nothing").
 */
export interface WorkflowNodeRunsResponse {
  data: WorkflowNodeRun[] | null;
  meta: { pruned: boolean };
}

export interface WorkflowRunDetail {
  run: WorkflowRunSummary & {
    workflowVersion: number;
    resumeAt: string | null;
    errorNodeId: string | null;
    stopAfterNodeId: string | null;
    parentRunId: string | null;
    retryOfRunId: string | null;
    triggerItems: WorkflowItem[];
  };
  graph: WorkflowGraph | null;
  nodeRuns: Array<Omit<WorkflowNodeRun, 'input' | 'output'>>;
}

export interface WorkflowApproval {
  id: string;
  runId: string;
  workflowId: string;
  workflowName: string | null;
  nodeId: string;
  title: string;
  body: string | null;
  items: WorkflowItem[];
  status: WorkflowApprovalStatus;
  decidedAt: string | null;
  decidedVia: string | null;
  note: string | null;
  timeoutAt: string | null;
  createdAt: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  graph: WorkflowGraph;
  /** Fields `useTemplate` asks for, keyed `nodeId.paramKey` in its `setup`. */
  setup?: Array<{ nodeId: string; paramKey: string; label: string }>;
}

export interface ActiveWorkflowSale {
  id: string;
  name: string;
  /** Whole percent off; 0 for a fixed-price sale. */
  percentOff: number;
  percentOffBps: number;
  /** The one sale price (cents) of a fixed-price sale, else null. */
  fixedPriceCents: number | null;
  startsAt: string;
  endsAt: string;
  platforms: string[];
  status: 'live' | 'upcoming';
  /** Platform listings the sale covers now. */
  listingCount: number;
  scope: string;
  workflow: { id: string; name: string; active: boolean } | null;
}

export interface RotatedWorkflowWebhook {
  nodeId: string;
  /** Shown once; never retrievable again. */
  url: string;
  /** Present when a signing secret was requested; shown once. */
  secret: string | null;
  rotatedAt: string;
}

/** /v1 collection envelope's pagination. */
export type WorkflowPagination = Pagination;

/** /v1 collection envelope. */
export interface WorkflowPage<T> {
  data: T[];
  pagination?: WorkflowPagination;
}

export interface WorkflowData<T> {
  data: T;
}

// ─── Request bodies ─────────────────────────────────────────────────────────────────────────────────────────────

export interface ListWorkflowsParams {
  active?: boolean;
  tag?: string;
  /** A trigger node type, e.g. `on.listing.sold`. */
  trigger?: string;
  /** Any trigger of this group: `inbox` = started by a buyer's message or offer (the inbox's automations). */
  triggerFamily?: 'inbox';
  q?: string;
  /** The workflow an old automation became: `rule:<id>`, `chain:<id>` or `sale_event:<id>`. */
  legacyRef?: string;
}

export interface CreateWorkflowBody {
  name?: string;
  description?: string | null;
  tags?: string[];
  graph?: WorkflowGraph;
  /** IANA zone (`America/New_York`) schedules run in, unless the graph's settings name one. Default UTC. */
  timezone?: string;
  /** The template the graph was built from, recorded on the workflow. */
  templateId?: string;
}

export interface EndedWorkflowSale {
  id: string;
  ended: true;
  /** Listings whose discounted price was put back now (0 for a sale that had not started). */
  reverted: number;
}

export type UpdateWorkflowBody = UpdateWorkflowRequest;

export type UseTemplateBody = CreateWorkflowTemplateUseRequest;

export interface TestWorkflowBody {
  /** A draft graph to test instead of the saved one. */
  graph?: WorkflowGraph;
  /** `dry` changes nothing: write, destructive and money nodes report what they would do. */
  mode?: 'test' | 'dry';
  triggerNodeId?: string;
  startNodeId?: string;
  stopAfterNodeId?: string;
  triggerItems?: WorkflowItem[];
}

/** Exactly one kind per call. */
export interface WorkflowSelection {
  items?: WorkflowItem[];
  listingIds?: string[];
  orderIds?: string[];
  inventoryItemIds?: string[];
  triggerNodeId?: string;
}

export interface ListWorkflowRunsParams {
  workflowId?: string;
  status?: WorkflowRunStatus | WorkflowRunStatus[];
  mode?: WorkflowRunMode;
  /** ISO 8601. */
  since?: string;
  /** ISO 8601. */
  until?: string;
  page?: number;
  limit?: number;
}

export interface ListWorkflowApprovalsParams {
  status?: WorkflowApprovalStatus | WorkflowApprovalStatus[];
  workflowId?: string;
  page?: number;
  limit?: number;
}

export type PreviewExpressionBody = CreateWorkflowExpressionPreviewRequest;

export type PreviewExpressionResult =
  | { ok: true; value: unknown; type: string }
  | { ok: false; error: { message: string; source?: string; position?: number } };

export interface WorkflowTestRunResult {
  runId: string;
  mode: 'test' | 'dry';
  triggerNodeId: string;
  /** Where the trigger items came from: given, pinned, last_run, sample or empty. */
  triggerItemSource: string;
  issues: WorkflowValidationIssue[];
}

export type WorkflowManualRunResult = CreateWorkflowRunResponseData;

// ─── The unified "Waiting for you" queue (GET /v1/approvals) ──────────────────────────────────────────────────

export type WaitingKind = 'workflow' | 'reprice' | 'detected_event';
export type WaitingState = 'pending' | 'decided';
export type WaitingOutcome = 'approved' | 'rejected' | 'expired';

interface WaitingItemHead {
  id: string;
  title: string;
  body: string | null;
  /** What it is about (any may be null). */
  subject: { listingId: string | null; orderId: string | null; itemId: string | null; platform: string | null };
  /** The change waiting for a yes: one plain line, plus the prices for a reprice. */
  proposed: { summary: string; fromCents?: number | null; toCents?: number | null } | null;
  state: WaitingState;
  /** Null while pending; a skipped reprice and a dismissed ask read `rejected`. */
  outcome: WaitingOutcome | null;
  /** The source's own status word (pending, skipped, asked, dismissed, …). */
  sourceStatus: string;
  createdAt: string;
  decidedAt: string | null;
  expiresAt: string | null;
  /** The dashboard path that opens it. */
  href: string;
}

export type WaitingItem =
  | (WaitingItemHead & { kind: 'workflow'; workflow: WorkflowApproval })
  | (WaitingItemHead & {
      kind: 'reprice';
      reprice: {
        platform: string | null;
        strategy: string;
        reason: string;
        oldPriceCents: number | null;
        newPriceCents: number | null;
        floorCents: number | null;
        /**
         * What the three amounts (and `proposed.fromCents` / `toCents`) are in: the currency of the price that
         * marketplace listing showed, recorded with the proposal. Null for one from before this was recorded.
         */
        currency?: string | null;
        ruleId: string | null;
      };
    })
  | (WaitingItemHead & {
      kind: 'detected_event';
      detectedEvent: {
        eventKind: string;
        platform: string | null;
        ruleId: string | null;
        ruleName: string | null;
        steps: { action: string; targetLabel: string }[];
        canConfirm: boolean;
      };
    });

export interface ListWaitingParams {
  /** Default every kind. */
  kinds?: WaitingKind | WaitingKind[];
  /** Default pending. */
  state?: WaitingState;
  page?: number;
  limit?: number;
}

export interface DecideWaitingBody {
  decision: 'approved' | 'rejected';
  /** Kept with a workflow decision; the reason of a dismissed detected event. */
  note?: string | null;
  /** detected_event + approved only: the inventory item the ask is about. */
  itemId?: string;
}
