import test from 'node:test';
import assert from 'node:assert/strict';
import { CART_BADGE_POP_DURATION_MS, shouldTriggerCartPop } from './cartBadgeMotion';

test('shouldTriggerCartPop does not animate on initial render or unchanged state', () => {
  assert.equal(shouldTriggerCartPop(null, { count: 0, total: 0 }), false);
  assert.equal(shouldTriggerCartPop(null, { count: 2, total: 250 }), false);
  assert.equal(shouldTriggerCartPop({ count: 2, total: 250 }, { count: 2, total: 250 }), false);
});

test('shouldTriggerCartPop triggers on item addition, quantity update, removal, or total change', () => {
  assert.equal(shouldTriggerCartPop({ count: 0, total: 0 }, { count: 1, total: 74 }), true);
  assert.equal(shouldTriggerCartPop({ count: 1, total: 74 }, { count: 2, total: 148 }), true);
  assert.equal(shouldTriggerCartPop({ count: 2, total: 148 }, { count: 1, total: 74 }), true);
  assert.equal(shouldTriggerCartPop({ count: 1, total: 74 }, { count: 0, total: 0 }), true);
  assert.equal(shouldTriggerCartPop({ count: 2, total: 148 }, { count: 2, total: 210 }), true);
  assert.ok(CART_BADGE_POP_DURATION_MS >= 180 && CART_BADGE_POP_DURATION_MS <= 350);
});
