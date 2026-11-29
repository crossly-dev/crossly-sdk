import type { HttpClient } from './_shared.js';
import type { GetWorldAuroraResponse, GetWorldAuroraResponseData } from '../generated/api-types.js';

// ─── The Sales Aurora in Crossly World ───────────────────────────────────────
//
// Every real sale on Crossly in the last 30 days is a ribbon of light in the
// Commons' night sky, coloured by what kind of thing sold; a sale in the last
// ten minutes shimmers. Aggregate only: no item, price, seller or platform.
// Reads need activity:read.

export type AuroraFamilyKey = 'cards' | 'coins' | 'jewellery' | 'electronics' | 'media' | 'fashion' | 'toys' | 'other';

export type AuroraView = GetWorldAuroraResponseData;

export class WorldAuroraResource {
  constructor(private http: HttpClient) {}

  /** The last month's sales, as the Commons sky shows them. */
  get() {
    return this.http.request<GetWorldAuroraResponse>({ method: 'GET', path: '/v1/world/aurora' });
  }
}
