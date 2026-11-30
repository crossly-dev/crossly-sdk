/**
 * Structured error envelope from the Crossly API.
 *
 * Server responses on 4xx/5xx look like:
 *   { "error": { "code": "rate_limited", "message": "...", "details": {...} } }
 *
 * We wrap that into a `CrosslyAPIError` so callers can branch on `code`
 * (stable across versions) and surface `message` to end-users.
 *
 * The fields (`status`, `code`, `details`, `body`, `retryAfterSeconds`) live on
 * the base class the buyer SDK's errors share (./transport); the classes stay
 * distinct so a host that talks to both APIs can tell which one failed.
 */
import { CrosslyApiErrorBase, CrosslyConfigErrorBase, type CrosslyErrorPayload } from './transport/index.js';

export type { CrosslyErrorPayload } from './transport/index.js';

export class CrosslyAPIError extends CrosslyApiErrorBase {
  constructor(status: number, payload: CrosslyErrorPayload, body?: unknown, retryAfterSeconds?: number) {
    super(status, payload, body, retryAfterSeconds);
    this.name = 'CrosslyAPIError';
  }
}

/** Thrown when the SDK is misconfigured (e.g. missing/malformed PAT). */
export class CrosslyConfigError extends CrosslyConfigErrorBase {
  constructor(message: string) {
    super(message);
    this.name = 'CrosslyConfigError';
  }
}
