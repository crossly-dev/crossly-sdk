import type { HttpClient, IdempotencyOpts } from './_shared.js';
import type {
  Showroom,
  ShowroomLayout,
  ShowroomOp,
  ShowroomOpResult,
  ShowroomStoreOpts,
  ShowroomWriteOpts,
} from './showroom.js';
import type {
  CreateShowroomPlacementResponse,
  CreateShowroomPlacementResponseDataPlacements,
} from '../generated/api-types.js';

// ─── A store's showrooms, plural ───────────────────────────────────────────
//
// A store can have several showrooms in Crossly World. The first is included;
// each extra one has a monthly fee, added (and paid) in the dashboard: an API
// token never moves money, so `create` adds only a showroom that costs nothing
// and answers 402 `world_payment_failed` otherwise. `client.showroom` stays and
// means the store's PRIMARY showroom (position 0).

export type ShowroomPlot = CreateShowroomPlacementResponseDataPlacements;

export interface ShowroomBilling {
  status: 'included' | 'active' | 'past_due' | 'cancelled';
  rail: 'cash' | 'cbx' | null;
  monthlyCents: number;
  paidThrough: string | null;
}

export interface ShowroomSummary {
  id: string;
  name: string;
  /** 0 = the store's primary. */
  position: number;
  visibility: 'private' | 'unlisted' | 'public';
  publicSlug: string | null;
  autoIncludeInventory: boolean;
  pinnedCount: number;
  fixtureCount: number;
  billing: ShowroomBilling;
  placements: ShowroomPlot[];
  createdAt: string;
}

export interface ShowroomItemHit {
  id: string;
  title: string;
  imageUrl: string | null;
  sku: string | null;
  priceCents: number | null;
  listingId: string | null;
  badges: Array<'listed' | 'passport' | 'multi_unit'>;
}

/** Filters for `searchItems` (any one makes `q` optional: pass ''). */
export interface ShowroomItemFilters {
  brand?: string;
  /** Item type or department. */
  category?: string;
  condition?: string;
  listed?: 'listed' | 'unlisted' | 'any';
}

/** One stand a drop can stand at (a drop's `world.boothSpotIndex` is its `index`). */
export interface StandSlot {
  index: number;
  name: string;
  display: string;
  units: number;
  /** How many items it shows (its size). */
  capacity: number;
  taken: boolean;
  takenBy: { dropId: string; name: string } | null;
  /** null: a stand in your own place costs nothing extra. */
  priceCents: number | null;
}

/** A place's stands. `placeSlug` is the drop config's `world.placeSlug` (null = your shop). */
export interface PlaceStands {
  placeSlug: string | null;
  showroomId: string | null;
  stands: StandSlot[];
}

/** A place: your shop, or a plot / showroom of your store. */
export type StandPlaceRef = { kind: 'shop' } | { kind: 'plot' | 'showroom'; id: string };

export interface CreateShowroomInput {
  name: string;
  autoIncludeInventory?: boolean;
  theme?: string | null;
}

export class ShowroomsResource {
  constructor(private readonly http: HttpClient) {}

