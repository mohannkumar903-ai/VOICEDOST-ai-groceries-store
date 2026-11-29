import { Product } from '../types';

export const ALLOWED_OFFER_PERCENTS = [0, 5, 10, 15, 20, 25, 30, 35, 40] as const;

export type OfferPercentOption = (typeof ALLOWED_OFFER_PERCENTS)[number];

/**
 * Computes the fixed selling price strictly from the immutable MRP and offer discount %.
 * Base MRP can NEVER be changed after product creation — only offers adjust the final price.
 */
export function computeOfferOnlyPrice(fixedMrp: number, offerPercent: number): number {
  const safeMrp = Math.max(1, Math.round(Number(fixedMrp) || 1));
  const clampedPct = Math.max(0, Math.min(50, Math.round(Number(offerPercent) || 0)));
  if (clampedPct === 0) return safeMrp;
  return Math.max(1, Math.round(safeMrp * (1 - clampedPct / 100)));
}

/**
 * Derives the nearest valid offer tier percentage from an existing product's price and fixed MRP.
 */
export function detectCurrentOfferPercent(price: number, fixedMrp: number): number {
  if (!fixedMrp || fixedMrp <= 0 || price >= fixedMrp) return 0;
  const raw = Math.round(((fixedMrp - price) / fixedMrp) * 100);
  let nearest: number = ALLOWED_OFFER_PERCENTS[0];
  let bestDiff = Math.abs(raw - nearest);
  for (const pct of ALLOWED_OFFER_PERCENTS) {
    const diff = Math.abs(raw - pct);
    if (diff < bestDiff) {
      bestDiff = diff;
      nearest = pct;
    }
  }
  return nearest;
}

/**
 * Enforces the "No Price Edit — Offers Only" rule when saving updates to an existing product:
 * - Original MRP is permanently locked (immutable).
 * - Selling price is computed strictly from locked MRP and offerPercent.
 */
export function applyOfferOnlyUpdate(
  existingProduct: Product,
  updates: {
    name?: string;
    description?: string;
    unit?: string;
    stock?: number;
    isPopular?: boolean;
    offerPercent: number;
    offerLabel?: string;
  }
): Product {
  const lockedMrp = Math.max(1, Math.round(existingProduct.mrp || existingProduct.price));
  const clampedPct = Math.max(0, Math.min(50, Math.round(updates.offerPercent)));
  const isSpecialOffer = clampedPct > 0;
  const price = computeOfferOnlyPrice(lockedMrp, clampedPct);
  const customLabel = (updates.offerLabel || '').trim();
  const offerLabel = isSpecialOffer ? customLabel || `${clampedPct}% off` : undefined;

  return {
    ...existingProduct,
    name: updates.name !== undefined ? updates.name.trim() : existingProduct.name,
    description:
      updates.description !== undefined ? updates.description.trim() : existingProduct.description,
    unit: updates.unit !== undefined ? updates.unit.trim() : existingProduct.unit,
    stock:
      updates.stock !== undefined
        ? Math.max(0, Math.round(updates.stock))
        : existingProduct.stock,
    isPopular: updates.isPopular !== undefined ? updates.isPopular : existingProduct.isPopular,
    mrp: lockedMrp,
    price,
    isSpecialOffer,
    offerLabel,
  };
}

/**
 * Selects a compact, high-relevance slice of the 1,000+ catalog for Gemini AI Voice / Chat / Vision
 * prompts so responses remain fast and accurate across the entire store.
 */
export function selectCatalogSliceForAi(
  products: Product[],
  queryText: string,
  limit = 55
): Product[] {
  if (products.length <= limit) return products;

  const tokens = queryText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);

  const scored = products.map((product, index) => {
    const hay = `${product.name} ${product.category} ${product.unit} ${product.description}`.toLowerCase();
    let score = 0;

    // Flagship top 28 products always get a strong baseline
    if (index < 28) score += 20;
    if (product.isPopular) score += 6;
    if (product.isSpecialOffer) score += 2;

    for (const tok of tokens) {
      if (product.name.toLowerCase().includes(tok)) {
        score += 35;
      } else if (product.category.toLowerCase().includes(tok)) {
        score += 18;
      } else if (hay.includes(tok)) {
        score += 10;
      }
    }

    return { product, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, limit).map((s) => s.product);
}
