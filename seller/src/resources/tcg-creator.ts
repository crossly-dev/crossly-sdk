import type { HttpClient } from './_shared.js';
import type {
  CreateTcgCreatorGameCheckResponse,
  GetTcgCreatorGameCollectionResponse,
  ListTcgCreatorGamePacksItem,
  ListTcgCreatorGamePacksResponse,
  PathMessage,
} from '../generated/api-types.js';

// ─── Creator card games (docs/TCG-CREATOR-GUIDE.md) ───────────────────────
//
// Anyone can bring a whole card game -- cards, art, rules -- as a package. It
// is checked, its rules are played in a sandbox, and a person reviews it. A
// live game's cards sell for COSM (boosters and singles); when the set is
// popular its holders may mint their cards as NFTs; when NFT sales cover a
// print run, it is printed. Buying spends COSM, which no user-token scope may
// do: buy through `client.cosm` with the design ids `shelf()` returns.

export interface TcgCreatorFile { path: string; base64: string }
export type TcgCreatorIssue = PathMessage;
/** A creator game's print files (binary PDFs under /v1, fetched with your token). */
export interface TcgCreatorPrintFiles { game: string; name: string; version: number | null; liveVersion: number | null; files: { set: string; sheet: string; proof: string } }
/** Your playable copies of a creator game's cards: card id -> copies. */
export type TcgCreatorCollection = Record<string, number>;
/** An unopened booster you hold. */
export type TcgCreatorPack = ListTcgCreatorGamePacksItem;
/** A card pulled from a booster: its COSM copy and edition. */
export interface TcgCreatorPulledCard { cardId: string; ownershipId: string; editionNumber: number | null }
export interface TcgCreatorGameSummary {
  id: string; name: string; setCode: string; set: { code: string; name: string }; description: string; minutes: number;
  rating: 'everyone' | 'teen'; frame: { accent: string; ink: string } | null; thumbUrl: string | null; releasedAt: string | null;
}
export interface TcgCreatorCard {
  id: string; set: string; no: number; name: string; type: string; rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  faction?: string; text: string[]; flavor?: string; art: string | null; data?: Record<string, unknown>;
}
export interface TcgCreatorGame extends Omit<TcgCreatorGameSummary, 'setCode' | 'releasedAt'> {
  version: string; cosm: { pack: number; singles: Record<string, number>; supply?: Record<string, number> }; cards: TcgCreatorCard[];
}
export interface TcgCreatorShelfItem { designId: string; name: string; priceBaseUnits: string; maxSupply: number | null; minted: number; active: boolean; imageUrl: string | null }
export interface TcgCreatorShelf { pack: TcgCreatorShelfItem | null; cards: Array<TcgCreatorShelfItem & { cardId: string; rarity: string }> }
export interface TcgCreatorPopularity { holders: number; packsOpened: number; resales: number; progress: number; passed: boolean; why: string | null }
export interface TcgCreatorVersion { version: number; semver: string; status: 'in_review' | 'approved' | 'rejected' | 'superseded'; reviewNote: string | null; createdAt: string; reviewedAt: string | null }
export interface TcgCreatorMine { id: string; name: string; setCode: string; status: 'draft' | 'live' | 'retired'; liveVersion: number | null; releasedAt: string | null; versions: TcgCreatorVersion[] }

export class TcgCreatorResource {
  constructor(private readonly http: HttpClient) {}

  /** Live creator card games. */
  games() {
    return this.http.request<{ data: TcgCreatorGameSummary[] }>({ method: 'GET', path: '/v1/tcg/creator/games' });
  }
  /** One live game: set, every card with art, COSM prices. */
  game(id: string) {
    return this.http.request<{ data: TcgCreatorGame }>({ method: 'GET', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}` });
  }
  /** The COSM shelf: booster and singles with their COSM design ids (buy with client.cosm). */
  shelf(id: string) {
    return this.http.request<{ data: TcgCreatorShelf }>({ method: 'GET', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/shelf` });
  }
  /** The set's progress toward going on chain. */
  popularity(id: string) {
    return this.http.request<{ data: TcgCreatorPopularity | null }>({ method: 'GET', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/popularity` });
  }
  /** Your games and their versions. */
  mine() {
    return this.http.request<{ data: TcgCreatorMine[] }>({ method: 'GET', path: '/v1/tcg/creator/mine' });
  }
  /** Check a package exactly as a submission is checked (static + sandbox bot games), storing nothing. */
  check(files: TcgCreatorFile[]) {
    return this.http.request<CreateTcgCreatorGameCheckResponse>({ method: 'POST', path: '/v1/tcg/creator/games/check', body: { files } });
  }
  /** Submit a package version for review. */
  submit(files: TcgCreatorFile[]) {
    return this.http.request<{ data: { gameId: string; version: number; versionId: string; status: 'in_review'; cards: number } }>({ method: 'POST', path: '/v1/tcg/creator/games', body: { files } });
  }
  /** Withdraw a version waiting for review. */
  withdraw(id: string, version: number) {
    return this.http.request<void>({ method: 'POST', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/versions/${version}/withdraw` });
  }
  /** Claim a game's free starter by its key (once; account-bound). */
  claimStarter(id: string, key: string) {
    return this.http.request<{ data: { cards: number } }>({ method: 'POST', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/starter`, body: { key } });
  }
  /** Your playable copies: card id -> copies. */
  collection(id: string) {
    return this.http.request<GetTcgCreatorGameCollectionResponse>({ method: 'GET', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/collection` });
  }
  /** Your unopened boosters. */
  packs(id: string) {
    return this.http.request<ListTcgCreatorGamePacksResponse>({ method: 'GET', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/packs` });
  }
  /** Your game's print file links (owner only): set print file, home sheets, a proof -- fetch each with your token. */
  printFiles(id: string) {
    return this.http.request<{ data: TcgCreatorPrintFiles }>({ method: 'GET', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/print` });
  }
  /** Open a booster you hold. */
  openPack(id: string, packId: string) {
    return this.http.request<{ data: { cards: TcgCreatorPulledCard[] } }>({ method: 'POST', path: `/v1/tcg/creator/games/${encodeURIComponent(id)}/packs/${encodeURIComponent(packId)}/open` });
  }
}
