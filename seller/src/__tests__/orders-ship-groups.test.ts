import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { OrdersResource } from '../index.js';

describe('orders.shipGroups (ship together)', () => {
  it('lists, reads and buys one label over /v1', async () => {
    const calls: unknown[] = [];
    const http = { request: vi.fn(async (o: unknown) => (calls.push(o), {})) } as unknown as HttpClient;
    const groups = new OrdersResource(http).shipGroups;
    await groups.list();
    await groups.get('a-0123456789abcdef');
    await groups.buyLabel('a-0123456789abcdef', { rateId: 'r1', refundShipping: true }, { idempotencyKey: 'k1' });
    expect(calls).toEqual([
      { method: 'GET', path: '/v1/orders/ship-groups' },
      { method: 'GET', path: '/v1/orders/ship-groups/a-0123456789abcdef' },
      {
        method: 'POST',
        path: '/v1/orders/ship-groups/a-0123456789abcdef/label',
        body: { rateId: 'r1', refundShipping: true },
        idempotencyKey: 'k1',
      },
    ]);
  });
});
