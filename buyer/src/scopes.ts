/**
 * The buyer scope vocabulary.
 *
 * Fine-grained on purpose. An app that reads what you bought has no automatic
 * business knowing what you earned in cashback, and one that fills a cart has
 * no business reading your comparison history — so those are separate grants
 * rather than one `buyer` scope, and a consent screen can say honestly what it
 * is asking for.
 *
 * Exported so an integration can request exactly what it needs and so tooling
 * can check a token before making a call that was always going to 403.
 */
export const BUYER_SCOPES = [
  'buyer:profile:read',
  'buyer:orders:read',
  'buyer:cart:read',
  'buyer:cart:write',
  'buyer:wishlist:read',
  'buyer:wishlist:write',
  'buyer:offers:write',
  'buyer:cashback:read',
  'buyer:cashback:write',
  'buyer:activity:read',
  'buyer:activity:write',
  'buyer:agent:write',
  'buyer:catalog:read',
  'buyer:payment-methods:read',
  'buyer:payment-methods:write',
  'buyer:home:read',
  'buyer:home:write',
  'buyer:wallet:read',
] as const;

export type BuyerScope = (typeof BUYER_SCOPES)[number];

/**
 * Which scope each method needs, so a caller can fail fast on its own token
 * rather than discovering the gap one API call at a time.
 */
