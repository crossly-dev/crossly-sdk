import type { HttpClient } from './_shared.js';
import type {
  CreatePassportDraftCaptureLinkResponse,
  ListPassportEventsItem,
  ListPassportEventsResponse,
} from '../generated/api-types.js';

/**
 * Product passports (seller side): a tag on the physical item — NFC or a printed QR, carrying `url` — that opens its
 * provenance on Crossly. Anchored to the inventory item, so one passport covers every listing of it; ownership follows
 * the item's sales, never the tag. The create flow is a draft: pick items, add photos (any phone, via a capture link),
 * details and tags, print labels, then activate.
 */
export interface SellerPassport {
  id: string;
  code: string;
  /** The passport page. */
  url: string;
  /** Write this to the NFC tag (NDEF URI record) — taps are counted. */
  nfcUrl: string;
  /** Print this as the QR — scans are counted. */
  qrUrl: string;
  platformListingId: string | null;
  inventoryItemId: string | null;
  inventoryUnitId: string | null;
  draftId: string | null;
  /** draft | active | revoked */
  status: string;
  /** with_seller | to_vault | in_vault | with_owner */
  custody: string;
  title: string | null;
  imageUrl: string | null;
  photos: string[];
  details: Record<string, string>;
  grading: { graderSlug: string; grade: string; certNumber?: string; verifiedAt?: string } | null;
  tagUid: string | null;
  /** The tag was made read-only after writing. */
  tagLocked: boolean;
  tagWrittenAt: string | null;
  nfcScans: number;
  qrScans: number;
  lastScannedAt: string | null;
  printCount: number;
  lastPrintedAt: string | null;
  /** The current owner has tapped it since buying. */
  claimedAt: string | null;
  activatedAt: string | null;
  createdAt: string;
}

export interface PassportDraft {
  id: string;
  /** items | capture | details | attach | review */
  step: string;
  template: string | null;
  activatedAt: string | null;
  createdAt: string;
  passports: SellerPassport[];
  /** Items left out (every unit already has a passport, not yours…). */
  skipped?: Array<{ id: string; reason: string }>;
}

export type PassportEvent = ListPassportEventsItem;

/** sticker-2in | sticker-1in | label-4x6 | hang-tag | sheet-letter | sheet-a4 | transfer-card */
export type PassportLabelTemplate = string;

/** agent: sent to your printer agent (`pdfUrl` as a fallback); pdf: open `url`, `reason` says why no agent printed it. */
export type PassportPrintResult =
  | { mode: 'agent'; jobId: string; agentId: string | null; template: PassportLabelTemplate; delivered: boolean; pdfUrl: string }
  | {
      mode: 'pdf';
      url: string;
      template: PassportLabelTemplate;
      reason: 'no_agent' | 'offline' | 'not_capable' | 'media' | 'pdf_requested' | null;
      message: string | null;
      installUrl: string;
    };

/** What a passport tag opens (also `buyer.passports.get`). Never who or for how much. */
export interface Passport {
  code: string;
  url: string;
  status: string;
  item: { title: string | null; brand: string | null; imageUrl: string | null; photos: string[]; condition: string | null };
  details: { maker: string | null; year: string | null; materials: string | null; serialLast4: string | null };
  authenticated: { certificateUrl: string | null; at: string | null } | null;
  grading: { grader: string; grade: string; certNumber: string | null } | null;
  custody: string;
  owners: number;
  history: Array<{ since: string }>;
  timeline: Array<{ kind: string; at: string; channel?: string }>;
  holder: { kind: 'seller' } | { kind: 'owner'; since: string } | { kind: 'off_platform'; since: string; channel: string };
  inOwnersHands: boolean;
  youOwnIt: boolean;
  /** Sold off Crossly: the buyer claims it with the transfer card's code. */
  claimableWithCode: boolean;
  registeredAt: string;
  hasNfcTag: boolean;
  /** verified | unbound | tag_mismatch | revoked, with each check. */
  verdict: { state: 'verified' | 'unbound' | 'tag_mismatch' | 'revoked'; checks: Array<{ id: string; ok: boolean | null }> };
}

export interface PassportListParams {
  q?: string;
  status?: string;
  custody?: string;
  /** bound | none */
  tag?: 'bound' | 'none';
  printed?: 'yes' | 'no';
  /** One inventory item's passports. */
  itemId?: string;
  platformListingId?: string;
  cursor?: string;
  limit?: number;
}

const enc = encodeURIComponent;

/** Passports. Reading needs `listings:read`; everything else `listings:write`. */
export class PassportsResource {
  constructor(private http: HttpClient) {}

  /** Search and filter; pass `meta.nextCursor` back as `cursor`. */
  list(params: PassportListParams = {}) {
    return this.http.request<{ data: SellerPassport[]; meta?: { nextCursor: string | null } }>({ method: 'GET', path: '/v1/passports', query: params });
  }

