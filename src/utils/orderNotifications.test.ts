import test from 'node:test';
import assert from 'node:assert/strict';
import { Order } from '../types';
import {
  buildOrderStatusMap,
  buildOutForDeliveryAnnouncement,
  countUnreadNotifications,
  detectProcessingToOutForDelivery,
  detectTransitionToOutForDelivery,
  loadOutForDeliveryVoiceEnabled,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  OUT_FOR_DELIVERY_VOICE_PREF_KEY,
  saveOutForDeliveryVoiceEnabled,
  shouldAutoAnnounceOutForDelivery,
  StorageLike,
} from './orderNotifications';
import { LanguageCode } from './i18n';

function makeOrder(id: string, deliveryStatus: Order['deliveryStatus']): Order {
  return {
    id,
    userId: 'user-1',
    customerName: 'Aarav Sharma',
    customerEmail: 'aarav@example.com',
    customerPhone: '+91 98765 43210',
    deliveryAddress: 'Indiranagar, Bengaluru 560038',
    items: [
      {
        productId: 'prod-1',
        name: 'Aashirvaad Atta',
        unit: '5 kg',
        price: 265,
        quantity: 2,
        imageUrl: '/img.jpg',
      },
    ],
    subtotal: 530,
    deliveryFee: 0,
    discount: 20,
    total: 530,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    deliveryStatus,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:05:00.000Z',
  };
}

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => (store.has(key) ? store.get(key)! : null),
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

test('triggers unread alert when order transitions from Processing to Out for Delivery', () => {
  const prev = buildOrderStatusMap([makeOrder('VD-2492', 'Processing')]);
  const next = [makeOrder('VD-2492', 'Out for Delivery')];

  const alerts = detectProcessingToOutForDelivery(prev, next, '2026-01-01T10:15:00.000Z');
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].orderId, 'VD-2492');
  assert.equal(alerts[0].fromStatus, 'Processing');
  assert.equal(alerts[0].toStatus, 'Out for Delivery');
  assert.equal(alerts[0].read, false);
  assert.equal(alerts[0].itemCount, 2);
  assert.equal(alerts[0].total, 530);
});

test('does not trigger alert for non-Processing transitions or unchanged Out for Delivery orders', () => {
  const prev = buildOrderStatusMap([
    makeOrder('VD-1', 'Out for Delivery'),
    makeOrder('VD-2', 'Placed'),
    makeOrder('VD-3', 'Packed'),
    makeOrder('VD-4', 'Processing'),
  ]);

  const next = [
    makeOrder('VD-1', 'Out for Delivery'), // unchanged
    makeOrder('VD-2', 'Processing'), // Placed -> Processing
    makeOrder('VD-3', 'Out for Delivery'), // Packed -> Out for Delivery
    makeOrder('VD-4', 'Packed'), // Processing -> Packed
    makeOrder('VD-5', 'Out for Delivery'), // brand-new order already Out for Delivery (initial load)
  ];

  const alerts = detectProcessingToOutForDelivery(prev, next, '2026-01-01T10:20:00.000Z');
  assert.equal(alerts.length, 0);
});

test('detectTransitionToOutForDelivery triggers for Placed, Processing, and Packed transitions while ignoring unchanged or terminal orders', () => {
  const prev = buildOrderStatusMap([
    makeOrder('VD-10', 'Placed'),
    makeOrder('VD-11', 'Processing'),
    makeOrder('VD-12', 'Packed'),
    makeOrder('VD-13', 'Out for Delivery'),
    makeOrder('VD-14', 'Delivered'),
    makeOrder('VD-15', 'Cancelled'),
  ]);

  const next = [
    makeOrder('VD-10', 'Out for Delivery'), // Placed -> Out for Delivery
    makeOrder('VD-11', 'Out for Delivery'), // Processing -> Out for Delivery
    makeOrder('VD-12', 'Out for Delivery'), // Packed -> Out for Delivery
    makeOrder('VD-13', 'Out for Delivery'), // unchanged
    makeOrder('VD-14', 'Out for Delivery'), // terminal Delivered -> ignored
    makeOrder('VD-15', 'Out for Delivery'), // terminal Cancelled -> ignored
    makeOrder('VD-16', 'Out for Delivery'), // initial load -> ignored
  ];

  const alerts = detectTransitionToOutForDelivery(prev, next, '2026-01-01T10:30:00.000Z');
  assert.deepEqual(
    alerts.map((a) => [a.orderId, a.fromStatus, a.toStatus]),
    [
      ['VD-10', 'Placed', 'Out for Delivery'],
      ['VD-11', 'Processing', 'Out for Delivery'],
      ['VD-12', 'Packed', 'Out for Delivery'],
    ]
  );
});

