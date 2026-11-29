/**
 * W7 buyer company accounts (docs/TRADE-PLATFORM.md W7): one company, teammates with roles (owner, buyer,
 * accounts payable, viewer), approval limits, spend approvals and a shared address book. A user is in at most one
 * company. Over /v1/buyer/company* (api-v1 routes/v1/write/buyer-companies.ts).
 *
 * NOTHING HERE SPENDS MONEY. An approval lets a teammate's order through checkout; paying is checkout on Crossly.
 */
import type { BuyerHttpClient } from './client.js';
import type { JsonObject } from './types.js';

const enc = encodeURIComponent;

export type CompanyRole = 'owner' | 'buyer' | 'accounts_payable' | 'viewer';

export interface CompanyAddressInput {
  id: string;
  label: string;
  name: string;
  line1: string;
  line2?: string | null;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone?: string | null;
  isDefault?: boolean;
}

export class CompaniesResource {
  constructor(private http: BuyerHttpClient) {}

  /** Your company, or `data: null` when you are in none. */
  mine() {
    return this.http.request<{ data: JsonObject | null }>({ method: 'GET', path: '/v1/buyer/company' });
  }

  create(body: { name: string; taxId?: string | null; website?: string | null }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/company', body });
  }

  update(body: { name?: string; taxId?: string | null; website?: string | null }) {
    return this.http.request<{ data: JsonObject }>({ method: 'PATCH', path: '/v1/buyer/company', body });
  }

  setAddresses(addresses: CompanyAddressInput[]) {
    return this.http.request<{ data: JsonObject }>({ method: 'PUT', path: '/v1/buyer/company/addresses', body: { addresses } });
  }

  invite(body: { email: string; role: CompanyRole; approvalLimitCents?: number | null }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/company/members', body });
  }

  updateMember(memberId: string, body: { role?: CompanyRole; approvalLimitCents?: number | null }) {
    return this.http.request<{ data: JsonObject }>({ method: 'PATCH', path: `/v1/buyer/company/members/${enc(memberId)}`, body });
  }

  /** Remove a teammate (owner), or leave with your own member id. */
  removeMember(memberId: string) {
    return this.http.request<{ data: JsonObject | null }>({ method: 'DELETE', path: `/v1/buyer/company/members/${enc(memberId)}` });
  }

  approvals(params: { status?: 'pending' | 'approved' | 'declined' | 'used' | 'expired' } = {}) {
    return this.http.request<{ data: JsonObject[] }>({ method: 'GET', path: '/v1/buyer/company/approvals', query: params });
  }

  requestApproval(body: { sellerUserId: string; amountCents: number; note?: string; poReference?: string }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: '/v1/buyer/company/approvals', body });
  }

  decideApproval(approvalId: string, body: { decision: 'approved' | 'declined'; note?: string }) {
    return this.http.request<{ data: JsonObject }>({ method: 'POST', path: `/v1/buyer/company/approvals/${enc(approvalId)}/decide`, body });
  }
}
