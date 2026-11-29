import type { HttpClient } from './_shared.js';
import type {
  GetWorldPulseResponse,
  GetWorldPulseResponseData,
  GetWorldRoomFunnelResponse,
  GetWorldRoomFunnelResponseData,
  ListWorldBlocksItem,
  ListWorldBlocksResponse,
  ListWorldRoomWantsItem,
  ListWorldRoomWantsResponse,
} from '../generated/api-types.js';

// ─── Pets, the Main Stage and festivals in Crossly World ───────────────────
//
// Pets follow you around the world: a cat, a dog and a slab-carrying robot,
// each earned through a quest or a reputation level and never sold. The Main
// Stage is the world's big venue (brand launches, creator meetups, festival
// shows) with a host lineup and a lineup host's stream on its screen. A
// festival is an ops-scheduled weekend when every street wears one decor and
// the festival quest line (limited pins) counts. All read-only here.

export type PetKind = 'cat' | 'dog' | 'slab_bot';

export interface Pet {
  kind: PetKind;
  name: string;
  blurb: string;
  owned: boolean;
  earnedAt: string | null;
  howToEarn: string;
  ways: Array<{ text: string; done: boolean }>;
}

export interface MyPets {
  pets: Pet[];
  /** The pet walking beside you, or null. */
  active: PetKind | null;
  /** The pet greeting visitors at your shop door, or null. */
  shopPet: PetKind | null;
  hasShop: boolean;
}

export type StageEventKind = 'brand_launch' | 'creator_meetup' | 'festival' | 'talk' | 'live_sale';

export interface StageEvent {
  id: string;
  title: string;
  kind: StageEventKind;
  about: string | null;
  startsAt: string;
  endsAt: string;
  cancelledAt: string | null;
  lineup: Array<{ name: string; role: string; profile: string | null }>;
  festivalId: string | null;
}

export interface MainStage {
  slug: 'main-stage';
  name: string;
  /** People per copy; more copies open as it fills. */
  capacity: number;
  here: number;
  live: StageEvent | null;
  upcoming: StageEvent[];
  stream: { id: string; title: string; playbackUrl: string | null; coverImageUrl: string | null; host: string | null } | null;
  /** The house programme: what the stage shows while nobody has booked it (now is null while a booked show is live). */
  house: { now: HouseSlot | null; next: HouseSlot[] };
}

/** A house programme block: a music set, a stream replay, a drop to watch or the weekly contest -- always marked house. */
export interface HouseSlot {
  kind: 'music_set' | 'replay' | 'drop_watch' | 'contest';
  house: true;
  title: string;
  about: string;
  startsAt: string;
  endsAt: string;
  href: string | null;
  playbackUrl: string | null;
  coverImageUrl: string | null;
}

/** The world's pulse, aggregated with no people in it. */
export type WorldPulse = GetWorldPulseResponseData;

export type FestivalDecor = 'fair' | 'valentine' | 'spring' | 'summer' | 'school' | 'halloween' | 'holiday' | 'winter';

export interface Festival {
  id: string;
  title: string;
  tagline: string | null;
  decor: FestivalDecor;
  startsAt: string;
  endsAt: string;
  cancelledAt: string | null;
}

export interface WorldItemHit { roomSlug: string; roomName: string; itemId: string; title: string; listingSlug: string; priceCents: number; imageUrl: string | null }
export interface WorldShelf { roomSlug: string; roomName: string; itemId: string }
export interface WorldCheapest { listingSlug: string; priceCents: number; roomSlug: string | null; itemId: string | null }
export type RoomFunnel = GetWorldRoomFunnelResponseData;
export type WorldBlock = ListWorldBlocksItem;
export type RoomWant = ListWorldRoomWantsItem;

export class WorldLiveResource {
  constructor(private http: HttpClient) {}

  /** Your pets: every kind, owned or not, how to earn each, the active one and your shop's greeter. */
  myPets() {
    return this.http.request<MyPets>({ method: 'GET', path: '/v1/pets/mine' });
  }

  /** The Main Stage now: live show, screen, crowd, what is next. */
  mainStage() {
    return this.http.request<MainStage>({ method: 'GET', path: '/v1/main-stage' });
  }

  /** Live and upcoming Main Stage events, soonest first. */
  stageEvents() {
    return this.http.request<{ data: StageEvent[] }>({ method: 'GET', path: '/v1/main-stage/events' });
  }

  /** The world's pulse: busy shops today, sales-milestone show times, the Cares fountain's month. */
  worldPulse() {
    return this.http.request<GetWorldPulseResponse>({ method: 'GET', path: '/v1/world/pulse' });
  }

  /** Live and upcoming festivals; meta.live is the one on now. */
  festivals() {
    return this.http.request<{ data: Festival[]; meta: { live: string | null } }>({ method: 'GET', path: '/v1/festivals' });
  }

  /** Find an item on a shelf anywhere in the world (q, 2+ characters). */
  searchItems(q: string) {
    return this.http.request<{ data: WorldItemHit[] }>({ method: 'GET', path: '/v1/world/items/search', query: { q } });
  }

  /** Where a listing sits on a shelf in a public room now, or null. */
  shelf(listingSlug: string) {
    return this.http.request<{ data: WorldShelf | null }>({ method: 'GET', path: `/v1/world/shelf/${encodeURIComponent(listingSlug)}` });
  }

  /** The cheapest copy of a catalogue piece for sale now, or null. */
  cheapest(skuId: string) {
    return this.http.request<{ data: WorldCheapest | null }>({ method: 'GET', path: `/v1/world/skus/${encodeURIComponent(skuId)}/cheapest` });
  }

  /** Your room's funnel: visitors, opened, checked out from the room, paid, revenue. */
  roomFunnel(sceneId: string, days?: number) {
    return this.http.request<GetWorldRoomFunnelResponse>({ method: 'GET', path: `/v1/world/rooms/${encodeURIComponent(sceneId)}/funnel`, query: days ? { days } : undefined });
  }

  /** Items your room shows but does not sell that visitors said they would buy. */
  roomWants(sceneId: string) {
    return this.http.request<ListWorldRoomWantsResponse>({ method: 'GET', path: `/v1/world/rooms/${encodeURIComponent(sceneId)}/wants` });
  }

  /** The people you blocked in the world, as you saw them. */
  blocks() {
    return this.http.request<ListWorldBlocksResponse>({ method: 'GET', path: '/v1/world/blocks' });
  }
}
