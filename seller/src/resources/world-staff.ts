import type { HttpClient } from './_shared.js';
import type {
  CreateWorldAttendantTestChatResponse,
  CreateWorldStaffApplicationDecideResponse,
  CreateWorldWorkPostingApplyResponse,
  GetWorldStaffReputationResponse,
  GetWorldWorkEarningResponse,
  ListWorldStaffApplicantsResponse,
  ListWorldStaffPeopleResponse,
  ListWorldStaffShiftsResponse,
  UpdateWorldAttendantResponse,
} from '../generated/api-types.js';

// ─── Staff and jobs in Crossly World ────────────────────────────────────────
//
// `client.worldStaff`. Post jobs at your showrooms, stalls and conventions (pay in cash, CBX or Bucks, by the
// hour, the shift or as commission; weekly recurrence in a timezone; whitelist, blacklist, minimum worker
// reputation, badges, check-in and no-show rules, auto-approve, breaks), decide applicants, see your seats and
// your employer reputation. `client.worldWork` is the worker side: the public Job Board, applying, your seats and
// earnings. `client.worldAttendant` is the AI attendant, which answers with YOUR OWN AI key (BYOK). Checking in
// is done by being in the place in the world, never over the API. Money fields are integer cents. Stars are
// tenths (45 = 4.5 stars) wherever an integer threshold is taken.

export type JobRole = 'floor' | 'greeter' | 'stock' | 'cashier' | 'host' | 'stylist' | 'appraiser' | 'security';
export type JobPayRail = 'cash' | 'cbx' | 'bucks';
export type JobPayBasis = 'hour' | 'shift' | 'commission';

export interface JobPostingDraft {
  targetKind: 'showroom' | 'stall' | 'convention';
  targetId: string;
  role: JobRole;
  title: string;
  description?: string | null;
  visibility: 'public' | 'private';
  pay: { rail: JobPayRail; basis: JobPayBasis; cents?: number | null; bps?: number };
  timezone: string;
  recurrence: { freq: 'none' | 'weekly'; days?: number[]; /** The last day, YYYY-MM-DD in `timezone`. */ until?: string | null; count?: number | null };
  startsAt: string;
  endsAt: string;
  whitelist?: { mode: 'anyone' | 'people' | 'team'; userIds?: string[] };
  blacklist?: string[];
  minWorkerRep?: number | null;
  requiredBadges?: string[];
  maxStaff: number;
  autoApprove?: { minRep?: number | null; teamMembers?: boolean; previousWorkers?: boolean };
  breaks?: { everyMinutes: number; minutes: number; paid: boolean } | null;
  checkIn?: { graceMinutes: number; presenceRatio: number; requireCheckIn: boolean };
  noShow?: { penaltyRep: number; strikesToBlock: number };
  notes?: string | null;
}

export interface WorkScore {
  stars: number;
  tenths: number;
  count: number;
  isNew: boolean;
}

export interface JobPosting extends JobPostingDraft {
  id: string;
  status: 'open' | 'paused' | 'closed';
  target: { kind: string; id: string; slug: string; name: string };
  shifts?: Array<{ id: string; startsAt: string; endsAt: string; slots: number; filled: number; status: string }>;
  [key: string]: unknown;
}

export interface BoardPosting extends Omit<JobPosting, 'blacklist' | 'whitelist' | 'notes' | 'autoApprove'> {
  employer: { name: string; score: WorkScore };
  nextShift: { startsAt: string; endsAt: string } | null;
  openSeats: number;
  myApplication: { id: string; status: string } | null;
}

export interface JobBoardFilters {
  role?: JobRole;
  rail?: JobPayRail;
  basis?: JobPayBasis;
  place?: 'showroom' | 'stall' | 'convention';
  minPayCents?: number;
  minEmployerRep?: number;
  after?: string;
  before?: string;
  q?: string;
  sort?: 'soonest' | 'pay' | 'employer';
  limit?: number;
}

export type WorldStaffRecord = Record<string, unknown>;

export class WorldStaffResource {
  constructor(private http: HttpClient) {}

