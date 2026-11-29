/**
 * Creator-platform exports of the SDK entry point (Crossly Carnival, Carnival Studio, Team Create,
 * Toolbox, Creator Studio), kept here so index.ts stays under the file-size cap.
 * Names are listed explicitly (no export *) so nothing collides silently.
 */
export { isCreatorPlanRefusal } from './creator-platform.js';
export type {
  WorldsDataPage, WorldsDataEntry, WorldsDataWrite, WorldsDataKey, WorldsDataVersion, WorldsDataStoreSummary, WorldsOrderedEntry, WorldsMemoryItem,
  WorldsDataUsage, WorldsDataSetInput, QueueItem,
} from './worlds-data.js';
export type { WorldsProduct, WorldsProductInput, WorldsProductKind, WorldsDropTable, WorldsDropEntry, WorldsOdds, WorldsReceipt, WorldsEarnings, WorldsBalances, WorldsPurchase } from './worlds-money.js';
export type { WorldsExperience, WorldsPlace, WorldsVersion, WorldsServer, WorldsBundle, WorldsJoin, WorldsExperienceInput, WorldsPlaceInput, WorldsShutdownInput, WorldsShutdown, WorldsRegionProbe } from './worlds.js';
export type { CreatorEntitlements, CreatorLimitKey, CreatorLimitUsage, CreatorPlanRefusal, ExperienceKey, ExperienceKeyScope, IssueExperienceKeyInput, CursorPagination } from './creator-platform.js';
export { WorldsTeamResource, studioRealtimeUrl } from './worlds-team.js';
export { WorldsGamesResource } from './worlds-games.js';
export type { CarnivalGame, CarnivalGamesQuery, CarnivalGameSummary, CarnivalEngine, CarnivalGameStatus, CarnivalVisibility, Playtester, ChatSettings, GameDeleted, CarnivalGameAssetUsed, CarnivalGameAssetsUsed, CarnivalAccessLimits, CarnivalShowcaseListing, CarnivalMaturity, CarnivalLocaleEntry, CarnivalLocalization, CarnivalLocalizationImport } from './worlds-games.js';
export type { WorldsTeamRole, WorldsCollaboratorRole, WorldsTeamMember, WorldsTeam, WorldsPersonRef, WorldsCollaboration, WorldsActivity, WorldsActivityPage, WorldsRevert, WorldsSplitVersion, WorldsSplits, WorldsCollabNode, WorldsCollabOp, WorldsCollabDoc, WorldsCollabSession, WorldsOpsFrame, WorldsOpsSince, WorldsOpsAck, WorldsCollabSaved, WorldsScriptDraft, WorldsScriptCommit } from './worlds-team.js';
export { WorldsEngageResource } from './worlds-engage.js';
export type { WorldsNotifyTemplate, WorldsNotifyTemplateStatus, WorldsNotifySend, WorldsNotifySendResult, WorldsNotifyReport, WorldsExperienceEvent, WorldsExperienceEventInput, WorldsNotifyOptIn, WorldsMyNotifyOptIn } from './worlds-engage.js';
export { WorldsAdsResource } from './worlds-ads.js';
export type { WorldsAdSlot, WorldsExperienceAds, WorldsAdSettings, WorldsAdReport, WorldsAdReportDay } from './worlds-ads.js';
export { WorldsAssistantResource } from './worlds-assistant.js';
export type { WorldsAssistantMode, WorldsAssistantPathOp, WorldsAssistantChange, WorldsAssistantAllowance, WorldsAssistantStatus, WorldsAssistantAsk, WorldsAssistantProposal, WorldsAssistantApplyResult } from './worlds-assistant.js';
export { WorldsStudioAgentResource } from './worlds-studio-agent.js';
export type { StudioEdit, StudioNodeJson, StudioTreeNode, StudioTree, StudioInstance, StudioClassProp, StudioLint, StudioEditResult, StudioScript, StudioSnapshot, StudioOutputLine, StudioProblems, StudioPublishInput, StudioFound, StudioDraftSaved, StudioPlaytest, StudioPublishPrepared } from './worlds-studio-agent.js';
export { WorldsPackagesResource } from './worlds-packages.js';
export type { WorldsPackageNode, WorldsPackage, WorldsPackageVersion, WorldsPackageSource, WorldsPackageCreateInput, WorldsPackagePublishInput, WorldsPackagePropagation, WorldsPackagePublish, WorldsPackageCopy, WorldsPackageUpdate } from './worlds-packages.js';
export { ToolboxResource } from './toolbox.js';
export type { ToolboxKind, ToolboxPersonRef, ToolboxAssetCard, ToolboxCredit, ToolboxAssetDetail, ToolboxPlaceNode, ToolboxUse, ToolboxPurchase, ToolboxLibraryEntry, ToolboxAuthorAsset, ToolboxSale, ToolboxAssetPage, ToolboxSalesPage, ToolboxPublishInput, ToolboxSearch, ToolboxRating, ToolboxRatings } from './toolbox.js';
export { WorldsStudioResource } from './worlds-studio.js';
export { WorldsAssetsResource } from './worlds-assets.js';
export type { WorldsCollisionFidelity, WorldsMeshBudgetLine, WorldsMeshReport, WorldsMeshCheck, WorldsMeshAsset, WorldsPlaceNodeJson, WorldsMeshImport, WorldsMeshImportInput, WorldsGalleryItem, WorldsGallery, WorldsGalleryAddInput } from './worlds-assets.js';
export type { WorldsStudioProject, WorldsDraft, WorldsProblem, WorldsChecks, WorldsPublish, WorldsPublishState, WorldsPublishDetails, WorldsPublishPatch, WorldsRatingAnswers, WorldsAccess, WorldsShopListing, WorldsCloudTest, WorldsRollback } from './worlds-studio.js';
export { CreatorStudioResource } from './creator-studio.js';
export type { CreatorEarningRow, CreatorEarningsFilter, CreatorRailTotal, CreatorSourceTotal, CreatorRail, CreatorEarningSource, CreatorItemKind, CreatorItemStatus, CreatorReviewKind } from './creator-studio.js';
export type { DiscoveryTile, DiscoveryRow, DiscoveryRowsView, ChartView, ChartViewEntry, SearchView, SearchViewEntry, WorldsSearchParams, DiscoveryMine, VoteEligibility, PlazaView, PlazaBoard, WorldLink, WorldShopLink, WorldsChartId, WorldsGenre, WorldsDevice } from './worlds-discovery.js';
export { WorldsAnalyticsResource } from './worlds-analytics.js';
export type { WorldsReportName, WorldsReportQuery, WorldsConfig, WorldsConfigValue, WorldsConfigRule, WorldsConfigVersion, WorldsTargeting, WorldsVariant, WorldsExperiment, WorldsExperimentInput, WorldsExperimentResults, WorldsLiveEvent, WorldsLiveEventInput, WorldsAlert, WorldsAlertKind, WorldsAlertRule, WorldsAlertSettings, WorldsAuditEntry, WorldsCustomQuery, WorldsCustomQueryResult } from './worlds-analytics.js';
export { WorldsSafetyResource, type WorldsPolicy, type WorldsReport, type WorldsReportInput, type WorldsReportTarget, type WorldsReportReason, type WorldsReportChatLine, type WorldsBan, type WorldsBanInput, type WorldsAppeal, type WorldsAppealKind, type WorldsAppealTarget, type WorldsGameAppeals, type WorldsGameAppealInput, type WorldsModeration, type WorldsEnforcementAction, type WorldsCursorPage } from './worlds-safety.js';
export {
  WorldsGuardiansResource, type WorldsContentRating, type WorldsMatureStep, type WorldsMatureStatus, type WorldsMatureVerification, type WorldsParentalControls,
  type WorldsChildLink, type WorldsParentalInvite, type WorldsPlaytimeRow, type WorldsParentalChild, type WorldsRatingAnswersV2, type WorldsRatingQuestionnaire,
  type WorldsRatingResult, type WorldsTransparencyLine, type WorldsTransparencyReport, type WorldsTransparencySummary,
} from './worlds-guardians.js';

