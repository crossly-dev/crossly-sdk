import type { HttpClient, IdempotencyOpts, StoreOpts } from './_shared.js';

/**
 * Simulcast (`client.liveStudio.destinations`): re-broadcast a Crossly live show to your own YouTube, Facebook,
 * TikTok and Instagram channels, or any RTMP server. A destination is a saved server URL + stream key (stored
 * encrypted; only its last four characters come back). Store-scoped (`storefrontId`, else the client's, else the
 * default store). Scopes listings:read / listings:write.
 *
 * Chat and checkout stay on Crossly: `forShow` returns the show page URL and an overlay line for viewers elsewhere.
 */
export type SimulcastPlatform = 'youtube' | 'facebook' | 'tiktok' | 'instagram' | 'custom';
export type SimulcastLinkStatus = 'off' | 'pending' | 'live' | 'waiting' | 'error' | 'ended' | 'unsupported';

export interface StreamDestination {
  id: string;
  storefrontId: string;
  platform: SimulcastPlatform | string;
  label: string;
  rtmpUrl: string;
  /** `••••abcd` */
  streamKeyHint: string;
  /** On for new shows. */
  enabled: boolean;
  lastTestedAt: string | null;
  lastTestOk: boolean | null;
  lastTestError: string | null;
  createdAt: string;
}

export interface ShowDestination extends StreamDestination {
  on: boolean;
  status: SimulcastLinkStatus;
  error: string | null;
}

export interface ShowDestinations {
  streamId: string;
  /** false: this deployment's video provider cannot re-broadcast. */
  supported: boolean;
  showUrl: string;
  overlayText: string;
  destinations: ShowDestination[];
}

export class LiveDestinationsResource {
  constructor(private http: HttpClient) {}

  /** The store's destinations, oldest first. */
  list(opts?: StoreOpts) {
    return this.http.request<{ data: { storefrontId: string | null; supported: boolean; destinations: StreamDestination[] } }>({ method: 'GET', path: '/v1/live/destinations', ...opts });
  }

  /** Add one (up to 10 per store). rtmpUrl defaults to the platform's standard server for YouTube, Facebook and Instagram. */
  create(input: { platform: SimulcastPlatform; streamKey: string; label?: string; rtmpUrl?: string; enabled?: boolean }, opts?: IdempotencyOpts & StoreOpts) {
    return this.http.request<{ data: StreamDestination }>({ method: 'POST', path: '/v1/live/destinations', body: input, ...opts });
  }

  update(destinationId: string, patch: { label?: string; rtmpUrl?: string; streamKey?: string; enabled?: boolean }) {
    return this.http.request<{ data: StreamDestination }>({ method: 'PATCH', path: `/v1/live/destinations/${encodeURIComponent(destinationId)}`, body: patch });
  }

  /** Refused while a live show is sending to it. */
  delete(destinationId: string) {
    return this.http.request<{ data: { id: string; deleted: true } }>({ method: 'DELETE', path: `/v1/live/destinations/${encodeURIComponent(destinationId)}` });
  }

  /** Connect to the destination's server (no key, no video sent); the result is saved on the destination. */
  test(destinationId: string) {
    return this.http.request<{ data: StreamDestination }>({ method: 'POST', path: `/v1/live/destinations/${encodeURIComponent(destinationId)}/test` });
  }

  /** Where a show is re-broadcast, with each destination's health. */
  forShow(streamId: string) {
    return this.http.request<{ data: ShowDestinations }>({ method: 'GET', path: `/v1/live-streams/${encodeURIComponent(streamId)}/destinations` });
  }

  /** Choose where a show is re-broadcast (replaces the set; a live show starts / stops each at once). */
  setForShow(streamId: string, destinationIds: string[]) {
    return this.http.request<{ data: ShowDestinations }>({ method: 'PUT', path: `/v1/live-streams/${encodeURIComponent(streamId)}/destinations`, body: { destinationIds } });
  }
}
