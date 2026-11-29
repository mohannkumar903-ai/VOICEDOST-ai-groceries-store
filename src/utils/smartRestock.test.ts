import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSmartBudgetCombo,
  computeSmartRestockPredictions,
  SMART_VISION_PRESETS,
} from './smartRestock';
import { DEMO_ORDERS, SEED_PRODUCTS } from '../data/seedCatalog';

test('computeSmartRestockPredictions ranks soonest-depleting ordered items first', () => {
  const now = new Date('2026-11-28T12:00:00Z').getTime();
  const predictions = computeSmartRestockPredictions(DEMO_ORDERS, SEED_PRODUCTS, now);

  assert.ok(predictions.length >= 3);
  for (let i = 1; i < predictions.length; i++) {
    assert.ok(predictions[i].daysRemaining >= predictions[i - 1].daysRemaining);
  }
  assert.ok(predictions.every((p) => p.recommendedQty >= 1));
});

test('buildSmartBudgetCombo creates a multi-category Indian basket strictly within budget', () => {
  const result = buildSmartBudgetCombo(SEED_PRODUCTS, 400);
  assert.ok(result.items.length >= 4);
  assert.ok(result.totalPrice <= 400);
  assert.equal(result.remainingBudget, 400 - result.totalPrice);

  const uniqueCategories = new Set(result.items.map((i) => i.product.category));
  assert.ok(uniqueCategories.size >= 4);
});

test('SMART_VISION_PRESETS reference valid seed catalog product IDs', () => {
  const validIds = new Set(SEED_PRODUCTS.map((p) => p.id));
  for (const preset of SMART_VISION_PRESETS) {
    assert.ok(preset.items.length >= 3);
    for (const item of preset.items) {
      assert.ok(validIds.has(item.productId), `Invalid preset productId: ${item.productId}`);
    }
  }
});
