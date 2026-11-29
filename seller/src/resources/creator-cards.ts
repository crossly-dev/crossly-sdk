import type { HttpClient } from './_shared.js';

// ─── Creator Studio → Cards: the COSM card designer ──────────────────
//
// Define a card set (cards, rarities, art, rules text, power/draw/guard),
// price it in COSM, and publish it for review. A live set sells for COSM; when
// it is popular its holders may mint NFTs; when NFT sales cover the print-run
// cost it is printed. Writes need `items:write` (or `world:create`) and a paid seller plan.

export type CreatorCardRarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export interface CreatorCardDraft {
  slug: string; name: string; type: string; rarity: CreatorCardRarity; text: string[]; flavor?: string;
  power: number; draw: number; guard: number; art?: { sha256: string; path: string } | null;
}
export interface CreatorCardSetDraft {
  name: string; description: string; /** The set's printed title (the designer's "set name"). */ setTitle: string; rating: 'everyone' | 'teen'; minutes: number;
  frame: { accent: string; ink: string };
  cosm: { pack: number; singles: Record<CreatorCardRarity, number>; supply?: Partial<Record<CreatorCardRarity, number>> };
  chainAutoUnlock: boolean;
  print: { edition: number; materialTier: 'standard' | 'premium' | 'luxury'; complexity: 'simple' | 'moderate' | 'complex' };
  cards: CreatorCardDraft[];
}
export interface CreatorCardSetCheck { ok: boolean; issues: Array<{ path: string; message: string }>; conformance: string[]; starters: number }
export interface CreatorCardSet {
  id: string; gameId: string; setCode: string; name: string; draft: CreatorCardSetDraft & { gameId: string; setCode: string }; check: CreatorCardSetCheck;
  publishedVersion: number | null; publishedSemver: string | null; publishedAt: string | null; updatedAt: string;
}
export interface CreatorCardSetStep { key: 'cosm' | 'nft' | 'print'; label: string; progress: number; done: boolean; detail: string }
export interface CreatorCardSetProgress {
  gameId: string; live: boolean; steps: CreatorCardSetStep[]; stage: 'cosm' | 'nft' | 'print' | 'printed';
  popularity: { holders: number; packsOpened: number; resales: number }; fundingCents: number;
  printRun: { edition: number; landedCents: number; unitLandedCents: number; minMoq: number };
  production: { candidateId: string; status: string } | null;
}
export interface CreatorCardSetSummary {
  id: string; gameId: string; setCode: string; name: string; cards: number; publishedVersion: number | null; publishedSemver: string | null;
  publishedAt: string | null; updatedAt: string; progress: CreatorCardSetProgress;
}

/** How a composed game is won: every card played and the higher score wins, or the first to `target` points. */
export type CreatorCardGameWin = { kind: 'most_points' } | { kind: 'first_to'; target: number };
/** The cover: one card with art from the picked sets, or a flat colour. */
export type CreatorCardGameCover = { kind: 'card'; cardId: string } | { kind: 'color'; accent: string };
/** The editable part of a composed card game (several of your card sets -> one game). */
export interface CreatorCardGameSpecInput {
  name: string; description: string; /** The printed set title. */ setTitle: string;
  /** Your card set ids, in deck order (1-8). */ setIds: string[];
  /** 8-40. */ deckSize: number; /** 1-4. */ copiesPerCard: number;
  win: CreatorCardGameWin; cover: CreatorCardGameCover;
}
export interface CreatorCardGameCheck { ok: boolean; issues: Array<{ path: string; message: string }>; conformance: string[]; cards: number; starters: number }
export interface CreatorCardGame {
  id: string; gameId: string; setCode: string; name: string;
  spec: CreatorCardGameSpecInput & { gameId: string; setCode: string };
  sets: Array<{ id: string; name: string; setCode: string; cards: number }>;
  /** The picked cards with art: what the cover can be. */
  coverCards: Array<{ cardId: string; name: string; artUrl: string | null }>;
  check: CreatorCardGameCheck;
  publishedVersion: number | null; publishedSemver: string | null; publishedAt: string | null; updatedAt: string;
}