import type { WorldsAssetsResource as Assets } from './worlds-assets.js';
import type { WorldsAssistantResource as Assistant } from './worlds-assistant.js';
import type { WorldsEngageResource as Engage } from './worlds-engage.js';
import type { WorldsAdsResource as Ads } from './worlds-ads.js';
import type { WorldsPackagesResource as Packages } from './worlds-packages.js';
import type { WorldsStudioAgentResource as StudioAgent } from './worlds-studio-agent.js';
/** Studio (wsStudioPlus) resources on the client; CrosslyClient extends this so index.ts stays under the file-size cap. */
export interface CreatorPlatformClientExtras {
  /** Imported meshes: check a .glb, import it as a MeshPart (our CDN, phone LOD, convex-hull collision), list an experience's assets. */
  worldsAssets: Assets;
  /** Studio Assistant: ask (explain / edit / build) → a reviewed change set → apply through Team Create; your plan allowance. */
  worldsAssistant: Assistant;
  /** Notification templates + sends (opt-in, rate-limited, filtered), Experience Events + RSVP, player opt-ins. */
  worldsEngage: Engage;
  /** In-game ads: the ads for a game's ad surfaces, the creator's opt-in and report. */
  worldsAds: Ads;
  /** Packages: versioned reusable models/modules shared across your places, auto-updating copies, `package:` imports. */
  worldsPackages: Packages;
  /** Studio for agents (04 §11): the live place by path — tree, batch edits, script drafts + merged commits, problems, cloud tests + Output, publish prep. */
  worldsStudioAgent: StudioAgent;
}
export { WorldsHttpResource, WorldsRewardsResource } from './worlds-services.js';
export { WorldsBadgesResource } from './worlds-badges.js';
export type { WorldsBadge, WorldsBadgeIconState, WorldsBadgeLimits, WorldsBadgeList, WorldsBadgeInput, WorldsPublicBadge, WorldsGameBadges, WorldsHeldBadge } from './worlds-badges.js';
export type { WorldsHttpDomain, WorldsHttpSecret, WorldsHttpSettings, WorldsRewardKind, WorldsRewardPool, WorldsRewardDefinition, WorldsRewardDefinitionInput, WorldsRewardsOverview, WorldsRewardGrant, WorldsRewardPoolEntry, WorldsServicesPage, WorldsRewardTopup, WorldsRewardTopupDetail } from './worlds-services.js';
