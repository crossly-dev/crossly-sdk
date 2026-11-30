import type { HttpClient, IdempotencyOpts } from './_shared.js';
import { BuyerGiftCardsResource } from './buyer/gift-cards.js';
import { BuyerStoreCreditResource } from './store-credit.js';
import {
  BuyerGiftFinderResource, BuyerListingInsightsResource, BuyerSubscriptionsResource, BuyerSplitsResource,
  BuyerHuntsResource, BuyerGroupBuysResource, BuyerReturnsResource, BuyerBuybacksResource, BuyerTogetherResource,
} from './buyer/xmarket.js';
import {
  BuyerPurchaseExtrasResource, BuyerFitResource, BuyerBreaksResource, BuyerRoomResource, BuyerDiscoverMoreResource, BuyerMarketResource,
} from './buyer/xmarket-extras.js';
import { BuyerDeliveryResource, type PickupPoint } from './buyer/delivery.js';
import { BuyerCartOptimizerResource, BuyerInstantOffersResource, BuyerCollectionSetsResource } from './buyer/basket-sell.js';
import { BuyerCartResource } from './buyer/cart.js';
import { BuyerVaultResource } from './buyer/vault.js';
import { BuyerPacksResource } from './buyer/packs.js';
import { BuyerAudioSummariesResource } from './buyer/audio-summaries.js';
import { BuyerProtectionPlansResource, BuyerUsdcResource } from './buyer/protection-plans.js';
import { BuyerTryOnResource } from './buyer/try-on.js';
import { BuyerPassportsResource } from './passports.js';
import { BuyerLiveShowsResource } from './live-shows.js';
import {
  BuyerBoardsResource,
  BuyerClubsResource,
  BuyerFriendsResource,
  BuyerLooksResource,
} from './buyer/friends-boards-clubs.js';
import {
  BuyerLayawaysResource,
  BuyerPricingResource,
  BuyerRegistriesResource,
  BuyerRentalsResource,
  BuyerVideoRequestsResource,
} from './buyer/wave3.js';
import { BuyerSizeMemoryResource } from './buyer/size-memory.js';
import { BuyerEventsResource } from './buyer/events.js';
import { BuyerTradeDropsResource } from './buyer/trade-drops.js';
import type { BuyResult, CheckoutControls } from './buyer/types.js';
import { BuyerOffersResource, BuyerAuctionsResource } from './buyer/commerce.js';
import { BuyerOrdersResource, BuyerCasesResource, BuyerFeedbackResource } from './buyer/after-purchase.js';
import {
  BuyerSavedForLaterResource,
  BuyerTotalRequestsResource,
  BuyerWishlistsResource,
  BuyerHistoryResource,
  BuyerFollowingResource,
} from './buyer/lists.js';
import { BuyerBrowseResource, BuyerAccountResource } from './buyer/discover.js';
import { BuyerCatalogSurface } from './buyer/catalog-surface.js';

/**
 * The buyer surface — catalogue, monitors, and checkout.
 *
 * ── A DIFFERENT PRINCIPAL ────────────────────────────────────────────
 * Everything here needs a BUYER token (`crossly_oat_…`, scoped `buyer:*`), not
 * a seller Personal Access Token. The two are separate on purpose: a seller
 * PAT authenticating buyer calls would mean one credential that can both list
 * items in a shop and spend money in it.
 *
 * ── MOVING TO @crossly/buyer-sdk ─────────────────────────────────────
 * `@crossly/buyer-sdk` (`createBuyerClient`) is the home for the buyer
 * principal. Every member here that it now carries — the catalogue, monitors
 * and Live Shop methods (as `catalog`, `monitors`, `liveShop`) and most
 * sub-resources — is `@deprecated` for one release and then removed. What
 * SPENDS money stays here and is not deprecated, because the buyer SDK
 * guarantees it never spends: `buy`, the checkout controls, auction bids,
 * tips, gift-card purchases, packs, layaways, rentals, subscriptions, splits,
 * hunts, group-buy joins, the vault and market bids.
 *
 * ── AND A DIFFERENT SET OF HABITS ────────────────────────────────────
 * These are the calls people otherwise get by scraping, so they are built for
 * the traffic shape scraping produces:
 *
 *   - `search` paginates by opaque CURSOR. Page 500 costs what page 1 costs.
 *     Do not parse a cursor; it is deliberately not a stable format.
 *   - Responses carry ETags. Send `If-None-Match` and an unchanged page
 *     answers 304 with no body — which is what makes polling cheap enough to
 *     be an honest option.
 *   - If you find yourself polling on a timer, use a MONITOR instead. It is
 *     cheaper for us by an enormous factor and lower-latency for you.
 *
 * ── WHERE THE TYPES LIVE ─────────────────────────────────────────────
 * The response shapes moved to `./buyer/types.js` (catalogue, monitors,
 * checkout) and `./buyer/live-shop.js` (scan, lock-on, HUD) to keep this file
 * under the repo's size cap, and the catalogue / monitor / Live Shop methods to
 * `./buyer/catalog-surface.js` (`BuyerCatalogSurface`, which this class
 * extends). They are re-exported below, so
 * `import type { CatalogItem } from '@crossly/sdk'` is unchanged and so is
 * every method on the class.
 */

