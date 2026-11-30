/**
 * Shared types for the resources in this directory.
 *
 * They came from the seller SDK's buyer surface (`@crossly/sdk`
 * `client.buyer.*`, deprecated there), which wrote them against its own
 * `HttpClient`. Here that name is the buyer client: the request shape is the
 * same, so each file moved over with one import line changed.
 */
export type { BuyerHttpClient as HttpClient } from '../client.js';
export type { JsonObject, PaginationParams } from '../types.js';
export type { IdempotencyOpts } from '../resources.js';
