import test from 'node:test';
import assert from 'node:assert/strict';
import { Order } from '../types';
import {
  buildOrderStatusMap,
  countUnreadNotifications,
  detectProcessingToOutForDelivery,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './orderNotifications';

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