export const SCOPE_BY_METHOD: Record<string, BuyerScope> = {
  'profile.get': 'buyer:profile:read',
  'orders.list': 'buyer:orders:read',
  'cart.get': 'buyer:cart:read',
  'cart.addItem': 'buyer:cart:write',
  'cart.removeItem': 'buyer:cart:write',
  'cart.quote': 'buyer:cart:read',
  'wishlists.list': 'buyer:wishlist:read',
  'wishlists.items': 'buyer:wishlist:read',
  'wishlists.create': 'buyer:wishlist:write',
  'wishlists.addItem': 'buyer:wishlist:write',
  'offers.make': 'buyer:offers:write',
  'cashback.list': 'buyer:cashback:read',
  'paymentMethods.list': 'buyer:payment-methods:read',
  'paymentMethods.setDefault': 'buyer:payment-methods:write',
  // The perks your wallets unlock (holders deals + creator perks), read only.
  'wallets.perks': 'buyer:wallet:read',
  'activity.report': 'buyer:activity:write',
  'activity.list': 'buyer:activity:read',
  'activity.preferences': 'buyer:activity:read',
  // The phone widgets' glance (phone-widget.ts); watched items also need buyer:wishlist:read.
  'phoneWidget.summary': 'buyer:orders:read',
  // The watch glance (glance.ts): any one of orders / offers / wishlist / profile read; each section needs its own.
  'glance.get': 'buyer:orders:read',
  // Your home in Crossly World (home.ts, spec WD8).
  'home.get': 'buyer:home:read',
  'home.placeable': 'buyer:home:read',
  'home.builders': 'buyer:home:read',
  'home.building': 'buyer:home:read',
  'home.update': 'buyer:home:write',
  'home.setLayout': 'buyer:home:write',
  'home.setBuilders': 'buyer:home:write',
  'home.hideGuestbookEntry': 'buyer:home:write',
  // The agent's own scope; what it does for you (agent.act) also needs that action's scope.
  'agent.sessions': 'buyer:agent:write',
  'agent.start': 'buyer:agent:write',
  'agent.get': 'buyer:agent:write',
  'agent.remove': 'buyer:agent:write',
  'agent.say': 'buyer:agent:write',
  'agent.react': 'buyer:agent:write',
  'agent.act': 'buyer:agent:write',
  // Vault Markets, read only. What you hold rides the orders grant (what you own is what you bought).
  'vaultMarkets.worth': 'buyer:orders:read',
  'vaultMarkets.holdings': 'buyer:orders:read',
  'vaultMarkets.history': 'buyer:orders:read',
  'vaultMarkets.watchlist': 'buyer:orders:read',
  'vaultMarkets.exitQuotes': 'buyer:orders:read',
  'vaultMarkets.exitQuote': 'buyer:orders:read',
  'vaultMarkets.indexes': 'buyer:catalog:read',
  'vaultMarkets.index': 'buyer:catalog:read',
  'vaultMarkets.shares': 'buyer:orders:read',
  'vaultMarkets.shareSeries': 'buyer:catalog:read',
  'vaultMarkets.shareSeriesDetail': 'buyer:catalog:read',
  'vaultMarkets.optionSeries': 'buyer:catalog:read',
  'vaultMarkets.optionChain': 'buyer:catalog:read',
  'vaultMarkets.optionImpliedVol': 'buyer:catalog:read',
  'vaultMarkets.optionPositions': 'buyer:orders:read',
  'vaultMarkets.optionStrategies': 'buyer:catalog:read',
  'vaultMarkets.optionAnalytics': 'buyer:catalog:read',
  'vaultMarkets.optionRisk': 'buyer:orders:read',
  'vaultMarkets.optionStrategyOrders': 'buyer:orders:read',
  'vaultMarkets.optionNotices': 'buyer:orders:read',
  'vaultMarkets.predictionMarkets': 'buyer:catalog:read',
  'vaultMarkets.predictionMarket': 'buyer:catalog:read',
  'vaultMarkets.predictionPositions': 'buyer:orders:read',
  'vaultMarkets.predictionBoard': 'buyer:catalog:read',
  'vaultMarkets.predictionHistory': 'buyer:catalog:read',
  'vaultMarkets.predictionEvent': 'buyer:orders:read',
  'vaultMarkets.predictionLeaderboard': 'buyer:catalog:read',
  'vaultMarkets.predictionComments': 'buyer:catalog:read',
  // Vault Shares round 14 (vault-shares-plus.ts): market data on the catalog grant, your own on the orders grant.
  'vaultMarkets.shareDrops': 'buyer:catalog:read',
  'vaultMarkets.shareBaskets': 'buyer:catalog:read',
  'vaultMarkets.shareBasket': 'buyer:catalog:read',
  'vaultMarkets.sharePriceHistory': 'buyer:catalog:read',
  'vaultMarkets.sharePerks': 'buyer:orders:read',
  'vaultMarkets.shareAutoInvest': 'buyer:orders:read',
  'vaultMarkets.shareGifts': 'buyer:orders:read',
  // Wholesale buying (W3): quotes and order sheets ride the cart grant; history and balances the orders grant.
  'wholesale.quotes': 'buyer:cart:read',
  'wholesale.requestQuote': 'buyer:cart:write',
  'wholesale.quote': 'buyer:cart:read',
  'wholesale.acceptQuote': 'buyer:cart:write',
  'wholesale.withdrawQuote': 'buyer:cart:write',
  'wholesale.orderSheets': 'buyer:cart:read',
  'wholesale.orderSheet': 'buyer:cart:read',
  'wholesale.createOrderSheet': 'buyer:cart:write',
  'wholesale.updateOrderSheet': 'buyer:cart:write',
  'wholesale.deleteOrderSheet': 'buyer:cart:write',
  'wholesale.orders': 'buyer:orders:read',
  'wholesale.reorder': 'buyer:orders:read',
  'wholesale.validateUpload': 'buyer:cart:read',
  'wholesale.cart': 'buyer:cart:read',
  'wholesale.setPoReference': 'buyer:cart:write',
  'wholesale.freightRequests': 'buyer:cart:read',
  'wholesale.requestFreightQuote': 'buyer:cart:write',
  'wholesale.applicationForm': 'buyer:catalog:read',
  'wholesale.applyToCatalog': 'buyer:cart:write',
  'wholesale.suppliers': 'buyer:orders:read',
  'wholesale.statement': 'buyer:orders:read',
  // Product passports: verifying reads the catalog; claiming records who holds the item.
  'passports.get': 'buyer:catalog:read',
  'passports.claim': 'buyer:activity:write',
  'wholesale.invoicePayQuote': 'buyer:orders:read',
  'wholesale.invoicePayLink': 'buyer:orders:read',
  // W7 buyer companies: reading rides the profile grant, changes and approvals the cart grant.
  'companies.mine': 'buyer:profile:read',
  'companies.create': 'buyer:cart:write',
  'companies.update': 'buyer:cart:write',
  'companies.setAddresses': 'buyer:cart:write',
  'companies.invite': 'buyer:cart:write',
  'companies.updateMember': 'buyer:cart:write',
  'companies.removeMember': 'buyer:cart:write',
  'companies.approvals': 'buyer:cart:read',
  'companies.requestApproval': 'buyer:cart:write',
  'companies.decideApproval': 'buyer:cart:write',
};
