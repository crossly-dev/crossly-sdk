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

  /** Weigh what is on your scale. `stable: false` means it is still settling: read again before you save it. */
  readScale(params: { agentId?: string; timeoutMs?: number } = {}) {
    return this.http.request<ScaleReadingResult>({ method: 'GET', path: '/v1/devices/scale', query: params });
  }
}
