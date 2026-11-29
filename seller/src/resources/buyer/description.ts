/**
 * The listing description shape `BuyerResource.getListing` returns (`ListingDetail.descriptionBlocks`).
 * Exported from the package root (resources.ts).
 */

/** A run of description text. Only bold and italic survive; a newline in `text` is a line break. */
export interface DescriptionInline {
  text: string;
  bold?: true;
  italic?: true;
}

/**
 * A listing description as typed blocks, built server-side from the seller's HTML template or plain text
 * (no raw HTML ever): headings, paragraphs, lists, label/value fields. Store-policy sections (shipping,
 * returns, payment, contact) are left out; a template cut off before any product text arrives as a
 * "Details" heading over the item specifics.
 */
export type DescriptionBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; inlines: DescriptionInline[] }
  | { type: 'list'; ordered: boolean; items: DescriptionInline[][] }
  | { type: 'fields'; rows: Array<{ label: string; value: string }> };
