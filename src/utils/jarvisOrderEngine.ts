import {
  CartItem,
  LiveLocation,
  Order,
  PaymentLinkInfo,
  PaymentMethod,
  UserProfile,
} from '../types';
import { calculateCartTotals, formatINR } from './groceryEngine';

export const DEFAULT_MERCHANT_VPA = 'voicedost@okaxis';
export const DEFAULT_MERCHANT_NAME = 'VOICE DOST Groceries';

export interface UpiPaymentUriOptions {
  orderId: string;
  amount: number;
  merchantVpa?: string;
  merchantName?: string;
  note?: string;
}

/**
 * Generates an NPCI-compliant UPI deep link URI for Indian payment apps
 * (Google Pay, PhonePe, Paytm, BHIM).
 */
export function buildUpiPaymentUri(options: UpiPaymentUriOptions): string {
  const pa = (options.merchantVpa || DEFAULT_MERCHANT_VPA).trim();
  const pn = (options.merchantName || DEFAULT_MERCHANT_NAME).trim();
  const safeAmount = Math.max(1, Math.round(options.amount));
  const tn = (options.note || `VOICE DOST Order ${options.orderId}`).trim().slice(0, 80);

  const params = new URLSearchParams({
    pa,
    pn,
    tr: options.orderId,
    am: safeAmount.toFixed(2),
    cu: 'INR',
    tn,
  });

  return `upi://pay?${params.toString()}`;
}

/**
 * Generates a shareable web payment link that opens the order's instant pay screen.
 */
export function buildShareablePaymentUrl(origin: string, orderId: string, amount: number): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const safeAmount = Math.max(1, Math.round(amount));
  const params = new URLSearchParams({
    payOrder: orderId,
    amount: String(safeAmount),
  });
  return `${cleanOrigin}/?${params.toString()}`;
}

/**
 * Parses a payment link query string (e.g. ?payOrder=VD-4821&amount=237).
 */
export function parsePaymentLinkFromSearch(
  search: string
): { orderId: string; amount?: number } | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const orderId = params.get('payOrder')?.trim();
  if (!orderId || !/^[A-Za-z0-9_-]{3,40}$/.test(orderId)) {
    return null;
  }
  const amountRaw = Number(params.get('amount'));
  return {
    orderId,
    amount: Number.isFinite(amountRaw) && amountRaw > 0 ? Math.round(amountRaw) : undefined,
  };
}

export function buildPaymentShareMessage(params: {
  orderId: string;
  total: number;
  deliveryAddress: string;
  paymentUrl: string;
  upiUri: string;
}): string {
  return [
    `VOICE DOST Order #${params.orderId} Confirmed!`,
    `Amount Payable: ${formatINR(params.total)} (Indian Retail Price)`,
    `Delivering to: ${params.deliveryAddress}`,
    `Pay Online via Link: ${params.paymentUrl}`,
    `Direct UPI Pay: ${params.upiUri}`,
  ].join('\n');
}

export function buildPaymentLinkInfo(params: {
  order: Order;
  origin: string;
  merchantVpa?: string;
}): PaymentLinkInfo {
  const merchantVpa = params.merchantVpa || DEFAULT_MERCHANT_VPA;
  const paymentUrl = buildShareablePaymentUrl(params.origin, params.order.id, params.order.total);
  const upiUri = buildUpiPaymentUri({
    orderId: params.order.id,
    amount: params.order.total,
    merchantVpa,
    note: `VOICE DOST Order ${params.order.id}`,
  });
  const shareMessage = buildPaymentShareMessage({
    orderId: params.order.id,
    total: params.order.total,
    deliveryAddress: params.order.deliveryAddress,
    paymentUrl,
    upiUri,
  });

  return {
    orderId: params.order.id,
    amount: params.order.total,
    paymentUrl,
    upiUri,
    merchantVpa,
    shareMessage,
    deliveryAddress: params.order.deliveryAddress,
    status: params.order.paymentStatus,
    createdAt: params.order.createdAt,
  };
}

