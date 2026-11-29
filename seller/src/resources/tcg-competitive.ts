import type { HttpClient } from './_shared.js';
import type { ListTcgGamesItem, ListTcgGamesResponse } from '../generated/api-types.js';

// ─── Crossly TCG: ranked ladder and Swiss tournaments ─────────────────────
//
// Free to play: queueing and entering cost nothing; tournament prizes are
// earned packs. Ratings are per game per season (a calendar quarter); ranked
// and tournament decks must be legal and made of cards you own.

export type TcgTierKey = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'grail';

export interface TcgLadderLine {
  season: string; rating: number; peak: number; tier: TcgTierKey; tierName: string;
  games: number; wins: number; losses: number; draws: number;
}
export interface TcgLadderRow extends TcgLadderLine { place: number; name: string }
export interface TcgLadder { season: string; rows: TcgLadderRow[] }
export interface TcgQueueSpot { since: string; deckId: string }
export interface TcgMyLadder extends TcgLadderLine { place: number | null; queued: TcgQueueSpot | null }
export interface TcgQueueResult { status: 'queued' | 'matched'; matchId: string | null }

export type TcgTournamentStatus = 'open' | 'running' | 'top_cut' | 'done' | 'cancelled';
export interface TcgTournamentSummary {
  id: string; game: string; name: string; status: TcgTournamentStatus; rounds: number; round: number; topCut: 0 | 4 | 8;
  roundMinutes: number; maxPlayers: number; startsAt: string | null; roundEndsAt: string | null; hostId: string; players: number;
}
export interface TcgTournamentStanding {
  userId: string; name: string | null; points: number; wins: number; losses: number; draws: number; byes: number;
  omw: number; gw: number; dropped: boolean; rank: number; finalRank: number | null; you: boolean;
}
export interface TcgTournamentSeat { name: string | null; you: boolean }
export interface TcgTournamentPairing {
  id: string; round: number; topCut: boolean; matchId: string | null; result: 'a' | 'b' | 'draw' | null;
  a: TcgTournamentSeat; b: TcgTournamentSeat | null;
}
export interface TcgTournament extends Omit<TcgTournamentSummary, 'players'> {
  players: number; registered: boolean; standings: TcgTournamentStanding[]; pairings: TcgTournamentPairing[];
}
export interface TcgTournamentCreate { name: string; topCut?: 0 | 4 | 8; roundMinutes?: number; maxPlayers?: number; startsAt?: string | null }

export type TcgGameInfo = ListTcgGamesItem;

export class TcgCompetitiveResource {
  constructor(private readonly http: HttpClient) {}

  /** Crossly's own card games. */
  games() {
    return this.http.request<ListTcgGamesResponse>({ method: 'GET', path: '/v1/tcg/games' });
  }

  /** The season's ranked leaderboard for a game. */
  ladder(game: string) {
    return this.http.request<{ data: TcgLadder }>({ method: 'GET', path: `/v1/tcg/${encodeURIComponent(game)}/ladder` });
  }
  /** Your rating, tier, place and queue state this season. */
  myLadder(game: string) {
    return this.http.request<{ data: TcgMyLadder }>({ method: 'GET', path: `/v1/tcg/${encodeURIComponent(game)}/ladder/me` });
  }
  /** Join the ranked queue (free) with an owned, legal deck. */
  queue(game: string, deckId: string) {
    return this.http.request<{ data: TcgQueueResult }>({ method: 'POST', path: `/v1/tcg/${encodeURIComponent(game)}/queue`, body: { deckId } });
  }
  leaveQueue(game: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/tcg/${encodeURIComponent(game)}/queue` });
  }
  /** A game's recent and upcoming tournaments. */
  tournaments(game: string) {
    return this.http.request<{ data: TcgTournamentSummary[] }>({ method: 'GET', path: `/v1/tcg/${encodeURIComponent(game)}/tournaments` });
  }
  /** Host a Swiss tournament. */
  createTournament(game: string, input: TcgTournamentCreate) {
    return this.http.request<{ data: TcgTournamentSummary }>({ method: 'POST', path: `/v1/tcg/${encodeURIComponent(game)}/tournaments`, body: input });
  }
  /** Standings, this round's pairings and your seat. */
  tournament(id: string) {
    return this.http.request<{ data: TcgTournament }>({ method: 'GET', path: `/v1/tcg/tournaments/${encodeURIComponent(id)}` });
  }
  register(id: string, deckId: string) {
    return this.http.request<{ data: TcgTournament }>({ method: 'POST', path: `/v1/tcg/tournaments/${encodeURIComponent(id)}/register`, body: { deckId } });
  }
  drop(id: string) {
    return this.http.request<{ data: TcgTournament }>({ method: 'POST', path: `/v1/tcg/tournaments/${encodeURIComponent(id)}/drop` });
  }
  /** As the host, start it. */
  start(id: string) {
    return this.http.request<{ data: TcgTournament }>({ method: 'POST', path: `/v1/tcg/tournaments/${encodeURIComponent(id)}/start` });
  }
}
