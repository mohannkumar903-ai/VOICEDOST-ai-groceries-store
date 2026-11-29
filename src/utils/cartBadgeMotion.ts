export interface CartBadgeSnapshot {
  count: number;
  total: number;
}

export const CART_BADGE_POP_DURATION_MS = 280;

/**
 * Determines whether the header cart badge should play its confirmation pop animation.
 * Returns false on initial mount (when prev is null) or when neither item count nor total changed.
 */
export function shouldTriggerCartPop(
  prev: CartBadgeSnapshot | null,
  next: CartBadgeSnapshot
): boolean {
  if (!prev) return false;
  return prev.count !== next.count || prev.total !== next.total;
}
