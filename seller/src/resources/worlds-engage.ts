import type { HttpClient } from './_shared.js';
import type {
  GetWorldExperienceNotificationReportResponse,
  GetWorldExperienceNotificationReportResponseData,
} from '../generated/api-types.js';

// ─── Crossly Carnival notifications + Experience Events (docs/creator/09 §4.14) ───
//
// Creators write notification TEMPLATES (key, title and body with {placeholders});
// clean words with no link go live at once, anything else waits for Crossly review.
// A server script sends with `Notifications.send(player, key, vars)`; a back-end or
// CI sends here by player id (the per-experience `sub`). Only players who turned the
// experience's notifications on receive them (13+, not banned, ≤ 2/day, outside
// their quiet hours); every other send is logged as suppressed with its reason.
//
// Experience Events are scheduled moments shown on the game's card and the Games
// Plaza's "Coming up" board; players RSVP and get one reminder 15 minutes before.
// Scopes: worlds:read, worlds:write, worlds:analytics (report), worlds:play (player calls).

export type WorldsNotifyTemplateStatus = 'in_review' | 'approved' | 'rejected' | 'retired';

export interface WorldsNotifyTemplate {
  id: string;
  key: string;
  title: string;
  body: string;
  vars: string[];
  status: WorldsNotifyTemplateStatus;
  lane: 'auto' | 'human';
  reviewReason: string | null;
  reviewNote: string | null;
  submittedAt: string;
  decidedAt: string | null;
  updatedAt: string;
}

export interface WorldsNotifySendResult {
  sub: string | null;
  status: 'sent' | 'suppressed';
  /** not_opted_in, under_13, age_unknown, rating, experience_ban, platform_ban, blocked_creator, quiet_hours, player_daily_limit, same_template_recently, experience_hourly_limit, unknown_player, filtered, template_not_approved */
  reason: string | null;
}

export interface WorldsNotifySend {
  results: WorldsNotifySendResult[];
  sent: number;
  suppressed: number;
}

export type WorldsNotifyReport = GetWorldExperienceNotificationReportResponseData;

export interface WorldsExperienceEvent {
  id: string;
  experienceId: string;
  placeId: string | null;
  liveEventId: string | null;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  startsAt: string;
  endsAt: string;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  rsvpCount: number;
  going?: boolean;
  experienceName?: string;
  iconUrl?: string | null;
}

export interface WorldsExperienceEventInput {
  title: string;
  description?: string;
  /** ISO; omit both when following a live-ops event (liveEventId). */
  startsAt?: string;
  endsAt?: string;
  thumbnailUrl?: string | null;
  placeId?: string | null;
  liveEventId?: string | null;
}

export interface WorldsNotifyOptIn {
  experienceId: string;
  optedIn: boolean;
  source: 'game' | 'detail' | 'settings' | 'event' | null;
  updatedAt: string | null;
}

const e = encodeURIComponent;

/** An experience whose notifications you turned on (`myOptIns`). */
export interface WorldsMyNotifyOptIn { experienceId: string; name: string; iconUrl: string | null; updatedAt: string }

export class WorldsEngageResource {
  constructor(private readonly http: HttpClient) {}

  // ── Notification templates + sends (creator) ─────────────────────────

  templates(id: string) {
    return this.http.request<{ data: WorldsNotifyTemplate[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/notification-templates` });
  }

  /** Create or reword the template `key` (rewording re-reviews it). */
  putTemplate(id: string, key: string, input: { title: string; body: string }) {
    return this.http.request<{ data: WorldsNotifyTemplate }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/notification-templates/${e(key)}`, body: input });
  }

  retireTemplate(id: string, key: string) {
    return this.http.request<{ data: WorldsNotifyTemplate }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/notification-templates/${e(key)}/retire`, body: {} });
  }

  /** Send an approved template to one player (`sub`) or up to 100 (`subs`). */
  send(id: string, input: { sub?: string; subs?: string[]; templateKey: string; vars?: Record<string, string | number | boolean> }, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<{ data: WorldsNotifySend }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/notifications`, body: input, idempotencyKey: opts.idempotencyKey });
  }

  report(id: string, days?: number) {
    return this.http.request<GetWorldExperienceNotificationReportResponse>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/notifications/report`, query: days ? { days } : undefined });
  }

  // ── Experience Events (creator) ──────────────────────────────────────

  events(id: string) {
    return this.http.request<{ data: WorldsExperienceEvent[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/experience-events` });
  }

  createEvent(id: string, input: WorldsExperienceEventInput) {
    return this.http.request<{ data: WorldsExperienceEvent }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/experience-events`, body: input });
  }

  updateEvent(id: string, eventId: string, patch: Partial<WorldsExperienceEventInput>) {
    return this.http.request<{ data: WorldsExperienceEvent }>({ method: 'PATCH', path: `/v1/worlds/experiences/${e(id)}/experience-events/${e(eventId)}`, body: patch });
  }

  cancelEvent(id: string, eventId: string) {
    return this.http.request<{ data: WorldsExperienceEvent }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/experience-events/${e(eventId)}/cancel`, body: {} });
  }

  // ── Players ──────────────────────────────────────────────────────────

  optIn(id: string) {
    return this.http.request<{ data: WorldsNotifyOptIn }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/notifications/opt-in` });
  }

  setOptIn(id: string, input: { optedIn: boolean; timeZone?: string | null }) {
    return this.http.request<{ data: WorldsNotifyOptIn }>({ method: 'PUT', path: `/v1/worlds/experiences/${e(id)}/notifications/opt-in`, body: { ...input, source: 'detail' } });
  }

  myOptIns() {
    return this.http.request<{ data: WorldsMyNotifyOptIn[] }>({ method: 'GET', path: '/v1/worlds/me/notification-opt-ins' });
  }

  myEvents() {
    return this.http.request<{ data: WorldsExperienceEvent[] }>({ method: 'GET', path: '/v1/worlds/me/experience-events' });
  }

  /** RSVP; `remind: true` also turns the experience's notifications on for the reminder. */
  rsvp(id: string, eventId: string, input: { going: boolean; remind?: boolean; timeZone?: string | null }) {
    return this.http.request<{ data: WorldsExperienceEvent }>({ method: 'POST', path: `/v1/worlds/experiences/${e(id)}/experience-events/${e(eventId)}/rsvp`, body: input });
  }

  /** An experience's upcoming and live events as players see them. */
  upcomingFor(id: string) {
    return this.http.request<{ data: WorldsExperienceEvent[] }>({ method: 'GET', path: `/v1/worlds/experiences/${e(id)}/experience-events/upcoming` });
  }

  /** Events across public experiences in the next 7 days (the Carnival Plaza's "Coming up"). */
  upcoming(limit?: number) {
    return this.http.request<{ data: WorldsExperienceEvent[] }>({ method: 'GET', path: '/v1/worlds/experience-events/upcoming', query: limit ? { limit } : undefined });
  }
}
