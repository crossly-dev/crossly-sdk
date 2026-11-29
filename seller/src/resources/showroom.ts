import type { HttpClient, IdempotencyOpts } from './_shared.js';

// ─── Your store's showroom in Crossly World ────────────────────────────────
//
// One document: the room and its look, fixtures (displays with units of slots),
// placements (which item stands in which slot) and sharing settings. Read it,
// replace it, or apply ops. Every write is validated by the same service the
// web organizer and the 3D editor use. Pass `expectedVersion` (the `version`
// you read) to refuse with 409 `version_conflict` instead of overwriting
// someone else's edit. Full guide: docs/SHOWROOM-API.md.

export type ShowroomFixtureType = 'wall' | 'shelf' | 'rack' | 'table' | 'case' | 'bin';

export interface ShowroomFixtureLayout {
  id: string;
  display: string;
  label: string | null;
  hidden: boolean;
  position: [number, number] | null;
  rotation: number | null;
  units: number | null;
}

export interface ShowroomFixture extends ShowroomFixtureLayout {
  type: ShowroomFixtureType;
  displayLabel: string;
  slotsPerUnit: number;
  unitsInEffect: number;
  capacity: number;
  auto: boolean;
}

export interface ShowroomPin {
  fixtureId: string;
  unit: number;
  slot: number;
  itemId: string;
  unitId: string | null;
}
export interface ShowroomPlacement extends ShowroomPin {
  pinned: boolean;
  listingId: string | null;
}

export interface ShowroomRoom {
  name: string;
  size: 'auto' | 'compact' | 'standard' | 'large' | 'flagship';
  ceiling: number;
  look: Record<
    | 'theme'
    | 'wall'
    | 'floor'
    | 'coveColour'
    | 'shopfront'
    | 'shopfrontColour'
    | 'facade'
    | 'signStyle'
    | 'signFont'
    | 'windowMood',
    string | null
  > & { coveIntensity: number | null };
  props: Array<{
    model: string;
    position: [number, number, number];
    rotationY?: number | null;
    scale?: number | null;
    itemId?: string | null;
  }>;
}

export interface ShowroomSettings {
  visibility: 'private' | 'unlisted' | 'public';
  openToAll: boolean;
  groupBy: string[];
  sortBy: string[];
  overlay: 'none' | 'aging' | 'value' | 'status';
}

export interface ShowroomLayout {
  room: ShowroomRoom;
  fixtures: ShowroomFixtureLayout[];
  placements: ShowroomPin[];
  settings: ShowroomSettings;
}

export interface Showroom {
  id: string;
  storefrontId: string | null;
  version: string;
  publicSlug: string | null;
  room: ShowroomRoom;
  fixtures: ShowroomFixture[];
  placements: ShowroomPlacement[];
  settings: ShowroomSettings;
  items: Array<{
    id: string;
    title: string;
    imageUrl: string | null;
    categorySlug: string | null;
    display: string;
    brand: string | null;
    tags: string[];
    listingId: string | null;
    priceCents: number | null;
    ageDays: number | null;
    costCents: number | null;
    collectionIds: string[];
  }>;
  unplaced: string[];
  stats: { itemCount: number; pinned: number; capacity: number };
}

export interface ShowroomFilter {
  category?: string;
  display?: string;
  tag?: string;
  brand?: string;
  search?: string;
  collectionId?: string;
  itemIds?: string[];
  unplacedOnly?: boolean;
  listedOnly?: boolean;
}
export type ShowroomSortKey = 'price' | 'age' | 'value' | 'title';