export type {
  CatalogItem, CatalogSearchParams, ListingDetail, Availability, MonitorKind, Monitor, MonitorMatch, CheckoutControls, BuyResult, ListingShipping, ShippingServiceOption, LandedCostQuote, FxRates, SellerTrust,
} from './buyer/types.js';

export type {
  ScanTier, LockonCandidate, HudFact, HudAction, HudCoupon, Hud, ScanResult, ScanSession, LockonState, OfferCoupon, AnywhereResult, ScanSessionDetail,
} from './buyer/live-shop.js';

// The after-purchase / lists / browse surface, composed onto BuyerResource
// below. Re-exported so `import { BuyerOffer } from '@crossly/sdk'` works.
export * from './buyer/commerce.js';
export * from './buyer/after-purchase.js';
export * from './buyer/lists.js';
export * from './buyer/discover.js';
export * from './buyer/gift-cards.js';
export * from './buyer/xmarket.js';
export * from './buyer/xmarket-extras.js';
export * from './buyer/delivery.js';

export class BuyerResource extends BuyerCatalogSurface {
  // ── Sub-resources ──────────────────────────────────────────────────
  // Grouped by what the buyer is doing rather than flattened onto this class,
  // which is already the catalogue + monitors + checkout + Live Shop surface.
  /**
   * Offers you made; answer a seller's counter.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.offers`; removed from this SDK in the next release.
   */
  readonly offers: BuyerOffersResource;
  /** Auctions you are in. `bid` SPENDS MONEY if you win. */
  readonly auctions: BuyerAuctionsResource;
  /** Act on an order: eligibility, cancel, received, not-received, export, report. */
  readonly orders: BuyerOrdersResource;
  /**
   * The resolution center.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.cases`; removed from this SDK in the next release.
   */
  readonly cases: BuyerCasesResource;
  /**
   * Feedback owed and left.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.feedback`; removed from this SDK in the next release.
   */
  readonly feedback: BuyerFeedbackResource;
  /**
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.savedForLater`; removed from this SDK in the next release.
   */
  readonly savedForLater: BuyerSavedForLaterResource;
  /**
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.totalRequests`; removed from this SDK in the next release.
   */
  readonly totalRequests: BuyerTotalRequestsResource;
  /**
   * Wishlist management (rename, share, delete, remove items).
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.wishlists`; removed from this SDK in the next release.
   */
  readonly wishlists: BuyerWishlistsResource;
  /**
   * Recently viewed.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.history`; removed from this SDK in the next release.
   */
  readonly history: BuyerHistoryResource;
  /**
   * Sellers you follow.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.following`; removed from this SDK in the next release.
   */
  readonly following: BuyerFollowingResource;
  /**
   * Browse with the shop's filters, seller search, sold history.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.browse`; removed from this SDK in the next release.
   */
  readonly browse: BuyerBrowseResource;
  /**
   * Account badge counts.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.account`; removed from this SDK in the next release.
   */
  readonly account: BuyerAccountResource;

  constructor(http: HttpClient) {
    super(http);
    // Assigned here, not as field initialisers: with define-semantics class
    // fields an initialiser runs before the `http` parameter property is set.
    this.offers = new BuyerOffersResource(http);
    this.auctions = new BuyerAuctionsResource(http);
    this.orders = new BuyerOrdersResource(http);
    this.cases = new BuyerCasesResource(http);
    this.feedback = new BuyerFeedbackResource(http);
    this.savedForLater = new BuyerSavedForLaterResource(http);
    this.totalRequests = new BuyerTotalRequestsResource(http);
    this.wishlists = new BuyerWishlistsResource(http);
    this.history = new BuyerHistoryResource(http);
    this.following = new BuyerFollowingResource(http);
    this.browse = new BuyerBrowseResource(http);
    this.account = new BuyerAccountResource(http);
  }

