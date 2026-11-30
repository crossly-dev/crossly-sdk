/**
 * Errors from the Crossly Buyer API.
 *
 * The wire envelope is the same as the seller API's —
 * `{ error: { code, message, details }, correlationId }` — but the classes are
 * distinct so a host that talks to BOTH APIs can tell which one failed from
 * the error alone, rather than from whichever call it thinks it made.
 *
 * The fields (`status`, `code`, `details`, `body`, `retryAfterSeconds`) live on
 * the base class the seller SDK's errors share (./transport).
 */
import { CrosslyApiErrorBase, CrosslyConfigErrorBase, type CrosslyErrorPayload } from './transport/index.js';

export type { CrosslyErrorPayload } from './transport/index.js';

export class CrosslyBuyerAPIError extends CrosslyApiErrorBase {
  constructor(status: number, payload: CrosslyErrorPayload, body?: unknown, retryAfterSeconds?: number) {
    super(status, payload, body, retryAfterSeconds);
    this.name = 'CrosslyBuyerAPIError';
  }

  /**
   * True when the call failed because the token lacks a scope, as opposed to
   * being invalid.
   *
   * Worth branching on: the fix for a missing scope is to re-authorise with a
   * wider consent screen, which is a different action from "log in again", and
   * the buyer scopes are deliberately fine-grained enough that hitting this is
   * normal rather than exceptional.
   */
  get isMissingScope(): boolean {
    return this.status === 403 && /scope/i.test(this.code + ' ' + this.message);
  }
}

/** Thrown when the SDK is misconfigured — missing or wrong-kind token. */
export class CrosslyBuyerConfigError extends CrosslyConfigErrorBase {
  constructor(message: string) {
    super(message);
    this.name = 'CrosslyBuyerConfigError';
  }
}