export type ShowroomOp =
  | {
      op: 'place' | 'move';
      itemId: string;
      unitId?: string | null;
      fixtureId: string;
      unit: number;
      slot: number;
      replace?: boolean;
    }
  | { op: 'remove'; itemId: string; unitId?: string | null }
  | {
      op: 'fill';
      fixtureId: string;
      filter: ShowroomFilter;
      sort?: { by: ShowroomSortKey; dir?: 'asc' | 'desc' };
      mode?: 'append' | 'replace';
    }
  | { op: 'sort'; fixtureId: string; by: ShowroomSortKey; dir?: 'asc' | 'desc' }
  | { op: 'clear'; fixtureId?: string }
  | { op: 'add_fixture'; fixture: Partial<ShowroomFixtureLayout> & { id: string; display: string } }
  | { op: 'update_fixture'; fixtureId: string; patch: Partial<Omit<ShowroomFixtureLayout, 'id'>> }
  | { op: 'remove_fixture'; fixtureId: string }
  | { op: 'set_room'; room: Partial<Omit<ShowroomRoom, 'look'>> & { look?: Partial<ShowroomRoom['look']> } }
  | { op: 'set_settings'; settings: Partial<ShowroomSettings> };

export interface ShowroomOpResult {
  op: ShowroomOp['op'];
  changed: boolean;
  placed?: number;
  skipped?: number;
}

export interface ShowroomCatalog {
  fixtures: Array<{
    display: string;
    label: string;
    tagline: string;
    type: ShowroomFixtureType;
    slotsPerUnit: number;
    unitLabel: string;
    containerKey: string | null;
    maxUnits: number;
  }>;
  sizes: Array<{ value: string; width: number | null; depth: number | null }>;
  themes: string[];
  surfaces: string[];
  shopfronts: string[];
  facades: string[];
  signStyles: string[];
  signFonts: string[];
  windowMoods: string[];
  /** Every fixture holder: free basics, and premium models (owned from the cosmetics market) a fixture may stand as. */
  holders?: Array<{ key: string; label: string; kind: string; fits: ShowroomFixtureType[]; free: boolean }>;
}

export interface ShowroomStoreOpts {
  storefrontId?: string;
}
export interface ShowroomWriteOpts extends ShowroomStoreOpts, IdempotencyOpts {
  expectedVersion?: string;
}

export class ShowroomResource {
  constructor(private readonly http: HttpClient) {}

  /** Your store's showroom: room, fixtures, placements, settings and stock. `version` is the concurrency token. */
  get(opts: ShowroomStoreOpts = {}) {
    return this.http.request<{ data: Showroom }>({
      method: 'GET',
      path: '/v1/showroom',
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** Every fixture display and look value a showroom can use. */
  catalog() {
    return this.http.request<{ data: ShowroomCatalog }>({ method: 'GET', path: '/v1/showroom/catalog' });
  }

  /** Replace the whole layout. Validated as a whole; `expectedVersion` refuses a stale write. */
  replace(layout: ShowroomLayout, opts: ShowroomWriteOpts = {}) {
    return this.http.request<{ data: Showroom; changed: boolean }>({
      method: 'PUT',
      path: '/v1/showroom',
      query: { storefrontId: opts.storefrontId },
      body: { ...layout, expectedVersion: opts.expectedVersion },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Apply ops in order, all or nothing. */
  apply(ops: ShowroomOp[], opts: ShowroomWriteOpts = {}) {
    return this.http.request<{ data: Showroom; results: ShowroomOpResult[]; changed: boolean }>({
      method: 'PATCH',
      path: '/v1/showroom',
      query: { storefrontId: opts.storefrontId },
      body: { ops, expectedVersion: opts.expectedVersion },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Pin one item to a slot (`replace` swaps out whoever stands there). */
  place(
    input: { itemId: string; fixtureId: string; unit: number; slot: number; replace?: boolean },
    opts: ShowroomWriteOpts = {},
  ) {
    return this.apply([{ op: 'place', ...input }], opts);
  }

  /** Fill a fixture from a filter, in an order. */
  fill(
    fixtureId: string,
    filter: ShowroomFilter,
    sort?: { by: ShowroomSortKey; dir?: 'asc' | 'desc' },
    opts: ShowroomWriteOpts = {},
  ) {
    return this.apply([{ op: 'fill', fixtureId, filter, sort }], opts);
  }
}
