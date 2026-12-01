import type { HttpClient } from './_shared.js';

export type DiscordAlertKey =
  | 'sale'
  | 'offer'
  | 'message'
  | 'delist_failed'
  | 'publish_failed'
  | 'disconnected'
  | 'stale_listing'
  | 'ship_by'
  | 'other';

export interface DiscordAlertSettings {
  /** Alerts that do not reach Discord. The phone's own switches apply first. */
  muted: DiscordAlertKey[];
  /** `daily`: one summary a day at `dailyHour` (your timezone) instead of each alert. */
  mode: 'instant' | 'daily';
  dailyHour: number;
}

export interface DiscordFeed {
  id: string;
  guildId: string;
  channelId: string;
  storefrontId: string | null;
  events: Array<'sales' | 'listings'>;
  createdAt: string;
}

export interface DiscordLink {
  /** False when this Crossly deployment has no Discord app. */
  available: boolean;
  linked: boolean;
  discordUserId: string | null;
  username: string | null;
  /** Discord refused a DM (privacy settings); alerts resume after you use the app again. */
  dmBlocked: boolean;
  userInstalled: boolean;
  linkedAt: string | null;
  /** This deployment has a community server the connect pages offer to join. */
  communityAvailable: boolean;
  /** Joined the community server when linking. */
  communityJoined: boolean;
  /** Discord Linked Roles are live for this link. */
  roleConnection: boolean;
  installUrl: string | null;
  serverInstallUrl: string | null;
  alerts: DiscordAlertSettings;
  feeds: DiscordFeed[];
}

/**
 * The Crossly Discord app: alerts as DMs with action buttons, store commands, and store feeds in server channels.
 * Linking is done in a browser (Discord's consent), so there is no link call here.
 */
export class DiscordResource {
  constructor(private http: HttpClient) {}

  /** GET /v1/discord — your link, DM state, install links, alert settings and feeds. */
  get() {
    return this.http.request<{ data: DiscordLink }>({ method: 'GET', path: '/v1/discord' });
  }

  /** PATCH /v1/discord/alerts — which alerts reach Discord, and instant or a daily summary. */
  updateAlerts(body: Partial<DiscordAlertSettings>) {
    return this.http.request<{ data: { alerts: DiscordAlertSettings } }>({ method: 'PATCH', path: '/v1/discord/alerts', body });
  }

  /** DELETE /v1/discord — disconnect your Discord account. */
  unlink() {
    return this.http.request<{ data: { unlinked: boolean } }>({ method: 'DELETE', path: '/v1/discord' });
  }

  /** DELETE /v1/discord/feeds/:id — turn off a channel feed you set up. */
  turnOffFeed(id: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/discord/feeds/${encodeURIComponent(id)}` });
  }
}
