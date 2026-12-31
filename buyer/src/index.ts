/**
 * @crossly/buyer-sdk — the Crossly Buyer API, in TypeScript.
 *
 * ── THIS IS NOT THE SELLER SDK WITH FEWER METHODS ────────────────────
 * Crossly exposes two APIs over one hostname. `@crossly/sdk` manages a
 * seller's store: listings, crossposting, orders to fulfil, analytics. This
 * one acts on a person's own shopping: what they bought, what is in their
 * cart, what they are watching.
 *
 * They authenticate DIFFERENT PRINCIPALS. A seller Personal Access Token does
 * not work here and a buyer OAuth token does not work there, even for the same
 * human with one Crossly account. That is the design — a token minted from an
 * emailed shopping link can authorise an app to read its own orders and can
 * never authorise one to touch a store.
 *
 * If you are building a store integration, you want `@crossly/sdk`.
 *
 *   import { createBuyerClient } from '@crossly/buyer-sdk';
 *
 *   const crossly = createBuyerClient({ token: process.env.CROSSLY_BUYER_TOKEN! });
 *
 *   const cart = await crossly.cart.get();
 *   const quote = await crossly.cart.quote();
 *   await crossly.offers.make({ listingSlug: 'vintage-levis-501', amountCents: 4500 });
 */
import { BuyerHttpClient, type BuyerClientConfig } from './client.js';
import {
  ActivityResource,
  AgentResource,
  CartResource,
  CashbackResource,
  OffersResource,
  OrdersResource,
  PassportsResource,
  PaymentMethodsResource,
  ProfileResource,
  WishlistsResource,
} from './resources.js';
import { VaultMarketsResource } from './vault-markets.js';
import { HomeResource } from './home.js';
import { PhoneWidgetResource } from './phone-widget.js';
import { GlanceResource } from './glance.js';
import { WholesaleResource } from './wholesale.js';
import { WalletsResource } from './wallets.js';
import { LoyaltyResource } from './loyalty.js';
import { StoresResource } from './stores.js';
import { GroupBuysResource } from './group-buys.js';
import { CompaniesResource } from './companies.js';
import { CatalogResource } from './resources/catalog.js';
import { MonitorsResource } from './resources/monitors.js';
import { LiveShopResource } from './resources/scan.js';
import { BuyerAuctionsResource } from './resources/commerce.js';
import { BuyerCasesResource, BuyerFeedbackResource } from './resources/after-purchase.js';
import { BuyerAccountResource, BuyerBrowseResource } from './resources/discover.js';
import { BuyerSavedForLaterResource, BuyerTotalRequestsResource, BuyerHistoryResource, BuyerFollowingResource } from './resources/lists.js';
import { BuyerGiftCardsResource } from './resources/gift-cards.js';
import { BuyerStoreCreditResource } from './resources/store-credit.js';
import { BuyerGiftFinderResource, BuyerListingInsightsResource, BuyerReturnsResource, BuyerBuybacksResource, BuyerTogetherResource } from './resources/xmarket.js';
import { BuyerRoomResource, BuyerFitResource, BuyerBreaksResource, BuyerDiscoverMoreResource } from './resources/xmarket-fit-breaks-room.js';
import { BuyerCartOptimizerResource, BuyerInstantOffersResource, BuyerCollectionSetsResource } from './resources/basket-sell.js';
import { BuyerTradeDropsResource } from './resources/trade-drops.js';
import { BuyerAudioSummariesResource } from './resources/audio-summaries.js';
import { BuyerProtectionPlansResource, BuyerUsdcResource } from './resources/protection-plans.js';
import { BuyerTryOnResource } from './resources/try-on.js';
import { BuyerLiveShowsResource } from './resources/live-shows.js';
import { BuyerFriendsResource, BuyerBoardsResource, BuyerLooksResource, BuyerClubsResource } from './resources/friends-boards-clubs.js';
import { BuyerPricingResource, BuyerVideoRequestsResource, BuyerRegistriesResource } from './resources/wave3.js';
import { BuyerEventsResource } from './resources/events.js';
import { BuyerSizeMemoryResource } from './resources/size-memory.js';
import { BuyerDeliveryResource } from './resources/delivery.js';
import { BuyerDropsResource } from './resources/drops.js';

