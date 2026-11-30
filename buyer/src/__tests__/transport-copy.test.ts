/**
 * src/transport/index.ts is a byte-identical copy of the seller SDK's
 * src/transport/index.ts — the one HTTP core both SDKs bundle (each is a
 * separately published package with zero runtime dependencies, so neither can
 * import the other). This fails the moment the copy drifts.
 *
 * Fix: edit packages/sdk/src/transport/index.ts, then
 *   cp packages/sdk/src/transport/index.ts packages/buyer-sdk/src/transport/index.ts
 *
 * In the monorepo the source is packages/sdk; in the public crossly-sdk mirror
 * the two packages sit side by side as seller/ and buyer/.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const copy = fileURLToPath(new URL('../transport/index.ts', import.meta.url));
const source = ['../../../sdk/src/transport/index.ts', '../../../seller/src/transport/index.ts']
  .map((rel) => fileURLToPath(new URL(rel, import.meta.url)))
  .find((p) => existsSync(p));

describe('shared transport copy', () => {
  it.skipIf(!source)('is byte-identical to the seller SDK source', () => {
    // Line endings are normalised: a checkout's autocrlf must not fail this.
    const norm = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
    expect(norm(copy), 'copy packages/sdk/src/transport/index.ts over this file').toBe(norm(source!));
  });
});
