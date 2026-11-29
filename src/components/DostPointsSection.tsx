import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Coins,
  Gift,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import { LoyaltyRewardOption, LoyaltyTransaction, LoyaltyVoucher } from '../types';
import { formatINR } from '../utils/groceryEngine';
import { LOYALTY_REWARD_CATALOG, summarizeLoyalty } from '../utils/loyaltyPoints';

interface DostPointsSectionProps {
  transactions: LoyaltyTransaction[];
  vouchers: LoyaltyVoucher[];
  onRedeemReward: (reward: LoyaltyRewardOption) => Promise<LoyaltyVoucher>;
  onGoShop: () => void;
}

export function DostPointsSection({
  transactions,
  vouchers,
  onRedeemReward,
  onGoShop,
}: DostPointsSectionProps) {
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [redeemError, setRedeemError] = useState('');
  const [recentlyIssued, setRecentlyIssued] = useState<LoyaltyVoucher | null>(null);

  const summary = summarizeLoyalty(transactions, vouchers);
  const activeVouchers = vouchers.filter((v) => v.status === 'active');
  const usedVouchers = vouchers.filter((v) => v.status === 'used');

  const handleRedeem = async (reward: LoyaltyRewardOption) => {
    setRedeemError('');
    setRedeemingId(reward.id);
    try {
      const issued = await onRedeemReward(reward);
      setRecentlyIssued(issued);
    } catch (err) {
      setRedeemError(
        err instanceof Error ? err.message : 'Unable to redeem Dost Points right now.'
      );
    } finally {
      setRedeemingId(null);
    }
  };

  return (
    <section aria-label="Dost Points loyalty rewards" className="space-y-6">
      {/* Dost Points Balance & Tier Summary Card */}
      <div className="bg-[#0F4D2F] text-white rounded-2xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A7E3BE]">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>VOICE DOST REWARDS · {summary.tier.name.toUpperCase()}</span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span
              data-testid="dost-points-balance"
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight tabular-nums"
            >
              {summary.availablePoints}
            </span>
            <span className="text-base font-medium text-[#D6F3E1]">Dost Points available</span>
          </div>

          <p className="text-sm text-[#D6F3E1]/90 max-w-xl leading-relaxed">
            Earn <strong className="text-white">1 Dost Point for every ₹10 spent</strong> on every
            grocery purchase. Redeem points below for instant discount vouchers you can apply at
            checkout.
          </p>

          {/* Tier Progress */}
          <div className="pt-1 max-w-md space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#D6F3E1]">
              <span className="font-medium">{summary.tier.name}</span>
              <span className="tabular-nums">
                {summary.tier.nextTierName
                  ? `${summary.tier.pointsToNext} pts to ${summary.tier.nextTierName}`
                  : 'Top tier unlocked'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#A7E3BE] transition-all duration-500"
                style={{ width: `${Math.max(6, summary.tier.progressPercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3 Crisp Tabular Loyalty KPIs */}
        <div className="lg:col-span-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
            <p className="text-[11px] text-[#D6F3E1]">Lifetime Earned</p>
            <p
              data-testid="dost-points-lifetime"
              className="font-display text-xl font-bold text-white tabular-nums mt-1"
            >
              {summary.lifetimeEarned}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
            <p className="text-[11px] text-[#D6F3E1]">Redeemed</p>
            <p className="font-display text-xl font-bold text-white tabular-nums mt-1">
              {summary.lifetimeRedeemed}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
            <p className="text-[11px] text-[#D6F3E1]">Active Vouchers</p>
            <p
              data-testid="dost-active-vouchers-count"
              className="font-display text-xl font-bold text-white tabular-nums mt-1"
            >
              {summary.activeVouchersCount}
            </p>
          </div>
        </div>
      </div>

      {/* Inline Redemption Confirmation or Error */}
      {recentlyIssued && (
        <div
          role="status"
          data-testid="redeemed-voucher-banner"
          className="bg-[#EBF5EF] border border-[#BFE3CD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#115E38] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#0B3D24]">
                Voucher <span className="font-mono">{recentlyIssued.code}</span> unlocked!
              </p>
              <p className="text-xs text-[#115E38] mt-0.5">
                {formatINR(recentlyIssued.discountAmount)} off ready to apply automatically in your
                next checkout (min order {formatINR(recentlyIssued.minOrderAmount)}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoShop}
            className="h-9 px-4 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            Use at Checkout
          </button>
        </div>
      )}

      {redeemError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs font-medium text-red-800"
        >
          {redeemError}
        </div>
      )}

      {/* Active Redeemed Discount Vouchers */}
      {activeVouchers.length > 0 && (
        <div className="space-y-3" data-testid="active-vouchers-section">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#111814] inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              Ready-to-Use Discount Vouchers ({activeVouchers.length})
            </h2>
            <button
              type="button"
              onClick={onGoShop}
              className="text-xs font-semibold text-[#115E38] hover:text-[#0B3D24] cursor-pointer"
            >
              Shop groceries →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeVouchers.map((voucher) => (
              <div
                key={voucher.id}
                data-testid={`voucher-card-${voucher.id}`}
                className="bg-[#F4FAF6] border border-[#BFE3CD] rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-[#BFE3CD] text-[#0B3D24]">
                      {voucher.code}
                    </span>
                    <span className="text-[11px] font-semibold text-[#115E38]">Active</span>
                  </div>
                  <p className="text-sm font-bold text-[#111814]">{voucher.label}</p>
                  <p className="text-xs text-[#526058]">
                    Min order {formatINR(voucher.minOrderAmount)} · Redeemed for{' '}
                    {voucher.pointsCost} pts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onGoShop}
                  className="px-3.5 py-2 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] shrink-0 cursor-pointer"
                >
                  Apply in Cart
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Redeem Dost Points Catalog */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111814] inline-flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              Redeem Dost Points for Instant Discounts
            </h2>
            <p className="text-xs text-[#526058] mt-0.5">
              Convert your Dost Points into checkout discount vouchers valid on your next grocery
              order.
            </p>
          </div>
          <span className="text-xs font-medium text-[#115E38] inline-flex items-center gap-1 tabular-nums">
            <Coins className="w-3.5 h-3.5" aria-hidden="true" />
            Balance: {summary.availablePoints} pts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LOYALTY_REWARD_CATALOG.map((reward) => {
            const canAfford = summary.availablePoints >= reward.pointsCost;
            const shortage = Math.max(0, reward.pointsCost - summary.availablePoints);
            const busy = redeemingId === reward.id;

            return (
              <article
                key={reward.id}
                className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-2xl font-bold text-[#115E38] tabular-nums">
                      {reward.shortLabel}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F7F9F7] border border-neutral-200 text-[#111814] tabular-nums">
                      {reward.pointsCost} pts
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#111814]">{reward.label}</h3>
                  <p className="text-xs text-[#526058] leading-relaxed">{reward.description}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-neutral-100">
                  <p className="text-[11px] text-[#526058] tabular-nums">
                    Min order: {formatINR(reward.minOrderAmount)}
                  </p>
                  <button
                    type="button"
                    data-testid={`redeem-btn-${reward.id}`}
                    disabled={!canAfford || busy}
                    onClick={() => void handleRedeem(reward)}
                    className={`w-full h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      canAfford
                        ? 'bg-[#115E38] text-white hover:bg-[#0B3D24]'
                        : 'bg-[#F7F9F7] text-[#526058] border border-neutral-200'
                    }`}
                  >
                    {busy
                      ? 'Redeeming...'
                      : canAfford
                      ? `Redeem for ${reward.pointsCost} pts`
                      : `Need ${shortage} more pts`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Points Activity History Ledger */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-2 bg-[#F7F9F7]">
          <h2 className="font-display text-base font-bold text-[#111814] inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
            Dost Points Activity ({transactions.length})
          </h2>
          {usedVouchers.length > 0 && (
            <span className="text-xs text-[#526058] tabular-nums">
              {usedVouchers.length} voucher{usedVouchers.length > 1 ? 's' : ''} used on orders
            </span>
          )}
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[#111814]">No points activity yet</p>
            <p className="text-xs text-[#526058] mt-1">
              Place your first grocery order to start earning Dost Points automatically.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100" data-testid="dost-points-history">
            {transactions.map((tx) => {
              const isEarned = tx.type === 'earned';
              return (
                <li
                  key={tx.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAFDFB] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isEarned
                          ? 'bg-[#EBF5EF] text-[#115E38]'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {isEarned ? (
                        <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111814] truncate">{tx.title}</p>
                      <p className="text-xs text-[#526058] tabular-nums">
                        {new Date(tx.createdAt).toLocaleString()}
                        {tx.orderId ? ` · Order ${tx.orderId}` : ''}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums shrink-0 ${
                      isEarned ? 'text-[#115E38]' : 'text-amber-700'
                    }`}
                  >
                    {isEarned ? `+${tx.points}` : `-${tx.points}`} pts
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
