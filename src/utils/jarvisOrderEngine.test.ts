import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaymentLinkInfo,
  buildShareablePaymentUrl,
  buildUpiPaymentUri,
  createJarvisOrderPayload,
  parseGeocodingAddressComponents,
  parsePaymentLinkFromSearch,
} from './jarvisOrderEngine';
import { SEED_PRODUCTS } from '../data/seedCatalog';

test('buildUpiPaymentUri formats a valid NPCI INR UPI deep link', () => {
  const uri = buildUpiPaymentUri({
    orderId: 'VD-9021',
    amount: 237,
    merchantVpa: 'voicedost@okaxis',
  });
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=voicedost%40okaxis'));
  assert.ok(uri.includes('am=237.00'));
  assert.ok(uri.includes('cu=INR'));
  assert.ok(uri.includes('tr=VD-9021'));
});

test('buildShareablePaymentUrl and parsePaymentLinkFromSearch round-trip cleanly', () => {
  const url = buildShareablePaymentUrl('https://voicedost.in/', 'VD-4410', 399);
  assert.equal(url, 'https://voicedost.in/?payOrder=VD-4410&amount=399');
  const parsed = parsePaymentLinkFromSearch(url.split('?')[1]);
  assert.deepEqual(parsed, { orderId: 'VD-4410', amount: 399 });
  assert.equal(parsePaymentLinkFromSearch('?foo=bar'), null);
});

test('createJarvisOrderPayload builds a valid autonomous order with INR totals and Pending payment link status', () => {
  const apples = SEED_PRODUCTS.find((p) => p.id === 'prod-kashmir-apples')!;
  const milk = SEED_PRODUCTS.find((p) => p.id === 'prod-farm-milk')!;

  const order = createJarvisOrderPayload({
    items: [
      { product: apples, quantity: 1 },
      { product: milk, quantity: 2 },
    ],
    deliveryAddress: '100 Feet Road, Indiranagar, Bengaluru 560038',
    userProfile: null,
    orderId: 'VD-5555',
  });

  assert.equal(order.id, 'VD-5555');
  assert.equal(order.deliveryStatus, 'Placed');
  assert.equal(order.paymentStatus, 'Pending');
  assert.equal(order.paymentMethod, 'UPI');
  assert.equal(order.subtotal, apples.price + milk.price * 2);
  assert.equal(order.deliveryFee, 0); // > ₹299 free delivery
  assert.equal(order.total, order.subtotal);

  const link = buildPaymentLinkInfo({ order, origin: 'http://localhost:3000' });
  assert.ok(link.paymentUrl.includes('payOrder=VD-5555'));
  assert.ok(link.upiUri.includes('cu=INR'));
  assert.ok(link.shareMessage.includes('₹'));
});

test('parseGeocodingAddressComponents extracts Indian street, city, and PIN code from v4 components', () => {
  const loc = parseGeocodingAddressComponents({
    lat: 12.9716,
    lng: 77.5946,
    formattedAddress: 'MG Road, Shivaji Nagar, Bengaluru, Karnataka 560001, India',
    components: [
      { longText: 'MG Road', types: ['route'] },
      { longText: 'Shivaji Nagar', types: ['sublocality_level_1'] },
      { longText: 'Bengaluru', types: ['locality'] },
      { longText: '560001', types: ['postal_code'] },
    ],
  });

  assert.equal(loc.city, 'Bengaluru');
  assert.equal(loc.postalCode, '560001');
  assert.equal(loc.street, 'MG Road, Shivaji Nagar');
  assert.equal(loc.lat, 12.9716);
});
