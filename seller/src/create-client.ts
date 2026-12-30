/**
 * createClient / createCbxClient and the CrosslyClient shape (split out of index.ts, which re-exports them).
 */
import { type ClientConfig, HttpClient } from './client.js';
import { type CarnivalClient, carnivalResources } from './create-client-carnival.js';
import { type DataSyncClient, dataSyncResources } from './create-client-data-sync.js';
import { type StoreOpsClient, storeOpsResources } from './create-client-store-ops.js';
import {
  AccountResource,
  AccountsResource,
  ActionLogResource,
  AdsResource,
  AgentChangesResource,
  AIResource,
  AnalyticsResource,
  AppManagedResource,
  AppsResource,
  AutomaticDiscountsResource,
  AutomationResource,
  BooksResource,
  BrandDropsResource,
  BrandingResource,
  BreaksResource,
  BulkBatchesResource,
  BuyerResource,
  CatalogLookupResource,
  CatalogMatchesResource,
  CbxAdsResource,
  CbxCreditResource,
  CbxResource,
  CbxRewardsResource,
  CbxStakingResource,
  CbxWalletPaymentsResource,
  ChannelInventoryResource,
  CompWatchlistsResource,
  ConnectedAppsResource,
  ConnectionsResource,
  ConsignmentResource,
  CosmResource,
  CreatorCardsResource,
  CreatorEntitlementsResource,
  CreatorItemsResource,
  CrosslyWalletResource,
  CustomersResource,
  DaoResource,
  DetectedEventsResource,
  DevicesResource,
  DiscountCodesResource,
  DropsResource,
  EmailConnectionsResource,
  EmailEventsResource,
  EmbedsResource,
  EventPoliciesResource,
  EvidenceResource,
  FieldRulesResource,
  FundingControlsResource,
  FundingPayResource,
  FundingResource,
  GamesResource,
  GradingResource,
  GroupBuysResource,
  HomesResource,
  HotspotsResource,
  HouseGamesResource,
  HubProgramsResource,
  ImportsResource,
  InboxResource,
  InventoryHoldsResource,
  InventoryResource,
  ListingsResource,
  ListingTagsResource,
  LiveShowsResource,
  LiveStudioResource,
  LookbooksResource,
  LoyaltyAirdropsResource,
  LoyaltyProgramResource,
  LoyaltyResource,
  MagicResource,
  MarketingResource,
  MarketplaceCatalogResource,
  MarketResource,
  MembershipResource,
  MobileResource,
  NeighbourhoodsResource,
  NetworkResource,
  NftMarketResource,
  NotificationsResource,
  OffersResource,
  OrdersResource,
  PassportsResource,
  PatResource,
  PayoutResource,
  PoliciesResource,
  PolicyPresetsResource,
  PolicyReturnsResource,
  PriceHistoryResource,
  PriceRulesResource,
  PricingResource,
  ProductFeedsResource,
  ProductionResource,
  ProductSetsResource,
  ProfileResource,
  ProfileShareResource,
  PromoRulesResource,
  ReferenceResource,
  RentalsResource,
  ReputationResource,
  RestockPromptsResource,
  ReturnsResource,
  SalesResource,
  SandboxResource,
  SavedViewsResource,
  ScanResource,
  SellerEventsResource,
  ShowroomResource,
  ShowroomsResource,
  SkuPresetsResource,
  SourceSyncResource,
  SourcingResource,
  SpatialAuctionResource,
  SpatialEmotesResource,
  SpatialEmployeeResource,
  SpatialPartyResource,
  SpatialResource,
  SpatialRoomsResource,
  SponsoredAdsResource,
  StallsResource,
  StoreCampaignsResource,
  StoreCreditResource,
  StorefrontResource,
  StorefrontShippingResource,
  StorefrontSiteResource,
  StorefrontsResource,
  StoreGiftCardsResource,
  StoreReviewsResource,
  StoreSettingsCopyResource,
  StoriesResource,
  TaxonomyResource,
  TaxResource,
  TcgCompetitiveResource,
  TcgCreatorResource,
  TcgResource,
  TeamResource,
  TemplatesResource,
  TradeBlockResource,
  UnitsResource,
  VariationGroupsResource,
  VaultMarketsResource,
  VideoRequestsResource,
  VideoStudioResource,
  WalletContextsResource,
  Web3HubResource,
  Web3Resource,
  WebhooksResource,
  WholesaleResource,
  WorkflowsResource,
  WorldAccountResource,
  WorldArcadeResource,
  WorldAttendantResource,
  WorldAuroraResource,
  WorldBoothsResource,
  WorldCapabilitiesResource,
  WorldChestsResource,
  WorldContestsResource,
  WorldConventionsResource,
  WorldCreatorResource,
  WorldFirefliesResource,
  WorldGamesResource,
  WorldGrailsResource,
  WorldHallResource,
  WorldHomesResource,
  WorldHuntResource,
  WorldKitesResource,
  WorldLanternsResource,
  WorldLiveResource,
  WorldManageResource,
  WorldMarketResource,
  WorldPartiesResource,
  WorldPlacesResource,
  WorldProvenanceResource,
  WorldResource,
  WorldSpacesResource,
  WorldStaffResource,
  WorldStreetsResource,
  WorldTrialsResource,
  WorldWishesResource,
  WorldWorkResource,
} from './resources.js';
import { AiIntegrationsResource } from './resources/ai-integrations.js';
import { ConnectionHealthResource } from './resources/connection-health.js';
import { ConnectionPanelsResource } from './resources/connection-panels.js';
import { ConversationsResource } from './resources/conversations.js';
import { CreatorCreationsResource } from './resources/creator-creations.js';
import { CreatorStudioResource } from './resources/creator-exports.js';
import { CrmResource } from './resources/crm.js';
import { CustomChannelsResource, CustomFieldsResource } from './resources/custom-data.js';
import { DiscordResource } from './resources/discord.js';
import { GlanceResource } from './resources/glance.js';
import { AsanaResource } from './resources/asana.js';
import { LinearResource } from './resources/linear.js';
import { ListingAdsResource } from './resources/listing-ads.js';
import { ListingPhotosResource } from './resources/listing-photos.js';
import { ListingReadinessResource } from './resources/listing-readiness.js';
import { ListingsCsvResource } from './resources/listings-csv.js';
import { MarketplaceAdsResource } from './resources/marketplace-ads.js';
import { MarketplaceFitResource } from './resources/marketplace-fit.js';
import { PartnerResource } from './resources/partner.js';
import { PriceDealsResource } from './resources/price-deals.js';
import { PriceDepthResource } from './resources/price-depth.js';
import { PriceListingsResource } from './resources/price-listings.js';
import { PriceListsResource } from './resources/price-lists.js';
import { SearchResource } from './resources/search.js';
import { SellerProfileResource } from './resources/seller-profile.js';
import { SentryResource } from './resources/sentry.js';
import { SlackAppResource } from './resources/slack-app.js';
import { StoreSetupResource } from './resources/store-setup.js';
import { SupabaseResource } from './resources/supabase.js';
import { WorkAssignmentResource } from './resources/work-assignment.js';

