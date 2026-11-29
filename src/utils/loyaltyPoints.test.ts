import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEarnedDostPoints,
  calculateVoucherDiscount,
  createPurchaseEarnTransaction,
  createRedemptionPayload,
  getLoyaltyTier,
  LOYALTY_REWARD_CATALOG,
  summarizeLoyalty,
} from './loyaltyPoints';
import { LoyaltyTransaction, LoyaltyVoucher, Order } from '../types';

test('calculateEarnedDostPoints awards 1 Dost Point per ₹10 spent', () => {
  assert.equal(calculateEarnedDostPoints(0), 0);
  assert.equal(calculateEarnedDostPoints(9), 0);
  assert.equal(calculateEarnedDostPoints(10), 1);
  assert.equal(calculateEarnedDostPoints(245), 24);
  assert.equal(calculateEarnedDostPoints(540), 54);
  assert.equal(calculateEarnedDostPoints(-50), 0);
});

test('getLoyaltyTier computes tier names and next-tier progress accurately', () => {
  const starter = getLoyaltyTier(75);
  assert.equal(starter.name, 'Fresh Starter');
  assert.equal(starter.nextTierName, 'Green Regular');
  assert.equal(starter.pointsToNext, 75);
  assert.equal(starter.progressPercent, 50);

  const regular = getLoyaltyTier(165);
  assert.equal(regular.name, 'Green Regular');
  assert.equal(regular.nextTierName, 'Dost Gold');
  assert.equal(regular.pointsToNext, 335);

  const platinum = getLoyaltyTier(1800);
  assert.equal(platinum.name, 'Dost Platinum');
  assert.equal(platinum.nextTierName, null);
  assert.equal(platinum.progressPercent, 100);
});

test('createRedemptionPayload validates balance and generates paired transaction + active voucher', () => {
  const reward50 = LOYALTY_REWARD_CATALOG[0]; // 50 pts -> ₹25 off

  assert.throws(
    () =>
      createRedemptionPayload({
        userId: 'user-1',
        availablePoints: 30,
        reward: reward50,
      }),
    /20 more Dost Points/
  );

  const { transaction, voucher } = createRedemptionPayload({
    userId: 'user-1',
    availablePoints: 165,
    reward: reward50,
    nowIso: '2026-11-27T10:00:00.000Z',
    uniqueSuffix: 'AB12',
  });

  assert.equal(transaction.type, 'redeemed');
  assert.equal(transaction.points, 50);
  assert.equal(voucher.code, 'DOST25-AB12');
  assert.equal(voucher.discountAmount, 25);
  assert.equal(voucher.status, 'active');
  assert.equal(transaction.voucherId, voucher.id);
});

test('summarizeLoyalty computes available points, lifetime totals, and active voucher count', () => {
  const transactions: LoyaltyTransaction[] = [
    {
      id: 'tx-1',
      userId: 'u1',
      type: 'earned',
      points: 165,
      title: 'Orders',
      createdAt: '2026-11-27T09:00:00.000Z',
    },
    {
      id: 'tx-2',
      userId: 'u1',
      type: 'redeemed',
      points: 50,
      title: 'Redeemed ₹25',
      createdAt: '2026-11-27T10:00:00.000Z',
    },
  ];
  const vouchers: LoyaltyVoucher[] = [
    {
      id: 'v1',
      userId: 'u1',
      code: 'DOST25-1111',
      label: '₹25 Off',
      discountAmount: 25,
      minOrderAmount: 149,
      pointsCost: 50,
      status: 'active',
      createdAt: '2026-11-27T10:00:00.000Z',
      updatedAt: '2026-11-27T10:00:00.000Z',
    },
  ];

  const summary = summarizeLoyalty(transactions, vouchers);
  assert.equal(summary.lifetimeEarned, 165);
  assert.equal(summary.lifetimeRedeemed, 50);
  assert.equal(summary.availablePoints, 115);
  assert.equal(summary.tier.name, 'Green Regular');
  assert.equal(summary.activeVouchersCount, 1);
});

test('calculateVoucherDiscount enforces minimum order threshold and caps discount safely', () => {
  const voucher: LoyaltyVoucher = {
    id: 'v1',
    userId: 'u1',
    code: 'DOST25-9999',
    label: '₹25 Off',
    discountAmount: 25,
    minOrderAmount: 149,
    pointsCost: 50,
    status: 'active',
    createdAt: '2026-11-27T10:00:00.000Z',
    updatedAt: '2026-11-27T10:00:00.000Z',
  };

  const belowMin = calculateVoucherDiscount(120, 25, voucher);
  assert.equal(belowMin.eligible, false);
  assert.equal(belowMin.appliedDiscount, 0);
  assert.equal(belowMin.finalTotal, 145);

  const eligible = calculateVoucherDiscount(245, 25, voucher);
  assert.equal(eligible.eligible, true);
  assert.equal(eligible.appliedDiscount, 25);
  assert.equal(eligible.finalTotal, 245);

  const usedResult = calculateVoucherDiscount(300, 0, { ...voucher, status: 'used' });
  assert.equal(usedResult.eligible, false);
  assert.equal(usedResult.appliedDiscount, 0);
});

test('createPurchaseEarnTransaction creates an earned ledger record for placed orders', () => {
  const order: Order = {
    id: 'VD-9001',
    userId: 'u1',
    customerName: 'Aarav',
    customerEmail: 'aarav@example.com',
    customerPhone: '+91 98765 43210',
    deliveryAddress: 'Indiranagar, Bengaluru 560038',
    items: [],
    subtotal: 245,
    deliveryFee: 0,
    discount: 25,
    total: 220,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    deliveryStatus: 'Placed',
    createdAt: '2026-11-27T12:00:00.000Z',
    updatedAt: '2026-11-27T12:00:00.000Z',
  };

  const tx = createPurchaseEarnTransaction(order);
  assert.ok(tx);
  assert.equal(tx.type, 'earned');
  assert.equal(tx.points, 22);
  assert.equal(tx.orderId, 'VD-9001');
});
