import type { HttpClient } from './_shared.js';
import type {
  CreateWorldSpaceJoinResponse,
  DeleteSpatialSceneGrantResponse,
  UpdateWorldExperienceHttpSecretResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival server services: Http allowlist (P6-4) + funded Rewards (P4-5) ────
//
// docs/creator/03 §5 HttpService, 05 §3.10, 09 Rewards row.
// Http: the domains an experience's SERVER scripts may call (reviewed by a person before
// they work) and its secrets (write-only; scripts reference them as HttpService.secret("NAME")).
// Rewards: the experience's funded pool — move available Crossly Carnival earnings in, define the
// rewards scripts grant with Rewards.grant, set daily caps, read the grant log.
// Scopes: worlds:read / worlds:write (Http), worlds:monetize (Rewards). Adding access or
// moving money needs a Starter plan; removing a domain/secret and closing a pool never do.

export interface WorldsHttpDomain {
  id: string;
  domain: string;
  wildcard: boolean;
  state: 'pending' | 'approved' | 'rejected';
  source: 'studio' | 'world_json' | 'api';
  reason: string;
  declaredAt: string;
  decidedAt: string | null;
  note: string | null;
}

export interface WorldsHttpSecret {
  name: string;
  hosts: string[];
  updatedAt: string;
  placeholder: string;
}

export interface WorldsHttpSettings {
  domains: WorldsHttpDomain[];
  secrets: WorldsHttpSecret[];
  limits: Record<string, number>;
  methods: string[];
  rules: string[];
}

export type WorldsRewardKind = 'pin' | 'emote' | 'decor' | 'item' | 'cosm' | 'cbx';

export interface WorldsRewardPool {
  experienceId: string;
  status: 'active' | 'closed';
  balanceCents: number;
  owedCents: number;
  depositedCents: number;
  grantedCents: number;
  refundedCents: number;
  dailyCapCents: number;
  playerDailyCents: number;
  playerDailyGrants: number;
  closedAt: string | null;
}

export interface WorldsRewardDefinition {
  id: string;
  key: string;
  kind: WorldsRewardKind;
  name: string;
  description: string;
  imageUrl: string | null;
  cosmeticId: string | null;
  amount: number | null;
  perPlayerDaily: number;
  active: boolean;
  updatedAt: string;
}

export interface WorldsRewardDefinitionInput {
  key: string;
  kind: WorldsRewardKind;
  name: string;
  description?: string;
  imageUrl?: string | null;
  /** item: one of your own COSM designs. */
  cosmeticId?: string;
  /** cosm: COSM units; cbx: cents of CBX value. The most one grant gives. */
  amount?: number;
  perPlayerDaily?: number;
  active?: boolean;
}

export interface WorldsRewardsOverview {
  pool: WorldsRewardPool;
  today: { day: string; grants: number; grantedCents: number; players: number };
  definitions: WorldsRewardDefinition[];
  limits: Record<string, number>;
  rates: Record<string, string>;
}

export interface WorldsRewardGrant {
  id: string;
  key: string;
  kind: WorldsRewardKind;
  sub: string;
  amount: number | null;
  costCents: number;
  status: 'granted' | 'owed_cosm' | 'owed_cbx';
  serverId: string | null;
  day: string;
  createdAt: string;
}

export interface WorldsRewardPoolEntry {
  id: string;
  kind: 'deposit' | 'grant' | 'refund';
  amountCents: number;
  actor: string;
  grantId: string | null;
  memo: string | null;
  createdAt: string;
}

/** A card top-up of a reward pool (0925). Card money goes back to the card when the pool closes. */
export interface WorldsRewardTopup {
  id: string;
  experienceId: string;
  status: 'open' | 'paying' | 'paid' | 'cancelled' | 'expired' | 'refused';
  amountCents: number;
  feeCents: number;
  totalCents: number;
  currency: string;
  expiresAt: string;
  paidAt: string | null;
  returnedCents: number;
  reversedCents: number;
  checkoutPath: string;
  checkoutUrl: string;
}

export interface WorldsRewardTopupDetail extends WorldsRewardTopup {
  experienceName: string;
  pool: WorldsRewardPool | null;
}

export interface WorldsServicesPage<T> {
  data: T[];
  pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
}
/** Concrete page types: the v1 parity scanner reads `request<…>(` and stops at the first `>`. */
export type WorldsRewardGrantPage = WorldsServicesPage<WorldsRewardGrant>;
export type WorldsRewardLedgerPage = WorldsServicesPage<WorldsRewardPoolEntry>;

export class WorldsHttpResource {
  constructor(private readonly http: HttpClient) {}

  /** Declared domains with their review state, secret names (never values), limits and rules. */
  settings(experienceId: string) {
    return this.http.request<{ data: WorldsHttpSettings }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/http` });
  }

  /** Declare a domain (example.com or *.example.com). A person reviews it before scripts can call it. */
  declareDomain(experienceId: string, input: { domain: string; reason?: string }) {
    return this.http.request<{ data: WorldsHttpDomain }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/http/domains`, body: input });
  }

  /** Remove a domain: scripts lose access at once. */
  removeDomain(experienceId: string, domainId: string) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/http/domains/${encodeURIComponent(domainId)}` });
  }

  /** Set a secret (UPPER_SNAKE name). Optionally limit it to declared domains. Write-only. */
  setSecret(experienceId: string, name: string, input: { value: string; hosts?: string[] }) {
    return this.http.request<UpdateWorldExperienceHttpSecretResponse>({ method: 'PUT', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/http/secrets/${encodeURIComponent(name)}`, body: input });
  }

  removeSecret(experienceId: string, name: string) {
    return this.http.request<DeleteSpatialSceneGrantResponse>({ method: 'DELETE', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/http/secrets/${encodeURIComponent(name)}` });
  }
}

export class WorldsRewardsResource {
  constructor(private readonly http: HttpClient) {}

  /** The pool, today's grants, the reward catalogue, platform limits and the published rates. */
  overview(experienceId: string) {
    return this.http.request<{ data: WorldsRewardsOverview }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards` });
  }

  /** Daily caps: total pool value per day, value and grant count per player per day. */
  setCaps(experienceId: string, input: { dailyCapCents?: number; playerDailyCents?: number; playerDailyGrants?: number }) {
    return this.http.request<{ data: WorldsRewardPool }>({ method: 'PATCH', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/pool`, body: input });
  }

  /** Move available Crossly Carnival earnings into the pool. Owner only; the same idempotencyKey never deposits twice. */
  deposit(experienceId: string, input: { amountCents: number; idempotencyKey: string }) {
    return this.http.request<{ data: { depositId: string; amountCents: number; duplicate: boolean; pool: WorldsRewardPool } }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/deposits`, body: input });
  }

  /** Close the pool: card top-ups go back to the card, the rest of the unspent balance to your earnings. */
  close(experienceId: string) {
    return this.http.request<{ data: { refundedCents: number; returnedToCardCents: number; pool: WorldsRewardPool | null } }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/close` });
  }

  createReward(experienceId: string, input: WorldsRewardDefinitionInput) {
    return this.http.request<{ data: WorldsRewardDefinition }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/definitions`, body: input });
  }

  /** Edit a reward (key and kind never change). */
  updateReward(experienceId: string, rewardId: string, patch: Partial<WorldsRewardDefinitionInput>) {
    return this.http.request<{ data: WorldsRewardDefinition }>({ method: 'PATCH', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/definitions/${encodeURIComponent(rewardId)}`, body: patch });
  }

  /** The grant log, newest first; `sub` filters to one player. */
  grants(experienceId: string, params: { cursor?: string; limit?: number; sub?: string } = {}) {
    return this.http.request<WorldsRewardGrantPage>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/grants`, query: params });
  }

  /** The pool's own ledger: deposits, grant draw-downs, refunds. */
  ledger(experienceId: string, params: { cursor?: string; limit?: number } = {}) {
    return this.http.request<WorldsRewardLedgerPage>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/ledger`, query: params });
  }

  /** Card top-ups of the pool, newest first. */
  topups(experienceId: string) {
    return this.http.request<{ data: WorldsRewardTopup[] }>({ method: 'GET', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/topups` });
  }

  /**
   * Open a card top-up ($5-$10,000 into the pool; the 2.9% + 30c card fee is added on top).
   * The owner pays at `checkoutUrl` (Crossly checkout); the pool is credited once when the payment lands.
   */
  openTopup(experienceId: string, input: { amountCents: number }) {
    return this.http.request<{ data: WorldsRewardTopup }>({ method: 'POST', path: `/v1/worlds/experiences/${encodeURIComponent(experienceId)}/rewards/topups`, body: input });
  }

  /** One top-up: status, amounts, the pool it funds. */
  topup(topupId: string) {
    return this.http.request<{ data: WorldsRewardTopupDetail }>({ method: 'GET', path: `/v1/worlds/rewards/topups/${encodeURIComponent(topupId)}` });
  }

  /** Cancel an unpaid top-up sheet. */
  cancelTopup(topupId: string) {
    return this.http.request<CreateWorldSpaceJoinResponse>({ method: 'POST', path: `/v1/worlds/rewards/topups/${encodeURIComponent(topupId)}/cancel` });
  }
}