  /**
   * Gift cards — buy (returns a PaymentIntent to confirm) and redeem.
   * A getter, so it needs no constructor wiring. See `./buyer/gift-cards.ts`.
   */
  get giftCards(): BuyerGiftCardsResource {
    return new BuyerGiftCardsResource(this.http);
  }

  /** Your store credit at every store (spent automatically on that store's items at checkout). `buyer:wallet:read`. */
  get storeCredit(): BuyerStoreCreditResource {
    return new BuyerStoreCreditResource(this.http);
  }

  // Cross-marketplace buyer features (./buyer/xmarket.ts) — getters, like giftCards.
  /**
   * Gift finder: recipient, interest, budget → live listings.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.giftFinder`; removed from this SDK in the next release.
   */
  get giftFinder(): BuyerGiftFinderResource { return new BuyerGiftFinderResource(this.http); }
  /**
   * Fit, resale value, impact, bought-together, reviews, quick questions, breaks, group buy for one listing.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.listingInsights`; removed from this SDK in the next release.
   */
  get listingInsights(): BuyerListingInsightsResource { return new BuyerListingInsightsResource(this.http); }
  /** Subscribe & save standing orders. */
  get subscriptions(): BuyerSubscriptionsResource { return new BuyerSubscriptionsResource(this.http); }
  /** Split a purchase into pay links. */
  get splits(): BuyerSplitsResource { return new BuyerSplitsResource(this.http); }
  /** The buyer agent: notify, offer or buy when a match appears. */
  get hunts(): BuyerHuntsResource { return new BuyerHuntsResource(this.http); }
  /** Group buys: the more who join, the lower the price. */
  get groupBuys(): BuyerGroupBuysResource { return new BuyerGroupBuysResource(this.http); }
  /**
   * Returns under the seller's policy, and try at home.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.returns`; removed from this SDK in the next release.
   */
  get returns(): BuyerReturnsResource { return new BuyerReturnsResource(this.http); }
  /**
   * Buyback guarantees.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.buybacks`; removed from this SDK in the next release.
   */
  get buybacks(): BuyerBuybacksResource { return new BuyerBuybacksResource(this.http); }
  /**
   * Cart optimizer: the cheapest delivered basket for a shopping list.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.cartOptimizer`; removed from this SDK in the next release.
   */
  get cartOptimizer(): BuyerCartOptimizerResource { return new BuyerCartOptimizerResource(this.http); }
  /**
   * The cart: add (one option, on a listing with options), read, remove.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.cart`; removed from this SDK in the next release.
   */
  get cart(): BuyerCartResource { return new BuyerCartResource(this.http); }
  /**
   * Instant offers on your collection: top bid + Crossly's store-credit offer.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.instantOffers`; removed from this SDK in the next release.
   */
  get instantOffers(): BuyerInstantOffersResource { return new BuyerInstantOffersResource(this.http); }
  /**
   * Set completion from your collection, and set leaderboards.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.collectionSets`; removed from this SDK in the next release.
   */
  get collectionSets(): BuyerCollectionSetsResource { return new BuyerCollectionSetsResource(this.http); }
  /** Your Crossly vault: authenticated items stored for you — sell without shipping, or ship home. */
  get vault(): BuyerVaultResource { return new BuyerVaultResource(this.http); }
  /**
   * Trade drops and pre-books open to you (a pre-book reserves with a deposit at checkout).
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.tradeDrops`; removed from this SDK in the next release.
   */
  get tradeDrops(): BuyerTradeDropsResource { return new BuyerTradeDropsResource(this.http); }
  /** Packs with published odds; provably-fair pulls into your vault, sell-back for credit. */
  get packs(): BuyerPacksResource { return new BuyerPacksResource(this.http); }
  /**
   * Spoken listing summaries (accessibility): grounded text + its recording.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.audioSummaries`; removed from this SDK in the next release.
   */
  get audioSummaries(): BuyerAudioSummariesResource { return new BuyerAudioSummariesResource(this.http); }
  /**
   * Extended warranties bought at checkout: list, cancel for the insurer's refund.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.protectionPlans`; removed from this SDK in the next release.
   */
  get protectionPlans(): BuyerProtectionPlansResource { return new BuyerProtectionPlansResource(this.http); }
  /**
   * AI try-on of a wearable on the buyer's own photo.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.tryOn`; removed from this SDK in the next release.
   */
  get tryOn(): BuyerTryOnResource { return new BuyerTryOnResource(this.http); }
  /**
   * Paying with USDC: availability, networks and the per-order limit.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.usdc`; removed from this SDK in the next release.
   */
  get usdc(): BuyerUsdcResource { return new BuyerUsdcResource(this.http); }
  /**
   * Product passports: what a tag opens; claim one as the item's current owner.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.passports`; removed from this SDK in the next release.
   */
  get passports(): BuyerPassportsResource { return new BuyerPassportsResource(this.http); }
  /**
   * Live shows: lineups, "sold here" replay moments, one box per show, gifts sent.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.liveShows`; removed from this SDK in the next release.
   */
  get liveShows(): BuyerLiveShowsResource { return new BuyerLiveShowsResource(this.http); }
  /**
   * Friends in your chats and shared wishlists.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.friends`; removed from this SDK in the next release.
   */
  get friends(): BuyerFriendsResource { return new BuyerFriendsResource(this.http); }
  /**
   * Outfit boards: collages of listings, shareable.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.boards`; removed from this SDK in the next release.
   */
  get boards(): BuyerBoardsResource { return new BuyerBoardsResource(this.http); }
  /**
   * Shop the look: listings tagged on story and lookbook photos.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.looks`; removed from this SDK in the next release.
   */
  get looks(): BuyerLooksResource { return new BuyerLooksResource(this.http); }
  /**
   * Sellers' loyalty clubs: tiers, your standing, join and leave.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.clubs`; removed from this SDK in the next release.
   */
  get clubs(): BuyerClubsResource { return new BuyerClubsResource(this.http); }
  /**
   * Own-price match + price protection.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.pricing`; removed from this SDK in the next release.
   */
  get pricing(): BuyerPricingResource { return new BuyerPricingResource(this.http); }
  /**
   * Ask sellers for videos.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.videos`; removed from this SDK in the next release.
   */
  get videos(): BuyerVideoRequestsResource { return new BuyerVideoRequestsResource(this.http); }
  /**
   * Gift registries.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.registries`; removed from this SDK in the next release.
   */
  get registries(): BuyerRegistriesResource { return new BuyerRegistriesResource(this.http); } /** Layaway. */ get layaways(): BuyerLayawaysResource { return new BuyerLayawaysResource(this.http); } /** Rent instead of buy. */ get rentals(): BuyerRentalsResource { return new BuyerRentalsResource(this.http); }
  /**
   * Seller events: find, read, RSVP.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.events`; removed from this SDK in the next release.
   */
  get events(): BuyerEventsResource { return new BuyerEventsResource(this.http); }
  /**
   * Size memory: your size, learned from what you kept.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.sizeMemory`; removed from this SDK in the next release.
   */
  get sizeMemory(): BuyerSizeMemoryResource { return new BuyerSizeMemoryResource(this.http); }
  /**
   * Shop-together rooms.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.together`; removed from this SDK in the next release.
   */
  get together(): BuyerTogetherResource { return new BuyerTogetherResource(this.http); }
  /** Subscribe offer, footprint, buybacks, splits, return quotes, owner stories, downloads. */
  get purchaseExtras(): BuyerPurchaseExtrasResource { return new BuyerPurchaseExtrasResource(this.http); }
  /**
   * Saved reference garments for fit comparison.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.fit`; removed from this SDK in the next release.
   */
  get fit(): BuyerFitResource { return new BuyerFitResource(this.http); }
  /**
   * Card breaks you are in; hold a pick-your-spot spot.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.breaks`; removed from this SDK in the next release.
   */
  get breaks(): BuyerBreaksResource { return new BuyerBreaksResource(this.http); }
  /**
   * One shop-together room: board, votes, chat.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.room`; removed from this SDK in the next release.
   */
  get room(): BuyerRoomResource { return new BuyerRoomResource(this.http); }
  /**
   * Parties, the price guide, creator storefronts.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.discoverMore`; removed from this SDK in the next release.
   */
  get discoverMore(): BuyerDiscoverMoreResource { return new BuyerDiscoverMoreResource(this.http); }
  /** Market watches and fixed-price bids. */
  get market(): BuyerMarketResource { return new BuyerMarketResource(this.http); }
  /**
   * Pickup points, where a purchase is going, ship-together consolidations.
   *
   * @deprecated Moved to `@crossly/buyer-sdk` as `client.delivery`; removed from this SDK in the next release.
   */
  get delivery(): BuyerDeliveryResource { return new BuyerDeliveryResource(this.http); }

