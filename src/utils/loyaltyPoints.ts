import {
  LoyaltyRewardOption,
  LoyaltyTierInfo,
  LoyaltyTransaction,
  LoyaltyVoucher,
  Order,
} from '../types';

export const DOST_POINTS_PER_RUPEE_DIVISOR = 10; // 1 Dost Point earned per ₹10 spent

export const LOYALTY_REWARD_CATALOG: LoyaltyRewardOption[] = [
  {
    id: 'reward-25',
    label: '₹25 Instant Grocery Discount',
    shortLabel: '₹25 Off',
    pointsCost: 50,
    discountAmount: 25,
    minOrderAmount: 149,
    description: 'Save ₹25 on any grocery basket of ₹149 or more.',
  },
  {
    id: 'reward-60',
    label: '₹60 Basket Saver Voucher',
    shortLabel: '₹60 Off',
    pointsCost: 100,
    discountAmount: 60,
    minOrderAmount: 299,
    description: 'Save ₹60 on fresh produce, dairy & daily essentials (min ₹299).',
  },
  {
    id: 'reward-150',
    label: '₹150 Family Pantry Reward',
    shortLabel: '₹150 Off',
    pointsCost: 250,
    discountAmount: 150,
    minOrderAmount: 599,
    description: 'Take ₹150 off weekly family restocks of ₹599 or more.',
  },
  {
    id: 'reward-350',
    label: '₹350 Super Monthly Stock-Up',
    shortLabel: '₹350 Off',
    pointsCost: 500,
    discountAmount: 350,
    minOrderAmount: 1199,
    description: 'Best value: 70p per point on monthly pantry orders above ₹1,199.',
  },
];

export interface LoyaltySummary {
  availablePoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  tier: LoyaltyTierInfo;
  activeVouchersCount: number;
}

/**
 * Calculates Dost Points earned on a grocery purchase: 1 Dost Point per ₹10 spent.
 */
export function calculateEarnedDostPoints(orderTotalINR: number): number {
  if (!Number.isFinite(orderTotalINR) || orderTotalINR <= 0) return 0;
  return Math.floor(orderTotalINR / DOST_POINTS_PER_RUPEE_DIVISOR);
}

/**
 * Determines the member's loyalty tier and progress toward the next tier
 * based on lifetime earned Dost Points.
 */
export function getLoyaltyTier(lifetimeEarned: number): LoyaltyTierInfo {
  const pts = Math.max(0, Math.floor(lifetimeEarned));
  if (pts >= 1500) {
    return {
      name: 'Dost Platinum',
      minPoints: 1500,
      nextTierName: null,
      nextTierPoints: null,
      pointsToNext: 0,
      progressPercent: 100,
    };
  }
  if (pts >= 500) {
    const progressPercent = Math.round(((pts - 500) / (1500 - 500)) * 100);
    return {
      name: 'Dost Gold',
      minPoints: 500,
      nextTierName: 'Dost Platinum',
      nextTierPoints: 1500,
      pointsToNext: 1500 - pts,
      progressPercent,
    };
  }
  if (pts >= 150) {
    const progressPercent = Math.round(((pts - 150) / (500 - 150)) * 100);
    return {
      name: 'Green Regular',
      minPoints: 150,
      nextTierName: 'Dost Gold',
      nextTierPoints: 500,
      pointsToNext: 500 - pts,
      progressPercent,
    };
  }
  const progressPercent = Math.round((pts / 150) * 100);
  return {
    name: 'Fresh Starter',
    minPoints: 0,
    nextTierName: 'Green Regular',
    nextTierPoints: 150,
    pointsToNext: 150 - pts,
    progressPercent,
  };
}

/**
 * Summarizes Dost Points balance, lifetime totals, tier progress, and active voucher count.
 */