export { CrosslyBuyerAPIError, CrosslyBuyerConfigError } from './errors.js';
export type { CrosslyErrorPayload } from './errors.js';
export { BUYER_TOKEN_PREFIX, looksLikeAccessTokenJwt } from './client.js';
export type { BuyerClientConfig, RequestOptions } from './client.js';
export { BUYER_SCOPES, SCOPE_BY_METHOD } from './scopes.js';
export type { BuyerScope } from './scopes.js';
export type {
  ActivityNamespace,
  BuyerCartLine,
  BuyerCartQuote,
  BuyerProfile,
  BuyerWishlist,
  CashbackFilters,
  JsonObject,
  ListEnvelope,
  PaginationParams,
} from './types.js';
export type { IdempotencyOpts } from './resources.js';
export { PassportsResource } from './resources.js';
export { VaultMarketsResource } from './vault-markets.js';
export { HomeResource } from './home.js';
export type { HomePet, HomePrivacy, HomeSettingsPatch, HomeTheme, PetKind } from './home.js';
export { PhoneWidgetResource } from './phone-widget.js';
export { GlanceResource } from './glance.js';
export type { BuyerGlance, GlanceHeadline, GlanceOffer, GlanceOrder, GlanceOrderStage, GlanceParams, GlancePriceDrop } from './glance.js';
export type {
  PhoneWidgetSummary,
  WidgetDeal,
  WidgetDrop,
  WidgetOrder,
  WidgetOrderStage,
  WidgetPriceDrop,
} from './phone-widget.js';
export { WholesaleResource } from './wholesale.js';
export { WalletsResource } from './wallets.js';
export type { WalletPerk } from './wallets.js';
export { LoyaltyResource } from './loyalty.js';
export { StoresResource } from './stores.js';
export { GroupBuysResource } from './group-buys.js';
export type { GroupBuyShareLink } from './group-buys.js';
export type { StoreListingsQuery } from './stores.js';
export { CompaniesResource } from './companies.js';
export type { CompanyAddressInput, CompanyRole } from './companies.js';
// The buyer surface that lived on the seller SDK's `client.buyer` (deprecated there), with its types.
export * from './resources/after-purchase.js';
export * from './resources/audio-summaries.js';
export * from './resources/basket-sell.js';
export * from './resources/catalog.js';
export * from './resources/commerce.js';
export * from './resources/delivery.js';
export * from './resources/description.js';
export * from './resources/discover.js';
export * from './resources/drops.js';
export * from './resources/events.js';
export * from './resources/friends-boards-clubs.js';
export * from './resources/gift-cards.js';
export * from './resources/store-credit.js';
export * from './resources/lists.js';
export * from './resources/live-shop.js';
export * from './resources/live-shows.js';
export * from './resources/monitors.js';
export * from './resources/protection-plans.js';
export * from './resources/scan.js';
export * from './resources/size-memory.js';
export * from './resources/trade-drops.js';
export * from './resources/try-on.js';
export * from './resources/types.js';
export * from './resources/wave3.js';
export * from './resources/xmarket.js';
export * from './resources/xmarket-fit-breaks-room.js';
export type { OrderSheetLine, QuoteRequestItem } from './wholesale.js';
export type {
  VaultExitQuote,
  VaultExitQuoteList,
  VaultHistory,
  VaultHistoryPoint,
  VaultHolding,
  VaultHoldingExitQuote,
  VaultHoldingsList,
  BuyerOptionChain,
  BuyerOptionImpliedVol,
  BuyerOptionLeg,
  BuyerOptionPositions,
  BuyerOptionSeries,
  BuyerOptionStrategyKind,
  BuyerOptionAnalytics,
  BuyerOptionRisk,
  BuyerOptionStrategyOrder,
  BuyerOptionNotice,
  VaultIndexDetail,
  VaultIndexKind,
  VaultIndexList,
  VaultIndexSummary,
  VaultMarkQuality,
  VaultMarkSplit,
  VaultSellNowEstimate,
  VaultTodayChange,
  VaultUnitExitQuote,
  VaultWatchList,
  VaultWatchRow,
  VaultWorth,
  VaultShareSeries,
  VaultShareSeriesDetail,
  VaultShareSeriesList,
  VaultShareSeriesStatus,
  VaultSharesMine,
  PredictionBoard,
  PredictionMarket,
  PredictionMarketDetail,
  PredictionMarketList,
  PredictionPosition,
  PredictionPositionList,
  PredictionHistory,
  PredictionEvent,
  PredictionLeaderboard,
  PredictionComment,
  PredictionCommentList,
} from './vault-markets.js';

