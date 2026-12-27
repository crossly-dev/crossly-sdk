/**
 * AppsResource is the public app directories (list/get), a developer reading
 * their own app's revenue-share earnings, the developer's own directory
 * PROFILE + listing toggle, and their stores' apps (spec DV1: mine, mineOne,
 * register, update, setStore). It is on the client, and it offers NO verb that
 * rotates a secret or deletes an app: that stays human-only in Settings › API & developers › OAuth apps.
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import { AppsResource, createClient } from '../index.js';

function makeSpy() {
  const calls: Array<{ method: string; path: string; query?: unknown }> = [];
  const http = {
    request: vi.fn(async (opts) => {
      calls.push(opts);
      return {} as unknown;
    }),
  } as unknown as HttpClient;
  return { http, calls };
}

describe('AppsResource', () => {
  it('list -> GET /v1/apps with query params', async () => {
    const { http, calls } = makeSpy();
    await new AppsResource(http).list({ category: 'analytics', q: 'repricer', limit: 10, cursor: 'c1' });
    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/apps',
      query: { category: 'analytics', q: 'repricer', limit: 10, cursor: 'c1' },
    });
  });

  it('get(clientId) -> GET /v1/apps/:clientId (url-encoded)', async () => {
    const { http, calls } = makeSpy();
    await new AppsResource(http).get('client abc');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/apps/client%20abc' });
  });

  it('earnings(appId) -> GET /v1/apps/:id/earnings (url-encoded)', async () => {
    const { http, calls } = makeSpy();
    await new AppsResource(http).earnings('app 1');
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/v1/apps/app%201/earnings' });
  });

  it('is on the client', () => {
    expect(createClient({ pat: 'crossly_pat_test' }).apps).toBeInstanceOf(AppsResource);
  });

  it('list passes the directory, sort and featured filters', async () => {
    const { http, calls } = makeSpy();
    await new AppsResource(http).list({ directory: 'buyer', sort: 'newest', featured: true });
    expect(calls[0]).toMatchObject({ path: '/v1/apps', query: { directory: 'buyer', sort: 'newest', featured: true } });
  });

  it('profile verbs hit /v1/developer/apps/:appId/{profile,listing}', async () => {
    const { http, calls } = makeSpy();
    const apps = new AppsResource(http);
    await apps.getProfile('a 1');
    await apps.updateProfile('a1', { tagline: 'Hi', bannerUrl: null });
    await apps.setListed('a1', false);
    expect(calls).toMatchObject([
      { method: 'GET', path: '/v1/developer/apps/a%201/profile' },
      { method: 'PATCH', path: '/v1/developer/apps/a1/profile', body: { tagline: 'Hi', bannerUrl: null } },
      { method: 'PUT', path: '/v1/developer/apps/a1/listing', body: { listed: false } },
    ]);
  });

  // Spec DV1 (2026-11-26): an app is owned by a STORE, and mine / mineOne / register / update / setStore manage
  // your stores' apps. Rotating a secret and deleting an app stay human-only in Settings › API & developers.
  it('has the directory reads, profile verbs and your stores’ apps — nothing that rotates a secret or deletes', () => {
    const verbs = Object.getOwnPropertyNames(AppsResource.prototype).filter((n) => n !== 'constructor');
    expect(verbs.sort()).toEqual([
      'earnings',
      'get',
      'getProfile',
      'list',
      'listingAllowance',
      'mine',
      'mineOne',
      'register',
      'setListed',
      'setStore',
      'update',
      'updateProfile',
    ]);
    for (const v of verbs) expect(v).not.toMatch(/create|secret|rotate|delete|scope|redirect/i);
  });
});
