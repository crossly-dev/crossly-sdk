/**
 * Insurance, signature confirmation and customs on a Crossly Shipping label (POST /v1/orders/{id}/rates,
 * GET /v1/orders/{id}/shipping-protection). Mirrors the api's @crosslister/shared constants/shipping-add-ons.ts; the
 * SDK has no runtime dependency on it.
 */
export type ShippingSignature = 'none' | 'standard' | 'adult';

export type CustomsContentsType =
  | 'MERCHANDISE'
  | 'GIFT'
  | 'DOCUMENTS'
  | 'SAMPLE'
  | 'RETURN_MERCHANDISE'
  | 'HUMANITARIAN_DONATION'
  | 'OTHER';

/** A US export's exemption from an EEI filing. */
export type EelPfcCode = 'NOEEI_30_37_a' | 'NOEEI_30_37_h' | 'NOEEI_30_37_f' | 'NOEEI_30_36';

export interface CustomsItem {
  description: string;
  quantity: number;
  /** Per unit, USD cents. */
  valueCents: number;
  /** Per unit; omitted = the parcel weight shared across lines. */
  weightOz?: number;
  hsCode?: string;
  /** ISO 3166 alpha-2. */
  originCountry: string;
}

export interface CustomsDeclarationInput {
  contentsType?: CustomsContentsType;
  /** Required when contentsType is OTHER. */
  contentsExplanation?: string;
  items: CustomsItem[];
  eelPfc?: EelPfcCode;
}

/** The add-on fields of a rate quote. Omitted = the store's rules. */
export interface ShippingAddOns {
  /** null (or amountCents 0) = no insurance. */
  insurance?: { amountCents: number } | null;
  signature?: ShippingSignature;
  /** Only used when the label crosses a border; omitted = the order's own lines. */
  customs?: CustomsDeclarationInput;
}

export interface RatesInput extends ShippingAddOns {
  weightOz: number;
  presetId?: string;
  lengthIn?: number;
  widthIn?: number;
  heightIn?: number;
}

export interface ShippingProtection {
  orderTotalCents: number;
  /** The store's rules (Settings › Shipping › Protection). */
  defaults: { insureOverCents: number | null; signatureOverCents: number | null; signatureType: 'standard' | 'adult' };
  insuranceAmountCents: number | null;
  signature: ShippingSignature;
  fromCountry: string;
  toCountry: string;
  international: boolean;
  customs: { contentsType: CustomsContentsType; items: CustomsItem[] } | null;
}
