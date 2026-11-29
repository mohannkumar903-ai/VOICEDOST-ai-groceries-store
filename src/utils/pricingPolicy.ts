import { Product } from '../types';

export const OFFER_DISCOUNT_PRESETS = [0, 5, 10, 15, 20, 25, 30] as const;
export const MAX_OFFER_DISCOUNT_PERCENT = 50;

export interface OfferPricingResult {
  price: number;
  mrp: number;
  discountPercent: number;
  isSpecialOffer: boolean;
  offerLabel?: string;
}

/**
 * Computes the selling price strictly from an immutable Fixed MRP and an offer discount percentage.
 * Base MRP is never edited; only promotional offer discounts are permitted.
 */
export function computeOfferPriceFromFixedMrp(
  fixedMrp: number,
  offerDiscountPercent: number,
  customOfferLabel?: string
): OfferPricingResult {
  const safeMrp = Math.max(1, Math.round(Number(fixedMrp) || 1));
  const clampedPercent = Math.max(
    0,
    Math.min(MAX_OFFER_DISCOUNT_PERCENT, Math.round(Number(offerDiscountPercent) || 0))
  );

  if (clampedPercent === 0) {
    return {
      price: safeMrp,
      mrp: safeMrp,
      discountPercent: 0,
      isSpecialOffer: false,
      offerLabel: undefined,
    };
  }

  const discountedPrice = Math.max(1, Math.round(safeMrp * (1 - clampedPercent / 100)));
  const cleanedLabel = customOfferLabel?.trim();

  return {
    price: Math.min(safeMrp, discountedPrice),
    mrp: safeMrp,
    discountPercent: clampedPercent,
    isSpecialOffer: true,
    offerLabel: cleanedLabel || `${clampedPercent}% off`,
  };
}

/**
 * Infers the current offer percentage (0-50) from an existing product's fixed MRP and price.
 */
export function inferOfferPercentFromProduct(product: Pick<Product, 'price' | 'mrp' | 'isSpecialOffer'>): number {
  const safeMrp = Math.max(1, Number(product.mrp) || 1);
  const safePrice = Math.max(1, Math.min(safeMrp, Number(product.price) || safeMrp));
  if (safePrice >= safeMrp) return 0;
  const rawPct = Math.round(((safeMrp - safePrice) / safeMrp) * 100);
  return Math.max(0, Math.min(MAX_OFFER_DISCOUNT_PERCENT, rawPct));
}

/**
 * Applies an offers-only update to an existing product while locking its base MRP immutably.
 */
export function applyOfferOnlyUpdate(
  existingProduct: Product,
  options: {
    offerDiscountPercent: number;
    customOfferLabel?: string;
    stock?: number;
    isPopular?: boolean;
  }
): Product {
  const fixedMrp = Math.max(1, Math.round(existingProduct.mrp));
  const computed = computeOfferPriceFromFixedMrp(
    fixedMrp,
    options.offerDiscountPercent,
    options.customOfferLabel
  );
  const nextStock =
    typeof options.stock === 'number' && Number.isFinite(options.stock)
      ? Math.max(0, Math.round(options.stock))
      : existingProduct.stock;

  return {
    ...existingProduct,
    mrp: fixedMrp,
    price: computed.price,
    isSpecialOffer: computed.isSpecialOffer,
    offerLabel: computed.offerLabel,
    stock: nextStock,
    isPopular: typeof options.isPopular === 'boolean' ? options.isPopular : existingProduct.isPopular,
  };
}
