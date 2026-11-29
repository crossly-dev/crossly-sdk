import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';

/** What vacation does while it is on. A missing key is on. */
export interface VacationActions {
  /** Close the Crossly shop: checkout refuses new orders and the store shows the message. */
  closeShop: boolean;
  /** Pause scheduled automations. */
  pauseAutomations: boolean;
  /** Reply to new buyer messages with the vacation message. */
  autoReply: boolean;
  /** Turn on each marketplace's own vacation / away mode. */
  pushToMarketplaces: boolean;
}

/** Vacation (Policies › General). */
export interface VacationSettings {
  enabled: boolean;
  message: string | null;
  /** Scheduled start (ISO); null = from when it was turned on. */
  startsAt: string | null;
  endsAt: string | null;
  /** When it actually started (server-set). */
  startedAt: string | null;
  /** `all` = every account; `accounts` = only `accounts`. */
  scope: 'all' | 'accounts';
  accounts: Array<{ platform: string; accountSlot: number }>;
  actions: VacationActions;
  /** On, with a start still in the future. */
  scheduled?: boolean;
}

/** `policies.general.set` body. Omitted fields keep their stored value where the server allows it. */
export interface VacationSettingsInput {
  enabled: boolean;
  message?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  scope?: 'all' | 'accounts';
  accounts?: Array<{ platform: string; accountSlot: number }>;
  actions?: Partial<VacationActions>;
}

/** Policies › General: vacation, global or per account, now or scheduled. */
export class PolicyGeneralResource {
  constructor(private http: HttpClient) {}

  get() {
    return this.http.request<{ vacation: VacationSettings }>({ method: 'GET', path: '/v1/policies/general' });
  }
  /** Save vacation; `platforms` is what each marketplace's own vacation mode answered. */
  set(body: { vacation: VacationSettingsInput }, opts: IdempotencyOpts = {}) {
    return this.http.request<{ vacation: VacationSettings; platforms: JsonObject[] }>({
      method: 'PUT',
      path: '/v1/policies/general',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}

/** Seller policies beyond the presets (`policyPresets`): `general` = vacation. */
export class PoliciesResource {
  readonly general: PolicyGeneralResource;

  constructor(http: HttpClient) {
    this.general = new PolicyGeneralResource(http);
  }
}