  // ── Checkout ───────────────────────────────────────────────────────

  /** What THIS key may spend. Per-key, not per-account. */
  checkoutControls() {
    return this.http.request<CheckoutControls>({
      method: 'GET',
      path: '/v1/buyer/checkout/controls',
    });
  }

  /**
   * Switch this key on for spending and set its ceilings.
   *
   * Holding `buyer:checkout:write` is NOT sufficient on its own — a key that
   * was never deliberately enabled here cannot spend, which is what bounds the
   * damage a leaked token can do.
   */
  setCheckoutControls(controls: {
    enabled: boolean;
    dailyLimitCents: number;
    perOrderLimitCents: number;
    maxUnitsPerListingPerDay: number;
  }) {
    return this.http.request<CheckoutControls>({
      method: 'PUT',
      path: '/v1/buyer/checkout/controls',
      body: controls,
    });
  }

  /**
   * Buy a listing without being present. Requires `buyer:checkout:write`.
   *
   * AN IDEMPOTENCY KEY IS REQUIRED — the API refuses without one (400
   * `idempotency_key_required`), not merely this client. A retry after a
   * timeout is the normal way an automated buyer buys the same thing twice,
   * and it happens in exactly the case where you never learn the first attempt
   * succeeded.
   *
   * Derive it from the INTENT and reuse it across retries. A fresh random value
   * per attempt satisfies the requirement and keeps the bug.
   *
   * `maxTotalCents` is checked against the DELIVERED total (item + shipping +
   * tax) before anything is charged, not against the sticker price.
   *
   * `paymentMethodId` names a card you already saved on crossly.net. There is
   * no field for card data anywhere in this API.
   *
   * A card that demands 3-D Secure cannot be charged unattended: that answers
   * 402 `authentication_required` rather than pretending to succeed.
   */
  buy(
    input: {
      listingSlug: string;
      /** The option (`ListingDetail.variants[].id`). Required on a listing with options; refused naming them without it. */
      listingVariantId?: string;
      paymentMethodId: string;
      quantity?: number;
      shipTo?: {
        name: string;
        street1: string;
        street2?: string;
        city: string;
        /** Required where the country needs one (US, CA, AU, …); see `reference.countries()`. */
        state?: string;
        /** Required where the country has postal codes (US ZIP, UK postcode, …); omit for HK, AE. */
        zip?: string;
        /** ISO 3166-1 alpha-2. Defaults to US. */
        country?: string;
      };
      localPickup?: boolean;
      maxTotalCents?: number;
      /** 'direct' skips a seller-required authentication on an eligible item; 'add' buys one. */
      authentication?: 'direct' | 'add';
      /** A protection plan id from the quote's `protectionOptions`; its premium is added to the charge. */
      protectionPlanId?: string;
      /** Send it as a gift: the recipient is emailed a teaser (no price) and it is revealed on delivery. */
      gift?: { recipientName: string; recipientEmail: string; message?: string; teaserAt?: string; senderName?: string };
      /** A service id from `shipping()`; default the cheapest. */
      shippingServiceId?: string;
      /** Hold it at a carrier pickup point from `buyer.delivery.pickupPoints()`; wins over shippingServiceId. */
      pickupPoint?: PickupPoint;
      /**
       * Pay in this currency (ISO 4217, e.g. 'eur') at the rate quoted inside
       * the request, incl. a 3% conversion charge. Limits stay USD cents.
       * 422 `currency_unavailable` when it cannot be honoured (e.g. pre-orders).
       */
      payInCurrency?: string;
    },
    opts?: IdempotencyOpts,
  ) {
    return this.http.request<BuyResult>({
      method: 'POST',
      path: '/v1/buyer/checkout',
      body: input,
      idempotencyKey: opts?.idempotencyKey,
    });
  }
}
