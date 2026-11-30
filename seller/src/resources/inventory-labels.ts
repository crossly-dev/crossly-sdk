import type { HttpClient, IdempotencyOpts } from './_shared.js';

export type InventoryLabelTemplateId = 'sku_qr_2x1' | 'sku_barcode_2x1' | 'bin_4x6' | 'avery_5160';
export type InventoryLabelField = 'title' | 'sku' | 'price' | 'location' | 'size';

export interface PrintInventoryLabelsInput {
  /** Items to label (SKU / QR labels). Send this OR `locationIds`. Up to 500. */
  itemIds?: string[];
  /** Locations to label (bin labels). Up to 500. */
  locationIds?: string[];
  /** Default: the store's default template. */
  template?: InventoryLabelTemplateId;
  /** What the label shows besides its QR / barcode. Default: the store's default fields. */
  fields?: InventoryLabelField[];
  /** Copies of each label, 1-10. */
  copies?: number;
  /** A print station (agent) id; default: the seller's one agent. */
  agentId?: string;
  printerName?: string;
  /** Skip the print station and return the PDF link. */
  pdfOnly?: boolean;
}

export type PrintInventoryLabelsResult =
  | { mode: 'agent'; jobId: string; agentId: string | null; template: InventoryLabelTemplateId; count: number; delivered: boolean; pdfUrl: string }
  | {
      mode: 'pdf';
      /** A signed PDF link, valid 10 minutes. */
      url: string;
      template: InventoryLabelTemplateId;
      count: number;
      reason: 'no_agent' | 'offline' | 'not_capable' | 'media' | 'pdf_requested' | null;
      message: string | null;
    };

export interface InventoryLabelSettings {
  defaults: { template: InventoryLabelTemplateId; fields: InventoryLabelField[] };
  templates: Array<{ id: InventoryLabelTemplateId; label: string; hint: string; media: string | null; layout: string }>;
}

// ─── Inventory labels ───────────────────────────────────────────────────────
//
// SKU / QR labels for items and bin labels for locations, as a PDF or on the seller's print station. Every label
// carries a QR of the item's (location's) Crossly page and, where the template has one, a Code 128 barcode of the
// SKU (location code). The store's default template and fields apply when a print names none.

export class InventoryLabelsResource {
  constructor(private http: HttpClient) {}

  /** Print labels. Envelope: `{ data: PrintInventoryLabelsResult }`. */
  print(body: PrintInventoryLabelsInput, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: PrintInventoryLabelsResult }>({
      method: 'POST',
      path: '/v1/inventory/labels/print',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The store's default template and fields, and every template. Envelope: `{ data: InventoryLabelSettings }`. */
  getSettings() {
    return this.http.request<{ data: InventoryLabelSettings }>({ method: 'GET', path: '/v1/inventory/labels/print-settings' });
  }

  /** Set the store's default template and/or fields. Envelope: `{ data: InventoryLabelSettings }`. */
  updateSettings(body: { template?: InventoryLabelTemplateId; fields?: InventoryLabelField[] }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: InventoryLabelSettings }>({
      method: 'PUT',
      path: '/v1/inventory/labels/print-settings',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
