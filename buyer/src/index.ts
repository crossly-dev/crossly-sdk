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
import { WholesaleResource } from './wholesale.js';
import { WalletsResource } from './wallets.js';
import { LoyaltyResource } from './loyalty.js';
import { StoresResource } from './stores.js';
import { GroupBuysResource } from './group-buys.js';
import { CompaniesResource } from './companies.js';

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
    wholesale: new WholesaleResource(http),
    passports: new PassportsResource(http),
    wallets: new WalletsResource(http),
    loyalty: new LoyaltyResource(http),
    stores: new StoresResource(http),
    groupBuys: new GroupBuysResource(http),
    companies: new CompaniesResource(http),
    http,
  };
}