  /** One passport with its item, listings, events and 30 days of scans. */
  get(id: string) {
    return this.http.request<{ data: Record<string, unknown> & { passport: SellerPassport } }>({ method: 'GET', path: `/v1/passports/${enc(id)}` });
  }

  /** Register one at once (active) for a Crossly listing or an inventory item, optionally bound to an NFC tag UID (hex). */
  register(input: { platformListingId?: string; inventoryItemId?: string; tagUid?: string }) {
    return this.http.request<{ data: SellerPassport }>({ method: 'POST', path: '/v1/passports', body: input });
  }

  /** Change what it says; `photos` append. */
  update(id: string, input: { details?: Record<string, string | null>; photos?: string[] }) {
    return this.http.request<{ data: SellerPassport }>({ method: 'PATCH', path: `/v1/passports/${enc(id)}`, body: input });
  }

  events(id: string) {
    return this.http.request<ListPassportEventsResponse>({ method: 'GET', path: `/v1/passports/${enc(id)}/events` });
  }

  /** Bind (or re-bind) the passport to the NFC tag you wrote `nfcUrl` to — before the item sells. */
  bindTag(id: string, input: { tagUid: string; locked?: boolean; written?: boolean }) {
    return this.http.request<{ data: SellerPassport }>({ method: 'POST', path: `/v1/passports/${enc(id)}/tag`, body: input });
  }

  /** A lost or misprinted tag — refused once the item has sold. */
  revoke(id: string) {
    return this.http.request<{ data: SellerPassport }>({ method: 'POST', path: `/v1/passports/${enc(id)}/revoke` });
  }

  /** Start a draft for up to 100 items. */
  createDraft(input: { inventoryItemIds?: string[]; platformListingIds?: string[] }) {
    return this.http.request<{ data: PassportDraft }>({ method: 'POST', path: '/v1/passports/drafts', body: input });
  }

  getDraft(id: string) {
    return this.http.request<{ data: PassportDraft }>({ method: 'GET', path: `/v1/passports/drafts/${enc(id)}` });
  }

  updateDraft(id: string, input: { step?: string; template?: PassportLabelTemplate | null; addItemIds?: string[]; removePassportIds?: string[] }) {
    return this.http.request<{ data: PassportDraft }>({ method: 'PATCH', path: `/v1/passports/drafts/${enc(id)}`, body: input });
  }

  /** Make every passport of the draft live. */
  activateDraft(id: string) {
    return this.http.request<{ data: PassportDraft }>({ method: 'POST', path: `/v1/passports/drafts/${enc(id)}/activate` });
  }

  /** A no-sign-in link (and QR SVG) any phone opens to add photos, serials and tags to the draft. */
  captureLink(id: string) {
    return this.http.request<CreatePassportDraftCaptureLinkResponse>({
      method: 'POST',
      path: `/v1/passports/drafts/${enc(id)}/capture-link`,
    });
  }

  /** Print labels: to your printer agent when one is online and fits the template, else a PDF link. */
  print(input: { passportIds: string[]; template: PassportLabelTemplate; agentId?: string; printerName?: string; copies?: number; pdfOnly?: boolean }) {
    return this.http.request<{ data: PassportPrintResult }>({ method: 'POST', path: '/v1/passports/print', body: input });
  }

  printJob(jobId: string) {
    return this.http.request<{ data: { jobId: string; status: string; error: string | null; completedAt: string | null } }>({
      method: 'GET',
      path: `/v1/passports/print/${enc(jobId)}`,
    });
  }

  /** Your printer agents and the templates each can print. */
  printTargets() {
    return this.http.request<{
      data: Array<{ id: string; name: string; online: boolean; printers: string[]; defaultPrinter: string | null; media: string[]; templates: string[] }>;
      meta?: { templates: string[]; installUrl: string };
    }>({ method: 'GET', path: '/v1/passports/print-targets' });
  }
}

/** Passports, buyer side (`buyer.passports`): read what a tag opens (pass the tag's UID to check it); claim it. */
export class BuyerPassportsResource {
  constructor(private http: HttpClient) {}

  get(code: string, params: { uid?: string } = {}) {
    return this.http.request<{ data: Passport }>({ method: 'GET', path: `/v1/buyer/passports/${enc(code)}`, query: params });
  }

  /** As the buyer of its latest Crossly sale, or with the transfer card's code after a sale elsewhere. */
  claim(code: string, input: { tagUid?: string; transferCode?: string } = {}) {
    return this.http.request<{ data: Passport }>({ method: 'POST', path: `/v1/buyer/passports/${enc(code)}/claim`, body: input });
  }
}