/** A configured Buyer API client. */
export interface CrosslyBuyerClient {
  /** Name, email, saved address, Bucks balance. */
  profile: ProfileResource;
  /** What this person has bought. */
  orders: OrdersResource;
  /** The shopping basket — fill it, price it. Never charges. */
  cart: CartResource;
  /** Saved lists. */
  wishlists: WishlistsResource;
  /** Propose a price. Spends nothing. */
  offers: OffersResource;
  /** Scout cashback. */
  cashback: CashbackResource;
  /** Your saved cards: list them, pick the default. Never adds a card, never charges. */
  paymentMethods: PaymentMethodsResource;
  /** Comparison signal in, derived shopping profile out. Consent-gated. */
  activity: ActivityResource;
  /** Your shopping agent: describe it, critique the options, it searches again. Never charges. */
  agent: AgentResource;
  /** Vault Markets, read only: what your vault is worth, holdings at the marks, watchlist, Instant Exit quotes, indexes. */
  vaultMarkets: VaultMarketsResource;
  /** Your home in Crossly World: privacy, look, layout, co-builders, guestbook. Spends nothing. */
  home: HomeResource;
  /** The glance the phone widgets show: orders on their way, watched items that got cheaper, deals, the next drop. Read only. */
  phoneWidget: PhoneWidgetResource;
  /** What a watch shows: orders on the way, offers waiting on you, price drops, unread messages, one headline. Read only. */
  glance: GlanceResource;
  /** Wholesale buying: quotes (RFQ), order sheets, reorder, CSV/PO validation, the trade cart, suppliers, statement. Never charges. */
  wholesale: WholesaleResource;
  /** Product passports: verify an item by its tag's code, claim it as its new owner. */
  passports: PassportsResource;
  /** Your wallets: the perks (holder discounts) the NFTs in them unlock. Read only. */
  wallets: WalletsResource;
  /** Loyalty clubs: your tiers, progress, typed perks and history; join or leave a seller's club. Never charges. */
  loyalty: LoyaltyResource;
  /** A store's live listings, filtered by tag / category / text and program chips (group buys, rentals…). Read only. */
  stores: StoresResource;
  /** Group buys: the tier share link (your refer-a-friend code, the words, the share card). Never charges. */
  groupBuys: GroupBuysResource;
  /** W7 buyer company accounts: teammates, roles, approval limits, spend approvals, shared addresses. Never charges. */
  companies: CompaniesResource;
  // ── Moved from the seller SDK's `client.buyer` (deprecated there for one release). What spends money
  // (buy, checkout controls, bids, tips, packs, layaways, rentals, subscriptions, splits, hunts, group-buy
  // joins, vault withdrawals, market bids) did not move: this SDK never spends.
  /** Search the catalogue by cursor, one listing, availability, shipping, landed cost, facets, FX, seller trust. */
  catalog: CatalogResource;
  /** Watch a search instead of polling: new listings, price drops, back in stock. */
  monitors: MonitorsResource;
  /** Live Shop: identify a held item, scan sessions, lock-on, cheapest anywhere. */
  liveShop: LiveShopResource;
  /** Auctions you are in and their bids. Read only: bidding spends money and stays in the seller SDK. */
  auctions: BuyerAuctionsResource;
  /** The resolution center: your cases, respond, counter, message, escalate, withdraw. */
  cases: BuyerCasesResource;
  /** Feedback owed and left, and reviews of creations you bought. */
  feedback: BuyerFeedbackResource;
  /** Account badge counts. */
  account: BuyerAccountResource;
  /** Browse with the shop's filters, seller search, sold history. */
  browse: BuyerBrowseResource;
  /** Saved for later: park a cart line, move it back at today's price. */
  savedForLater: BuyerSavedForLaterResource;
  /** Ask a seller for one combined shipping total. Spends nothing. */
  totalRequests: BuyerTotalRequestsResource;
  /** Recently viewed. */
  history: BuyerHistoryResource;
  /** Sellers you follow. */
  following: BuyerFollowingResource;
  /** Gift cards you bought, your credit, redeem one. Buying one stays in the seller SDK. */
  giftCards: BuyerGiftCardsResource;
  /** Your store credit at each store, spent by itself on that store's items at checkout. */
  storeCredit: BuyerStoreCreditResource;
  /** Gift finder: recipient, interest, budget to live listings. */
  giftFinder: BuyerGiftFinderResource;
  /** Fit, resale value, impact, bought-together, reviews, quick questions, breaks, group buy, cert for one listing. */
  listingInsights: BuyerListingInsightsResource;
  /** Returns under the seller's policy, and try at home. */
  returns: BuyerReturnsResource;
  /** Buyback guarantees. */
  buybacks: BuyerBuybacksResource;
  /** Shop-together rooms: list, create, add a listing. */
  together: BuyerTogetherResource;
  /** One shop-together room: board, votes, chat. */
  room: BuyerRoomResource;
  /** The cheapest delivered basket for a shopping list. Adds nothing to the cart. */
  cartOptimizer: BuyerCartOptimizerResource;
  /** Sell from your collection: the top bid and Crossly's store-credit offer. */
  instantOffers: BuyerInstantOffersResource;
  /** Set completion from your collection, and set leaderboards. */
  collectionSets: BuyerCollectionSetsResource;
  /** Trade drops and pre-books open to you. */
  tradeDrops: BuyerTradeDropsResource;
  /** Spoken listing summaries (accessibility). */
  audioSummaries: BuyerAudioSummariesResource;
  /** Extended warranties bought at checkout: list, cancel for the insurer's refund. */
  protectionPlans: BuyerProtectionPlansResource;
  /** Whether Crossly takes USDC, the networks and the per-order limit. Read only. */
  usdc: BuyerUsdcResource;
  /** AI try-on of a wearable on the buyer's own photo. */
  tryOn: BuyerTryOnResource;
  /** Live shows: lineups, "sold here" replay moments, one box per show, gifts sent. */
  liveShows: BuyerLiveShowsResource;
  /** Friends in your chats and shared wishlists. */
  friends: BuyerFriendsResource;
  /** Outfit boards: collages of listings, shareable. */
  boards: BuyerBoardsResource;
  /** Shop the look: listings tagged on story and lookbook photos. */
  looks: BuyerLooksResource;
  /** Sellers' loyalty clubs: tiers, your standing, join and leave. */
  clubs: BuyerClubsResource;
  /** Own-price match and price protection. */
  pricing: BuyerPricingResource;
  /** Ask sellers for videos of an item. */
  videos: BuyerVideoRequestsResource;
  /** Gift registries. */
  registries: BuyerRegistriesResource;
  /** Sellers' events: find, read, RSVP. */
  events: BuyerEventsResource;
  /** Size memory: your size, learned from what you kept. */
  sizeMemory: BuyerSizeMemoryResource;
  /** Saved reference garments for fit comparison. */
  fit: BuyerFitResource;
  /** Card breaks you are in; hold a pick-your-spot spot (buy it through checkout). */
  breaks: BuyerBreaksResource;
  /** Parties, the price guide, creator storefronts, a stream's auction. */
  discoverMore: BuyerDiscoverMoreResource;
  /** Pickup points, where a purchase is going, ship-together consolidations. */
  delivery: BuyerDeliveryResource;
  /** Drops in Crossly World: join or leave a line, your entry. */
  drops: BuyerDropsResource;
  /** Escape hatch for endpoints this version does not wrap yet. */
  http: BuyerHttpClient;
}

