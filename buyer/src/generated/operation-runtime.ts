/* GENERATED: verbatim copy of tools/ci/openapi-clients/operation-runtime.ts by tools/ci/gen-openapi-clients.mjs.
 * Edit the template, not this copy. */
/**
 * How a v1 operation's arguments become a request: the one owner of path and query-versus-body shaping.
 *
 * tools/ci/gen-openapi-clients.mjs copies this file verbatim into each SDK's src/generated/ (next to the
 * operation table it emits), so the seller SDK, the buyer SDK and the MCP tools all read the same rule. Edit
 * it HERE and regenerate; the copies are overwritten.
 *
 * The rule, for one flat argument object:
 *   1. Every path parameter (`{id}` in the template) is taken out, URI-encoded and put into the path. A
 *      missing one throws: a request to `/v1/items/undefined` is never sent.
 *   2. `args: 'query'` (GET, and DELETE without a declared body): everything left is the query string.
 *   3. `args: 'body'`: the declared query parameters go to the query string and everything left is the JSON
 *      body (an empty object when nothing is left, as the hand-written resources send).
 */

export type OperationMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** Where the arguments that are neither path nor declared query parameters go. */
export type ArgPlacement = 'query' | 'body';

export interface OperationSpec {
  readonly method: OperationMethod;
  /** The OpenAPI path template, e.g. `/v1/inventory/{id}`. */
  readonly path: string;
  /** The template's parameters, in the order they appear. */
  readonly pathParams: readonly string[];
  /** The query parameters the spec declares. A route whose query schema is not published declares none. */
  readonly query: readonly string[];
  /** Whether the spec declares a JSON request body. */
  readonly body: boolean;
  readonly args: ArgPlacement;
}

export interface OperationRequest {
  method: OperationMethod;
  path: string;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

/** Shape one call: path parameters into the path, the rest into the query string or the body (see the rule above). */
export function buildOperationRequest(op: OperationSpec, args: Record<string, unknown> = {}): OperationRequest {
  const rest: Record<string, unknown> = { ...args };
  let path = op.path;
  for (const name of op.pathParams) {
    const value = rest[name];
    if (value === undefined || value === null || value === '')
      throw new TypeError(`${op.method} ${op.path}: missing path parameter "${name}"`);
    path = path.split(`{${name}}`).join(encodeURIComponent(String(value)));
    delete rest[name];
  }
  if (op.args === 'query') {
    return Object.keys(rest).length ? { method: op.method, path, query: rest } : { method: op.method, path };
  }
  const query: Record<string, unknown> = {};
  for (const name of op.query) {
    if (name in rest) {
      query[name] = rest[name];
      delete rest[name];
    }
  }
  return Object.keys(query).length
    ? { method: op.method, path, query, body: rest }
    : { method: op.method, path, body: rest };
}

const INDEX = new WeakMap<object, Map<string, { id: string; segments: string[]; literals: number }[]>>();

function indexOf(table: Readonly<Record<string, OperationSpec>>) {
  let byKey = INDEX.get(table);
  if (byKey) return byKey;
  byKey = new Map();
  for (const id of Object.keys(table).sort()) {
    const op = table[id];
    const segments = op.path.split('/').filter(Boolean);
    const key = `${op.method} ${segments.length}`;
    const list = byKey.get(key) ?? [];
    list.push({ id, segments, literals: segments.filter((s) => !s.startsWith('{')).length });
    byKey.set(key, list);
  }
  for (const list of byKey.values()) list.sort((a, b) => b.literals - a.literals || (a.id < b.id ? -1 : 1));
  INDEX.set(table, byKey);
  return byKey;
}

/**
 * The operation a concrete call hits (`GET /v1/inventory/abc` → the `/v1/inventory/{id}` operation), the way the
 * router picks it: the template with the most literal segments wins. A query string is ignored; undefined = none.
 */
export function matchOperation<T extends Readonly<Record<string, OperationSpec>>>(
  table: T,
  method: OperationMethod,
  path: string,
): (keyof T & string) | undefined {
  const segments = path.split('?')[0].split('/').filter(Boolean);
  const candidates = indexOf(table).get(`${method} ${segments.length}`) ?? [];
  for (const c of candidates) {
    if (c.segments.every((s, i) => s.startsWith('{') || s === segments[i])) return c.id as keyof T & string;
  }
  return undefined;
}
