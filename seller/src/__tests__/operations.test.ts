/**
 * The generated operation table (src/generated/operations.ts) and the one rule that shapes a call's arguments
 * (src/generated/operation-runtime.ts, copied from tools/ci/openapi-clients/operation-runtime.ts), through the
 * `@crossly/sdk/operations` entry.
 */
import { describe, expect, it } from 'vitest';
import type { ApiOperationId, ApiResponse } from '../api-types.js';
import { buildOperationRequest, matchOperation, type OperationSpec, OPERATIONS } from '../operations.js';

const TABLE = {
  getThing: { method: 'GET', path: '/v1/things/{id}', pathParams: ['id'], query: [], body: false, args: 'query' },
  thingStats: { method: 'GET', path: '/v1/things/stats', pathParams: [], query: [], body: false, args: 'query' },
  moveThing: {
    method: 'POST',
    path: '/v1/things/{id}/move/{slot}',
    pathParams: ['id', 'slot'],
    query: ['dryRun'],
    body: true,
    args: 'body',
  },
  dropThing: { method: 'DELETE', path: '/v1/things/{id}', pathParams: ['id'], query: [], body: false, args: 'query' },
} satisfies Record<string, OperationSpec>;

describe('buildOperationRequest', () => {
  it('puts path params in the path (encoded) and the rest of a GET in the query', () => {
    expect(buildOperationRequest(TABLE.getThing, { id: 'a/b c', expand: 'x' })).toEqual({
      method: 'GET',
      path: '/v1/things/a%2Fb%20c',
      query: { expand: 'x' },
    });
    expect(buildOperationRequest(TABLE.thingStats)).toEqual({ method: 'GET', path: '/v1/things/stats' });
  });

  it('splits a body call: declared query params to the query, everything else to the body', () => {
    expect(buildOperationRequest(TABLE.moveThing, { id: 7, slot: 'b', dryRun: true, note: 'hi' })).toEqual({
      method: 'POST',
      path: '/v1/things/7/move/b',
      query: { dryRun: true },
      body: { note: 'hi' },
    });
    expect(buildOperationRequest(TABLE.moveThing, { id: 1, slot: 2 })).toEqual({
      method: 'POST',
      path: '/v1/things/1/move/2',
      body: {},
    });
  });

  it('never sends a request with a missing path parameter', () => {
    expect(() => buildOperationRequest(TABLE.moveThing, { id: 1 })).toThrow(/missing path parameter "slot"/);
    expect(() => buildOperationRequest(TABLE.getThing, { id: '' })).toThrow(TypeError);
  });

  it('does not mutate the caller args', () => {
    const args = { id: 'x', q: 1 };
    buildOperationRequest(TABLE.dropThing, args);
    expect(args).toEqual({ id: 'x', q: 1 });
  });
});

describe('matchOperation', () => {
  it('picks the template with the most literal segments, like the router', () => {
    expect(matchOperation(TABLE, 'GET', '/v1/things/stats')).toBe('thingStats');
    expect(matchOperation(TABLE, 'GET', '/v1/things/abc?x=1')).toBe('getThing');
    expect(matchOperation(TABLE, 'DELETE', '/v1/things/abc')).toBe('dropThing');
    expect(matchOperation(TABLE, 'POST', '/v1/things/abc/move/1')).toBe('moveThing');
    expect(matchOperation(TABLE, 'PATCH', '/v1/things/abc')).toBeUndefined();
    expect(matchOperation(TABLE, 'GET', '/v1/nope')).toBeUndefined();
  });
});

describe('the generated seller table', () => {
  it('is keyed by operationId and agrees with its own templates', () => {
    const ids = Object.keys(OPERATIONS);
    expect(ids.length).toBeGreaterThan(100);
    for (const id of ids) {
      const op: OperationSpec = OPERATIONS[id as keyof typeof OPERATIONS];
      expect(op.path.startsWith('/v1/'), id).toBe(true);
      expect(op.pathParams, id).toEqual([...op.path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]));
      expect(op.args, id).toBe(op.method === 'GET' || (op.method === 'DELETE' && !op.body) ? 'query' : 'body');
    }
  });

  it('routes a concrete inventory call to its operation', () => {
    expect(matchOperation(OPERATIONS, 'GET', '/v1/inventory/aging')).toBe('getInventoryAging');
    expect(matchOperation(OPERATIONS, 'GET', '/v1/inventory/3f2a')).toBe('getInventory');
  });

  it('types a response from the generated wire types', () => {
    const id: ApiOperationId = 'getInventory';
    const shape: ApiResponse<'getVaultMarketFeeQuote'> | null = null;
    expect(id).toBe('getInventory');
    expect(shape).toBeNull();
  });
});
