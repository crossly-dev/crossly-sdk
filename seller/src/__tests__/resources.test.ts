/**
 * Resource-shape invariants — each resource method must call HttpClient
 * with the documented URL + HTTP method. This is the compile-time
 * "matches server route" pin: if a route moves on the server, the SDK
 * ships broken until this test is updated.
 *
 * We spy on `http.request` and assert the shape of the request object
 * without ever making a network call.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  AccountResource,
  ActionLogResource,
  CustomersResource,
  GradingResource,
  ImportsResource,
  InventoryResource,
  ListingsResource,
  OrdersResource,
  PoliciesResource,
  PolicyPresetsResource,
  ReturnsResource,
  SalesResource,
  UnitsResource,
} from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy(): {
  http: HttpClient;
  calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }>;
} {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  // Only `.request` is used by the resources — cast to satisfy the type.
  const http = { request } as unknown as HttpClient;
  return { http, calls };
}

describe('InventoryResource', () => {
  it('list → GET /v1/inventory with query params', async () => {
    const { http, calls } = makeSpy();
    const r = new InventoryResource(http);
    await r.list({ search: 'nike', status: 'active' });
    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/inventory',
      query: { search: 'nike', status: 'active' },
    });
  });

  it('get(id) → GET /v1/inventory/:id (id url-encoded)', async () => {
    const { http, calls } = makeSpy();
    await new InventoryResource(http).get('abc def');
    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/inventory/abc%20def',
    });
  });

  it('create → POST /v1/inventory with body + idempotency-key', async () => {
    const { http, calls } = makeSpy();
    await new InventoryResource(http).create({ title: 't' }, { idempotencyKey: 'idem-1' });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory',
      body: { title: 't' },
      idempotencyKey: 'idem-1',
    });
  });

  it('update(id) → PATCH /v1/inventory/:id', async () => {
    const { http, calls } = makeSpy();
    await new InventoryResource(http).update('id1', { title: 'x' });
    expect(calls[0]).toMatchObject({ method: 'PATCH', path: '/v1/inventory/id1' });
  });

  it('archive(id) → DELETE /v1/inventory/:id', async () => {
    const { http, calls } = makeSpy();
    await new InventoryResource(http).archive('id1');
    expect(calls[0]).toMatchObject({ method: 'DELETE', path: '/v1/inventory/id1' });
  });

  it('facets / ids / labels are GETs', async () => {
    const { http, calls } = makeSpy();
    const r = new InventoryResource(http);
    await r.facets(); await r.ids({ status: 'active' }); await r.labels();
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/facets' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/inventory/ids' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/inventory/labels' });
  });
});

describe('ListingsResource', () => {
  it('list / get / create / update / delist route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingsResource(http);
    await r.list({ status: 'active' });
    await r.get('l1');
    await r.create({ inventoryItemId: 'i1', platforms: ['poshmark'] });
    await r.update('l1', { price: 10 });
    await r.delist('l1', { platforms: ['poshmark'] });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/listings' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/listings/l1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/listings' });
    expect(calls[3]).toMatchObject({ method: 'PATCH', path: '/v1/listings/l1' });
    expect(calls[4]).toMatchObject({
      method: 'DELETE',
      path: '/v1/listings/l1',
      query: { platforms: ['poshmark'] },
    });
  });

  it('bulk-* endpoints all POST to the right paths', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingsResource(http);
    await r.bulkRelist({});
    await r.bulkCrosspost({});
    await r.bulkCrosspostPreflight({});
    await r.bulkDelist({});
    await r.bulkDelete({});
    await r.bulkUpdate({});
    await r.bulkCheckStatus({});
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /v1/listings/bulk-relist',
      'POST /v1/listings/bulk-crosspost',
      'POST /v1/listings/bulk-crosspost/preflight',
      'POST /v1/listings/bulk-delist',
      'POST /v1/listings/bulk-delete',
      'POST /v1/listings/bulk-update',
      'POST /v1/listings/bulk-check-status',
    ]);
  });

  it('bulkUpdateRows sends the rows variant of bulk-update', async () => {
    const { http, calls } = makeSpy();
    const r = new ListingsResource(http);
    const rows = [{ id: 'l1', fields: { price: { action: 'set', value: 12 } } }];
    await r.bulkUpdateRows(rows, { idempotencyKey: 'k1' });
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/listings/bulk-update', body: { rows }, idempotencyKey: 'k1' });
  });
});

describe('OrdersResource', () => {
  it('list / get / submitTracking / refund', async () => {
    const { http, calls } = makeSpy();
    const r = new OrdersResource(http);
    await r.list({ status: 'pending' });
    await r.get('o1');
    await r.submitTracking('o1', { trackingNumber: '1Z', carrier: 'ups' });
    await r.refund('o1', { amount: 5 });
    await r.counts();
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/orders' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/orders/o1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/orders/o1/tracking' });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/orders/o1/refund' });
    expect(calls[4]).toMatchObject({ method: 'GET', path: '/v1/orders/counts' });
  });

  it('voidLabel → POST /v1/orders/:id/label/void, idempotency key passed through', async () => {
    const { http, calls } = makeSpy();
    await new OrdersResource(http).voidLabel('o 1', { idempotencyKey: 'k1' });
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/orders/o%201/label/void', idempotencyKey: 'k1' });
  });
});

describe('SalesResource', () => {
  it('list / bulkDelete', async () => {
    const { http, calls } = makeSpy();
    const r = new SalesResource(http);
    await r.list({});
    await r.bulkDelete(['s1', 's2']);
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/sales' });
    expect(calls[1]).toMatchObject({
      method: 'POST',
      path: '/v1/sales/bulk-delete',
      body: { ids: ['s1', 's2'] },
    });
  });
});

describe('ReturnsResource', () => {
  it('CRUD paths', async () => {
    const { http, calls } = makeSpy();
    const r = new ReturnsResource(http);
    await r.list({ status: 'open' });
    await r.get('r1');
    await r.create({ orderId: 'o1' });
    await r.update('r1', { status: 'resolved' });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/returns' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/returns/r1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/returns' });
    expect(calls[3]).toMatchObject({ method: 'PATCH', path: '/v1/returns/r1' });
  });

  it('refund quote and return label paths', async () => {
    const { http, calls } = makeSpy();
    const r = new ReturnsResource(http);
    await r.refundQuote('r1');
    await r.buyLabel('r1', { sendToBuyer: true }, { idempotencyKey: 'k1' });
    await r.sendLabel('r1');
    await r.create({ orderId: 'o1', reasonCode: 'wrong_size', refundOnReceipt: true });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/returns/r1/refund-quote' });
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/returns/r1/label', body: { sendToBuyer: true }, idempotencyKey: 'k1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/returns/r1/label/send' });
    expect(calls[3]).toMatchObject({ body: { orderId: 'o1', reasonCode: 'wrong_size', refundOnReceipt: true } });
  });

  it('backToSelling reads the next steps of one return', async () => {
    const { http, calls } = makeSpy();
    await new ReturnsResource(http).backToSelling('r 1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/returns/r%201/back-to-selling' });
  });
});

describe('CustomersResource', () => {
  it('list / get(handle) / bulkDelete / bulkExport', async () => {
    const { http, calls } = makeSpy();
    const r = new CustomersResource(http);
    await r.list({});
    await r.get('spooky/handle');
    await r.bulkDelete(['a', 'b']);
    await r.bulkExport(['a', 'b']);
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/customers' });
    // Handle must be url-encoded so slashes don't collide with route params.
    expect(calls[1]).toMatchObject({
      method: 'GET',
      path: '/v1/customers/spooky%2Fhandle',
    });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/customers/bulk-delete',
      body: { handles: ['a', 'b'] },
    });
    expect(calls[3]).toMatchObject({
      method: 'POST',
      path: '/v1/customers/bulk-export',
      body: { handles: ['a', 'b'] },
    });
  });
});

describe('ImportsResource', () => {
  it('list / get / start', async () => {
    const { http, calls } = makeSpy();
    const r = new ImportsResource(http);
    await r.list();
    await r.get('imp1');
    await r.start({ platform: 'ebay' as never });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/imports' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/imports/imp1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/imports' });
  });

  it('competitor posts the export with its tool and dry-run flag', async () => {
    const { http, calls } = makeSpy();
    await new ImportsResource(http).competitor({ csv: 'Title,Price\nA,1', tool: 'vendoo', dryRun: true }, { idempotencyKey: 'k1' });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/imports/competitor',
      body: { csv: 'Title,Price\nA,1', tool: 'vendoo', dryRun: true },
      idempotencyKey: 'k1',
    });
  });
});

describe('ActionLogResource', () => {
  it('list / facets / get / calls route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new ActionLogResource(http);
    await r.list({ platform: 'poshmark', status: 'failure', limit: 10 });
    await r.facets();
    await r.get('evt 1');
    await r.calls('evt 1');
    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/action-log',
      query: { platform: 'poshmark', status: 'failure', limit: 10 },
    });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/action-log/facets' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/action-log/evt%201' });
    expect(calls[3]).toMatchObject({ method: 'GET', path: '/v1/action-log/evt%201/calls' });
  });
});

describe('PolicyPresetsResource', () => {
  it('list / create / update / delete route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new PolicyPresetsResource(http);
    await r.list({ kind: 'return' });
    await r.create({ kind: 'shipping', name: 'Free ship', policy: { free: true } }, { idempotencyKey: 'idem-1' });
    await r.update('pp 1', { name: 'renamed', isDefault: true });
    await r.delete('pp 1');
    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/policy-presets',
      query: { kind: 'return' },
    });
    expect(calls[1]).toMatchObject({
      method: 'POST',
      path: '/v1/policy-presets',
      body: { kind: 'shipping', name: 'Free ship', policy: { free: true } },
      idempotencyKey: 'idem-1',
    });
    // id must be url-encoded.
    expect(calls[2]).toMatchObject({
      method: 'PATCH',
      path: '/v1/policy-presets/pp%201',
      body: { name: 'renamed', isDefault: true },
    });
    expect(calls[3]).toMatchObject({ method: 'DELETE', path: '/v1/policy-presets/pp%201' });
  });
});

describe('PolicyPresetsResource — detail, applications, duplicate, pricing', () => {
  it('get / accounts / setApplications / duplicate route shapes, and the pricing kind', async () => {
    const { http, calls } = makeSpy();
    const r = new PolicyPresetsResource(http);
    await r.list({ kind: 'pricing' });
    await r.get('pp 1');
    await r.accounts();
    await r.setApplications(
      'pp 1',
      { applications: [{ platform: 'ebay', connectionId: 'c1', mode: 'marketplace', isDefault: true, marketplacePolicyId: 'f1' }] },
      { idempotencyKey: 'idem-2' },
    );
    await r.duplicate('pp 1');
    await r.create({ kind: 'pricing', name: 'eBay +10%', policy: { adjustPercent: 10, rounding: '99', categories: [] } });
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/policy-presets', query: { kind: 'pricing' } });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/policy-presets/pp%201' });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/policy-presets/accounts' });
    expect(calls[3]).toMatchObject({
      method: 'PUT',
      path: '/v1/policy-presets/pp%201/applications',
      body: { applications: [{ platform: 'ebay', connectionId: 'c1', mode: 'marketplace', isDefault: true, marketplacePolicyId: 'f1' }] },
      idempotencyKey: 'idem-2',
    });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/policy-presets/pp%201/duplicate' });
    expect(calls[5]).toMatchObject({ method: 'POST', path: '/v1/policy-presets', body: { kind: 'pricing', name: 'eBay +10%' } });
  });
});

describe('PoliciesResource — general (vacation)', () => {
  it('get / set route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new PoliciesResource(http);
    await r.general.get();
    await r.general.set(
      { vacation: { enabled: true, scope: 'accounts', accounts: [{ platform: 'poshmark', accountSlot: 1 }], actions: { closeShop: false } } },
      { idempotencyKey: 'idem-3' },
    );
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/policies/general' });
    expect(calls[1]).toMatchObject({
      method: 'PUT',
      path: '/v1/policies/general',
      body: { vacation: { enabled: true, scope: 'accounts', accounts: [{ platform: 'poshmark', accountSlot: 1 }], actions: { closeShop: false } } },
      idempotencyKey: 'idem-3',
    });
  });
});

describe('AccountResource — imported from index re-export', () => {
  it('resource class is constructable with a spy', () => {
    const { http } = makeSpy();
    const r = new AccountResource(http);
    expect(r).toBeInstanceOf(AccountResource);
  });
});

describe('UnitsResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new UnitsResource(http);
    await r.listForItem('item 1');
    await r.listForOrder('ord 1');
    await r.record('item 1', { value: 'SN-1234', namespace: 'serial' }, { idempotencyKey: 'idem-9' });
    await r.lookup({ value: 'SN-1234' });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/item%201/units' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/orders/ord%201/units' });
    expect(calls[2]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory/item%201/units/identifiers',
      body: { value: 'SN-1234', namespace: 'serial' },
      idempotencyKey: 'idem-9',
    });
    expect(calls[3]).toMatchObject({
      method: 'POST',
      path: '/v1/inventory/units/lookup',
      body: { value: 'SN-1234' },
    });
  });

  it('searches units with only the filters given', async () => {
    const { http, calls } = makeSpy();
    const r = new UnitsResource(http);
    await r.search();
    await r.search({ q: 'SN-12', status: 'returned', limit: 20, offset: 40, itemId: undefined });

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/inventory/units', query: undefined });
    expect(calls[1]).toMatchObject({
      method: 'GET',
      path: '/v1/inventory/units',
      query: { q: 'SN-12', status: 'returned', limit: '20', offset: '40' },
    });
  });
});

describe('GradingResource', () => {
  it('maps each method onto its v1 route, url-encoding ids', async () => {
    const { http, calls } = makeSpy();
    const r = new GradingResource(http);
    await r.listRuns();
    await r.listSubmissions({ active: true });
    await r.worth('item 1');
    await r.reserve('run 1', { title: 'Charizard', declaredValueCents: 5000 }, { idempotencyKey: 'card-1' });
    await r.cancel('sub 1');
    await r.markShipped('sub 1', { tracking: '9400' });

    await r.verifyCert({ graderSlug: 'psa', certNumber: '12345678' });
    await r.rateCard();

    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/grading/runs' });
    expect(calls[1]).toMatchObject({ method: 'GET', path: '/v1/grading/submissions', query: { active: '1' } });
    expect(calls[2]).toMatchObject({ method: 'GET', path: '/v1/grading/worth/item%201' });
    expect(calls[3]).toMatchObject({
      method: 'POST',
      path: '/v1/grading/runs/run%201/reserve',
      body: { title: 'Charizard', declaredValueCents: 5000 },
      idempotencyKey: 'card-1',
    });
    expect(calls[4]).toMatchObject({ method: 'POST', path: '/v1/grading/submissions/sub%201/cancel' });
    expect(calls[5]).toMatchObject({ method: 'POST', path: '/v1/grading/submissions/sub%201/shipped', body: { tracking: '9400' } });
    expect(calls[6]).toMatchObject({ method: 'POST', path: '/v1/grading/verify-cert' });
    expect(calls[7]).toMatchObject({ method: 'GET', path: '/v1/grading/rate-card' });
    // Direct grading was removed: no SDK method reaches its 410-only paths.
    expect(calls.some((c) => String(c.path).includes('/grading/direct') || String(c.path).endsWith('/result'))).toBe(false);
    expect('createDirect' in r).toBe(false);
  });
});