  /** Your job postings with their upcoming shifts. */
  postings() {
    return this.http.request<{ data: JobPosting[] }>({ method: 'GET', path: '/v1/world/staff/postings' });
  }
  /** Post a job. */
  createPosting(draft: JobPostingDraft) {
    return this.http.request<{ data: JobPosting }>({ method: 'POST', path: '/v1/world/staff/postings', body: draft });
  }
  /** One of your postings. */
  posting(id: string) {
    return this.http.request<{ data: JobPosting }>({ method: 'GET', path: `/v1/world/staff/postings/${encodeURIComponent(id)}` });
  }
  /** Replace a posting (its future unstaffed shifts are re-made). */
  updatePosting(id: string, draft: JobPostingDraft) {
    return this.http.request<{ data: JobPosting }>({ method: 'PUT', path: `/v1/world/staff/postings/${encodeURIComponent(id)}`, body: draft });
  }
  /** Open, pause or close a posting. */
  setPostingStatus(id: string, status: 'open' | 'paused' | 'closed') {
    return this.http.request<{ data: JobPosting }>({ method: 'POST', path: `/v1/world/staff/postings/${encodeURIComponent(id)}/status`, body: { status } });
  }
  /** Who applied (optionally to one posting), with their worker reputation. */
  applicants(postingId?: string) {
    return this.http.request<ListWorldStaffApplicantsResponse>({ method: 'GET', path: '/v1/world/staff/applicants', query: postingId ? { postingId } : undefined });
  }
  /** Accept or decline an application. */
  decide(applicationId: string, decision: 'accept' | 'decline') {
    return this.http.request<CreateWorldStaffApplicationDecideResponse>({ method: 'POST', path: `/v1/world/staff/applications/${encodeURIComponent(applicationId)}/decide`, body: { decision } });
  }
  /** Your scheduled seats. */
  shifts() {
    return this.http.request<ListWorldStaffShiftsResponse>({ method: 'GET', path: '/v1/world/staff/shifts' });
  }
  /** Take a worker off a seat that has not started. */
  removeWorker(assignmentId: string) {
    return this.http.request<{ data: { removed: true } }>({ method: 'DELETE', path: `/v1/world/staff/assignments/${encodeURIComponent(assignmentId)}` });
  }
  /** Rate the worker of one of your seats (1 to 5 each). */
  rateWorker(assignmentId: string, rating: { reliability: number; skill: number; conduct: number; comment?: string | null }) {
    return this.http.request<{ data: { rated: true } }>({ method: 'POST', path: `/v1/world/staff/assignments/${encodeURIComponent(assignmentId)}/rate-worker`, body: rating });
  }
  /** Your employer reputation. */
  reputation() {
    return this.http.request<GetWorldStaffReputationResponse>({ method: 'GET', path: '/v1/world/staff/reputation' });
  }
  /** The showrooms, stalls and conventions a job can be posted at; `meta.rails` says which pay rails are live. */
  places() {
    return this.http.request<{ data: WorldStaffRecord[]; meta?: { rails: WorldStaffRecord } }>({ method: 'GET', path: '/v1/world/staff/places' });
  }
  /** Everyone working for you (your Settings team and public workers), with their seats. */
  people() {
    return this.http.request<ListWorldStaffPeopleResponse>({ method: 'GET', path: '/v1/world/staff/people' });
  }
}

export class WorldWorkResource {
  constructor(private http: HttpClient) {}

  /** The public Job Board. */
  board(filters: JobBoardFilters = {}) {
    return this.http.request<{ data: BoardPosting[] }>({ method: 'GET', path: '/v1/world/jobs/board', query: filters });
  }
  /** Where you work: your seats, applications and your teams' open jobs. */
  mine() {
    return this.http.request<{ data: { shifts: WorldStaffRecord[]; applications: WorldStaffRecord[]; openJobs: BoardPosting[] } }>({ method: 'GET', path: '/v1/world/work/mine' });
  }
  /** Apply for a job. */
  apply(postingId: string, note?: string | null) {
    return this.http.request<CreateWorldWorkPostingApplyResponse>({ method: 'POST', path: `/v1/world/work/postings/${encodeURIComponent(postingId)}/apply`, body: { note } });
  }
  /** Rate the employer of a public-job shift you worked (1 to 5 each: paid on time, job as described, conduct). */
  rateEmployer(assignmentId: string, rating: { paidOnTime: number; accurate: number; conduct: number; comment?: string | null }) {
    return this.http.request<{ data: { rated: true } }>({ method: 'POST', path: `/v1/world/work/assignments/${encodeURIComponent(assignmentId)}/rate-employer`, body: rating });
  }
  /** What your shifts paid, by rail. */
  earnings() {
    return this.http.request<GetWorldWorkEarningResponse>({ method: 'GET', path: '/v1/world/work/earnings' });
  }
}

export class WorldAttendantResource {
  constructor(private http: HttpClient) {}

  /** Your AI attendant (null when never set up) and whether your AI key is connected. */
  get() {
    return this.http.request<{ data: { attendant: WorldStaffRecord | null; aiKey: { connected: boolean; provider: string | null; model: string | null; reason: string | null } } }>({
      method: 'GET',
      path: '/v1/world/attendant',
    });
  }
  /** Create or replace it. Switching the BYOK brain on without an AI key answers 409 ai_key_required. */
  put(draft: WorldStaffRecord) {
    return this.http.request<UpdateWorldAttendantResponse>({ method: 'PUT', path: '/v1/world/attendant', body: draft });
  }
  /** Its usage log. */
  usage() {
    return this.http.request<{ data: WorldStaffRecord[]; meta?: { totals: WorldStaffRecord } }>({ method: 'GET', path: '/v1/world/attendant/usage' });
  }
  /** One test answer, on your OWN AI key (BYOK). Without a connected key it answers 409 ai_key_required. */
  testChat(message: string, sceneId?: string | null) {
    return this.http.request<CreateWorldAttendantTestChatResponse>({ method: 'POST', path: '/v1/world/attendant/test-chat', body: { message, sceneId: sceneId ?? null } });
  }
}
