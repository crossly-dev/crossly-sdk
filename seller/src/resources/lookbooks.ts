import type { HttpClient, IdempotencyOpts, JsonObject } from './_shared.js';
import type {
  CreateDesignToolImportResponse,
  CreateEmailProviderResponse,
  CreateEmailProviderTestResponse,
  CreateEmailProviderWebhookUrlResponse,
  CreateLookbookCampaignPreviewResponse,
  CreateLookbookResponse,
  CreateLookbookShareLinkResponse,
  CreatePrintMailCredentialResponse,
  CreatePrintMailCredentialTestByIdResponse,
  CreatePrintMailJobConfirmResponse,
  CreatePrintMailJobResponse,
  GetDesignToolResponse,
  GetLookbookDesignResponse,
  GetPrintMailEstimateResponse,
  ListEmailProvidersResponse,
  ListLookbookCampaignsResponse,
  ListLookbooksResponse,
  ListPrintMailCredentialsResponse,
  ListPrintMailJobsResponse,
  LookbookCampaignResponse,
  UpdateDesignToolResponse,
  UpdateEmailProviderResponse,
  UpdateEmailProviderUsResponse,
  UpdateLookbookDesignResponse,
} from '../generated/api-types.js';

// ─── Lookbooks: designer documents, email campaigns, print-and-mail (beta) ──

/** A lookbook design document. See @crosslister/shared lookbook/types.ts for the full element model. */
export interface LookbookDesignDocument {
  schema: 1;
  size: { w: number; h: number };
  pages: Array<{ id: string; name: string; background: JsonObject; elements: JsonObject[] }>;
  brand?: JsonObject | null;
}

export type LookbookTemplateId = 'classic' | 'editorial' | 'hero' | 'magazine' | 'drop' | 'sale' | 'postcard';

export interface LookbookCreate {
  title: string;
  description?: string | null;
  templateId?: LookbookTemplateId;
  isPublished?: boolean;
}

export type LookbookAudience =
  | { kind: 'subscribers' }
  | { kind: 'all' }
  | { kind: 'repeat' }
  | { kind: 'segment'; filters: { search?: string; platforms?: string; minOrders?: number; minSpent?: number; lastOrderFrom?: string; lastOrderTo?: string; repeatOnly?: boolean } }
  | { kind: 'handles'; handles: string[] };

export interface LookbookCampaignCreate {
  collectionId: string;
  /** Omit to use your default provider. */
  credentialId?: string | null;
  subject: string;
  preheader?: string | null;
  intro?: string | null;
  /** Your postal address for the footer — required in commercial email. */
  footerAddress: string;
  audience: LookbookAudience;
  /** ISO time; omit to send now. Up to 60 days ahead. */
  scheduledAt?: string | null;
}

export type PrintFormat = 'postcard_4x6' | 'postcard_6x9' | 'postcard_6x11' | 'booklet_8x5';

export interface PrintJobDraft {
  collectionId: string;
  credentialId: string;
  format: PrintFormat;
  /** Customers who bought through your own store (marketplace buyers are skipped). */
  handles?: string[];
  addresses?: Array<{ name: string; line1: string; line2?: string; city: string; state: string; zip: string; country: string }>;
  /** Required when `addresses` is set: you have permission to mail them. */
  attestAddresses?: boolean;
}

export interface EmailProviderInput {
  /** resend, postmark, sendgrid, mailgun, ses, brevo, mailjet, sparkpost, mailersend, mandrill, plunk, mailtrap, maileroo, lettermint, smtp, jmap */
  provider: string;
  label?: string;
  /** On a domain your provider has verified. */
  fromEmail: string;
  fromName?: string | null;
  replyTo?: string | null;
  config: JsonObject;
  makeDefault?: boolean;
}

export type DesignTool = 'figma' | 'canva';
/** Where a design import lands (POST /v1/design-tools/import). */
export type DesignImportUse = 'site-editor' | 'share-cards' | 'ads' | 'branding' | 'lookbooks';

export interface PrintMailCredentialInput {
  provider: 'lob' | 'postgrid';
  apiKey: string;
  label?: string;
  returnAddress?: { name: string; company?: string | null; line1: string; line2?: string | null; city: string; state: string; zip: string; country?: string } | null;
  /** Your price per piece in cents, per format id (postcard_4x6, postcard_6x9, postcard_6x11, booklet_8x5). */
  piecePriceCents?: Record<string, number>;
}

export class LookbooksResource {
  constructor(private http: HttpClient) {}

  list() {
    return this.http.request<ListLookbooksResponse>({ method: 'GET', path: '/v1/lookbooks' });
  }

  create(body: LookbookCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateLookbookResponse>({ method: 'POST', path: '/v1/lookbooks', body, idempotencyKey: opts.idempotencyKey });
  }

