// ── Live Shop: identify, scan sessions, lock-on, cheapest anywhere ──
//
// On the buyer client as `liveShop` (moved from the seller SDK's flat
// `client.buyer.identify()` / `scan()` / `startLockon()` / ...). The shapes are
// in ./live-shop.ts.
//
// Read by an agent that drives a camera in a loop, so the rules matter:
// do NOT post every frame (tracking and decoding are on-device and free), a
// vision label is WORDS and never an identity, and `shippingUnknown` means a
// total is not delivered.

import type { HttpClient } from './_shared.js';
import type { AnywhereResult, LockonState, ScanResult, ScanSession, ScanSessionDetail } from './live-shop.js';

export class LiveShopResource {
  constructor(private http: HttpClient) {}

  /**
   * Cheapest source for an item — Crossly first, then other retailers.
   *
   * Offsite offers are ranked CHEAPEST-FIRST; commission only ever breaks a
   * sub-$1 tie, and Crossly gets a $1 preference and no more. Check
   * `shippingUnknown` before presenting a total as delivered.
   */
  anywhere(params: { ns: string; value: string; pagePriceCents?: number; currency?: string }) {
    return this.http.request<AnywhereResult>({
      method: 'GET',
      path: '/v1/buyer/anywhere',
      query: params as Record<string, unknown>,
    });
  }

  /**
   * Identify a held object and get a HUD-ready answer.
   *
   * A decoded BARCODE resolves in ~50ms for nothing. A photo falls back to
   * self-hosted CLIP, then to a vision model (capped per buyer per day).
   * A vision label names the thing; it never drives a price comparison.
   */
  identify(input: {
    identifier?: { ns: string; value: string };
    imageBase64?: string;
    pagePriceCents?: number;
    currency?: string;
    sessionId?: string;
    /** Opt out of the one rung that costs money. */
    allowVision?: boolean;
  }) {
    return this.http.request<ScanResult>({
      method: 'POST',
      path: '/v1/buyer/identify',
      body: input,
    });
  }

  /** One-shot scan. Prefer `identify` — it runs the full cost ladder. */
  scan(input: {
    identifier?: { ns: string; value: string };
    imageBase64?: string;
    pagePriceCents?: number;
    currency?: string;
    sessionId?: string;
  }) {
    return this.http.request<ScanResult>({
      method: 'POST',
      path: '/v1/buyer/scan',
      body: input,
    });
  }

  /** Open a shopping trip. Opening one CLOSES any other live session. */
  startSession(input: { device?: 'glasses' | 'phone'; label?: string } = {}) {
    return this.http.request<ScanSession>({
      method: 'POST',
      path: '/v1/buyer/scan/sessions',
      body: input,
    });
  }

  endSession(id: string) {
    return this.http.request<ScanSession>({
      method: 'POST',
      path: `/v1/buyer/scan/sessions/${encodeURIComponent(id)}/end`,
    });
  }

  listSessions() {
    return this.http.request<{ data: ScanSession[] }>({
      method: 'GET',
      path: '/v1/buyer/scan/sessions',
    });
  }

  /** One trip and everything it found. Verdicts are as-given, never re-priced. */
  getSession(id: string) {
    return this.http.request<ScanSessionDetail>({
      method: 'GET',
      path: `/v1/buyer/scan/sessions/${encodeURIComponent(id)}`,
    });
  }

  /** Lock on to an object the buyer is holding. */
  startLockon(input: { sessionId: string }) {
    return this.http.request<{ id: string; status: string }>({
      method: 'POST',
      path: '/v1/buyer/lockons',
      body: input,
    });
  }

  /**
   * Add what a frame revealed, and get the current best answer.
   *
   * Send only what you LEARNED — a decoded barcode, newly-read OCR text, or a
   * frame when neither settled it. Evidence is ranked, so a late weak reading
   * cannot overwrite a strong early one.
   */
  observeLockon(
    id: string,
    input: {
      barcode?: { ns: string; value: string };
      ocrText?: string;
      attributes?: { brand?: string; model?: string; size?: string; colour?: string; tokens?: string[] };
      imageBase64?: string;
      pagePriceCents?: number;
      currency?: string;
    },
  ) {
    return this.http.request<LockonState>({
      method: 'POST',
      path: `/v1/buyer/lockons/${encodeURIComponent(id)}/observe`,
      body: input,
    });
  }

  /**
   * The buyer picked a candidate.
   *
   * Promotes a text match to a CONFIRMED identity — validated against the
   * candidates actually offered, so it cannot be claimed about an arbitrary
   * product.
   */
  confirmLockon(id: string, input: { ns: string; value: string }) {
    return this.http.request<LockonState>({
      method: 'POST',
      path: `/v1/buyer/lockons/${encodeURIComponent(id)}/confirm`,
      body: input,
    });
  }
}