export interface CrosslyClient extends CarnivalClient, StoreOpsClient, DataSyncClient {
  inventory: InventoryResource;
  listings: ListingsResource;
  orders: OrdersResource;
  sales: SalesResource;
  inbox: InboxResource;
  /** Buyer conversations by order/listing (channel apps). */ conversations: ConversationsResource;
  /** One query across the business: GET /v1/search. */ search: SearchResource;
  analytics: AnalyticsResource;
  /** Books & tax: P&L on Schedule C lines, transactions, expenses, 1099-K, tax profile. */
  books: BooksResource;
  /** Hub section setup checklists and Analytics → Programs reports. */
  hubPrograms: HubProgramsResource;
  /** The store readiness checklist (Settings home + Dashboard): status and dismiss. */
  storeSetup: StoreSetupResource;
  /** Settings › Integrations › Linear: connection, team picks, filed issues, create an issue from a record. */
  linear: LinearResource;
  /** Settings › Integrations › Asana: connection, destination picks, event toggles, opt-in switches, linked tasks. */
  asana: AsanaResource;
  accounts: AccountsResource;
  membership: MembershipResource;
  connectedApps: ConnectedAppsResource;
  /** Public developer-app directory (list/get) + your app's rev-share earnings (earnings, apps:read). READ only — create/edit/secret stays human-only in Settings → API & developers → OAuth apps. */ apps: AppsResource;
  automation: AutomationResource;
  workflows: WorkflowsResource;
  notifications: NotificationsResource;
  network: NetworkResource;
  /**
   * Live Crossly offers for a barcode / style code / LEGO set number.
   *
   * The same lookup the buyer-side Scout extension runs — see the resource's
   * docblock. Needs the `catalog:read` scope.
   */
  catalog: CatalogLookupResource;
  /** The Crossly Market order book — public, read-only. */
  market: MarketResource;
  /** Publishable keys for the embeddable storefront. */
  embeds: EmbedsResource;
  /** Listing-video upload by URL (presign + finalize), the path Video Studio saves through. */
  videoStudio: VideoStudioResource;
  /**
   * Catalogue, monitors and checkout.
   *
   * A DIFFERENT principal: these need a buyer token (`crossly_oat_…` scoped
   * `buyer:*`), not a seller PAT. One credential that could both run a shop
   * and spend money in one is not a credential anybody should have to hold.
   */
  buyer: BuyerResource;
  /** Camera scan → 3D. Any object, not a catalogue whitelist. */
  scan: ScanResource;
  taxonomy: TaxonomyResource;
  webhooks: WebhooksResource;
  templates: TemplatesResource;
  imports: ImportsResource;
  returns: ReturnsResource;
  customers: CustomersResource;
  reference: ReferenceResource;
  ai: AIResource;
  /** Settings › Integrations: AI keys with scopes + priority, AI routing, every connected integration. */
  aiIntegrations: AiIntegrationsResource;
  tax: TaxResource;
  profile: ProfileResource;
  /** The seller profile: crossly.net/seller/<handle>, its stats, milestones and share cards (profile:read/write). */
  sellerProfile: SellerProfileResource;
  /** Publish readiness: what each marketplace still needs from a listing before it can publish (listings:read). */
  listingReadiness: ListingReadinessResource;
  /** Marketplace fit: rank your marketplaces for an item from your own results (est. net, days to sell; listings:read). */
  marketplaceFit: MarketplaceFitResource;
  connections: ConnectionsResource;
  /** Marketplaces with their availability (connect / own_app / coming_soon), your own apps, the StockX catalog. */
  marketplaces: MarketplaceCatalogResource;
  pat: PatResource;
  magic: MagicResource;
  compWatchlists: CompWatchlistsResource;
  restockPrompts: RestockPromptsResource;
  savedViews: SavedViewsResource;
  mobile: MobileResource;
  team: TeamResource;
  /** Settings › Integrations › Slack: the Crossly Slack app's workspaces, channel and event toggles. */
  slackApp: SlackAppResource;
  /** Settings › Integrations › Sentry: status, linked Sentry issues, the Alert Action log, disconnect. */
  sentry: SentryResource;
  /** Account lifecycle (deletion + auth sessions). Distinct from `accounts` (platform connections). */
  account: AccountResource;
  sourcing: SourcingResource;
  /** Action log — "what happened / what was sent / what went wrong" across marketplaces. */
  actionLog: ActionLogResource;
  /** Email connections: mailboxes Crossly reads marketplace email from (per store). */ emailConnections: EmailConnectionsResource;
  /** Email events: the seller confirms or dismisses what an email detected but was not certain about. */ emailEvents: EmailEventsResource;
  /** Event policies: what Crossly does with each detected event, per item ownership. */ eventPolicies: EventPoliciesResource;
  /** Detected events: detection rules, the simulator, the events feed with confirm and undo. */ detectedEvents: DetectedEventsResource;
  /** Reusable return/shipping/payment policy presets. */
  offers: OffersResource;
  /** The Trade Block — peer-to-peer market swaps (post / offer / accept). */
  tradeBlock: TradeBlockResource;
  /** Card breaks on your listings. */
  breaks: BreaksResource;
  /** Group buys on your listings. */
  groupBuys: GroupBuysResource;
  /** Returns Crossly buyers open under your policy or try at home. */
  policyReturns: PolicyReturnsResource;
  production: ProductionResource;
  /** Crossly Grading: pooled Grading Runs, Direct submissions, cert lookups. */
  grading: GradingResource;
  /** Crossly World pop-up stalls: quote, book, dress and cancel; street stalls and events. */
  stalls: StallsResource;
  /** Crossly World neighbourhoods: the four streets by taste, open or opening soon. */
  neighbourhoods: NeighbourhoodsResource;
  /** Crossly World homes: yours, one by address, and the home of the week. */
  homes: HomesResource;
  /** Crossly World reputation levels (yours, anyone's public levels) and the Jobs board (open shifts, price checks). */
  reputation: ReputationResource;
  /** Crossly World pets (earned, never sold), the Main Stage and its programme, festivals. */ worldLive: WorldLiveResource;
  /** Crossly World public rooms by slug: offers, deals, drops, trades, collections, radar, trade tables. */ worldPlaces: WorldPlacesResource;
  /** Crossly World conventions: host, apply, invite, accept, leave; table fees recorded, never moved. */
  worldConventions: WorldConventionsResource;
  /** Crossly Worlds stall counters (any listing), venues and full conventions: tiers, sellers, booth fees, check-in, the hall. */
  worldBooths: WorldBoothsResource;
  /** Your Crossly World rooms: invites, grants, pins, warehouse racks, cosmetics, shop layout. */
  spatialRooms: SpatialRoomsResource;
  /** Your store's Crossly World showroom as one document: get, replace, apply ops (place, fill, sort, clear...), catalog. */ showroom: ShowroomResource;
  /** A store's showrooms, plural: list, create (free ones), get, replace, apply ops, archive, item search, billing, plot placement. */ showrooms: ShowroomsResource;
  /** The Crossly World creator API (world:create): interactive objects and decor designs, draft to review. */
  worldCreator: WorldCreatorResource;
  /** Creator Studio (creator:read): your creations, their reviews, and one earnings ledger across every rail with reconciliation. */
  creatorStudio: CreatorStudioResource;
  creatorCreations: CreatorCreationsResource;
  /** NFT capabilities in Crossly World: what your tokens unlock, and declaring what a collection's tokens can do. */
  worldCapabilities: WorldCapabilitiesResource;
  /** Skill contests on Crossly World games: list, standings, set one up, enter, settle a paid entry. */
  worldContests: WorldContestsResource;
  /** Crossly World game packages: the directory, submit a package, your packages, buy from a game store, your rewards. */
  worldGames: WorldGamesResource;
  /** Creator Studio: your plan, whether you can author, and every limit with used/remaining. */
  creatorEntitlements: CreatorEntitlementsResource;
  /** You in Crossly World: unblock, job shifts, price-check answers, place bans, identity, fit-value sharing. */
  worldAccount: WorldAccountResource;
  /** Crossly World streets, street and stall decor, leases, neighbourhoods, room attention, the room catalogue. */
  worldStreets: WorldStreetsResource;
  /** The Worlds Market (plots and streets for sale or rent) and your property: plots, showrooms, rentals, trespass, streets you own. */
  worldMarket: WorldMarketResource;
  /** Your Crossly World management reads: overview, shop visitors, the world money ledger, the lease board. */
  worldManage: WorldManageResource;
  /** Crossly World Spaces: the directory, joining, hosting, members and events. */
  worldSpaces: WorldSpacesResource;
  /** Crossly World party writes: start, invite, lead, wishlist, chat. */
  worldParties: WorldPartiesResource;
  /** Crossly World homes: your home settings and layout, co-building, guestbooks. */
  worldHomes: WorldHomesResource;
  /** Crossly's own trading card games (free): cards, collection, decks, practice vs the bot, 1v1, packs. */ tcg: TcgResource;
  /** Your Crossly wallet (self-custody Solana) and the TCG card NFTs in it. */ crosslyWallet: CrosslyWalletResource;
  /** Creator card games: browse, check, submit, starters, boosters (buy via cosm). */ tcgCreator: TcgCreatorResource;
  /** Creator Studio Items: wearables from templates, .glb models with budget reports (paid seller plans). */ creatorItems: CreatorItemsResource;
  /** Creator Studio card designer: COSM card sets, publish, COSM → NFT → print progress. */ creatorCards: CreatorCardsResource;
  /** The TCG ranked ladder + queue and Swiss tournaments (free; prizes are earned packs). */
  tcgCompetitive: TcgCompetitiveResource;
  /** House games that pay in market value (Pack Break, fee-back coupons) and the neighbourhood economy (plot claims, street funds). */
  houseGames: HouseGamesResource;
  /** The Great Hunt: your keys and riddles, the Scoreboard, and starting the hunt (keys are taken by walking to them in the world). */
  worldHunt: WorldHuntResource;
  /** The Wishing Fountain: everyone's wishes today and yours (a wish is made by tossing a coin in the world). */ worldWishes: WorldWishesResource;
  /** Staff and jobs you post in the world (postings, applicants, seats, employer reputation). */ worldStaff: WorldStaffResource;
  /** The worker side: the public Job Board, applying, your seats and earnings. */ worldWork: WorldWorkResource;
  /** Your AI attendant (BYOK: it answers with your own AI key) and its usage log. */ worldAttendant: WorldAttendantResource;
  /** Price history (retail, resale asking, resale sold; cents), your price watchlist, alert rules and "same item?" matches. */
  priceHistory: PriceHistoryResource;
  priceDeals: PriceDealsResource;
  /** Price depth: typed price series, metrics, offers, sellers and canonical product facts (cents). */
  priceDepth: PriceDepthResource;
  priceListings: PriceListingsResource;
  priceLists: PriceListsResource;
  /** Fireflies on the Commons lawn: everyone's catches today and yours (a firefly is caught by walking up to it in the world). */ worldFireflies: WorldFirefliesResource;
  /** Sky lanterns in the Commons: everyone's today and yours (a lantern is released at the stand in the world). */ worldLanterns: WorldLanternsResource;
  /** Kites on the Commons lawn: everyone's today and yours (a kite is flown on the lawn in the world). */ worldKites: WorldKitesResource;
  /** The Hall of Grails: this week's exhibition of real catalogue items and their live order book. */ worldHall: WorldHallResource;
  /** The Sales Aurora: the month's sales over the Commons, aggregate. */ worldAurora: WorldAuroraResource;
  /** Grail glints: which ids are things you want. */ worldGrails: WorldGrailsResource;
  /** Provenance trails: where your purchases were found. */ worldProvenance: WorldProvenanceResource;
  /** The Commons chest: this window's and whether you opened it (opened by walking up to it in the world). */ worldChests: WorldChestsResource;
  /** Hoverboard Time Trials: your bests and each course's weekly + all-time boards (laps are timed by riding in the world). */
  worldTrials: WorldTrialsResource;
  /** The Arcade: its cabinets (which game each hosts) and the High Score wall. Games are played in the world. */ worldArcade: WorldArcadeResource;
  /** Crossly World drops: a fair draw at the shop door -- set up, read, join the line. */
  drops: DropsResource;
  /** Crossly World emotes, read-only: unlocked packs, the wheel, earned moments. */
  spatialEmotes: SpatialEmotesResource;
  /** Crossly World parties, read-only: your party, invites to you, the shared wishlist and its thumbs. */
  spatialParty: SpatialPartyResource;
  /** Crossly World market games: your results, live hunts, staged pack breaks (read-only). */
  games: GamesResource;
  /** Crossly World: wallet, quests, crew, wardrobe, COSM reads, friends, fit value, boards -- and the no-money verbs (pin, crews, invite, equip). */
  world: WorldResource;
  nftMarket: NftMarketResource;
  web3: Web3Resource;
  /** The Hub's Web3 area: every CBX you have, staking, NFT auto-import + import picker, launch stats and draft edits. */
  web3Hub: Web3HubResource;
  /** Wallet contexts: default wallet per purpose, store wallet auto-import, collection perks, holder deals. */
  walletContexts: WalletContextsResource;
  /** App-managed listings: link live marketplace listings your app runs, report events, carry out commands (scope listings:manage, app token; fee only on Crossly Shop sales). */
  appManaged: AppManagedResource;
  policyPresets: PolicyPresetsResource;
  /** Seller policies beyond the presets: `general` = vacation (global or per account, scheduled, auto-actions). */
  policies: PoliciesResource;
  /** Continuous source-store sync + auto-export configuration. */ sourceSync: SourceSyncResource;
  /** Per-channel price rules: markup/markdown, rounding, floor/ceiling and automatic currency conversion; plus the per-channel price preview. */
  priceRules: PriceRulesResource;
  /** Copy settings (policies, shipping, listing defaults, product feeds…) from one of your stores to others, with a preview. */
  storeSettings: StoreSettingsCopyResource;
  /** SKU presets per store: named `{token}` templates, the default that auto-fills new listings, SKU generation. */
  skuPresets: SkuPresetsResource;
  /** Custom channels per store: marketplaces kept by hand, and a listing's listed / sold / ended status on each. */
  customChannels: CustomChannelsResource;
  /** Custom listing fields per store (text, number, select, date) and a listing's values. */
  customFields: CustomFieldsResource;
  /** Per-channel field rules: title/description/attribute transforms applied per platform at publish/update. */ fieldRules: FieldRulesResource;
  /** A marketplace account's settings panels: offer defaults, Smart Pricing, Best Offer + policy import, bump schedule. */ connectionPanels: ConnectionPanelsResource;
  /** Each marketplace account's expiry forecast and what depends on it (automations, detection rules, listings). */ connectionHealth: ConnectionHealthResource;
  /** The Crossly Discord app: your link, DM alert settings and store feeds in server channels. */ discord: DiscordResource;
  /** Per-channel inventory controls: quantity cap, buffer, sync on/off, out-of-stock action and exclusions. */ channelInventory: ChannelInventoryResource;
  /** The developer sandbox (sandbox credentials only): reset, simulated orders/cancels/refunds/stock, simulator log. */ sandbox: SandboxResource;
  /** Saved product sets: reusable groups of listings by filter or explicit pick, usable as a bulk-action target. */ productSets: ProductSetsResource;
  /** Listing tags: your vocabulary with counts, bulk add/remove, rename/merge, delete, suggestions (storefront rails select by tag). */ listingTags: ListingTagsResource;
  /** Batch photo cleanup: remove/white/colour background, auto-crop, square, shadow over listings or a bulk batch; progress; revert. */ listingPhotos: ListingPhotosResource;
  /** Listings CSV: export with your own columns (renamable, per-marketplace status/URL/price), import by Id, saved presets. */ listingsCsv: ListingsCsvResource;
  /** Work assignment: who on the team works a listing, draft, inventory item, order or return (one, bulk, round robin). */ workAssignment: WorkAssignmentResource;
  /** "Is this the same product?" suggestions linking inventory to the catalog; confirm binds market_sku_id. */ catalogMatches: CatalogMatchesResource;
  /** Ship-from, which countries you ship to, and per-listing customs (HS code, origin, don't-ship-to). */ storefrontShipping: StorefrontShippingResource;
  /** Your events (launches, sales, live shows, meetups…): create, publish, attendees, analytics. */ sellerEvents: SellerEventsResource;
  /** The storefront builder: design (theme, logo, SEO, social, publish) and ordered sections. */ storefront: StorefrontResource;
  /** Your store website (draft, publish, versions, on/off, starters, preview) and shop profile. */ storefrontSite: StorefrontSiteResource;
  /** Your stores (storefronts = profiles): list, create, rename, slug, status, default, publish, listing-gate requirements, per-store settings + sections, move listings, team access, optional onboarding. */ storefronts: StorefrontsResource;
  /** Lookbooks: design documents, share links, email campaigns to opted-in customers (BYOK providers), print-and-mail (beta). */ lookbooks: LookbooksResource;
  /** CRM connections: webhook / Mailchimp connect, sync settings (sources, opted-in only, field mapping), test, delivery log. */ crm: CrmResource;
  /** Sync Crossly to Supabase: connect URL, project pick, status (last sync, row counts), Sync now, disconnect. */ supabase: SupabaseResource;
  /** Product feeds: hosted Google / Meta / TikTok feed URLs for connected channels. */ productFeeds: ProductFeedsResource;
  /** Brand drops: an approved drop partner's promoted drop-day releases (create, schedule or submit for review, choose listings). */ brandDrops: BrandDropsResource;
  /** Branding: drops with full config (shop, World, live, featured), live controls, events (settings, check-in, messages) and the brand center. */ branding: BrandingResource;
  /** Bulk list batches: capture items (several photos each), identify via Crossly Market or Magic List, review, publish drafts or live (duplicate-aware). */ bulkBatches: BulkBatchesResource;
  devices: DevicesResource;
  /** The glance for watches and widgets: 30-day net sales, orders to ship, unread, a short to-ship list. */ glance: GlanceResource;
  /** Seller profile sharing: what a public profile shares (stats, milestones, card images) and your profile's views and link previews. */ profileShare: ProfileShareResource;
  /** Net payout per platform — fees + shipping, and the inverse for floors. */ payout: PayoutResource;
  /** Listings sold as one product with options. Members stay STANDALONE
   *  listings — they publish on their own where variations aren't supported,
   *  so don't treat membership as "not for sale by itself". */
  variationGroups: VariationGroupsResource;
  /** Product passports: NFC / QR tags on items that open their provenance. */
  passports: PassportsResource;
  /** Live shows: lineups, and one box per buyer per show. */ liveShows: LiveShowsResource;
  /** Stories: share slides with text, listing stickers, mentions, links and drawing. */
  stories: StoriesResource;
  /** Live studio: schedule a show, its video connection (RTMP/SRT/WHIP), start/end, recap. */
  liveStudio: LiveStudioResource;
  /** Your loyalty club: spend tiers with discounts. */
  loyalty: LoyaltyResource;
  /** Discount codes with every control: limits, regions, schedule, stacking, unique codes, redemptions. */
  discountCodes: DiscountCodesResource;
  /** The store's own gift cards: list with totals, issue, settings, void, resend. */
  storeGiftCards: StoreGiftCardsResource;
  /** The store's email list and segments (Hub → Marketing → Audiences). */
  marketing: MarketingResource;
  /** The store's email campaigns and flows (Hub → Marketing → Campaigns, Flows). */
  campaigns: StoreCampaignsResource;
  /** The store's reviews, Crossly and imported (Hub → Storefront → Reviews): reply, hide / feature, import, AI drafts. */
  storeReviews: StoreReviewsResource;
  /** Approval-gated agent writes (Hub › Agent changes): stage, list, apply once the seller approves, withdraw. */
  agentChanges: AgentChangesResource;
  /** Consign with me (Hub → Storefront → Consignment): consignors, agreements, intake queue, payouts, statements. */
  consignment: ConsignmentResource;
  /** Automatic discounts (buy more, save more) and their preview. */
  automaticDiscounts: AutomaticDiscountsResource;
  /** Store promo rules (tiered bundles, BOGO, free gifts, spend thresholds, free shipping over) and their preview. */
  promoRules: PromoRulesResource;
  /** Store credit: buyers' balances at your store, issue / adjust credit, entry history, the expiry + return-bonus policy. */
  storeCredit: StoreCreditResource;
  /** The typed loyalty program: qualification, tiers with typed perks, members and overrides. */
  loyaltyProgram: LoyaltyProgramResource;
  /** NFT airdrops your loyalty tiers earned members, sent from your own launch wallet. */
  loyaltyAirdrops: LoyaltyAirdropsResource;
  /** Shop-the-look tags on your story / lookbook photos. */
  hotspots: HotspotsResource;
  /** Own-price match setting. */
  pricing: PricingResource;
  /** Buyers asking for videos of your items. */
  videoRequests: VideoRequestsResource;
  /** Rent your listings out. */
  rentals: RentalsResource;
  /** Sponsored Listings (pay per click, paid in CBX) and Boost (pay on sale): campaigns, reports, billing. */
  sponsoredAds: SponsoredAdsResource;
  /** Marketplace ads: eBay Promoted Listings, Depop Boost, Poshmark Recurring Boost — campaigns, listings, rates, status. */
  listingAds: ListingAdsResource;
  /** Marketplace ads across every marketplace: one campaign list, reviewed bulk enrol with a margin guard, auto-enrol rules. */
  marketplaceAds: MarketplaceAdsResource;
  /** Crossly Funding: inventory financing — offer, apply, draw, repay, statements. */ funding: FundingResource;
  /** Crossly Funding spend controls, approvals, approved-use draws, the pool and pool staking. */
  fundingControls: FundingControlsResource;
  /** Pay Crossly with restricted funding CBX: shipping labels, Crossly plan invoices, Vault fees; and the receipts. */
  fundingPay: FundingPayResource;
  /** Per-unit identity — serials/IMEIs, and the return check they enable. */
  units: UnitsResource;
  /** Inventory holds: why units are reserved (a quote, a booking, a lineup…), until when; list and release. */
  inventoryHolds: InventoryHoldsResource;
  /** Packing video, seal comparison, arrival photos — the dispute bundle. */
  evidence: EvidenceResource;
  spatial: SpatialResource;
  /** The live auction house bound into a spatial room. DIGITAL GOODS ONLY —
   *  a physical lot is refused on every bid, not just at setup. */
  spatialAuction: SpatialAuctionResource;
  /** The per-room shop employee: its settings, and what it cost. There is no
   *  `engage` — an engagement opens a BILLABLE session and is emitted by the
   *  room, never by a program. */
  spatialEmployee: SpatialEmployeeResource;
  /** The wholesale store (catalogs, trade prices, tiers, buyers, groups, net terms, invoices) and volume + account pricing quotes. */
  wholesale: WholesaleResource;
  /** Vault Markets: invest, lend, short and lever on vault items; the CBX market staking pool. Money is cents. */
  vaultMarkets: VaultMarketsResource;
  /** Escape hatch for endpoints not yet wrapped — call the raw HTTP client. */
  raw: HttpClient;
}

