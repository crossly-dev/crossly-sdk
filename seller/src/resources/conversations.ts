import type { HttpClient, IdempotencyOpts, PaginationParams, Platform } from './_shared.js';

/** A buyer conversation (the same row as /v1/inbox). */
export interface Conversation {
  id: string;
  platform: string;
  platformConversationId: string;
  listingId: string | null;
  platformListingId: string | null;
  buyerUsername: string | null;
  buyerAvatarUrl: string | null;
  subject: string | null;
  isRead: boolean;
  lastMessageAt: string | null;
  createdAt: string;
  [k: string]: unknown;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  platformMessageId: string | null;
  sender: 'buyer' | 'seller' | string;
  body: string | null;
  attachments: string[] | null;
  sentAt: string;
  readAt: string | null;
  /** Your replies: 'sending' until the marketplace confirms, then 'sent' or 'failed'. */
  deliveryStatus: 'sending' | 'sent' | 'failed' | null;
}

/**
 * Buyer conversations for channel apps (`messages:read` / `messages:write`, or
 * `inbox:*`). Find the thread about an order with `list({ orderId })`, poll
 * with `updatedSince`, or subscribe to the `message.received` webhook.
 */
export class ConversationsResource {
  constructor(private http: HttpClient) {}

  /** `search`: contains-match (case-insensitive) on the buyer username or the thread subject. */
  list(
    params: PaginationParams & {
      orderId?: string;
      listingId?: string;
      platform?: Platform;
      updatedSince?: string;
      search?: string;
    } = {},
  ) {
    return this.http.request<{ data: Conversation[]; pagination: { page: number; limit: number } }>({ method: 'GET', path: '/v1/conversations', query: params });
  }
  /** Oldest first. `since` (ISO 8601): only messages sent at or after it. */
  messages(id: string, params: PaginationParams & { since?: string } = {}) {
    return this.http.request<{ data: ConversationMessage[]; pagination: { page: number; limit: number } }>({
      method: 'GET',
      path: `/v1/conversations/${encodeURIComponent(id)}/messages`,
      query: params,
    });
  }
  /** Reply to the buyer on the conversation's marketplace. `reply_not_supported` when the thread cannot take one. */
  reply(id: string, body: { body: string }, opts: IdempotencyOpts = {}) {
    return this.http.request<ConversationMessage & { jobId: string }>({
      method: 'POST',
      path: `/v1/conversations/${encodeURIComponent(id)}/messages`,
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