export interface CreateJarvisOrderInput {
  items: CartItem[];
  deliveryAddress: string;
  userProfile: UserProfile | null;
  paymentMethod?: PaymentMethod;
  customerPhone?: string;
  orderId?: string;
}

/**
 * Builds a validated Order record ready for Firestore persistence or local state
 * when Jarvis autonomously places an order and sends a payment link.
 */
export function createJarvisOrderPayload(input: CreateJarvisOrderInput): Order {
  if (input.items.length === 0) {
    throw new Error('Cannot place an order with an empty cart.');
  }
  const address = input.deliveryAddress.trim();
  if (address.length < 8) {
    throw new Error('A valid delivery address is required before placing the order.');
  }

  const totals = calculateCartTotals(input.items);
  const orderId = input.orderId || `VD-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();
  const paymentMethod: PaymentMethod = input.paymentMethod || 'UPI';

  const customerName = (input.userProfile?.displayName || 'VOICE DOST Shopper').trim().slice(0, 100);
  const customerEmail = (input.userProfile?.email || 'shopper@voicedost.in').trim().slice(0, 160);
  const customerPhone = (input.customerPhone || input.userProfile?.phone || '+91 98765 43210')
    .trim()
    .slice(0, 24);

  return {
    id: orderId,
    userId: input.userProfile?.uid || 'guest-user',
    customerName,
    customerEmail,
    customerPhone,
    deliveryAddress: address.slice(0, 360),
    items: input.items.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      unit: product.unit,
      price: product.price,
      quantity,
      imageUrl: product.imageUrl,
    })),
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    discount: totals.savings,
    total: totals.total,
    paymentMethod,
    paymentReference: `PayLink · ${orderId}`,
    paymentStatus: 'Pending',
    deliveryStatus: 'Placed',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface RawAddressComponent {
  longText?: string;
  shortText?: string;
  long_name?: string;
  short_name?: string;
  types?: string[];
}

/**
 * Extracts structured Indian street, city, postal code, and landmark from
 * Google Geocoding API (v4 or JSON) address components.
 */
export function parseGeocodingAddressComponents(params: {
  lat: number;
  lng: number;
  formattedAddress?: string;
  components?: RawAddressComponent[];
  plusCode?: string;
  placeId?: string;
  accuracyMeters?: number;
}): LiveLocation {
  const comps = params.components || [];
  const getComp = (typeList: string[]): string => {
    for (const targetType of typeList) {
      const found = comps.find((c) => Array.isArray(c.types) && c.types.includes(targetType));
      if (found) {
        return (found.longText || found.long_name || found.shortText || found.short_name || '').trim();
      }
    }
    return '';
  };

  const streetParts = [
    getComp(['premise', 'subpremise', 'street_number']),
    getComp(['route']),
    getComp(['sublocality_level_2', 'sublocality_level_1', 'neighborhood', 'sublocality']),
  ].filter(Boolean);

  const city =
    getComp(['locality', 'administrative_area_level_2', 'administrative_area_level_1']) || 'India';
  const postalCode = getComp(['postal_code']) || '560001';
  const landmark = getComp(['point_of_interest', 'neighborhood', 'sublocality_level_1']) || undefined;

  const formattedAddress =
    (params.formattedAddress || '').trim() ||
    [...streetParts, city, postalCode].filter(Boolean).join(', ') ||
    `GPS (${params.lat.toFixed(5)}, ${params.lng.toFixed(5)})`;

  const street =
    streetParts.join(', ') ||
    formattedAddress.split(',').slice(0, 2).join(',').trim() ||
    `GPS Location ${params.lat.toFixed(4)}, ${params.lng.toFixed(4)}`;

  return {
    lat: params.lat,
    lng: params.lng,
    formattedAddress,
    street,
    city,
    postalCode,
    landmark,
    plusCode: params.plusCode,
    placeId: params.placeId,
    accuracyMeters: params.accuracyMeters,
    detectedAt: new Date().toISOString(),
  };
}
