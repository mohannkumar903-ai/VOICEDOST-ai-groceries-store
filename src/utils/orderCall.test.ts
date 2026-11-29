import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderConfirmationCallScript,
  buildTelCallUri,
  formatCallDuration,
} from './orderCall';

test('buildTelCallUri formats Indian 10-digit and international numbers into valid tel URIs', () => {
  assert.equal(buildTelCallUri('9876543210'), 'tel:+919876543210');
  assert.equal(buildTelCallUri('+91 98765 43210'), 'tel:+919876543210');
  assert.equal(buildTelCallUri('123'), null);
  assert.equal(buildTelCallUri(''), null);
});

test('buildOrderConfirmationCallScript includes customer name, order ID, INR total, and localized greetings', () => {
  const sampleOrder = {
    id: 'VD-2026-9910',
    customerName: 'Aarav Sharma',
    items: [
      {
        productId: 'prod-kashmir-apples',
        name: 'Kashmir Red Apples',
        unit: '1 kg',
        price: 169,
        quantity: 2,
        imageUrl: '/images/products/kashmir-apples.png',
      },
    ],
    total: 338,
    deliveryAddress: '42 Indiranagar 100 Feet Road, Bengaluru 560038',
    paymentMethod: 'UPI' as const,
  };

  const enScript = buildOrderConfirmationCallScript(sampleOrder, 'en');
  assert.match(enScript, /Aarav Sharma/);
  assert.match(enScript, /2026-9910/);
  assert.match(enScript, /₹338/);
  assert.match(enScript, /Kashmir Red Apples/);

  const hiScript = buildOrderConfirmationCallScript(sampleOrder, 'hi');
  assert.match(hiScript, /नमस्ते Aarav Sharma/);
  assert.match(hiScript, /₹338/);
});

test('formatCallDuration formats elapsed seconds as MM:SS', () => {
  assert.equal(formatCallDuration(0), '00:00');
  assert.equal(formatCallDuration(9), '00:09');
  assert.equal(formatCallDuration(75), '01:15');
});
