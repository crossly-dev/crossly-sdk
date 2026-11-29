/**
 * GradingReturnMode: 'vault' is the only documented value, but an old caller passing the deprecated 'return' still
 * compiles (the api stores it as 'vault'). The SDK sends what it was given; the api does the coercion.
 */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient } from '../client.js';
import {
  type GradingReturnMode,
  GradingResource,
  type ReserveGradingSlotBody,
  type UpdateGradingSettingsBody,
} from '../resources/grading.js';

function harness() {
  const calls: Array<{ method: string; path: string; body?: unknown }> = [];
  const http = {
    request: vi.fn(async (opts) => {
      calls.push(opts);
      return {} as unknown;
    }),
  } as unknown as HttpClient;
  return { calls, r: new GradingResource(http) };
}

describe('GradingReturnMode', () => {
  it("accepts 'vault' and the deprecated 'return' on a reservation and a settings update", async () => {
    const { calls, r } = harness();
    const modes: GradingReturnMode[] = ['vault', 'return'];
    for (const returnMode of modes) {
      const body: ReserveGradingSlotBody = { title: 'Charizard', declaredValueCents: 10_000, returnMode };
      await r.reserve('run-1', body);
    }
    const settings: UpdateGradingSettingsBody = { defaultReturnMode: 'return', defaultPrescreen: true };
    await r.updateSettings(settings);
    expect(calls.map((c) => (c.body as { returnMode?: string; defaultReturnMode?: string }))).toEqual([
      expect.objectContaining({ returnMode: 'vault' }),
      expect.objectContaining({ returnMode: 'return' }),
      { defaultReturnMode: 'return', defaultPrescreen: true },
    ]);
    expect(calls[2]!.path).toBe('/v1/grading/settings');
  });
});
