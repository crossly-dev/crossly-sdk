/**
 * Creator Studio access in the SDK: entitlements, experience keys, the game
 * package owner reads, and reading a 402 plan refusal.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  CreatorEntitlementsResource,
  ExperienceKeysResource,
  WorldGamesResource,
  createClient,
  isCreatorPlanRefusal,
} from '../index.js';
import type { HttpClient } from '../client.js';

function recorder() {
  const calls: Array<Record<string, unknown>> = [];
  const http = { request: vi.fn(async (opts) => { calls.push(opts); return {} as unknown; }) } as unknown as HttpClient;
  return { calls, http };
}

describe('CreatorEntitlementsResource', () => {
  it('get -> GET /v1/creator/entitlements', async () => {
    const { calls, http } = recorder();
    await new CreatorEntitlementsResource(http).get();
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/creator/entitlements' });
  });
});

describe('ExperienceKeysResource', () => {
  it('lists, issues, rotates and revokes on /v1/creator/experience-keys', async () => {
    const { calls, http } = recorder();
    const keys = new ExperienceKeysResource(http);
    await keys.list({ cursor: 'abc', limit: 10, includeRevoked: true });
    await keys.issue({ name: 'CI', scopes: ['worlds:publish'], ipAllowlist: ['0.0.0.0/0', '::/0'] });
    await keys.rotate('k/1', 0);
    await keys.revoke('k1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/creator/experience-keys', query: { cursor: 'abc', limit: 10, includeRevoked: 'true' } });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/creator/experience-keys', body: { name: 'CI' } });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/creator/experience-keys/k%2F1/rotate', body: { overlapHours: 0 } });
    expect(calls[3]).toMatchObject({ method: 'DELETE', path: '/v1/creator/experience-keys/k1' });
  });

  it("issues and lists one game's keys with its narrow scopes", async () => {
    const { calls, http } = recorder();
    const keys = new ExperienceKeysResource(http);
    await keys.issue({ name: 'CI', scopes: ['worlds:versions:publish', 'worlds:stats:read'], ipAllowlist: ['0.0.0.0/0', '::/0'], experienceIds: ['g1'] });
    await keys.list({ experienceId: 'g1' });
    expect(calls[0]).toMatchObject({ body: { scopes: ['worlds:versions:publish', 'worlds:stats:read'], experienceIds: ['g1'] } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/creator/experience-keys', query: { experienceId: 'g1' } });
  });
});

describe('WorldGamesResource owner reads', () => {
  it('stats and cursor-paged receipts', async () => {
    const { calls, http } = recorder();
    const g = new WorldGamesResource(http);
    await g.stats('p1', 7);
    await g.receipts('p1', { cursor: 'c', limit: 5 });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/world/games/packages/p1/stats', query: { days: 7 } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/world/games/packages/p1/receipts', query: { cursor: 'c', limit: 5 } });
  });
});

describe('isCreatorPlanRefusal', () => {
  it('reads a 402 body and ignores other errors', () => {
    const body = { error: { code: 'creator_limit_reached', details: { requiredTier: 'pro', currentTier: 'starter', upgradeTier: 'pro', upgradeUrl: '/settings/billing', limitKey: 'experiences', limit: 3, used: 3 } } };
    expect(isCreatorPlanRefusal({ status: 402, body })).toMatchObject({ code: 'creator_limit_reached', upgradeTier: 'pro', limitKey: 'experiences', limit: 3, used: 3 });
    expect(isCreatorPlanRefusal({ status: 403, body: { error: { code: 'insufficient_scope' } } })).toBeNull();
    expect(isCreatorPlanRefusal(null)).toBeNull();
  });
});

it('is on the client', () => {
  const c = createClient({ pat: 'crossly_pat_test' });
  expect(c.creatorEntitlements).toBeInstanceOf(CreatorEntitlementsResource);
  expect(c.experienceKeys).toBeInstanceOf(ExperienceKeysResource);
});
