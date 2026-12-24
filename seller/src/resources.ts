/**
 * Resource namespaces. One class per `/api/v1/*` domain.
 *
 * Every method maps 1:1 to an endpoint — params become query strings or
 * JSON bodies based on the verb. Returns are typed with the wire types
 * generated from the v1 OpenAPI spec (src/generated/api-types.ts; the
 * resources alias them under their own names), hand-written only where
 * the spec does not match yet (see resources/_shared.ts). Mutation
 * methods accept `opts.idempotencyKey` — pass one on retries.
 *
 * Implementations are grouped by domain in resources/ and re-exported
 * here; the package root (`@crossly/sdk`) is the only public entry.
 */
export * from './resources/account.js';
export * from './resources/action-log.js';
export * from './resources/ai-images.js';
export * from './resources/ai-integrations.js';
export * from './resources/analytics-benchmarks.js';
export * from './resources/analytics-experiments.js';
export * from './resources/analytics-goals.js';
export * from './resources/appointments.js';
export * from './resources/automation.js';
export * from './resources/automation-activity.js';
export * from './resources/automation-guardrails.js';
export * from './resources/books.js';
export * from './resources/brand-drops.js';
export * from './resources/branding.js';
export * from './resources/bulk-batches.js';
export * from './resources/buyer/description.js';
export * from './resources/buyer/events.js';
export * from './resources/buyer/trade-drops.js';
export * from './resources/buyer/wave3.js';
export * from './resources/calendar.js';
export * from './resources/campaigns.js';
export * from './resources/catalog.js';
export * from './resources/catalog-lookup.js';
export * from './resources/catalog-matches.js';
export * from './resources/channel-inventory.js';
export * from './resources/comms.js';
export * from './resources/consignment.js';
export * from './resources/conversations.js';
export * from './resources/creator-cards.js';
export * from './resources/creator-items.js';
export * from './resources/creator-platform.js';
export * from './resources/crm.js';
export * from './resources/crossly-wallet.js';
export * from './resources/delist-outcomes.js';
export * from './resources/detected-events.js';
export * from './resources/devices.js';
export * from './resources/discount-programs.js';
export * from './resources/discount-promos.js';
export * from './resources/discovery.js';
export * from './resources/drops.js';
export * from './resources/email-connections.js';
export * from './resources/email-events.js';
export * from './resources/embeds.js';
export * from './resources/event-policies.js';
export * from './resources/evidence.js';
export * from './resources/field-rules.js';
export * from './resources/funding.js';
export * from './resources/funding-controls.js';
export * from './resources/funding-pay.js';
export * from './resources/games.js';
export * from './resources/grading.js';
export * from './resources/homes.js';
export * from './resources/house-games.js';
export * from './resources/hub-agent-changes.js';
export * from './resources/hub-programs.js';
export * from './resources/inventory-holds.js';
export * from './resources/inventory-locations.js';
export * from './resources/listing-ads.js';
export * from './resources/listing-automation.js';
export * from './resources/listing-defaults.js';
export * from './resources/listing-duplicate.js';
export * from './resources/listing-issues.js';
export * from './resources/listing-proposals.js';
export * from './resources/listing-revisions.js';
export * from './resources/listing-schedule.js';
export * from './resources/listing-tags.js';
export * from './resources/listing-word-rules.js';
export * from './resources/listings-csv.js';
export * from './resources/listings-search.js';
export * from './resources/live-destinations.js';
export * from './resources/live-shows.js';
export * from './resources/lookbooks.js';
export * from './resources/loyalty-airdrops.js';
export * from './resources/loyalty-looks.js';
export * from './resources/market.js';
export * from './resources/marketing.js';
export * from './resources/marketplace-ads.js';
export * from './resources/marketplace-catalog.js';
export * from './resources/membership.js';
export * from './resources/neighbourhoods.js';
export * from './resources/nft-market.js';
export * from './resources/notion.js';
export * from './resources/offer-rules.js';
export * from './resources/offers.js';
export * from './resources/order-cancel-requests.js';
export * from './resources/orders.js';
export * from './resources/passports.js';
export * from './resources/payout.js';
export * from './resources/policies-general.js';
export * from './resources/policy-presets.js';
export * from './resources/price-rules.js';
export * from './resources/pricing.js';
export * from './resources/product-feeds.js';
export * from './resources/product-sets.js';
export * from './resources/production.js';
export * from './resources/profile-share.js';
export * from './resources/publish-tasks.js';
export * from './resources/quickbooks.js';
export * from './resources/rentals.js';
export * from './resources/reputation.js';
export * from './resources/restock-orders.js';
export * from './resources/sandbox.js';
export * from './resources/scan.js';
export * from './resources/search.js';
export * from './resources/seller-events.js';
export * from './resources/seller-xmarket.js';
export * from './resources/sharing-schedules.js';
export * from './resources/showroom.js';
export * from './resources/showrooms.js';
export * from './resources/sku-presets.js';
export * from './resources/source-sync.js';
export * from './resources/spatial.js';
export * from './resources/spatial-auction.js';
export * from './resources/spatial-emotes.js';
export * from './resources/spatial-employee.js';
export * from './resources/spatial-party.js';
export * from './resources/spatial-rooms.js';
export * from './resources/sponsored-ads.js';
export * from './resources/stalls.js';
export * from './resources/stock-adjustments.js';
export * from './resources/stock-counts.js';
export * from './resources/store-credit.js';
export * from './resources/store-reviews.js';
export * from './resources/store-settings-copy.js';
export * from './resources/storefront.js';
export * from './resources/storefront-shipping.js';
export * from './resources/storefront-site.js';
export * from './resources/storefronts.js';
export * from './resources/stories-live-studio.js';
export * from './resources/story-highlights.js';
export * from './resources/supabase.js';
export * from './resources/tcg.js';
export * from './resources/tcg-competitive.js';
export * from './resources/tcg-creator.js';
export * from './resources/trade-block.js';
export * from './resources/units.js';
export * from './resources/variation-groups.js';
export * from './resources/vault-markets.js';
export * from './resources/vault-markets-pro.js';
export * from './resources/video-requests.js';
export * from './resources/video-studio.js';
export * from './resources/wallet-contexts.js';
export * from './resources/web3.js';
export * from './resources/web3-hub.js';
export * from './resources/wholesale.js';
export * from './resources/work-assignment.js';
export * from './resources/workflows.js';
export * from './resources/world.js';
export * from './resources/world-account.js';
export * from './resources/world-arcade.js';
export * from './resources/world-aurora.js';
export * from './resources/world-booths.js';
export * from './resources/world-capabilities.js';
export * from './resources/world-chests.js';
export * from './resources/world-contests.js';
export * from './resources/world-conventions.js';
export * from './resources/world-creator.js';
export * from './resources/world-fireflies.js';
export * from './resources/world-games.js';
export * from './resources/world-grails.js';
export * from './resources/world-hall.js';
export * from './resources/world-homes.js';
export * from './resources/world-hunt.js';
export * from './resources/world-kites.js';
export * from './resources/world-lanterns.js';
export * from './resources/world-live.js';
export * from './resources/world-manage.js';
export * from './resources/world-market.js';
export * from './resources/world-parties.js';
export * from './resources/world-places.js';
export * from './resources/world-provenance.js';
export * from './resources/world-spaces.js';
export * from './resources/world-staff.js';
export * from './resources/world-streets.js';
export * from './resources/world-trials.js';
export * from './resources/world-wishes.js';
export * from './resources/worlds.js';
export * from './resources/worlds-data.js';
export * from './resources/worlds-money.js';
// Their types already come through vault-markets.js; only the classes here.
export * from './resources/cbx.js';
export { VaultMarketsAdlResource } from './resources/vault-markets-adl.js';
export { VaultMarketsAgentResource } from './resources/vault-markets-agent.js';
export { VaultMarketsAlertsHubResource } from './resources/vault-markets-alerts-hub.js';
export { VaultMarketsAnalyticsResource } from './resources/vault-markets-analytics.js';
export { VaultMarketsBullionResource } from './resources/vault-markets-bullion.js';
export { VaultMarketsChannelsResource } from './resources/vault-markets-channels.js';
export { VaultMarketsCreditResource } from './resources/vault-markets-credit.js';
export { VaultMarketsCurvePoolsResource } from './resources/vault-markets-curve-pools.js';
export { VaultMarketsDepthResource } from './resources/vault-markets-depth.js';
export { VaultMarketsFloorResource } from './resources/vault-markets-floor.js';
export { VaultMarketsFollowsResource } from './resources/vault-markets-follows.js';
export { VaultMarketsGradeToVaultResource } from './resources/vault-markets-grade-to-vault.js';
export { VaultMarketsGradingResource } from './resources/vault-markets-grading.js';
export { VaultMarketsGradingOrdersResource } from './resources/vault-markets-grading-orders.js';
export { VaultMarketsHallResource } from './resources/vault-markets-hall.js';
export { VaultMarketsHealthResource } from './resources/vault-markets-health.js';
export { VaultMarketsHomeResource } from './resources/vault-markets-home.js';
export { VaultMarketsIndexResource } from './resources/vault-markets-index.js';
export { VaultMarketsInstResource } from './resources/vault-markets-inst.js';
export { VaultMarketsJointTodResource } from './resources/vault-markets-joint-tod.js';
export { VaultMarketsLiquidityResource } from './resources/vault-markets-liquidity.js';
export { VaultMarketsMarksResource } from './resources/vault-markets-marks.js';
export { VaultMarketsMmResource } from './resources/vault-markets-mm.js';
export { VaultMarketsModeResource } from './resources/vault-markets-mode.js';
export { VaultMarketsOpsResource } from './resources/vault-markets-ops.js';
export { VaultMarketsOptionsResource } from './resources/vault-markets-options.js';
export { VaultMarketsOptionsMmResource } from './resources/vault-markets-options-mm.js';
export { VaultMarketsOracleDcmResource } from './resources/vault-markets-oracle-dcm.js';
export { VaultMarketsP2pResource } from './resources/vault-markets-p2p.js';
export { VaultMarketsPaperResource } from './resources/vault-markets-paper.js';
export { VaultMarketsPmResource } from './resources/vault-markets-pm.js';
export { VaultMarketsPopReportsResource } from './resources/vault-markets-pop-reports.js';
export { VaultMarketsPredictionsResource } from './resources/vault-markets-predictions.js';
export { VaultMarketsPriceWidgetsResource } from './resources/vault-markets-price-widgets.js';
export { VaultMarketsReceiptTokensResource } from './resources/vault-markets-receipt-tokens.js';
export { VaultMarketsReportsResource } from './resources/vault-markets-reports.js';
export { VaultMarketsSetGoalsResource } from './resources/vault-markets-set-goals.js';
export { VaultMarketsSharesResource } from './resources/vault-markets-shares.js';
export { VaultMarketsSharesPlusBase } from './resources/vault-markets-shares-plus.js';
export { VaultMarketsSocialResource } from './resources/vault-markets-social.js';
export { VaultMarketsStatsResource } from './resources/vault-markets-stats.js';
export { VaultMarketsSupplyResource } from './resources/vault-markets-supply.js';
export { VaultMarketsTaxLossResource } from './resources/vault-markets-tax-loss.js';
export { VaultMarketsTitleResource } from './resources/vault-markets-title.js';
export { VaultMarketsUnitStoryResource } from './resources/vault-markets-unit-story.js';
export { VaultMarketsValuationResource } from './resources/vault-markets-valuation.js';
export { VaultMarketsVaultSuggestResource } from './resources/vault-markets-vault-suggest.js';
export { VaultMarketsWidgetResource } from './resources/vault-markets-widget.js';
export { VaultMarketsWorldResource } from './resources/vault-markets-world.js';
// The CBX sub-resources. They live in resources/cbx/ and were absent from
// this barrel as well as from the client, so nothing outside the package
// could name their types either.
export * from './resources/cbx/ads.js';
export * from './resources/cbx/credit.js';
export * from './resources/cbx/rewards.js';
export * from './resources/cbx/staking.js';
export * from './resources/cbx/wallet-payments.js';
// Offsite ads. A separate product from the cashback rails; the budget is
// denominated in CBX but networks, creative and attribution are not
// token concerns.
export * from './resources/ads.js';
export * from './resources/app-managed.js';

// COSM. Its own resource because it is its own token — minted on demand,
// backed by nothing, burned on spend. The inverse of CBX in every
// respect that matters.
export * from './resources/cosm.js';

// The DAO. Governance over the events pool, weighted by staked CBX.
export * from './resources/buyer.js';
export * from './resources/dao.js';
export { VaultMarketsOptionsProResource } from './resources/vault-markets-options-pro.js';

// The public developer-app directory + earnings read surface. App CRUD and
// secret minting stay human-only (see the resource docblock).
export * from './resources/apps.js';
export * from './resources/price-deals.js';
export * from './resources/price-depth.js';
export * from './resources/price-listings.js';
export * from './resources/price-history.js';
export * from './resources/price-lists.js';
