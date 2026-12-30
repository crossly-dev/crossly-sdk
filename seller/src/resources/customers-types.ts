/**
 * Customer payload types. Mirror @crosslister/shared's BuyerProfile /
 * CustomerStats (the SDK is published standalone, so it carries its own copy).
 * Every stat is nullable: null means the marketplace did not share it.
 */

export type BuyerProfileSource = 'order' | 'profile_fetch' | 'crossly';
export type BuyerProfileFetchStatus = 'ok' | 'unsupported' | 'not_found' | 'error';

/** What one marketplace tells a seller about a buyer. */
export interface BuyerProfile {
  platform: string;
  handle: string;
  platformUserId: string | null;
  displayName: string | null;
  /** Crossly CDN url (avatars are rehosted, never hotlinked). */
  avatarUrl: string | null;
  profileUrl: string | null;
  /** 0–5, only where the marketplace has star ratings. */
  rating: number | null;
  ratingCount: number | null;
  feedbackScore: number | null;
  /** 0–100. */
  positivePercent: number | null;
  memberSince: string | null;
  location: string | null;
  followersCount: number | null;
  followingCount: number | null;
  listingsCount: number | null;
  soldCount: number | null;
  purchasesCount: number | null;
  verified: boolean | null;
  badges: string[];
  source: BuyerProfileSource;
  fetchedAt: string | null;
  fetchStatus: BuyerProfileFetchStatus;
}

/** Stats over ALL of a buyer's orders with you. */
export interface CustomerStats {
  totalOrders: number;
  totalSpent: number;
  avgOrderValue: number | null;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  daysSinceLastOrder: number | null;
  platformsCount: number;
  cancelledCount: number;
  returnsCount: number;
  disputesCount: number;
  messagesCount: number;
  offersCount: number;
  repeatBuyer: boolean;
  /**
   * The ISO 4217 currency `totalSpent` and `avgOrderValue` are in: your store currency, each order converted at
   * the rate of its own day. Optional in the type (older servers); always sent by the API.
   */
  currency?: string;
  /** Priced orders left out of `totalSpent` because their currency has no exchange rate. Normally 0. */
  unconvertedSales?: number;
}

export interface CustomerBestRating {
  value: number;
  count: number | null;
  platform: string;
}

/** One row of `customers.list()`. */
export interface CustomerListRow {
  normalizedHandle: string;
  platforms: string[];
  totalOrders: number;
  /** In `currency` (your store currency), each order converted at the rate of its own day. */
  totalSpent: number;
  /** The ISO 4217 currency `totalSpent` is in. Optional in the type (older servers); always sent by the API. */
  currency?: string;
  /** This buyer's priced orders left out of `totalSpent` because their currency has no exchange rate. */
  unconvertedSales?: number;
  lastOrderAt: string | null;
  firstOrderAt: string | null;
  avatarUrl: string | null;
  displayName: string | null;
  bestRating: CustomerBestRating | null;
}

/** `customers.get()` — the order page plus profiles + stats. */
export interface CustomerDetail {
  normalizedHandle: string;
  platforms: string[];
  totalOrders: number;
  /** In `currency` (your store currency), each order converted at the rate of its own day. */
  totalSpent: number;
  /** The ISO 4217 currency `totalSpent` and the `stats` money are in. Not the currency of any one order. */
  currency?: string;
  /** Priced orders left out of `totalSpent` because their currency has no exchange rate. Normally 0. */
  unconvertedSales?: number;
  /** The 50 most recent orders. Each carries its own `currency` (ISO 4217, never null): `salePrice` is in it. */
  orders: Array<Record<string, unknown>>;
  contact: Record<string, unknown>;
  profiles: BuyerProfile[];
  stats: CustomerStats;
  /** Your private notes on this buyer ('' when none). */
  notes: string;
  notesUpdatedAt: string | null;
}

/** `customers.refreshProfile()` — what was queued, per platform. */
export interface CustomerProfileRefresh {
  handle: string;
  platforms: Array<{ platform: string; queued: boolean; reason: string | null }>;
}

/** VIP / Problem buyer: your flags on a customer, across every marketplace. */
export interface CustomerFlags {
  vip: boolean;
  problem: boolean;
}

/** `customers.resolve()` — the buyer panel beside a conversation or an order. */
export interface BuyerPanel {
  normalizedHandle: string;
  platform: string | null;
  /** You have at least one order from this buyer. */
  known: boolean;
  platforms: string[];
  totalOrders: number;
  /** In `currency` (your store currency), each order converted at the rate of its own day. */
  totalSpent: number;
  /** The ISO 4217 currency `totalSpent` is in. Not the currency of `lastOrder` or of an open offer. */
  currency?: string;
  /** Priced orders left out of `totalSpent` because their currency has no exchange rate. Normally 0. */
  unconvertedSales?: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  returnsCount: number;
  disputesCount: number;
  /** `currency`: the order's own, the one `salePrice` is in. */
  lastOrder: {
    id: string;
    platform: string;
    title: string | null;
    salePrice: string | null;
    currency?: string;
    status: string;
    createdAt: string;
  } | null;
  avatarUrl: string | null;
  displayName: string | null;
  bestRating: { value: number; count: number | null; platform: string } | null;
  buyerUserId: string | null;
  /** Their standing in your loyalty club (Crossly buyers in it only). */
  loyalty: {
    clubId: string;
    clubName: string;
    tierName: string | null;
    tierColor: string | null;
    points: number;
    spendCents: number;
    orders: number;
  } | null;
  openOffers: Array<{
    id: string;
    platform: string;
    amountCents: number;
    counterCents: number | null;
    /** The ISO 4217 currency both amounts are in: the listing's on that marketplace. */
    currency?: string;
    status: 'open' | 'countered';
    listingId: string | null;
    receivedAt: string;
    expiresAt: string | null;
  }>;
  notes: string;
  flags: CustomerFlags;
}

/** `customers.sendCoupon()` body: one of `discountCodeId` / `quick`. */
export interface SendCouponParams {
  /** The buyer's thread; omitted = the code is made, not sent. */
  conversationId?: string;
  /** A single-use copy of this code of yours. */
  discountCodeId?: string;
  /** Or a fresh percent-off code (1-90 %, 1-365 days, default 30). */
  quick?: { pct: number; expiresDays?: number };
  /** With discountCodeId: end sooner than the template. */
  expiresDays?: number;
  /** Your message; `{code}` and `{expires}` are filled in. */
  message?: string;
}

export interface SendCouponResult {
  coupon: { codeId: string; code: string; percentOff: number | null; amountOffCents: number | null; expiresAt: string | null };
  sent: boolean;
  messageId: string | null;
  conversationId: string | null;
  body: string;
}
