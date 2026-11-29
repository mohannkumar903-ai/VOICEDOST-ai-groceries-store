import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_PRODUCTS } from '../data/seedCatalog';
import { GROCERY_CATEGORIES } from '../types';
import {
  applyOfferOnlyUpdate,
  computeOfferOnlyPrice,
  detectCurrentOfferPercent,
  selectCatalogSliceForAi,
} from './fixedPricing';

test('SEED_PRODUCTS contains 1,000+ unique authentic Indian grocery SKUs across all 9 categories', () => {
  assert.ok(SEED_PRODUCTS.length >= 1000, `Expected >= 1000 products, got ${SEED_PRODUCTS.length}`);

  const ids = new Set(SEED_PRODUCTS.map((p) => p.id));
  assert.equal(ids.size, SEED_PRODUCTS.length, 'Every product ID must be unique');

  for (const cat of GROCERY_CATEGORIES) {
    const count = SEED_PRODUCTS.filter((p) => p.category === cat).length;
    assert.ok(count >= 100, `Category ${cat} should have at least 100 SKUs, got ${count}`);
  }

  for (const product of SEED_PRODUCTS) {
    assert.ok(product.mrp >= product.price && product.price > 0);
    assert.ok(product.imageUrl.length > 0);
  }
});

test('applyOfferOnlyUpdate locks base MRP and derives price strictly from offer percent', () => {
  const existing = SEED_PRODUCTS[0]; // Kashmir Red Apples, MRP 210
  const noOffer = applyOfferOnlyUpdate(existing, { offerPercent: 0 });
  assert.equal(noOffer.mrp, existing.mrp);
  assert.equal(noOffer.price, existing.mrp);
  assert.equal(noOffer.isSpecialOffer, false);
  assert.equal(noOffer.offerLabel, undefined);

  const twentyOff = applyOfferOnlyUpdate(existing, {
    offerPercent: 20,
    offerLabel: 'Festive 20% Off',
  });
  assert.equal(twentyOff.mrp, existing.mrp);
  assert.equal(twentyOff.price, computeOfferOnlyPrice(existing.mrp, 20));
  assert.equal(twentyOff.isSpecialOffer, true);
  assert.equal(twentyOff.offerLabel, 'Festive 20% Off');
});

test('detectCurrentOfferPercent snaps existing product discount to nearest offer tier', () => {
  assert.equal(detectCurrentOfferPercent(210, 210), 0);
  assert.equal(detectCurrentOfferPercent(168, 210), 20);
  assert.equal(detectCurrentOfferPercent(170, 200), 15);
});

test('selectCatalogSliceForAi returns compact relevant matches from 1,000+ catalog', () => {
  const slice = selectCatalogSliceForAi(SEED_PRODUCTS, 'mangoes basmati paneer', 40);
  assert.equal(slice.length, 40);
  assert.ok(slice.some((p) => p.name.toLowerCase().includes('mango')));
  assert.ok(slice.some((p) => p.name.toLowerCase().includes('basmati')));
  assert.ok(slice.some((p) => p.name.toLowerCase().includes('paneer')));
});
