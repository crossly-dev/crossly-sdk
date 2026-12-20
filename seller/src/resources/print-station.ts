import type { HttpClient, IdempotencyOpts } from './_shared.js';

/** POST /v1/orders/:id/label/print — where the label went. */
export type PrintOrderLabelResult =
  | { mode: 'agent'; jobId: string; delivered: boolean; shipmentId: string | null; pdfUrl: string }
  | { mode: 'pdf'; url: string; shipmentId: string | null; reason: 'no_agent' | 'offline' | 'not_capable'; message: string }
  | { mode: 'skipped'; reason: 'already_printed'; shipmentId: string; printedAt: string };

/** GET /v1/devices/scale — one reading, in ounces. */
export type ScaleReadingResult =
  | { ok: true; weightOz: number; stable: boolean; raw: { value: number; unit: 'oz' | 'lb' | 'g' | 'kg' } }
  | { ok: false; reason: 'no_agent' | 'not_capable' | 'offline' | 'failed' | 'timeout'; message: string };

/** One label waiting to print (GET /v1/orders/print-queue). */
export interface PrintQueueItem {
  orderId: string;
  parcelId: string | null;
  platform: string;
  buyerName?: string;
  itemTitle?: string;
  /** The label exists and has not printed. */
  labelReady: boolean;
  /** A marketplace's prepaid label can be pulled (printing the queue pulls it first). */
  canPull: boolean;
  weightOz?: number;
  ageMinutes: number;
}

export interface PrintQueueAgent {
  online: boolean;
  agentId?: string;
  printerName?: string;
  media?: Array<'4x6' | 'letter' | 'a4'>;
}

export interface PrintQueue {
  items: PrintQueueItem[];
  /** null when no print agent is paired. */
  agent: PrintQueueAgent | null;
}

export type PrintQueueStatus = 'printed' | 'already_printed' | 'no_label' | 'pull_failed' | 'no_agent' | 'failed';

export interface PrintQueueRun {
  results: Array<{ orderId: string; status: PrintQueueStatus; reason?: string }>;
  printed: number;
  /** 'no_agent' when the run stopped because no agent is online: nothing was queued for later. */
  stopped: 'no_agent' | null;
  agent: PrintQueueAgent | null;
}

/**
 * The print station (audit4 D6): labels straight to your print agent, weights straight off your USB scale.
 * Reached as `client.orders.printStation`.
 */
export class PrintStationResource {
  constructor(private http: HttpClient) {}

  /**
   * Send an order's label to your print agent. Prints once per parcel: a repeat is `mode: 'skipped'` unless
   * `reprint: true`. With no agent (or it is offline) you get `mode: 'pdf'` and a 10-minute link to print by hand.
   */
  printLabel(
    orderId: string,
    body: { parcelId?: string; size?: '4x6' | 'letter' | 'a4'; agentId?: string; printerName?: string; copies?: number; reprint?: boolean } = {},
    opts: IdempotencyOpts = {},
  ) {
    return this.http.request<PrintOrderLabelResult>({
      method: 'POST',
      path: `/v1/orders/${encodeURIComponent(orderId)}/label/print`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The labels waiting to print (ready, or a prepaid marketplace label to pull), newest first, up to 100. Envelope: `{ data }`. */
  queue() {
    return this.http.request<{ data: PrintQueue }>({ method: 'GET', path: '/v1/orders/print-queue' });
  }

  /**
   * Print the queue (or `orderIds`, up to 50) on your print agent, one parcel at a time and once each. With no agent
   * online it stops at once (`stopped: 'no_agent'`) and queues nothing. Envelope: `{ data }`.
   */
  printQueue(body: { orderIds?: string[]; reprint?: boolean } = {}, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: PrintQueueRun }>({
      method: 'POST',
      path: '/v1/orders/print-queue/print',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Weigh what is on your scale. `stable: false` means it is still settling: read again before you save it. */
  readScale(params: { agentId?: string; timeoutMs?: number } = {}) {
    return this.http.request<ScaleReadingResult>({ method: 'GET', path: '/v1/devices/scale', query: params });
  }
}
