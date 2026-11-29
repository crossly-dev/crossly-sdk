/**
 * Location policies in the SDK: reference.metros / postal,
 * policyPresets.checkLocation and policyPresets.management.list / set hit the
 * documented /v1 paths; the geo types reach the package entry through
 * public-exports.ts; the buyer noShipReason knows the three new reasons.
 */
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  createClient,
  PolicyManagementResource,
  PolicyPresetsResource,
  ReferenceResource,
  type LocationCheckResult,
  type LocationRule,
  type LocationRules,
  type Metro,
  type PostalLookup,
  type StorefrontShippingPolicy,
} from '../index.js';
import type { HttpClient } from '../client.js';
import type { ListingShipping } from '../resources/buyer/types.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: unknown; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('ReferenceResource: metros + postal', () => {
  it('route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new ReferenceResource(http);
    await r.metros({ q: 'New York', limit: 5 });
    await r.postal('GB', 'SW1A 1AA');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/reference/metros', query: { q: 'New York', limit: 5 } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/reference/postal/GB/SW1A%201AA' });
  });
});

describe('PolicyPresetsResource: checkLocation + management', () => {
  it('checkLocation POSTs the draft and addresses', async () => {
    const { http, calls } = makeSpy();
    const r = new PolicyPresetsResource(http);
    const rules: LocationRules = {
      version: 1,
      include: [{ kind: 'country', country: 'US' }],
      exclude: [{ kind: 'group', group: 'US_AK_HI' }, { kind: 'address_class', class: 'po_box' }],
      onUnsupported: 'closest',
    };
    await r.checkLocation({
      policy: { handlingTimeDays: 1, locationRules: rules },
      address: { country: 'US', zip: '99501' },
      consolidateVia: { country: 'US', state: 'NJ', zip: '07001' },
    });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/geo/location-check',
      body: { address: { country: 'US', zip: '99501' }, consolidateVia: { state: 'NJ' } },
    });
  });

  it('management.list / set', async () => {
    const { http, calls } = makeSpy();
    const r = new PolicyPresetsResource(http);
    expect(r.management).toBeInstanceOf(PolicyManagementResource);
    await r.management.list();
    await r.management.set('conn 1', true, { idempotencyKey: 'k-1' });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/connections/policy-management' });
    expect(calls[1]).toMatchObject({
      method: 'PUT',
      path: '/v1/connections/policy-management/conn%201',
      body: { managed: true },
      idempotencyKey: 'k-1',
    });
  });

  it('is attached to the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.policyPresets.management).toBeInstanceOf(PolicyManagementResource);
    expect(typeof client.reference.metros).toBe('function');
    expect(typeof client.reference.postal).toBe('function');
  });
});

describe('types', () => {
  it('geo types come from the package entry via public-exports.ts', () => {
    const src = readFileSync(fileURLToPath(new URL('../public-exports.ts', import.meta.url)), 'utf8');
    // Read the geo-types export block whatever its line wrapping (Prettier reflows it).
    const block = /export type \{([^}]*)\} from '\.\/resources\/geo-types\.js'/.exec(src)?.[1] ?? '';
    for (const name of ['LocationRule', 'LocationRules', 'Metro', 'MetroList', 'MetroStatus', 'PostalLookup']) {
      expect(block).toMatch(new RegExp(`\\b${name}\\b`));
    }
    expectTypeOf<Metro>().toHaveProperty('zipCount');
    expectTypeOf<PostalLookup>().toHaveProperty('metroStatus');
    expectTypeOf<LocationCheckResult>().toHaveProperty('partial');
    expectTypeOf<{ kind: 'metro'; level: 'csa'; code: string }>().toMatchTypeOf<LocationRule>();
    expectTypeOf<StorefrontShippingPolicy['locationRules']>().toEqualTypeOf<LocationRules | undefined>();
  });

  it('noShipReason includes the three new reasons', () => {
    const reasons: Array<ListingShipping['noShipReason']> = ['excluded_location', 'outside_ship_area', 'postal_required'];
    expect(reasons).toHaveLength(3);
    expectTypeOf<'excluded_location'>().toMatchTypeOf<ListingShipping['noShipReason']>();
    expectTypeOf<'outside_ship_area'>().toMatchTypeOf<ListingShipping['noShipReason']>();
    expectTypeOf<'postal_required'>().toMatchTypeOf<ListingShipping['noShipReason']>();
    const src = readFileSync(fileURLToPath(new URL('../resources/buyer/types.ts', import.meta.url)), 'utf8');
    for (const r of ['excluded_location', 'outside_ship_area', 'postal_required']) expect(src).toContain(`'${r}'`);
  });
});
