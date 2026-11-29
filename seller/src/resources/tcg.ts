import type { HttpClient } from './_shared.js';
import type {
  CreateTcgDeckResponse,
  CreateTcgDeckResponseData,
  CreateTcgPackOpenResponse,
  CreateTcgStarterResponse,
  GetTcgMatchResponse,
  GetTcgPrintResponse,
  GetTcgPrintResponseData,
  ListTcgCardsItem,
  ListTcgCardsResponse,
} from '../generated/api-types.js';

// ─── Crossly's own trading card games (docs/CROSSLY-TCG.md) ────────────────
//
// Free to play: a free starter deck per game (account-bound), packs earned by
// play, decks built from what you own, practice against the house bot and 1v1
// challenges. The engine on the server checks every move; a match view never
// shows the other seat's hidden cards. Playable today: `grail-hunters`,
// `vault-heist` and `living-relics`.

export type TcgGameId = 'grail-hunters' | 'vault-heist' | 'living-relics';

/** A card as the pool lists it, with its generated rules text. */
export type TcgCardView = ListTcgCardsItem;
export type TcgDeckView = CreateTcgDeckResponseData;
export interface TcgPackView { id: string; game: string; reason: string; openedAt: string | null; createdAt: string }
export interface TcgMe { starter: { faction: string } | null; collection: Record<string, number>; decks: TcgDeckView[]; packs: TcgPackView[] }
/** One move, exactly as a match's `legal` list names it (each game has its own verbs; every game accepts `{ t: 'concede' }`). */
export type TcgAction = { t: string } & Record<string, unknown>;
export interface TcgMatchView { id: string; game: string; vsBot: boolean; ranked: boolean; status: 'open' | 'live' | 'done'; waitingForOpponent: boolean; view: Record<string, unknown> | null; legal: TcgAction[] }

/** Where a game's print files live (paths on the api origin; {cardId} in the templates). */
export type TcgPrintFiles = GetTcgPrintResponseData;

export class TcgResource {
  constructor(private readonly http: HttpClient) {}

  /** The card pool with rules text. */
  cards(game: TcgGameId = 'grail-hunters') {
    return this.http.request<ListTcgCardsResponse>({ method: 'GET', path: `/v1/tcg/${game}/cards` });
  }
  /** Your starter, collection, decks and earned packs. */
  me(game: TcgGameId = 'grail-hunters') {
    return this.http.request<{ data: TcgMe }>({ method: 'GET', path: `/v1/tcg/${game}/me` });
  }
  /** Claim the free starter deck (once; account-bound). */
  claimStarter(faction: string, game: TcgGameId = 'grail-hunters') {
    return this.http.request<CreateTcgStarterResponse>({ method: 'POST', path: `/v1/tcg/${game}/starter`, body: { faction } });
  }
  /** Create (no id) or update a deck: a Boss and 40 cards you own. */
  saveDeck(input: { id?: string; name: string; boss: string; cards: string[] }, game: TcgGameId = 'grail-hunters') {
    return this.http.request<CreateTcgDeckResponse>({ method: 'POST', path: `/v1/tcg/${game}/decks`, body: input });
  }
  deleteDeck(id: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/tcg/decks/${encodeURIComponent(id)}` });
  }
  /** A practice match against the house bot. */
  practice(deckId: string, game: TcgGameId = 'grail-hunters') {
    return this.http.request<{ data: TcgMatchView }>({ method: 'POST', path: `/v1/tcg/${game}/practice`, body: { deckId } });
  }
  /** Sit at a table with your free starter (claimed now if needed): joins the oldest open challenge, or opens one. */
  sitAtTable(game: TcgGameId = 'grail-hunters', starter?: string) {
    return this.http.request<{ data: TcgMatchView }>({ method: 'POST', path: `/v1/tcg/${game}/table`, body: starter ? { starter } : {} });
  }
  /** Open a 1v1 challenge. */
  challenge(deckId: string, game: TcgGameId = 'grail-hunters') {
    return this.http.request<{ data: TcgMatchView }>({ method: 'POST', path: `/v1/tcg/${game}/challenges`, body: { deckId } });
  }
  join(matchId: string, deckId: string) {
    return this.http.request<{ data: TcgMatchView }>({ method: 'POST', path: `/v1/tcg/matches/${encodeURIComponent(matchId)}/join`, body: { deckId } });
  }
  /** Print files for the game: a proof per card, 3 x 3 Letter/A4 home sheets with crop marks, the set's print file (public PDFs). */
  print(game: TcgGameId = 'grail-hunters') {
    return this.http.request<GetTcgPrintResponse>({ method: 'GET', path: `/v1/tcg/${game}/print` });
  }
  /** Your recent matches, and open challenges you could join. */
  matches(game: TcgGameId = 'grail-hunters') {
    return this.http.request<GetTcgMatchResponse>({ method: 'GET', path: `/v1/tcg/${game}/matches` });
  }
  /** Your view of a match and, on your turn, every legal move. */
  match(id: string) {
    return this.http.request<{ data: TcgMatchView }>({ method: 'GET', path: `/v1/tcg/matches/${encodeURIComponent(id)}` });
  }
  /** Make one move (pick it from `legal`). */
  act(matchId: string, action: TcgAction) {
    return this.http.request<{ data: TcgMatchView }>({ method: 'POST', path: `/v1/tcg/matches/${encodeURIComponent(matchId)}/act`, body: { action } });
  }
  /** Open an earned pack; its cards join your collection. */
  openPack(id: string) {
    return this.http.request<CreateTcgPackOpenResponse>({ method: 'POST', path: `/v1/tcg/packs/${encodeURIComponent(id)}/open` });
  }
}
