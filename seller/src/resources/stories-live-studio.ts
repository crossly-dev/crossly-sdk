import type { HttpClient } from './_shared.js';
import { StoryHighlightsResource } from './story-highlights.js';
import { LiveDestinationsResource } from './live-destinations.js';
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
  /** Scheduled: when it goes up (ISO); null once it is up. */
  publishAt?: string | null;
}

/** One story run's numbers (GET /v1/stories/:id/analytics). Percentages are 0..100. */
export interface StoryAnalytics {
  storyId: string; batchId: string | null; status: 'scheduled' | 'live' | 'expired';
  postedAt: string; publishAt: string | null; expiresAt: string; audience: string;
  views: number; completionPct: number | null; stickerClicks: number; stickerClickers: number; addToCarts: number;
  /** Crossly purchases from you by a buyer within 24 h after they tapped a sticker on this run. */
  attributedSales: { count: number; grossCents: number };
  slides: Array<{
    storyId: string; position: number; mediaUrl: string; mediaKind: string; viewers: number; reachedPct: number;
    dropOffPct: number | null; exits: number; tapsForward: number; tapsBack: number; stickerClicks: number;
  }>;
}

export type AutoStoryKind = 'new_listings' | 'drop_starting' | 'price_drops' | 'going_live';

/** An auto-story kind: a workflow (made from templateId) that posts stories for you. */
export interface AutoStorySetting {
  kind: AutoStoryKind; templateId: string; label: string; description: string; enabled: boolean; workflowId: string | null;
}

/** Stories Crossly posts for you: the day's new listings, a drop starting, 3+ price drops, going live. */
export class AutoStoriesResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<{ data: AutoStorySetting[] }>({ method: 'GET', path: '/v1/stories/auto' });
  }

  /** Turn one kind on or off; the first switch-on creates its workflow (active), later ones flip it. */
  set(kind: AutoStoryKind, enabled: boolean) {
    return this.http.request<{ data: AutoStorySetting }>({ method: 'PUT', path: `/v1/stories/auto/${encodeURIComponent(kind)}`, body: { enabled } });
  }
}

export class StoriesResource {
  /** Stories saved to the store's profile under titled tabs (resources/story-highlights.ts). */
  readonly highlights: StoryHighlightsResource;
  /** Auto-stories (stories Crossly posts for you). */
  readonly auto: AutoStoriesResource;

  constructor(private http: HttpClient) {
    this.highlights = new StoryHighlightsResource(http);
    this.auto = new AutoStoriesResource(http);
  }

  /** Your active slides, newest run first, each run in play order. */
  list() {
    return this.http.request<{ data: Story[] }>({ method: 'GET', path: '/v1/stories' });
  }

  /** Share 1–10 slides as one story run; `publishAt` (ISO, up to 30 days ahead) schedules it. */
  create(input: { slides: StorySlideInput[]; audience?: 'everyone' | 'followers'; expiresInHours?: 6 | 12 | 24 | 48; publishAt?: string }) {
    return this.http.request<{ data: Story[] }>({ method: 'POST', path: '/v1/stories', body: input });
  }

