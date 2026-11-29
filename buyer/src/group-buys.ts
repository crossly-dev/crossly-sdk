/**
 * Group buys: the tier share link (E4). The pool page with your refer-a-friend code (?ref=), the words to post (how
 * many more units unlock the next price) and the pool's share card. Reads only; never charges.
 */
import type { BuyerHttpClient } from './client.js';

export interface GroupBuyShareLink {
  url: string;
  text: string;
  imageUrl: string | null;
  refCode: string | null;
  next: { qtyNeeded: number; priceCents: number } | null;
}

export class GroupBuysResource {
  constructor(private http: BuyerHttpClient) {}

  /** The link to share a group buy you can see. Requires `buyer:catalog:read`. */
  shareLink(id: string) {
    return this.http.request<{ data: GroupBuyShareLink }>({ method: 'GET', path: `/v1/buyer/group-buys/${encodeURIComponent(id)}/share-link` });
  }
}
