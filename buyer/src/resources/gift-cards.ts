import type { HttpClient, IdempotencyOpts } from './_shared.js';

/**
 * Gift cards — the ones you bought, your credit, redeem one into your balance.
 *
 * Needs a BUYER token: `buyer:giftcards:read` for the two reads,
 * `buyer:giftcards:write` for redeem. Buying a card stays in the seller SDK
 * (`client.buyer.giftCards.purchase`): this SDK has no purchase method. A
 * code is never in an API response; it is emailed to the recipient.
 *
 * Cards, and the credit a redeemed card becomes, expire five years after
 * purchase.
 */

export interface PurchasedGiftCard {
  id: string;
  amountCents: number;
  recipientEmail: string;
  recipientName: string | null;
  message: string | null;
  status: 'active' | 'redeemed' | 'void' | 'expired' | string;
  deliverAt: string;
  deliveredAt: string | null;
  expiresAt: string;
  redeemed: boolean;
  createdAt: string;
  /** Masked (`CRX-••••-••••-ABCD`) unless you sent the card to yourself. */
  code: string;
}

export interface GiftCredit {
  id: string;
  amountCents: number;
  /** 'bucks' | 'cbx' — where the value landed. */
  rail: string | null;
  remainingCents: number | null;
  remainingBaseUnits: string | null;
  redeemedAt: string;
  expiresAt: string;
  expired: boolean;
}

export interface GiftCardRedemption {
  giftCardId: string;
  amountCents: number;
  rail: 'bucks' | 'cbx';
  /** Token quantity when the rail is cbx, as a decimal string. */
  baseUnits: string | null;
  expiresAt: string;
}

export class BuyerGiftCardsResource {
  constructor(private http: HttpClient) {}

  /** Cards you bought, newest first. Requires `buyer:giftcards:read`. */
  list() {
    return this.http.request<{ data: PurchasedGiftCard[] }>({
      method: 'GET',
      path: '/v1/buyer/gift-cards',
    });
  }

  /**
   * Gift card credit you redeemed and what is left of it.
   * `meta.giftCreditCents` / `meta.nextExpiresAt` summarise.
   * Requires `buyer:giftcards:read`.
   */
  credit() {
    return this.http.request<{
      data: GiftCredit[];
      meta?: { giftCreditCents: number; nextExpiresAt: string | null };
    }>({ method: 'GET', path: '/v1/buyer/gift-cards/credit' });
  }

  /** Redeem a code into your own balance. Requires `buyer:giftcards:write`. */
  redeem(code: string, opts: IdempotencyOpts = {}) {
    return this.http.request<{ data: GiftCardRedemption }>({
      method: 'POST',
      path: '/v1/buyer/gift-cards/redeem',
      body: { code },
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
