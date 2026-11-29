/**
 * buyer.cart (resources/buyer/cart.ts) maps the /v1 cart routes, and the option a buyer picks on a listing with
 * options (`ListingDetail.variants[].id`) rides on both `cart.add` and `buy`.
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { BuyerResource } from '../resources/buyer.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; body?: unknown; idempotencyKey?: string }> = [];
  const request = vi.fn(async (opts) => {
    calls.push(opts);
    return {} as unknown;
  });
  return { buyer: new BuyerResource({ request } as unknown as HttpClient), calls };
}

describe('buyer.cart', () => {
  it('get / add / remove hit the v1 cart routes', async () => {
    const { buyer, calls } = makeSpy();
    await buyer.cart.get();
    await buyer.cart.add({ listingSlug: 'tee-abc', quantity: 2, listingVariantId: 'v-m' });
    await buyer.cart.remove('ci 1');
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'GET /v1/buyer/cart',
      'POST /v1/buyer/cart/items',
      'DELETE /v1/buyer/cart/items/ci%201',
    ]);
    expect(calls[1]!.body).toEqual({ listingSlug: 'tee-abc', quantity: 2, listingVariantId: 'v-m' });
  });
});

describe('buyer.buy with an option', () => {
  it('sends listingVariantId to /v1/buyer/checkout', async () => {
    const { buyer, calls } = makeSpy();
    await buyer.buy(
      { listingSlug: 'tee-abc', listingVariantId: 'v-m', paymentMethodId: 'pm_1' },
      { idempotencyKey: 'k1' },
    );
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/v1/buyer/checkout',
      body: { listingSlug: 'tee-abc', listingVariantId: 'v-m', paymentMethodId: 'pm_1' },
      idempotencyKey: 'k1',
    });
  });
});