export class CreatorCardsResource {
  constructor(private readonly http: HttpClient) {}

  /** Your set drafts with their COSM → NFT → print progress. */
  sets() {
    return this.http.request<{ data: CreatorCardSetSummary[] }>({ method: 'GET', path: '/v1/creator/cards/sets' });
  }
  /** Start a set: game id, set code, name. */
  createSet(input: { gameId: string; setCode: string; name: string }) {
    return this.http.request<{ data: CreatorCardSet }>({ method: 'POST', path: '/v1/creator/cards/sets', body: input });
  }
  /** One draft and its check. */
  set(id: string) {
    return this.http.request<{ data: CreatorCardSet }>({ method: 'GET', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}` });
  }
  /**
   * Save the whole draft (text filtered); answers its check. Art is merged: leave a card's `art` out (or send it as
   * read) to keep its stored art, send `art: null` to clear it. Only uploadArt sets art.
   */
  saveSet(id: string, draft: CreatorCardSetDraft) {
    return this.http.request<{ data: CreatorCardSet }>({ method: 'PUT', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}`, body: draft });
  }
  /** Delete an unpublished draft. */
  deleteSet(id: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}` });
  }
  /** Upload one card's art (PNG, base64). */
  uploadArt(id: string, slug: string, pngBase64: string) {
    return this.http.request<{ data: CreatorCardSet }>({ method: 'POST', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}/art/${encodeURIComponent(slug)}`, body: { pngBase64 } });
  }
  /** The full check: draft issues, static conformance, bot games. */
  check(id: string) {
    return this.http.request<{ data: CreatorCardSet }>({ method: 'POST', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}/check` });
  }
  /** Publish a new version for review. */
  publish(id: string) {
    return this.http.request<{ data: CreatorCardSet & { submitted: { gameId: string; version: number; status: 'in_review' } } }>({ method: 'POST', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}/publish` });
  }
  /** Your card games composed from several card sets, each with its check. */
  games() {
    return this.http.request<{ data: CreatorCardGame[] }>({ method: 'GET', path: '/v1/creator/cards/games' });
  }
  /** Compose a card game from your card sets: its own game id and set code, a name and the set ids (the rest defaults). */
  createGame(input: { gameId: string; setCode: string } & Pick<CreatorCardGameSpecInput, 'name' | 'setIds'> & Partial<Omit<CreatorCardGameSpecInput, 'name' | 'setIds'>>) {
    return this.http.request<{ data: CreatorCardGame }>({ method: 'POST', path: '/v1/creator/cards/games', body: input });
  }
  /** One composed game and its check. */
  game(id: string) {
    return this.http.request<{ data: CreatorCardGame }>({ method: 'GET', path: `/v1/creator/cards/games/${encodeURIComponent(id)}` });
  }
  /** Save the whole composition (text filtered); answers its check. */
  saveGame(id: string, spec: CreatorCardGameSpecInput) {
    return this.http.request<{ data: CreatorCardGame }>({ method: 'PUT', path: `/v1/creator/cards/games/${encodeURIComponent(id)}`, body: spec });
  }
  /** Delete a composed game that was never published. */
  deleteGame(id: string) {
    return this.http.request<void>({ method: 'DELETE', path: `/v1/creator/cards/games/${encodeURIComponent(id)}` });
  }
  /** The full check: issues, static conformance, bot games of the composed rules. */
  checkGame(id: string) {
    return this.http.request<{ data: CreatorCardGame }>({ method: 'POST', path: `/v1/creator/cards/games/${encodeURIComponent(id)}/check` });
  }
  /** Package the composed game and submit a new version for review. */
  publishGame(id: string) {
    return this.http.request<{ data: CreatorCardGame & { submitted: { gameId: string; version: number; status: 'in_review' } } }>({ method: 'POST', path: `/v1/creator/cards/games/${encodeURIComponent(id)}/publish` });
  }
  /** Live on COSM → mint threshold → print-run cost. */
  progress(id: string) {
    return this.http.request<{ data: CreatorCardSetProgress }>({ method: 'GET', path: `/v1/creator/cards/sets/${encodeURIComponent(id)}/progress` });
  }
}
