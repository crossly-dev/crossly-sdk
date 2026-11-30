import type { HttpClient, StoreOpts } from './_shared.js';

/**
 * Settings › Integrations › Slack over /v1: the Crossly Slack app's workspaces linked to a store, the channel each
 * posts to and which store events it posts. Per store: `storefrontId`, else the client's store, else the default
 * store. Installing is done by a person in a browser (Slack's consent screen): `settingsUrl` is where. Never a token.
 */

/** The event families the app can post; each has its own toggle. */
export type SlackNotifyKey =
  'sale' | 'order_shipped' | 'offer' | 'message' | 'listing_published' | 'publish_failed' | 'stock' | 'disconnected';

export type SlackNotifySettings = Record<SlackNotifyKey, boolean>;

export interface SlackInstallation {
  id: string;
  teamId: string;
  teamName: string | null;
  storefrontId: string;
  channelId: string | null;
  channelName: string | null;
  notify: SlackNotifySettings;
  status: 'active' | 'revoked';
  installedAt: string;
  installedBy: string | null;
}

export interface SlackStatus {
  /** False when the deployment has no Slack app credentials. */
  configured: boolean;
  storefrontId: string | null;
  installations: SlackInstallation[];
  /** The settings page where a person adds Crossly to Slack. */
  settingsUrl: string;
}

export interface SlackChannel {
  id: string;
  name: string;
  isPrivate: boolean;
  /** The bot is in the channel (it must be, to post: invite @Crossly). */
  isMember: boolean;
}

export interface SlackSettingsInput {
  /** The channel to post to; null stops posting. */
  channelId?: string | null;
  /** Only the keys given change. */
  notify?: Partial<SlackNotifySettings>;
}

export class SlackAppResource {
  constructor(private readonly http: HttpClient) {}

  /** The store's Slack workspaces. */
  status(opts: StoreOpts = {}) {
    return this.http.request<SlackStatus>({
      method: 'GET',
      path: '/v1/integrations/slack',
      storefrontId: opts.storefrontId,
    });
  }
  /** Channels the bot can see in a workspace. */
  channels(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ channels: SlackChannel[] }>({
      method: 'GET',
      path: `/v1/integrations/slack/${encodeURIComponent(id)}/channels`,
      storefrontId: opts.storefrontId,
    });
  }
  /** Set the channel and the event toggles. */
  update(id: string, body: SlackSettingsInput, opts: StoreOpts = {}) {
    return this.http.request<{ installation: SlackInstallation }>({
      method: 'PATCH',
      path: `/v1/integrations/slack/${encodeURIComponent(id)}`,
      body,
      storefrontId: opts.storefrontId,
    });
  }
  /** Post a test message to the chosen channel. */
  sendTest(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ ok: true; channelName: string | null }>({
      method: 'POST',
      path: `/v1/integrations/slack/${encodeURIComponent(id)}/test`,
      storefrontId: opts.storefrontId,
    });
  }
  /** Disconnect a workspace from the store (Slack revokes the token). */
  disconnect(id: string, opts: StoreOpts = {}) {
    return this.http.request<{ ok: true }>({
      method: 'DELETE',
      path: `/v1/integrations/slack/${encodeURIComponent(id)}`,
      storefrontId: opts.storefrontId,
    });
  }
}
