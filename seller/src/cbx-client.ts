import type { HttpClient } from './client.js';
import type {
  AdsResource, CbxAdsResource, CbxCreditResource, CbxResource, CbxRewardsResource,
  CbxStakingResource, CbxWalletPaymentsResource, CosmResource, DaoResource,
} from './resources.js';

/**
 * A CBX merchant client.
 *
 * Separate from `createClient` because a `cbx_` key is a different
 * PRINCIPAL, not a different token for the same one. It authenticates a
 * marketplace using CBX as its cashback rail — an entity with no Crossly
 * seller account — and it reaches only `/v1/cbx/*`. Handing it the full
 * `CrosslyClient` surface would offer dozens of resources that every
 * return 401, which is a worse developer experience than not offering
 * them.
 *
 * ```ts
 * const cbx = createCbxClient({ pat: process.env.CBX_API_KEY! });
 * await cbx.cbx.accrue({ subjectId, cents: 125, sourceExternalId: order.id });
 * ```
 */
export interface CbxClient {
  cbx: CbxResource;
  /**
   * Offsite ads — `/v1/ads/*`.
   *
   * A separate resource because it is a separate product. The budget is
   * denominated in CBX and managed under `cbx.ads`, but networks,
   * creative, attribution and policy are not token concerns. The same
   * merchant key authenticates both, since it is the same merchant
   * either way and a second credential would be a second thing to leak,
   * rotate and revoke for no gain.
   */
  ads: AdsResource;
  /**
   * COSM — the Crossly World cosmetics currency.
   *
   * A different token with the OPPOSITE properties to CBX: minted on
   * demand rather than fixed, backed by nothing rather than a reserve,
   * and BURNED on spend rather than recirculated. Reading it as "the
   * other token" produces wrong decisions.
   *
   * Amounts are strings of base units with SIX decimals. There is no
   * withdrawal method, deliberately — COSM does not leave the platform
   * until the tokenomics preconditions are met.
   */
  cosm: CosmResource;
  /**
   * The Crossly DAO. Staked CBX votes on what the events pool funds.
   *
   * Governance rights are not a profit expectation, which is why this is
   * the one staking utility that needs no careful framing. The boundary
   * that keeps it that way: a vote can never direct funds to the voters.
   */
  dao: DaoResource;
  /**
   * Ad credit and threshold disbursements — `/v1/cbx/ad-credit/*`.
   *
   * GRANTED balance, not earned: ad credit is in-platform spend only and
   * is never withdrawable. Distinct from `ads`, which owns the campaign
   * itself — this is only the funding rail.
   */
  adCredit: CbxAdsResource;
  /**
   * Wholesale trade credit — `/v1/cbx/credit/*`.
   *
   * Secured by receivables already held, NOT collateralized by tokens.
   * There is no liquidation engine, no keeper and no oracle trigger: a
   * limit may fall, but a drawn balance is never accelerated.
   */
  credit: CbxCreditResource;
  /**
   * Earn rates, tiers and boosts — `/v1/cbx/accruals/*`, `/earn-tiers`.
   *
   * An accrual is CENTS until it matures, and becomes a token quantity
   * only then, priced at that moment.
   */
  rewards: CbxRewardsResource;
  /**
   * Staking and redemptions — `/v1/cbx/stake-tiers`, `/redemptions/*`.
   *
   * Staking multiplies an earn RATE and grants governance weight. It
   * pays no return on the stake itself, which is the property that keeps
   * it a loyalty mechanism.
   */
  staking: CbxStakingResource;
  /**
   * Paying from a self-custodied wallet — `/v1/cbx/wallet-payments/*`.
   *
   * Per-transaction signing against a bounded delegation. Screening
   * fails closed, so a material payment refuses rather than proceeding
   * unscreened.
   */
  walletPayments: CbxWalletPaymentsResource;
  /** Escape hatch for endpoints not yet wrapped. */
  raw: HttpClient;
}
