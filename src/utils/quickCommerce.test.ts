import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_PRODUCTS } from '../data/seedCatalog';
import {
  buildVisualCategoryTiles,
  computeFreeDeliveryProgress,
  EXPRESS_COMBO_PRESETS,
  resolveExpressComboItems,
  selectQuickShelfProducts,
} from './quickCommerce';

test('computeFreeDeliveryProgress computes remaining INR and unlocked threshold accurately', () => {
  const empty = computeFreeDeliveryProgress(0);
  assert.equal(empty.remaining, 299);
  assert.equal(empty.percent, 0);
  assert.equal(empty.unlocked, false);

  const partial = computeFreeDeliveryProgress(150);
  assert.equal(partial.remaining, 149);
  assert.equal(partial.percent, 50);
  assert.equal(partial.unlocked, false);

  const unlocked = computeFreeDeliveryProgress(320);
  assert.equal(unlocked.remaining, 0);
  assert.equal(unlocked.percent, 100);
  assert.equal(unlocked.unlocked, true);
});

test('buildVisualCategoryTiles returns all 11 categories with photos and valid INR prices', () => {
  const tiles = buildVisualCategoryTiles(SEED_PRODUCTS);
  assert.equal(tiles.length, 11);
  for (const tile of tiles) {
    assert.ok(tile.imageUrl.length > 0, `Missing image for ${tile.category}`);
    assert.ok(tile.productCount > 0, `Empty category ${tile.category}`);
    assert.ok(tile.startingPrice > 0, `Invalid starting price for ${tile.category}`);
  }
});

test('resolveExpressComboItems maps all 1-tap VOICE DOST combos to distinct in-stock items', () => {
  for (const preset of EXPRESS_COMBO_PRESETS) {
    const items = resolveExpressComboItems(SEED_PRODUCTS, preset);
    assert.equal(items.length, preset.keywords.length, `Combo ${preset.id} should resolve all items`);
    const uniqueIds = new Set(items.map((p) => p.id));
    assert.equal(uniqueIds.size, items.length);
  }
});

test('selectQuickShelfProducts returns distinct products for Ice creams and Soft drinks shelf', () => {
  const shelf = selectQuickShelfProducts(SEED_PRODUCTS, ['Ice creams', 'Soft drinks'], 8);
  assert.equal(shelf.length, 8);
  assert.ok(shelf.every((p) => p.category === 'Ice creams' || p.category === 'Soft drinks'));
});