export function createClient(config: ClientConfig): CrosslyClient {
  const http = new HttpClient(config);
  return {
    inventory: new InventoryResource(http),
    listings: new ListingsResource(http),
    orders: new OrdersResource(http),
    sales: new SalesResource(http),
    inbox: new InboxResource(http),
    conversations: new ConversationsResource(http),
    search: new SearchResource(http),
    analytics: new AnalyticsResource(http),
    books: new BooksResource(http),
    hubPrograms: new HubProgramsResource(http),
    storeSetup: new StoreSetupResource(http),
    linear: new LinearResource(http),
    asana: new AsanaResource(http),
    accounts: new AccountsResource(http),
    membership: new MembershipResource(http),
    connectedApps: new ConnectedAppsResource(http),
    apps: new AppsResource(http),
    automation: new AutomationResource(http),
    workflows: new WorkflowsResource(http),
    notifications: new NotificationsResource(http),
    network: new NetworkResource(http),
    catalog: new CatalogLookupResource(http),
    market: new MarketResource(http),
    embeds: new EmbedsResource(http),
    videoStudio: new VideoStudioResource(http),
    buyer: new BuyerResource(http),
    scan: new ScanResource(http),
    taxonomy: new TaxonomyResource(http),
    webhooks: new WebhooksResource(http),
    templates: new TemplatesResource(http),
    imports: new ImportsResource(http),
    returns: new ReturnsResource(http),
    customers: new CustomersResource(http),
    reference: new ReferenceResource(http),
    ai: new AIResource(http),
    aiIntegrations: new AiIntegrationsResource(http),
    tax: new TaxResource(http),
    profile: new ProfileResource(http),
    sellerProfile: new SellerProfileResource(http),
    listingReadiness: new ListingReadinessResource(http),
    marketplaceFit: new MarketplaceFitResource(http),
    connections: new ConnectionsResource(http),
    marketplaces: new MarketplaceCatalogResource(http),
    pat: new PatResource(http),
    magic: new MagicResource(http),
    compWatchlists: new CompWatchlistsResource(http),
    restockPrompts: new RestockPromptsResource(http),
    savedViews: new SavedViewsResource(http),
    mobile: new MobileResource(http),
    team: new TeamResource(http),
    slackApp: new SlackAppResource(http),
    sentry: new SentryResource(http),
    account: new AccountResource(http),
    sourcing: new SourcingResource(http),
    actionLog: new ActionLogResource(http),

    emailConnections: new EmailConnectionsResource(http),
    emailEvents: new EmailEventsResource(http),
    eventPolicies: new EventPoliciesResource(http),
    detectedEvents: new DetectedEventsResource(http),
    offers: new OffersResource(http),
    tradeBlock: new TradeBlockResource(http),
    breaks: new BreaksResource(http),
    groupBuys: new GroupBuysResource(http),
    policyReturns: new PolicyReturnsResource(http),
    production: new ProductionResource(http),
    grading: new GradingResource(http),
    stalls: new StallsResource(http),
    neighbourhoods: new NeighbourhoodsResource(http),
    homes: new HomesResource(http),
    reputation: new ReputationResource(http),
    worldLive: new WorldLiveResource(http),
    worldPlaces: new WorldPlacesResource(http),
    worldConventions: new WorldConventionsResource(http),
    worldBooths: new WorldBoothsResource(http),
    spatialRooms: new SpatialRoomsResource(http),
    showroom: new ShowroomResource(http),
    showrooms: new ShowroomsResource(http),
    worldCreator: new WorldCreatorResource(http),
    creatorStudio: new CreatorStudioResource(http),
    creatorCreations: new CreatorCreationsResource(http),
    worldCapabilities: new WorldCapabilitiesResource(http),
    worldContests: new WorldContestsResource(http),
    worldGames: new WorldGamesResource(http),
    creatorEntitlements: new CreatorEntitlementsResource(http),
    ...carnivalResources(http),
    worldAccount: new WorldAccountResource(http),
    worldStreets: new WorldStreetsResource(http),
    worldMarket: new WorldMarketResource(http),
    worldManage: new WorldManageResource(http),
    worldSpaces: new WorldSpacesResource(http),
    worldParties: new WorldPartiesResource(http),
    worldHomes: new WorldHomesResource(http),
    tcg: new TcgResource(http),
    crosslyWallet: new CrosslyWalletResource(http),
    tcgCreator: new TcgCreatorResource(http),
    creatorItems: new CreatorItemsResource(http),
    creatorCards: new CreatorCardsResource(http),
    tcgCompetitive: new TcgCompetitiveResource(http),
    houseGames: new HouseGamesResource(http),
    worldHunt: new WorldHuntResource(http),
    worldWishes: new WorldWishesResource(http),
    worldStaff: new WorldStaffResource(http),
    worldWork: new WorldWorkResource(http),
    worldAttendant: new WorldAttendantResource(http),
    priceHistory: new PriceHistoryResource(http),
    priceDeals: new PriceDealsResource(http),
    priceDepth: new PriceDepthResource(http),
    priceListings: new PriceListingsResource(http),
    priceLists: new PriceListsResource(http),
    worldFireflies: new WorldFirefliesResource(http),
    worldLanterns: new WorldLanternsResource(http),
    worldKites: new WorldKitesResource(http),
    worldHall: new WorldHallResource(http),
    worldAurora: new WorldAuroraResource(http),
    worldGrails: new WorldGrailsResource(http),
    worldProvenance: new WorldProvenanceResource(http),
    worldChests: new WorldChestsResource(http),
    worldTrials: new WorldTrialsResource(http),
    worldArcade: new WorldArcadeResource(http),
    drops: new DropsResource(http),
    spatialEmotes: new SpatialEmotesResource(http),
    spatialParty: new SpatialPartyResource(http),
    games: new GamesResource(http),
    world: new WorldResource(http),
    nftMarket: new NftMarketResource(http),
    web3: new Web3Resource(http),
    web3Hub: new Web3HubResource(http),
    walletContexts: new WalletContextsResource(http),
    appManaged: new AppManagedResource(http),
    policyPresets: new PolicyPresetsResource(http),
    policies: new PoliciesResource(http),
    sourceSync: new SourceSyncResource(http),
    priceRules: new PriceRulesResource(http),
    storeSettings: new StoreSettingsCopyResource(http),
    skuPresets: new SkuPresetsResource(http),
    customChannels: new CustomChannelsResource(http),
    customFields: new CustomFieldsResource(http),
    fieldRules: new FieldRulesResource(http),
    connectionPanels: new ConnectionPanelsResource(http),
    connectionHealth: new ConnectionHealthResource(http),
    discord: new DiscordResource(http),
    channelInventory: new ChannelInventoryResource(http),
    sandbox: new SandboxResource(http),
    productSets: new ProductSetsResource(http),
    listingTags: new ListingTagsResource(http),
    listingPhotos: new ListingPhotosResource(http),
    listingsCsv: new ListingsCsvResource(http),
    workAssignment: new WorkAssignmentResource(http),
    catalogMatches: new CatalogMatchesResource(http),
    storefrontShipping: new StorefrontShippingResource(http),
    sellerEvents: new SellerEventsResource(http),
    storefront: new StorefrontResource(http),
    storefrontSite: new StorefrontSiteResource(http),
    storefronts: new StorefrontsResource(http),
    lookbooks: new LookbooksResource(http),
    crm: new CrmResource(http),
    supabase: new SupabaseResource(http),
    productFeeds: new ProductFeedsResource(http),
    brandDrops: new BrandDropsResource(http),
    branding: new BrandingResource(http),
    bulkBatches: new BulkBatchesResource(http),
    devices: new DevicesResource(http),
    glance: new GlanceResource(http),
    profileShare: new ProfileShareResource(http),
    payout: new PayoutResource(http),
    variationGroups: new VariationGroupsResource(http),
    passports: new PassportsResource(http),
    liveShows: new LiveShowsResource(http),
    stories: new StoriesResource(http),
    liveStudio: new LiveStudioResource(http),
    loyalty: new LoyaltyResource(http),
    discountCodes: new DiscountCodesResource(http),
    storeGiftCards: new StoreGiftCardsResource(http),
    marketing: new MarketingResource(http),
    campaigns: new StoreCampaignsResource(http),
    storeReviews: new StoreReviewsResource(http),
    agentChanges: new AgentChangesResource(http),
    consignment: new ConsignmentResource(http),
    automaticDiscounts: new AutomaticDiscountsResource(http),
    promoRules: new PromoRulesResource(http),
    storeCredit: new StoreCreditResource(http),
    loyaltyProgram: new LoyaltyProgramResource(http),
    loyaltyAirdrops: new LoyaltyAirdropsResource(http),
    hotspots: new HotspotsResource(http),
    pricing: new PricingResource(http),
    videoRequests: new VideoRequestsResource(http),
    rentals: new RentalsResource(http),
    sponsoredAds: new SponsoredAdsResource(http),
    listingAds: new ListingAdsResource(http),
    marketplaceAds: new MarketplaceAdsResource(http),
    funding: new FundingResource(http),
    fundingControls: new FundingControlsResource(http),
    fundingPay: new FundingPayResource(http),
    units: new UnitsResource(http),
    inventoryHolds: new InventoryHoldsResource(http),
    ...storeOpsResources(http),
    ...dataSyncResources(http),
    evidence: new EvidenceResource(http),
    spatial: new SpatialResource(http),
    spatialAuction: new SpatialAuctionResource(http),
    spatialEmployee: new SpatialEmployeeResource(http),
    wholesale: new WholesaleResource(http),
    vaultMarkets: new VaultMarketsResource(http),
    raw: http,
  };
}

import type { CbxClient } from './cbx-client.js';

export function createCbxClient(config: ClientConfig): CbxClient {
  const http = new HttpClient(config);
  return {
    cbx: new CbxResource(http),
    ads: new AdsResource(http),
    cosm: new CosmResource(http),
    dao: new DaoResource(http),
    // These five were exported but absent from the client (only `raw` reached them) — v1-parity.test.ts guards it.
    adCredit: new CbxAdsResource(http),
    credit: new CbxCreditResource(http),
    rewards: new CbxRewardsResource(http),
    staking: new CbxStakingResource(http),
    walletPayments: new CbxWalletPaymentsResource(http),
    raw: http,
  };
}

/**
 * A white-label PARTNER client (`cpk_live_…` partner key, server-side only): `/v1/partner/*`, the partner's managed
 * sellers, connect sessions, seller tokens, webhook, AI key and usage. A partner is not a seller, so like
 * createCbxClient it exposes only what the key can reach; act for a seller with `createClient({ pat: sellerToken })`.
 */
export interface PartnerClient {
  partner: PartnerResource;
  raw: HttpClient;
}

export function createPartnerClient(config: ClientConfig): PartnerClient {
  const http = new HttpClient(config);
  return { partner: new PartnerResource(http), raw: http };
}