  /** The design + live listings + brand kit + rendered page images. */
  getDesign(id: string) {
    return this.http.request<GetLookbookDesignResponse>({ method: 'GET', path: `/v1/lookbooks/${encodeURIComponent(id)}/design` });
  }

  /** Save a new version. Pass baseVersion for a 409 instead of overwriting a newer save. */
  saveDesign(id: string, document: LookbookDesignDocument, baseVersion?: number) {
    return this.http.request<UpdateLookbookDesignResponse>({ method: 'PUT', path: `/v1/lookbooks/${encodeURIComponent(id)}/design`, body: { document, baseVersion } });
  }

  /** A share link for someone without a Crossly login (view / comment / edit). */
  createShareLink(id: string, body: { role: 'view' | 'comment' | 'edit'; label?: string | null; ttlHours?: number }) {
    return this.http.request<CreateLookbookShareLinkResponse>({ method: 'POST', path: `/v1/lookbooks/${encodeURIComponent(id)}/share-links`, body });
  }

  /** Your BYOK email providers (no secrets). */
  listEmailProviders() {
    return this.http.request<ListEmailProvidersResponse>({ method: 'GET', path: '/v1/email-providers' });
  }

  /** Connect an email sender (16 providers). The event webhook URL comes back once. */
  createEmailProvider(body: EmailProviderInput, opts: IdempotencyOpts = {}) {
    return this.http.request<CreateEmailProviderResponse>({ method: 'POST', path: '/v1/email-providers', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Edit a sender. Blank secrets keep the stored ones. */
  updateEmailProvider(id: string, body: Partial<EmailProviderInput>) {
    return this.http.request<UpdateEmailProviderResponse>({ method: 'PATCH', path: `/v1/email-providers/${encodeURIComponent(id)}`, body });
  }

  deleteEmailProvider(id: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/email-providers/${encodeURIComponent(id)}` });
  }

  /** A real test send; the result is one sanitized line. */
  testEmailProvider(id: string, to: string) {
    return this.http.request<CreateEmailProviderTestResponse>({ method: 'POST', path: `/v1/email-providers/${encodeURIComponent(id)}/test`, body: { to } });
  }

  /** A new event webhook URL for the sender (the old one stops working); returned once. */
  rotateEmailProviderWebhook(id: string) {
    return this.http.request<CreateEmailProviderWebhookUrlResponse>({ method: 'POST', path: `/v1/email-providers/${encodeURIComponent(id)}/webhook-url` });
  }

  /** Whether Figma or Canva is connected for the store (never the token). */
  getDesignTool(tool: DesignTool) {
    return this.http.request<GetDesignToolResponse>({ method: 'GET', path: `/v1/design-tools/${tool}` });
  }

  /** Figma: { token }. Canva: { clientId, clientSecret } of your own Connect app (finish its sign-in in the dashboard). */
  putDesignTool(tool: 'figma', body: { token: string }): Promise<{ data: JsonObject }>;
  putDesignTool(tool: 'canva', body: { clientId: string; clientSecret: string }): Promise<{ data: JsonObject }>;
  putDesignTool(tool: DesignTool, body: JsonObject) {
    return this.http.request<UpdateDesignToolResponse>({ method: 'PUT', path: `/v1/design-tools/${tool}`, body });
  }

  deleteDesignTool(tool: DesignTool) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/design-tools/${tool}` });
  }

  /**
   * Import Figma frames ({ file, nodeIds }) or Canva pages ({ design }) as images on the Crossly CDN, for a surface
   * (`use`): site-editor, share-cards, ads, branding or lookbooks. Place the returned URLs yourself.
   */
  importDesign(
    body:
      | { tool: 'figma'; file: string; nodeIds: string[]; use: DesignImportUse }
      | { tool: 'canva'; design: string; use: DesignImportUse },
    opts: { idempotencyKey?: string } = {},
  ) {
    return this.http.request<CreateDesignToolImportResponse>({
      method: 'POST',
      path: '/v1/design-tools/import',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** The store's Lob / PostGrid accounts (key as last 4). */
  listPrintMailCredentials() {
    return this.http.request<ListPrintMailCredentialsResponse>({ method: 'GET', path: '/v1/print-mail/credentials' });
  }

  /** Save a Lob or PostGrid key; it is tested against the provider first. */
  createPrintMailCredential(body: PrintMailCredentialInput, opts: IdempotencyOpts = {}) {
    return this.http.request<CreatePrintMailCredentialResponse>({ method: 'POST', path: '/v1/print-mail/credentials', body, idempotencyKey: opts.idempotencyKey });
  }

  /** Check a Lob or PostGrid key with the provider; saves nothing, mails nothing. */
  testPrintMailKey(body: { provider: 'lob' | 'postgrid'; apiKey: string }) {
    return this.http.request<{ data: { ok: boolean; mode: 'test' | 'live' | null; message: string } }>({ method: 'POST', path: '/v1/print-mail/credentials/test', body });
  }

  /** Change an account's label, return address or per-piece prices. */
  updatePrintMailCredential(id: string, body: Partial<Pick<PrintMailCredentialInput, 'label' | 'returnAddress' | 'piecePriceCents'>>) {
    return this.http.request<CreatePrintMailCredentialResponse>({ method: 'PATCH', path: `/v1/print-mail/credentials/${encodeURIComponent(id)}`, body });
  }

  /** Re-check a saved key; the result is one sanitized line. */
  retestPrintMailCredential(id: string) {
    return this.http.request<CreatePrintMailCredentialTestByIdResponse>({ method: 'POST', path: `/v1/print-mail/credentials/${encodeURIComponent(id)}/test` });
  }

  /** Pieces × your per-piece price, per format the account's provider prints. */
  estimatePrintMail(params: { lookbookId: string; count: number; credentialId?: string; format?: PrintFormat }) {
    return this.http.request<GetPrintMailEstimateResponse>({ method: 'GET', path: '/v1/print-mail/estimate', query: params });
  }

  deletePrintMailCredential(id: string) {
    return this.http.request<{ data: { ok: true } }>({ method: 'DELETE', path: `/v1/print-mail/credentials/${encodeURIComponent(id)}` });
  }

  /** What a provider sends: lookbooks always, plus `invoices` (wholesale invoices and quotes) and `receipts` (buyer notices). */
  setEmailProviderUses(id: string, uses: Array<'lookbooks' | 'invoices' | 'receipts'>, opts: { idempotencyKey?: string } = {}) {
    return this.http.request<UpdateEmailProviderUsResponse>({
      method: 'PUT',
      path: `/v1/email-providers/${encodeURIComponent(id)}/uses`,
      body: { uses },
      idempotencyKey: opts.idempotencyKey,
    });
  }

  /** Audience counts + rendered email; sends nothing. */
  previewCampaign(body: LookbookCampaignCreate) {
    return this.http.request<CreateLookbookCampaignPreviewResponse>({ method: 'POST', path: '/v1/lookbook-campaigns/preview', body });
  }

  /** Email a lookbook to customers who opted in — now or at scheduledAt. */
  sendCampaign(body: LookbookCampaignCreate, opts: IdempotencyOpts = {}) {
    return this.http.request<LookbookCampaignResponse>({ method: 'POST', path: '/v1/lookbook-campaigns', body, idempotencyKey: opts.idempotencyKey });
  }

  listCampaigns(params: { collectionId?: string } = {}) {
    return this.http.request<ListLookbookCampaignsResponse>({ method: 'GET', path: '/v1/lookbook-campaigns', query: params });
  }

  getCampaign(id: string) {
    return this.http.request<LookbookCampaignResponse>({ method: 'GET', path: `/v1/lookbook-campaigns/${encodeURIComponent(id)}` });
  }

  /** Per-recipient results: sent / failed / skipped (+reason), opens, clicks, bounces, unsubscribes. */
  listCampaignRecipients(id: string, params: { status?: 'queued' | 'sent' | 'failed' | 'skipped'; page?: number; limit?: number } = {}) {
    return this.http.request<{ data: JsonObject[]; pagination: JsonObject }>({ method: 'GET', path: `/v1/lookbook-campaigns/${encodeURIComponent(id)}/recipients`, query: params });
  }

  cancelCampaign(id: string) {
    return this.http.request<LookbookCampaignResponse>({ method: 'POST', path: `/v1/lookbook-campaigns/${encodeURIComponent(id)}/cancel` });
  }

  /** Print-and-mail jobs (beta). */
  listPrintJobs() {
    return this.http.request<ListPrintMailJobsResponse>({ method: 'GET', path: '/v1/print-mail/jobs' });
  }

  /** Draft a printed mailing: renders the print PDF, estimates; mails nothing. */
  draftPrintJob(body: PrintJobDraft) {
    return this.http.request<CreatePrintMailJobResponse>({ method: 'POST', path: '/v1/print-mail/jobs', body });
  }

  /** The billed step: acknowledgeCharges must be true and pieces must match the draft. */
  confirmPrintJob(id: string, body: { acknowledgeCharges: true; pieces: number }) {
    return this.http.request<CreatePrintMailJobConfirmResponse>({ method: 'POST', path: `/v1/print-mail/jobs/${encodeURIComponent(id)}/confirm`, body });
  }
}
