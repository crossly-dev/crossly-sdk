/**
 * The Crossly Carnival resources of CrosslyClient (experiences and their data, money, studio, safety, analytics,
 * Team Create, Http, reward pools, badges, the Toolbox asset store, experience keys, developer-app certification and
 * Creator Rewards), split out of create-client.ts at the 650-line cap. CrosslyClient extends CarnivalClient;
 * createClient spreads carnivalResources.
 */
import type { HttpClient } from './client.js';
import { ExperienceKeysResource, WorldsDataResource, WorldsMoneyResource, WorldsResource } from './resources.js';
import {
  type CreatorPlatformClientExtras,
  ToolboxResource,
  WorldsAdsResource,
  WorldsAnalyticsResource,
  WorldsAssetsResource,
  WorldsAssistantResource,
  WorldsBadgesResource,
  WorldsEngageResource,
  WorldsHttpResource,
  WorldsPackagesResource,
  WorldsRewardsResource,
  WorldsSafetyResource,
  WorldsStudioAgentResource,
  WorldsStudioResource,
  WorldsGamesResource,
  WorldsTeamResource,
} from './resources/creator-exports.js';
import { CreatorRewardsResource, DeveloperAppsResource } from './resources/open-platform.js';
import { WorldsGuardiansResource } from './resources/worlds-guardians.js';

export interface CarnivalClient extends CreatorPlatformClientExtras {
  /** Experience API keys for your back-ends and CI: list, issue (token once), rotate, revoke. */
  experienceKeys: ExperienceKeysResource;
  /** Crossly Carnival: experiences, places, version bundles, publishing, live servers, reserved servers, joining (worlds:play), and the Carnival Plaza launcher. */
  worlds: WorldsResource;
  /** Crossly Carnival data: DataStores (versioned, If-Match), OrderedStores, MemoryStores (queues, maps), Messaging, usage (worlds:data). */
  worldsData: WorldsDataResource;
  /** Crossly Carnival money: products, drop tables, receipts, revenue, earnings, payouts, the published formula; and a player's purchases and subscriptions. */
  worldsMoney: WorldsMoneyResource;
  /** Carnival Studio: drafts, publish checks, the seven-step publish (review + staged rollout), rollback, cloud playtest, sellable listings. */
  worldsStudio: WorldsStudioResource;
  /** Crossly Carnival safety: Policy, reports, bans (by sub), moderation status, appeals. */
  worldsSafety: WorldsSafetyResource;
  worldsGuardians: WorldsGuardiansResource; // + Mature (17+), parental controls, rating questionnaire, transparency
  /** Open platform: your apps' Crossly Carnival client certification + verification (apps:*), and Creator Rewards. */ developerApps: DeveloperAppsResource;
  creatorRewards: CreatorRewardsResource;
  /** Crossly Carnival analytics + live ops: reports, custom-event queries, remote config (pushed live), A/B experiments, live events, alerts, audit. */
  worldsAnalytics: WorldsAnalyticsResource;
  /** Crossly Carnival Team Create: collaborators and roles, invitations, activity + revert, revenue splits, live co-editing (session, ops, save) and per-person script drafts. */
  worldsTeam: WorldsTeamResource;
  /** Carnival Studio: every game you own or collaborate on (both engines), a game's summary, access, playtesters, chat settings, restore and delete. */
  worldsGames: WorldsGamesResource;
  /** Crossly Carnival Http: domains server scripts may call (reviewed before they work) and write-only secrets. */
  worldsHttp: WorldsHttpResource;
  /** Crossly Carnival funded reward pools: deposit earnings, define rewards, daily caps, grant log (Rewards.grant). */
  worldsRewards: WorldsRewardsResource;
  /** Crossly Carnival badges: define a game's badges (BadgeService.AwardBadge awards them), public + profile reads, your own. */
  worldsBadges: WorldsBadgesResource;
  /** Crossly Toolbox asset store: search, insert, buy (checkout link), refund, library; publish, version and retire your own assets; sales (80% of net). */
  toolbox: ToolboxResource;
}

export function carnivalResources(http: HttpClient): CarnivalClient {
  return {
    experienceKeys: new ExperienceKeysResource(http),
    worlds: new WorldsResource(http),
    worldsData: new WorldsDataResource(http),
    worldsMoney: new WorldsMoneyResource(http),
    worldsStudio: new WorldsStudioResource(http),
    worldsSafety: new WorldsSafetyResource(http),
    worldsGuardians: new WorldsGuardiansResource(http),
    developerApps: new DeveloperAppsResource(http),
    creatorRewards: new CreatorRewardsResource(http),
    worldsAnalytics: new WorldsAnalyticsResource(http),
    worldsTeam: new WorldsTeamResource(http),
    worldsGames: new WorldsGamesResource(http),
    worldsAssets: new WorldsAssetsResource(http),
    worldsAssistant: new WorldsAssistantResource(http),
    worldsStudioAgent: new WorldsStudioAgentResource(http),
    worldsEngage: new WorldsEngageResource(http),
    worldsAds: new WorldsAdsResource(http),
    worldsPackages: new WorldsPackagesResource(http),
    worldsHttp: new WorldsHttpResource(http),
    worldsRewards: new WorldsRewardsResource(http),
    worldsBadges: new WorldsBadgesResource(http),
    toolbox: new ToolboxResource(http),
  };
}
