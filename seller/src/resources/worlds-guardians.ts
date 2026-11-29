import type { HttpClient } from './_shared.js';
import type {
  CreateWorldParentalInviteResponse,
  CreateWorldParentalInviteResponseData,
  DeleteDaoProposalResponse,
} from '../generated/api-types.js';

// ─── Crossly Carnival: Mature (18+; 17+ in the US and Canada), parental controls, ratings, transparency ─
//
// docs/creator/00-DECISIONS §6, 07-SAFETY §2, §5.4, §7. Mature needs a birth
// month of 17+ (18 where the region says so), an ID-verified age (Stripe
// Identity reads the date of birth off the document), the "Show Mature
// experiences" switch, a region that allows it and no parental controls.
// Parental controls: an under-18 account invites, an ID-verified adult accepts
// with a PIN; every limit is enforced server-side (join, chat, purchase prompt,
// checkout). Scopes: worlds:read, worlds:write. Never plan-gated.

export type WorldsContentRating = 'everyone' | 'teen' | 'mature';

export type WorldsMatureStep =
  | 'sign_in' | 'add_birth_month' | 'too_young' | 'verify_id' | 'verify_id_age' | 'id_too_young' | 'region' | 'parental' | 'opt_in' | 'restricted';

export interface WorldsMatureStatus {
  eligible: boolean;
  showMature: boolean;
  /** Steps still to take, in order; `actionable` false = the viewer cannot fix it (age, region, parental, safety hold). */
  steps: Array<{ step: WorldsMatureStep; message: string; actionable: boolean }>;
  ageCheck: { status: 'none' | 'pending' | 'needs_recheck' | 'verified'; idAgeYears: number | null };
  restricted: boolean;
  region: string;
}

export type WorldsMatureVerification =
  | { alreadyVerified: true }
  | { alreadyVerified: false; verificationId: string; clientSecret: string | null; url: string | null };

export interface WorldsParentalControls {
  maxRating: 'everyone' | 'teen';
  chat: 'on' | 'friends' | 'off';
  /** Cents per calendar month; null = no limit, 0 = no purchases. */
  monthlySpendLimitCents: number | null;
}

export interface WorldsChildLink {
  state: 'none' | 'pending' | 'active';
  parentName: string | null;
  pendingExpiresAt: string | null;
  controls: WorldsParentalControls | null;
  applies: boolean;
}

export type WorldsParentalInvite = CreateWorldParentalInviteResponseData;

export interface WorldsPlaytimeRow {
  experienceId: string;
  name: string;
  rating: string;
  seconds: number;
  sessions: number;
  lastPlayedAt: string | null;
}

export interface WorldsParentalChild {
  userId: string;
  name: string;
  ageYears: number | null;
  applies: boolean;
  linkedAt: string | null;
  controls: WorldsParentalControls;
  spentThisMonthCents: number;
  pinLocked: boolean;
  playtime: { days: number; totalSeconds: number; experiences: WorldsPlaytimeRow[] };
}

export interface WorldsRatingAnswersV2 {
  version: 2;
  violence: 'none' | 'cartoon' | 'realistic' | 'intense' | 'gore';
  blood: 'none' | 'mild' | 'strong';
  fear: 'none' | 'mild' | 'moderate' | 'strong';
  crudeHumour: 'none' | 'mild' | 'moderate' | 'strong';
  language: 'none' | 'mild' | 'strong';
  romance: 'none' | 'mild' | 'strong' | 'sexual';
  nudity: boolean;
  substances: 'none' | 'references' | 'use';
  simulatedGambling: boolean;
  realMoneyGambling: boolean;
  userInteraction: boolean;
  purchases: boolean;
  randomItems: boolean;
}

export interface WorldsRatingQuestionnaire {
  version: 2;
  ratings: Array<{ rating: WorldsContentRating; label: string; minAge: number }>;
  questions: Array<{ key: string; label: string; group: 'content' | 'interactive' | 'never'; choices?: Array<{ value: string; label: string }> }>;
  neverAllowed: string[];
  matureRules: { requires: string[]; humanReview: string; regions: Array<{ region: string; blocked: boolean; minAge: number; basis: string }> };
}

export interface WorldsRatingResult {
  answers: WorldsRatingAnswersV2;
  /** null = refused (see `refused`). */
  rating: WorldsContentRating | null;
  reasons: string[];
  refused: string[];
  descriptors: string[];
  notices: string[];
}

export interface WorldsTransparencyLine { key: string; label: string; count: number }

export interface WorldsTransparencyReport {
  month: string;
  generatedAt: string;
  publishedAt: string;
  totals: { reports: number; actions: number; appeals: number };
  reportsByReason: WorldsTransparencyLine[];
  reportsBySource: WorldsTransparencyLine[];
  reportsSevere: number;
  reportsDecided: { actioned: number; dismissed: number; open: number };
  medianHoursToDecision: number | null;
  actionsByKind: WorldsTransparencyLine[];
  actionsByIssuer: WorldsTransparencyLine[];
  altCarries: number;
  appeals: { filed: number; upheld: number; overturned: number; open: number; overturnRate: number | null };
  publishReviews: { approved: number; rejected: number; changesRequested: number };
  secondReviews: { approved: number; rejected: number };
  parentLinks: number;
  matureEligibleAccounts: number;
}

