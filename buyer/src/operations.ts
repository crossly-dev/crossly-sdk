/**
 * The v1 operation table and the one rule that shapes a call's arguments into path, query and body
 * (src/generated/, written by tools/ci/gen-openapi-clients.mjs from the published OpenAPI spec).
 *
 *   import { OPERATIONS, buildOperationRequest } from '@crossly/buyer-sdk/operations';
 *   const req = buildOperationRequest(OPERATIONS.listBuyerActivity, args); // { method, path, query?, body? }
 */
export {
  type ArgPlacement,
  buildOperationRequest,
  matchOperation,
  type OperationMethod,
  type OperationRequest,
  type OperationSpec,
} from './generated/operation-runtime.js';
export { type OperationId, OPERATIONS } from './generated/operations.js';