/**
 * Create a Buyer API client.
 *
 * Throws `CrosslyBuyerConfigError` immediately — before any request — if the
 * token is missing or is a seller PAT. Failing at construction rather than on
 * the first call means the mistake is reported where it was made.
 */
export function createBuyerClient(config: BuyerClientConfig): CrosslyBuyerClient {
  const http = new BuyerHttpClient(config);
  return {
    profile: new ProfileResource(http),
    orders: new OrdersResource(http),
    cart: new CartResource(http),
    wishlists: new WishlistsResource(http),
    offers: new OffersResource(http),
    cashback: new CashbackResource(http),
    paymentMethods: new PaymentMethodsResource(http),
    activity: new ActivityResource(http),
    agent: new AgentResource(http),
    vaultMarkets: new VaultMarketsResource(http),
    home: new HomeResource(http),
    phoneWidget: new PhoneWidgetResource(http),
    glance: new GlanceResource(http),
    wholesale: new WholesaleResource(http),
    passports: new PassportsResource(http),
    wallets: new WalletsResource(http),
    loyalty: new LoyaltyResource(http),
    stores: new StoresResource(http),
    groupBuys: new GroupBuysResource(http),
    companies: new CompaniesResource(http),
    catalog: new CatalogResource(http),
    monitors: new MonitorsResource(http),
    liveShop: new LiveShopResource(http),
    auctions: new BuyerAuctionsResource(http),
    cases: new BuyerCasesResource(http),
    feedback: new BuyerFeedbackResource(http),
    account: new BuyerAccountResource(http),
    browse: new BuyerBrowseResource(http),
    savedForLater: new BuyerSavedForLaterResource(http),
    totalRequests: new BuyerTotalRequestsResource(http),
    history: new BuyerHistoryResource(http),
    following: new BuyerFollowingResource(http),
    giftCards: new BuyerGiftCardsResource(http),
    storeCredit: new BuyerStoreCreditResource(http),
    giftFinder: new BuyerGiftFinderResource(http),
    listingInsights: new BuyerListingInsightsResource(http),
    returns: new BuyerReturnsResource(http),
    buybacks: new BuyerBuybacksResource(http),
    together: new BuyerTogetherResource(http),
    room: new BuyerRoomResource(http),
    cartOptimizer: new BuyerCartOptimizerResource(http),
    instantOffers: new BuyerInstantOffersResource(http),
    collectionSets: new BuyerCollectionSetsResource(http),
    tradeDrops: new BuyerTradeDropsResource(http),
    audioSummaries: new BuyerAudioSummariesResource(http),
    protectionPlans: new BuyerProtectionPlansResource(http),
    usdc: new BuyerUsdcResource(http),
    tryOn: new BuyerTryOnResource(http),
    liveShows: new BuyerLiveShowsResource(http),
    friends: new BuyerFriendsResource(http),
    boards: new BuyerBoardsResource(http),
    looks: new BuyerLooksResource(http),
    clubs: new BuyerClubsResource(http),
    pricing: new BuyerPricingResource(http),
    videos: new BuyerVideoRequestsResource(http),
    registries: new BuyerRegistriesResource(http),
    events: new BuyerEventsResource(http),
    sizeMemory: new BuyerSizeMemoryResource(http),
    fit: new BuyerFitResource(http),
    breaks: new BuyerBreaksResource(http),
    discoverMore: new BuyerDiscoverMoreResource(http),
    delivery: new BuyerDeliveryResource(http),
    drops: new BuyerDropsResource(http),
    http,
  };
}