test('optional AI voice announcement preference defaults to false and persists cleanly', () => {
  const storage = createMemoryStorage();
  assert.equal(loadOutForDeliveryVoiceEnabled(null), false);
  assert.equal(loadOutForDeliveryVoiceEnabled(storage), false);

  saveOutForDeliveryVoiceEnabled(storage, true);
  assert.equal(storage.getItem(OUT_FOR_DELIVERY_VOICE_PREF_KEY), 'true');
  assert.equal(loadOutForDeliveryVoiceEnabled(storage), true);

  saveOutForDeliveryVoiceEnabled(storage, false);
  assert.equal(storage.getItem(OUT_FOR_DELIVERY_VOICE_PREF_KEY), 'false');
  assert.equal(loadOutForDeliveryVoiceEnabled(storage), false);

  // Storage throwing errors should fail closed without crashing
  const throwingStorage: StorageLike = {
    getItem: () => {
      throw new Error('Blocked');
    },
    setItem: () => {
      throw new Error('Blocked');
    },
  };
  assert.equal(loadOutForDeliveryVoiceEnabled(throwingStorage), false);
  assert.doesNotThrow(() => saveOutForDeliveryVoiceEnabled(throwingStorage, true));
});

test('shouldAutoAnnounceOutForDelivery gates playback strictly on opt-in and new transitions', () => {
  assert.equal(shouldAutoAnnounceOutForDelivery(false, 1), false);
  assert.equal(shouldAutoAnnounceOutForDelivery(true, 0), false);
  assert.equal(shouldAutoAnnounceOutForDelivery(true, 1), true);
  assert.equal(shouldAutoAnnounceOutForDelivery(true, 3), true);
});

test('buildOutForDeliveryAnnouncement formats natural scripts across all 6 supported languages', () => {
  const languages: LanguageCode[] = ['en', 'hi', 'te', 'ta', 'kn', 'mr'];
  for (const lang of languages) {
    const script = buildOutForDeliveryAnnouncement(
      {
        orderId: 'VD-2492',
        customerName: 'Aarav Sharma',
        itemCount: 3,
        total: 645,
      },
      lang
    );
    assert.ok(script.includes('VD-2492'), `Missing order ID for ${lang}`);
    assert.ok(script.includes('Aarav'), `Missing customer first name for ${lang}`);
    assert.ok(script.includes('₹645'), `Missing Indian Rupee total for ${lang}`);
    assert.ok(script.includes('VOICE DOST'), `Missing brand name for ${lang}`);
  }

  const singleItemEn = buildOutForDeliveryAnnouncement(
    { orderId: 'VD-99', itemCount: 1, total: 120 },
    'en'
  );
  assert.ok(singleItemEn.includes('1 item'));
  assert.ok(singleItemEn.includes('Out for Delivery'));
});

test('unread counting and read marking helpers update state cleanly', () => {
  const prev = buildOrderStatusMap([
    makeOrder('VD-100', 'Processing'),
    makeOrder('VD-101', 'Processing'),
  ]);
  const next = [
    makeOrder('VD-100', 'Out for Delivery'),
    makeOrder('VD-101', 'Out for Delivery'),
  ];

  const alerts = detectProcessingToOutForDelivery(prev, next, '2026-01-01T10:25:00.000Z');
  assert.equal(countUnreadNotifications(alerts), 2);

  const afterOne = markNotificationAsRead(alerts, alerts[0].id);
  assert.equal(countUnreadNotifications(afterOne), 1);
  assert.equal(afterOne[0].read, true);
  assert.equal(afterOne[1].read, false);

  const afterAll = markAllNotificationsAsRead(afterOne);
  assert.equal(countUnreadNotifications(afterAll), 0);
});