export function summarizeLoyalty(
  transactions: LoyaltyTransaction[],
  vouchers: LoyaltyVoucher[]
): LoyaltySummary {
  let lifetimeEarned = 0;
  let lifetimeRedeemed = 0;

  for (const tx of transactions) {
    const pts = Math.max(0, Math.floor(tx.points));
    if (tx.type === 'earned') {
      lifetimeEarned += pts;
    } else if (tx.type === 'redeemed') {
      lifetimeRedeemed += pts;
    }
  }

  const availablePoints = Math.max(0, lifetimeEarned - lifetimeRedeemed);
  const activeVouchersCount = vouchers.filter((v) => v.status === 'active').length;

  return {
    availablePoints,
    lifetimeEarned,
    lifetimeRedeemed,
    tier: getLoyaltyTier(lifetimeEarned),
    activeVouchersCount,
  };
}

/**
 * Validates and builds the paired redemption transaction + active discount voucher.
 */
export function createRedemptionPayload(params: {
  userId: string;
  availablePoints: number;
  reward: LoyaltyRewardOption;
  nowIso?: string;
  uniqueSuffix?: string;
}): { transaction: LoyaltyTransaction; voucher: LoyaltyVoucher } {
  const { userId, availablePoints, reward } = params;
  if (availablePoints < reward.pointsCost) {
    throw new Error(
      `You need ${reward.pointsCost - availablePoints} more Dost Points to redeem ${reward.shortLabel}.`
    );
  }

  const nowIso = params.nowIso || new Date().toISOString();
  const suffix = (params.uniqueSuffix || String(Date.now()).slice(-4)).replace(/[^a-zA-Z0-9]/g, '');
  const voucherId = `vch-${reward.discountAmount}-${suffix}`;
  const txId = `ltx-red-${reward.discountAmount}-${suffix}`;
  const code = `DOST${reward.discountAmount}-${suffix.toUpperCase()}`;

  const voucher: LoyaltyVoucher = {
    id: voucherId,
    userId,
    code,
    label: reward.label,
    discountAmount: reward.discountAmount,
    minOrderAmount: reward.minOrderAmount,
    pointsCost: reward.pointsCost,
    status: 'active',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const transaction: LoyaltyTransaction = {
    id: txId,
    userId,
    type: 'redeemed',
    points: reward.pointsCost,
    title: `Redeemed ${reward.shortLabel} voucher (${code})`,
    voucherId,
    discountAmount: reward.discountAmount,
    createdAt: nowIso,
  };

  return { transaction, voucher };
}

/**
 * Builds an 'earned' loyalty transaction for a newly placed grocery order.
 */
export function createPurchaseEarnTransaction(
  order: Order,
  nowIso: string = order.createdAt || new Date().toISOString()
): LoyaltyTransaction | null {
  const earned = calculateEarnedDostPoints(order.total);
  if (earned <= 0) return null;

  return {
    id: `ltx-earn-${order.id}`,
    userId: order.userId,
    type: 'earned',
    points: earned,
    title: `Earned on Order #${order.id}`,
    orderId: order.id,
    createdAt: nowIso,
  };
}

/**
 * Computes the effective loyalty voucher discount for a given cart subtotal and delivery fee.
 * Enforces minimum order amount and guarantees final payable total stays >= ₹1.
 */
export function calculateVoucherDiscount(
  subtotal: number,
  deliveryFee: number,
  voucher: LoyaltyVoucher | null
): { eligible: boolean; appliedDiscount: number; finalTotal: number; reason?: string } {
  const baseTotal = Math.max(0, Math.round(subtotal + deliveryFee));
  if (!voucher) {
    return { eligible: false, appliedDiscount: 0, finalTotal: baseTotal };
  }
  if (voucher.status !== 'active') {
    return {
      eligible: false,
      appliedDiscount: 0,
      finalTotal: baseTotal,
      reason: 'This Dost Points voucher has already been used.',
    };
  }
  if (subtotal < voucher.minOrderAmount) {
    return {
      eligible: false,
      appliedDiscount: 0,
      finalTotal: baseTotal,
      reason: `Add ₹${Math.ceil(voucher.minOrderAmount - subtotal)} more to use ${voucher.code} (min ₹${voucher.minOrderAmount}).`,
    };
  }

  const maxDiscount = Math.max(0, baseTotal - 1);
  const appliedDiscount = Math.min(voucher.discountAmount, maxDiscount);
  return {
    eligible: true,
    appliedDiscount,
    finalTotal: Math.max(1, baseTotal - appliedDiscount),
  };
}
