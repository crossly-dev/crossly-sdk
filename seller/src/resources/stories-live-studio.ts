import type { HttpClient } from './_shared.js';
import { StoryHighlightsResource } from './story-highlights.js';
import type { DeleteStoryResponse } from '../generated/api-types.js';

/**
 * Seller stories (Instagram-style slides with overlays) and the live studio
 * (schedule a show, its video connection, start/end, recap).
 *
 * Overlay positions are fractions of the slide's 9:16 frame: x/y are the
 * overlay's centre (0..1), scale is relative to its natural size, rotation is
 * degrees. A `listing` sticker must be one of your own Crossly listings.
 */
export type StoryOverlayInput =
  | { id?: string; kind: 'text'; text: string; font?: 'classic' | 'modern' | 'strong' | 'typewriter' | 'neon'; color?: string; background?: 'none' | 'solid' | 'translucent'; align?: 'left' | 'center' | 'right'; x?: number; y?: number; scale?: number; rotation?: number }
  | { id?: string; kind: 'listing'; platformListingId: string; variant?: 'light' | 'dark'; x?: number; y?: number; scale?: number; rotation?: number }
  | { id?: string; kind: 'mention'; username: string; x?: number; y?: number; scale?: number; rotation?: number }
  | { id?: string; kind: 'link'; url: string; label?: string; x?: number; y?: number; scale?: number; rotation?: number }
  | { id?: string; kind: 'emoji'; emoji: string; x?: number; y?: number; scale?: number; rotation?: number }
  | { id?: string; kind: 'drawing'; strokes: Array<{ color: string; width: number; brush?: 'pen' | 'marker' | 'neon'; points: number[] }> };

export interface StorySlideInput {
  mediaUrl: string;
  mediaKind?: 'image' | 'video';
  caption?: string;
  taggedListingIds?: string[];
  overlays?: StoryOverlayInput[];
  fit?: 'cover' | 'contain';
  mediaTransform?: { scale: number; x: number; y: number };
}

export interface Story {
  id: string; mediaUrl: string; mediaKind: string; caption: string | null; taggedListingIds: string[];
  overlays: StoryOverlayInput[]; fit: string; mediaTransform: { scale: number; x: number; y: number } | null;
  audience: string; batchId: string | null; position: number; viewCount: number; expiresAt: string; createdAt: string;
}

export class StoriesResource {
  /** Stories saved to the store's profile under titled tabs (resources/story-highlights.ts). */
  readonly highlights: StoryHighlightsResource;

  constructor(private http: HttpClient) {
    this.highlights = new StoryHighlightsResource(http);
  }

  /** Your active slides, newest run first, each run in play order. */
  list() {
    return this.http.request<{ data: Story[] }>({ method: 'GET', path: '/v1/stories' });
  }

  /** Share 1–10 slides as one story run. */
  create(input: { slides: StorySlideInput[]; audience?: 'everyone' | 'followers'; expiresInHours?: 6 | 12 | 24 | 48 }) {
    return this.http.request<{ data: Story[] }>({ method: 'POST', path: '/v1/stories', body: input });
  }

  /** Take one slide down early. */
  delete(storyId: string) {
    return this.http.request<DeleteStoryResponse>({ method: 'DELETE', path: `/v1/stories/${encodeURIComponent(storyId)}` });
  }
}

export interface LiveShow {
  id: string; title: string; description: string | null; coverImageUrl: string | null; category: string | null;
  status: 'scheduled' | 'live' | 'ended' | string; scheduledAt: string; startedAt: string | null; endedAt: string | null;
  replayUrl: string | null; pinnedPlatformListingId: string | null; connectionMethod: string | null; peakViewers: number;
}
export interface LiveShowConnection {
  configured: boolean;
  provider: 'cloudflare' | 'mediamtx' | 'none';
  capabilities: { rtmp: boolean; srt: boolean; whip: boolean };
  reason?: string;
  ingestUrl: string | null; ingestKey: string | null; ingestSrtUrl: string | null; playbackUrl: string | null;
  /** WHIP endpoint for publishing from a browser; null where the ingest has none. */
  whipUrl: string | null;
}
export interface LiveShowRecap {
  streamId: string; title: string; status: string; startedAt: string | null; endedAt: string | null; durationSeconds: number;
  peakViewers: number; itemsSold: number; grossCents: number; tipsCents: number; tipsCount: number; chatMessages: number;
  auctionsRun: number; lineupCount: number; replayUrl: string | null;
}

export class LiveStudioResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<{ data: LiveShow[] }>({ method: 'GET', path: '/v1/live-streams' });
  }

  schedule(input: { title: string; scheduledAt: string; description?: string; coverImageUrl?: string; category?: string; platformListingIds?: string[] }) {
    return this.http.request<{ data: LiveShow }>({ method: 'POST', path: '/v1/live-streams', body: input });
  }

  update(streamId: string, patch: { title?: string; description?: string | null; coverImageUrl?: string | null; category?: string | null; scheduledAt?: string; connectionMethod?: 'browser' | 'phone' | 'encoder' | null }) {
    return this.http.request<{ data: LiveShow }>({ method: 'PATCH', path: `/v1/live-streams/${encodeURIComponent(streamId)}`, body: patch });
  }

  /** Server + stream key (minted once, stable after), SRT, WHIP and playback URLs. */
  connection(streamId: string) {
    return this.http.request<{ data: LiveShowConnection }>({ method: 'POST', path: `/v1/live-streams/${encodeURIComponent(streamId)}/connection` });
  }

  /** A new stream key. Refused while live. */
  rotateKey(streamId: string) {
    return this.http.request<{ data: LiveShowConnection }>({ method: 'POST', path: `/v1/live-streams/${encodeURIComponent(streamId)}/connection/rotate` });
  }

  start(streamId: string) {
    return this.http.request<{ data: LiveShow }>({ method: 'POST', path: `/v1/live-streams/${encodeURIComponent(streamId)}/start` });
  }

  end(streamId: string) {
    return this.http.request<{ data: LiveShow }>({ method: 'POST', path: `/v1/live-streams/${encodeURIComponent(streamId)}/end` });
  }

  recap(streamId: string) {
    return this.http.request<{ data: LiveShowRecap }>({ method: 'GET', path: `/v1/live-streams/${encodeURIComponent(streamId)}/recap` });
  }
}