  /** The store's showrooms, primary first. */
  list(opts: ShowroomStoreOpts = {}) {
    return this.http.request<{ data: ShowroomSummary[] }>({
      method: 'GET',
      path: '/v1/showrooms',
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** Add a showroom (free ones only; an extra paid one is added in the dashboard). */
  create(input: CreateShowroomInput, opts: ShowroomStoreOpts & IdempotencyOpts = {}) {
    return this.http.request<{ data: ShowroomSummary }>({
      method: 'POST',
      path: '/v1/showrooms',
      query: { storefrontId: opts.storefrontId },
      body: input,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** One showroom's full document. */
  get(id: string, opts: ShowroomStoreOpts = {}) {
    return this.http.request<{ data: Showroom }>({
      method: 'GET',
      path: `/v1/showrooms/${encodeURIComponent(id)}`,
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** Replace one showroom's whole layout. */
  replace(id: string, layout: ShowroomLayout, opts: ShowroomWriteOpts = {}) {
    return this.http.request<{ data: Showroom; changed: boolean }>({
      method: 'PUT',
      path: `/v1/showrooms/${encodeURIComponent(id)}`,
      query: { storefrontId: opts.storefrontId },
      body: { ...layout, expectedVersion: opts.expectedVersion },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Apply ops to one showroom, in order, all or nothing. */
  apply(id: string, ops: ShowroomOp[], opts: ShowroomWriteOpts = {}) {
    return this.http.request<{ data: Showroom; results: ShowroomOpResult[]; changed: boolean }>({
      method: 'PATCH',
      path: `/v1/showrooms/${encodeURIComponent(id)}`,
      query: { storefrontId: opts.storefrontId },
      body: { ops, expectedVersion: opts.expectedVersion },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Archive a showroom (private, off its plots, billing stopped; never the primary). */
  archive(id: string, opts: ShowroomStoreOpts = {}) {
    return this.http.request<{ data: { archived: true; showroomId: string } }>({
      method: 'DELETE',
      path: `/v1/showrooms/${encodeURIComponent(id)}`,
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** The store's in-stock items matching `q` (and the filters), to put on a fixture or in a window slot. */
  searchItems(id: string, q: string, opts: ShowroomStoreOpts & ShowroomItemFilters = {}) {
    return this.http.request<{ data: ShowroomItemHit[] }>({
      method: 'GET',
      path: `/v1/showrooms/${encodeURIComponent(id)}/item-search`,
      query: {
        q,
        brand: opts.brand,
        category: opts.category,
        condition: opts.condition,
        listed: opts.listed,
        storefrontId: opts.storefrontId,
      },
    });
  }

  /** Billing status and the rails a payment can use. */
  billing(id: string, opts: ShowroomStoreOpts = {}) {
    return this.http.request<{ data: { billing: ShowroomBilling; rails: Record<string, unknown> } }>({
      method: 'GET',
      path: `/v1/showrooms/${encodeURIComponent(id)}/billing`,
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** The plots it stands on, and the plots the store could stand it on. */
  placement(id: string, opts: ShowroomStoreOpts = {}) {
    return this.http.request<{ data: { placements: ShowroomPlot[]; available: Array<ShowroomPlot & { showroomId: string | null }> } }>({
      method: 'GET',
      path: `/v1/showrooms/${encodeURIComponent(id)}/placement`,
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** Stand the showroom on a plot the store owns or rents. */
  assignPlot(id: string, plotId: string, opts: ShowroomStoreOpts = {}) {
    return this.http.request<CreateShowroomPlacementResponse>({
      method: 'POST',
      path: `/v1/showrooms/${encodeURIComponent(id)}/placement`,
      query: { storefrontId: opts.storefrontId },
      body: { plotId },
    });
  }

  /** The stands a drop can stand at in a place (the booth spots of `world.boothSpotIndex`). */
  stands(place: StandPlaceRef = { kind: 'shop' }, opts: ShowroomStoreOpts = {}) {
    // One literal path per request: the v1 parity check reads each call's path from this file's text.
    if (place.kind === 'shop') {
      return this.http.request<{ data: PlaceStands }>({ method: 'GET', path: '/v1/world/stands/shop', query: { storefrontId: opts.storefrontId } });
    }
    return this.http.request<{ data: PlaceStands }>({
      method: 'GET',
      path: `/v1/world/stands/${place.kind}/${encodeURIComponent(place.id)}`,
      query: { storefrontId: opts.storefrontId },
    });
  }

  /** Take the showroom off a plot. */
  unassignPlot(id: string, plotId: string, opts: ShowroomStoreOpts = {}) {
    return this.http.request<CreateShowroomPlacementResponse>({
      method: 'DELETE',
      path: `/v1/showrooms/${encodeURIComponent(id)}/placement/${encodeURIComponent(plotId)}`,
      query: { storefrontId: opts.storefrontId },
    });
  }
}