export interface WorldsTransparencySummary { month: string; publishedAt: string; totals: WorldsTransparencyReport['totals'] }

export interface WorldsGuardiansPage<T> {
  data: T[];
  pagination: { limit: number; nextCursor: string | null; hasMore: boolean };
}

/** Page aliases (one generic level per request call: the v1-parity scanner reads `request<…>({` as text). */
export type WorldsParentalChildPage = WorldsGuardiansPage<WorldsParentalChild>;
export type WorldsTransparencyPage = WorldsGuardiansPage<WorldsTransparencySummary>;

export class WorldsGuardiansResource {
  constructor(private readonly http: HttpClient) {}

  /** Mature (18+; 17+ in the US and Canada) for this account: eligible or not, and the steps still to take, in order. */
  matureStatus() {
    return this.http.request<{ data: WorldsMatureStatus }>({ method: 'GET', path: '/v1/worlds/mature' });
  }

  /** Switch "Show Mature experiences" on or off (on is refused while a final step blocks). */
  setShowMature(showMature: boolean) {
    return this.http.request<{ data: WorldsMatureStatus }>({ method: 'PUT', path: '/v1/worlds/mature', body: { showMature } });
  }

  /** Start the ID check Mature needs (Stripe Identity; the date of birth is read off the ID). */
  verifyMatureAge(returnPath?: string) {
    return this.http.request<{ data: WorldsMatureVerification }>({ method: 'POST', path: '/v1/worlds/mature/verify', body: returnPath ? { returnPath } : {} });
  }

  /** This account's parent link and its limits. */
  parentalMe() {
    return this.http.request<{ data: WorldsChildLink }>({ method: 'GET', path: '/v1/worlds/parental/me' });
  }

  /** An under-18 account asks for a parent: a one-time code (72 hours). */
  inviteParent() {
    return this.http.request<CreateWorldParentalInviteResponse>({ method: 'POST', path: '/v1/worlds/parental/invite', body: {} });
  }

  /** Withdraw a pending parent invite. */
  withdrawParentInvite() {
    return this.http.request<DeleteDaoProposalResponse>({ method: 'DELETE', path: '/v1/worlds/parental/invite' });
  }

  /** Accept a child's invite as the parent (ID-verified adults only), setting the PIN. */
  acceptParentInvite(code: string, pin: string) {
    return this.http.request<{ data: WorldsParentalChild }>({ method: 'POST', path: '/v1/worlds/parental/accept', body: { code, pin } });
  }

  /** Accounts you are the linked parent of. */
  children() {
    return this.http.request<WorldsParentalChildPage>({ method: 'GET', path: '/v1/worlds/parental/children' });
  }

  /** One linked account with `days` (1-90) of playtime. */
  child(childId: string, params: { days?: number } = {}) {
    return this.http.request<{ data: WorldsParentalChild }>({ method: 'GET', path: `/v1/worlds/parental/children/${encodeURIComponent(childId)}`, query: params });
  }

  /** Change a linked account's limits with your PIN. */
  setChildControls(childId: string, pin: string, settings: Partial<WorldsParentalControls>) {
    return this.http.request<{ data: WorldsParentalChild }>({ method: 'PATCH', path: `/v1/worlds/parental/children/${encodeURIComponent(childId)}`, body: { pin, settings } });
  }

  /** Change the parent PIN. */
  changeParentPin(childId: string, pin: string, newPin: string) {
    return this.http.request<{ data: { changed: true } }>({ method: 'POST', path: `/v1/worlds/parental/children/${encodeURIComponent(childId)}/pin`, body: { pin, newPin } });
  }

  /** Remove the parent link (and its limits) with your PIN. */
  unlinkChild(childId: string, pin: string) {
    return this.http.request<{ data: { unlinked: true } }>({ method: 'POST', path: `/v1/worlds/parental/children/${encodeURIComponent(childId)}/unlink`, body: { pin } });
  }

  /** The content-rating questionnaire: questions, the three ratings, what is never allowed, Mature regions. */
  ratingQuestionnaire() {
    return this.http.request<{ data: WorldsRatingQuestionnaire }>({ method: 'GET', path: '/v1/worlds/rating/questionnaire' });
  }

  /** Rate questionnaire answers exactly as publishing does. */
  computeRating(answers: Partial<WorldsRatingAnswersV2> | Record<string, unknown>) {
    return this.http.request<{ data: WorldsRatingResult }>({ method: 'POST', path: '/v1/worlds/rating/compute', body: { answers } });
  }

  /** Published monthly transparency reports, newest first. */
  transparencyReports() {
    return this.http.request<WorldsTransparencyPage>({ method: 'GET', path: '/v1/worlds/transparency' });
  }

  /** One month's transparency report (YYYY-MM). */
  transparencyReport(month: string) {
    return this.http.request<{ data: WorldsTransparencyReport }>({ method: 'GET', path: `/v1/worlds/transparency/${encodeURIComponent(month)}` });
  }
}
