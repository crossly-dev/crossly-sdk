/**
 * WholesaleResource — the /v1/wholesale route shapes, and that quote keeps
 * its old path.
 */
import { describe, expect, it, vi } from 'vitest';
import { createClient, WholesaleResource } from '../index.js';
import type { HttpClient } from '../client.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; query?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { http: { request } as unknown as HttpClient, calls };
}

describe('WholesaleResource', () => {
  it('store route shapes', async () => {
    const { http, calls } = makeSpy();
    const r = new WholesaleResource(http);
    await r.quote({ slug: 'tee', quantity: 12 });
    await r.updateProfile({ paymentTermsOffered: ['card', 'net_terms'] }, { idempotencyKey: 'k1' });
    await r.createCatalog({ name: 'Spring', visibility: 'private' });
    await r.addCatalogItems('c 1', [{ platformListingId: 'p1', wholesalePriceCents: 800, minOrderQuantity: 12 }]);
    await r.reorderCatalogItems('c 1', ['p2', 'p1']);
    await r.setTiers('p1', [{ minQuantity: 10, unitPriceCents: 900 }]);
    await r.listRequests({ status: 'all' });
    await r.decideRequest('r1', { decision: 'approve', groupId: 'g1' });
    await r.setTerms('b1', { netDays: 30, creditLimitCents: 500_000 });
    await r.addGroupMember('g1', { email: 'buyer@shop.com' });
    await r.listInvoices({ status: 'unpaid' });
    await r.markInvoicePaid('inv1', { method: 'check', reference: '#1042' }, { idempotencyKey: 'k2' });

    expect(calls[0]).toMatchObject({ method: 'POST', path: '/shop/wholesale/quote' });
    expect(calls[1]).toMatchObject({ method: 'PUT', path: '/v1/wholesale/profile', idempotencyKey: 'k1' });
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/wholesale/catalogs', body: { name: 'Spring' } });
    expect(calls[3]).toMatchObject({ method: 'POST', path: '/v1/wholesale/catalogs/c%201/items', body: { items: [{ platformListingId: 'p1' }] } });
    expect(calls[4]).toMatchObject({ method: 'PUT', path: '/v1/wholesale/catalogs/c%201/items/order', body: { platformListingIds: ['p2', 'p1'] } });
    expect(calls[5]).toMatchObject({ method: 'PUT', path: '/v1/wholesale/listings/p1/tiers', body: { tiers: [{ minQuantity: 10 }] } });
    expect(calls[6]).toMatchObject({ method: 'GET', path: '/v1/wholesale/requests', query: { status: 'all' } });
    expect(calls[7]).toMatchObject({ method: 'POST', path: '/v1/wholesale/requests/r1/decide', body: { decision: 'approve' } });
    expect(calls[8]).toMatchObject({ method: 'PUT', path: '/v1/wholesale/buyers/b1/terms', body: { netDays: 30 } });
    expect(calls[9]).toMatchObject({ method: 'POST', path: '/v1/wholesale/groups/g1/members', body: { email: 'buyer@shop.com' } });
    expect(calls[10]).toMatchObject({ method: 'GET', path: '/v1/wholesale/invoices', query: { status: 'unpaid' } });
    expect(calls[11]).toMatchObject({ method: 'POST', path: '/v1/wholesale/invoices/inv1/mark-paid', body: { method: 'check' }, idempotencyKey: 'k2' });
  });

  it('is on the client', () => {
    const client = createClient({ pat: 'crossly_pat_test', fetch: vi.fn() });
    expect(client.wholesale).toBeInstanceOf(WholesaleResource);
  });
});

describe('WholesaleResource vault-sourced items', () => {
  it('sends the source with the item', async () => {
    const { http, calls } = makeSpy();
    await new WholesaleResource(http).addCatalogItems('c1', [{ platformListingId: 'p1', source: 'vault' }]);
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/v1/wholesale/catalogs/c1/items', body: { items: [{ platformListingId: 'p1', source: 'vault' }] } });
  });
});