  /** The numbers of the run a slide belongs to (live or expired): views, completion, sticker taps, attributed sales, per-slide drop-off. */
  analytics(storyId: string) {
    return this.http.request<{ data: StoryAnalytics }>({ method: 'GET', path: `/v1/stories/${encodeURIComponent(storyId)}/analytics` });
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

/** One minute of a show: viewers (null = no sample), sales in cents, orders and chat messages. */
export interface LiveShowMinute { minute: number; at: string; viewers: number | null; salesCents: number; orders: number; chatMessages: number }
export interface LiveShowItem {
  platformListingId: string; title: string | null; imageUrl: string | null; pins: number; pinnedSeconds: number;
  auctions: number; topBidCents: number | null; sold: number; grossCents: number;
  viewersWhileShown: number | null; conversion: number | null;
}
export interface LiveShowTimelineEntry {
  kind: 'pin' | 'auction' | 'sale'; at: string; offsetSeconds: number; platformListingId: string | null; title: string | null;
  amountCents: number | null; durationSeconds: number | null;
}
export interface LiveShowAnalytics {
  streamId: string; title: string; status: string; startedAt: string | null; endedAt: string | null; durationSeconds: number;
  peakViewers: number; avgViewers: number; watchMinutes: number; grossCents: number; netCents: number; itemsSold: number;
  tipsCents: number; tipsCount: number; newFollowers: number; chatMessages: number; giveawayEntries: number;
  points: LiveShowMinute[]; items: LiveShowItem[]; timeline: LiveShowTimelineEntry[]; replayUrl: string | null;
}
export interface LiveClip {
  id: string; streamId: string; storeId: string | null; title: string; videoUid: string; playbackUrl: string | null;
  thumbnailUrl: string | null; startSec: number; endSec: number; listingIds: string[];
  items: Array<{ platformListingId: string; slug: string | null; title: string | null; imageUrl: string | null }>;
  createdAt: string;
}

/** A store's live-show defaults (Hub → Live → Settings). */
export interface LiveSettings {
  /** The control room's preselected auction length: 15, 30, 60, 120 or 300. */
  auctionSeconds: number;
  /** Blocked chat words copied onto every show scheduled after they are saved. */
  chatBannedKeywords: string[];
  giveaway: { entryMethod: 'follow' | 'comment' | 'tip'; entryKeyword: string | null; winnersCount: number };
}

/** The live show promo autopilot's toggles (story, push, email, shareCard). */
export interface LivePromoteToggles { story: boolean; push: boolean; email: boolean; shareCard: boolean }
export interface LivePromoSettings extends LivePromoteToggles {
  storefrontId: string; emailLookbookId: string | null; emailFooterAddress: string | null; emailReady: boolean; updatedAt: string | null;
  /** The seller's "Promote my live show" workflow, which does the sending; null = not set up. */
  autopilot: { workflowId: string; active: boolean } | null;
}
export type LivePromoSend = 'story_countdown' | 'story_live' | 'push_reminder' | 'push_live' | 'email';
export interface LiveShowPromo {
  showId: string; status: string; overrides: Partial<LivePromoteToggles>; defaults: LivePromoteToggles; effective: LivePromoteToggles;
  emailReady: boolean; autopilot: { workflowId: string; active: boolean } | null; reminderAt: string | null; sent: Array<{ kind: LivePromoSend; sentAt: string; ref: Record<string, unknown> | null }>;
}
export type LivePromoteOverrides = Partial<Record<keyof LivePromoteToggles, boolean | null>>;

export class LiveStudioResource {
  /** Simulcast destinations: re-broadcast a show to YouTube, Facebook, TikTok, Instagram (resources/live-destinations.ts). */
  readonly destinations: LiveDestinationsResource;

  constructor(private http: HttpClient) {
    this.destinations = new LiveDestinationsResource(http);
  }

  /** The store's live-show defaults (the store named by the client's storefront, else the default store). */
  settings() {
    return this.http.request<{ data: { storefrontId: string | null; settings: LiveSettings } }>({ method: 'GET', path: '/v1/live-settings' });
  }

  /** Change any subset of the defaults; a giveaway patch merges into the saved rule. */
  saveSettings(patch: { auctionSeconds?: number; chatBannedKeywords?: string[]; giveaway?: Partial<LiveSettings['giveaway']> }) {
    return this.http.request<{ data: { storefrontId: string | null; settings: LiveSettings } }>({ method: 'PUT', path: '/v1/live-settings', body: patch });
  }

  list() {
    return this.http.request<{ data: LiveShow[] }>({ method: 'GET', path: '/v1/live-streams' });
  }

  schedule(input: { title: string; scheduledAt: string; description?: string; coverImageUrl?: string; category?: string; platformListingIds?: string[]; fromVault?: Array<{ platformListingId: string; vaultItemId?: string | null }>; promote?: LivePromoteOverrides }) {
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

  /** The store's promo autopilot defaults (Hub -> Live -> Settings). */
  promoteSettings() {
    return this.http.request<{ data: LivePromoSettings }>({ method: 'GET', path: '/v1/live-streams/promote-settings' });
  }

  /** Change the store's promo defaults; keys left out keep their value. Email needs a lookbook and a postal footer. */
  setPromoteSettings(patch: Partial<LivePromoteToggles> & { emailLookbookId?: string | null; emailFooterAddress?: string | null }) {
    return this.http.request<{ data: LivePromoSettings }>({ method: 'PUT', path: '/v1/live-streams/promote-settings', body: patch });
  }

  /** A show's promo state: its overrides, the defaults, the effective toggles and what was sent. */
  promote(streamId: string) {
    return this.http.request<{ data: LiveShowPromo }>({ method: 'GET', path: `/v1/live-streams/${encodeURIComponent(streamId)}/promote` });
  }

  /** Set a show's own promo toggles; null for a key goes back to the store default. */
  setPromote(streamId: string, patch: LivePromoteOverrides) {
    return this.http.request<{ data: LiveShowPromo }>({ method: 'PUT', path: `/v1/live-streams/${encodeURIComponent(streamId)}/promote`, body: patch });
  }

  /** Viewers and sales per minute, gross/net, per-item conversion and the pin/auction/sale timeline. */
  analytics(streamId: string) {
    return this.http.request<{ data: LiveShowAnalytics }>({ method: 'GET', path: `/v1/live-streams/${encodeURIComponent(streamId)}/analytics` });
  }

  /** The show's shoppable clips, newest first. */
  clips(streamId: string) {
    return this.http.request<{ data: LiveClip[] }>({ method: 'GET', path: `/v1/live-streams/${encodeURIComponent(streamId)}/clips` });
  }

  /** Cut a clip (at most 180 s) from an ended show's replay, selling up to 12 of your listings. */
  createClip(streamId: string, input: { startSec: number; endSec: number; title?: string; listingIds?: string[] }) {
    return this.http.request<{ data: LiveClip }>({ method: 'POST', path: `/v1/live-streams/${encodeURIComponent(streamId)}/clips`, body: input });
  }

  deleteClip(clipId: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/live-clips/${encodeURIComponent(clipId)}` });
  }
}
