/**
 * The SDK entry point's plain re-exports (errors, client config, webhook
 * verification, seller resource types), kept here so index.ts stays under the
 * 650-line file cap. Names are listed explicitly so nothing collides silently.
 */
export type { ClientConfig, QueryParams, RequestOptions } from './client.js';
export { defaultBaseUrlFor, SANDBOX_BASE_URL } from './client.js';
export type { CrosslyErrorPayload } from './errors.js';
export { CrosslyAPIError, CrosslyConfigError } from './errors.js';
export type {
  BrandDrop,
  BrandDropCreate,
  BrandDropListing,
  BrandDropPartner,
  BrandDropPartnerSummary,
  BrandDropStatus,
  BrandDropUpdate,
} from './resources/brand-drops.js';
export type {
  BrandingConfigProblem,
  BrandingDefaults,
  BrandingDrop,
  BrandingDropControl,
  BrandingDropInput,
  BrandingDropPhase,
  BrandingDropRelease,
  BusinessVerification,
} from './resources/branding.js';
export type {
  BuyerPrebook,
  BuyerTradeDrop,
  PrebookReservation,
  PrebookStatus,
  TradeDropAudience,
  TradeDropKind,
  TradeDropListing,
} from './resources/buyer/trade-drops.js';
export type {
  CanonicalCategory,
  CanonicalCategoryDetail,
  CategoryAspect,
  CategoryAspectList,
  CategoryBranch,
  CategorySearchResult,
  ChannelListingFields,
  EbayShippingDetails,
  MarketplaceCategory,
  PhotosOverride,
} from './resources/categories.js';
export { CategoriesResource } from './resources/categories.js';
export type {
  BuyerPanel,
  BuyerProfile,
  CustomerBestRating,
  CustomerDetail,
  CustomerFlags,
  CustomerListRow,
  CustomerProfileRefresh,
  CustomerStats,
  SendCouponParams,
  SendCouponResult,
} from './resources/customers-types.js';
export type {
  DetectedEventRecord,
  DetectedEventsOverview,
  DetectedEventStatus,
  DetectedEventStatusFilter,
  DetectionActionInput,
  DetectionChoiceCard,
  DetectionCondition,
  DetectionCopyRuleResult,
  DetectionExecutionMode,
  DetectionGuardNote,
  DetectionImpactReport,
  DetectionPlanStep,
  DetectionRule,
  DetectionRuleDetail,
  DetectionRuleInput,
  DetectionSimulation,
  DetectionSituation,
  DetectionStartingPoint,
  DetectionStartingPointPreview,
  DetectionTopic,
} from './resources/detected-events.js';
export type * from './resources/developer-app-health.js';
export type { EbayCharity } from './resources/discovery.js';
export type {
  EventPolicyAction,
  EventPolicyDecision,
  EventPolicyDecisionRecord,
  EventPolicyEvent,
  EventPolicyMatrix,
  EventPolicyOwnership,
  EventPolicyRule,
  EventPolicyRuleInput,
  EventPolicyScope,
} from './resources/event-policies.js';
export type {
  LocationCheckAddress,
  LocationCheckRequest,
  LocationCheckResult,
  LocationFacts,
  LocationNoShipReason,
  LocationRule,
  LocationRules,
  Metro,
  MetroList,
  MetroStatus,
  PolicyManagementAccount,
  PolicyManagementList,
  PostalLookup,
  UsGroup,
} from './resources/geo-types.js';
export {
  type ListingRowAge,
  LISTINGS_SORT_FIELDS,
  type ListingsListParams,
  type ListingsSortField,
} from './resources/listing-list.js';
export type { ListingRowPrice, ListingRowPricing } from './resources/listing-pricing.js';
export type {
  LookbookAudience,
  LookbookCampaignCreate,
  LookbookCreate,
  LookbookDesignDocument,
  LookbookTemplateId,
  PrintFormat,
  PrintJobDraft,
} from './resources/lookbooks.js';
export type { OrderChatMessage, OrderChatThread } from './resources/order-chat.js';
export { OrderChatResource } from './resources/order-chat.js';
export type { TrackingCorrection } from './resources/order-tracking.js';
export { OrderTrackingResource } from './resources/order-tracking.js';
export { PolicyManagementResource } from './resources/policy-presets.js';
export type {
  AdCampaignCreate,
  AdCampaignListingInput,
  AdCampaignReportRow,
  AdCampaignStatus,
  AdCampaignUpdate,
  AdCatalogReportRow,
  AdDevice,
  AdGoal,
  AdKeyword,
  AdKpis,
  AdPlacement,
  AdRange,
  AdsAutoTopUp,
  AdsHistoryKind,
  AdsReport,
  AdsSettingsUpdate,
} from './resources/sponsored-ads.js';
export type {
  StorefrontDesign,
  StorefrontDesignUpdate,
  StorefrontSection,
  StorefrontSectionCreate,
  StorefrontSectionKind,
  StorefrontSectionUpdate,
  StorefrontSocialLinks,
  StorefrontTheme,
} from './resources/storefront.js';
export type {
  ListingCustoms,
  ListingCustomsUpdate,
  ShipFromAddressInput,
  StorefrontShipping,
  StorefrontShippingPolicy,
  StorefrontShippingUpdate,
} from './resources/storefront-shipping.js';
export type {
  Storefront,
  StorefrontCreate,
  StorefrontNameSuggestion,
  StorefrontOnboarding,
  StorefrontOnboardingStep,
  StorefrontRequirement,
  StorefrontRequirements,
  StorefrontSettings,
  StorefrontSettingsUpdate,
  StorefrontSlugAvailability,
  StorefrontStatus,
  StorefrontTeamGrant,
  StorefrontTeamGrantInput,
  StorefrontTeamRevokeInput,
} from './resources/storefronts.js';
export type {
  TradeDrop,
  TradeDropCreate,
  TradeDropReservation,
  TradeDropReservationTotals,
  TradeDropUpdate,
  WholesaleReserve,
} from './resources/wholesale.js';
export type { JsonObject, Paginated, PaginationParams, Platform } from './types.js';
// Analytics + Books payload mirrors (docs/ANALYTICS-API.md).
export type {
  AnalyticsCompareResponse,
  AnalyticsInventoryResponse,
  AnalyticsItemResponse,
  AnalyticsMarketplaceResponse,
  AnalyticsMarketplacesResponse,
  AnalyticsOverviewResponse,
  AnalyticsPerformanceResponse,
  AnalyticsSegmentResponse,
  AnalyticsSegmentsResponse,
} from './resources/account.js';
export type {
  ExperimentDeclaration,
  ExperimentDeleted,
  ExperimentEnvelope,
  ExperimentList,
  ExperimentPatch,
  ExperimentsListParams,
} from './resources/analytics-experiments.js';
export type {
  CreateGoalBody,
  GoalDeleted,
  GoalEnvelope,
  GoalList,
  GoalMetric,
  GoalPatch,
  GoalPeriod,
  GoalProgress,
  GoalsProgress,
  GoalStatus,
  SellerGoal,
} from './resources/analytics-goals.js';
export type {
  Books1099kResponse,
  BooksDeletedResponse,
  BooksDirectChannel,
  BooksExpenseImportBody,
  BooksExpenseImportResponse,
  BooksExpenseImportResult,
  BooksExpenseImportRow,
  BooksExpensesParams,
  BooksNexusPayload,
  BooksNexusResponse,
  BooksNexusState,
  BooksNexusStatus,
  BooksNexusWindowTotals,
  BooksReceiptAcceptBody,
  BooksReceiptAcceptResponse,
  BooksReceiptInbox,
  BooksReceiptInboxResponse,
  BooksReceiptsParams,
  BooksReceiptsResponse,
  BooksResponse,
  BooksRowResponse,
  BooksRowsResponse,
  BooksTransactionsParams,
} from './resources/books.js';
export type {
  AnalyticsProgram,
  HubSetup,
  HubSetupResponse,
  HubSetupSection,
  HubSetupStep,
  ProgramAnalytics,
  ProgramAnalyticsParams,
  ProgramAnalyticsResponse,
  ProgramKpi,
  ProgramUnit,
} from './resources/hub-programs.js';
export type {
  CreatePlatformAdCampaign,
  PlatformAdOpResult,
  PlatformAdProgramKind,
  PlatformListingAdStatus,
  UpdatePlatformAdCampaign,
} from './resources/listing-ads.js';
export { ListingAdsResource } from './resources/listing-ads.js';
export {
  type ListingPublishReadiness,
  ListingReadinessResource,
  type PlatformPublishReadiness,
  type PublishReadinessGap,
} from './resources/listing-readiness.js';
export type {
  CreateMarketplaceAdRule,
  MarketplaceAdCampaignRow,
  MarketplaceAdPlatformRow,
  MarketplaceAdRule,
  MarketplaceAdRuleFilters,
  MarketplaceAdRuleRun,
  MarketplaceAdsListParams,
  MarketplaceAdsPlatformState,
  MarketplaceAdsRow,
  MarketplaceCampaignListing,
  MarketplaceCandidate,
  MarketplaceEnrolInput,
  MarketplaceEnrolPlanItem,
  MarketplaceEnrolResult,
  UpdateMarketplaceAdRule,
} from './resources/marketplace-ads.js';
export { MarketplaceAdsResource } from './resources/marketplace-ads.js';
export {
  type MarketplaceFit,
  type MarketplaceFitInput,
  MarketplaceFitResource,
  type MarketplaceFitRow,
} from './resources/marketplace-fit.js';
export type {
  MilestoneCelebrateInput,
  MilestoneCelebration,
  ProfileDocument,
  ProfileShareCard,
  ProfileShareCardInput,
  ProfileSourceOption,
  ProfileStatDisplay,
  ProfileStatKey,
  ProfileStatsQuery,
  ProfileStatValue,
  ProfileTimeframe,
  SellerProfileState,
} from './resources/seller-profile.js';
export { SellerProfileResource } from './resources/seller-profile.js';
export type {
  AnalyticsInsight,
  AnalyticsPage,
  AnalyticsPeriod,
  AnalyticsQueryParams,
  BooksLine,
  BooksPayload,
  BooksPeriod,
  BooksQueryParams,
  CompareColumn,
  CompareParams,
  ComparePayload,
  CreateExperimentInput,
  DataEnvelope,
  DataHealth,
  Delta,
  DeltaState,
  ExpenseInput,
  ExperimentArmResult,
  ExperimentDetail,
  ExperimentField,
  ExperimentKind,
  ExperimentListRow,
  ExperimentMetric,
  ExperimentSummary,
  Form1099kInput,
  InventoryAnalyticsParams,
  InventoryAnalyticsPayload,
  ItemAnalyticsPayload,
  MarketplaceDetailPayload,
  MarketplaceRow,
  MarketplacesParams,
  MarketplacesPayload,
  MetricValue,
  OffersParams,
  OffersPayload,
  OverviewPayload,
  PerformanceParams,
  PerformancePayload,
  SegmentDetailPayload,
  SegmentDim,
  SegmentsParams,
  SegmentsPayload,
  SellThroughCohort,
  StatResult,
  TaxProfileInput,
} from './types.js';
export type { VerifyOptions, WebhookEvent } from './webhooks.js';
export { verifyWebhook, WebhookVerificationError } from './webhooks.js';
// The Crossly Slack app (Settings › Integrations › Slack).
export type {
  PartnerConnectSession,
  PartnerConnectSessionStatus,
  PartnerSeller,
  PartnerSellerCreate,
  PartnerSellerDetail,
  PartnerSellerPage,
  PartnerSellerToken,
  PartnerUsage,
  PartnerWebhook,
} from './resources/partner.js';
export { PartnerResource } from './resources/partner.js';
export type {
  PriceCompare,
  PriceCompareProduct,
  PriceDealRow,
  PriceDealsList,
  PriceDealSort,
  PriceDealsParams,
  PriceDealWindow,
  PriceFinderSort,
  PriceProductsParams,
  PriceStoreCapabilities,
  PriceStoreFields,
  PriceStoreFieldsList,
} from './resources/price-deals.js';
export type {
  PriceDepth,
  PriceDepthDays,
  PriceDepthExport,
  PriceListingDraft,
  PriceListingLookup,
  PriceDepthMetricSeries,
  PriceDepthStats,
  PriceDepthTypedSeries,
  PriceFactField,
  PriceFacts,
  PriceOffer,
  PriceOffers,
  PriceSellerProducts,
  PriceSellerSummary,
} from './resources/price-depth.js';
export type {
  PriceAlertRule,
  PriceAlertRuleInput,
  PriceAlertRuleKind,
  PriceConditionClass,
  PriceDayBucket,
  PriceHistory,
  PriceHistoryDays,
  PriceHistoryInclude,
  PriceHistoryQuery,
  PriceKind,
  PriceMatchCandidate,
  PriceWatch,
  PriceWatchCreated,
  PriceWatchInput,
} from './resources/price-history.js';
export type {
  PriceImportInput,
  PriceImportLineResult,
  PriceImportReason,
  PriceImportResult,
  PriceImportStatus,
  PriceWatchExport,
  PriceWatchList,
} from './resources/price-lists.js';
export type {
  SentryAlertAction,
  SentryInstallation,
  SentryIssueLink,
  SentryLinksQuery,
  SentryRecordType,
  SentryStatus,
} from './resources/sentry.js';
export { SentryResource } from './resources/sentry.js';
export type {
  SlackChannel,
  SlackInstallation,
  SlackNotifyKey,
  SlackNotifySettings,
  SlackSettingsInput,
  SlackStatus,
} from './resources/slack-app.js';
export { SlackAppResource } from './resources/slack-app.js';
