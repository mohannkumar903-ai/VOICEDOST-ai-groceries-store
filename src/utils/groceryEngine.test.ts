import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  diversifyFeaturedProducts,
  filterAndSortProducts,
  findCheapestProduct,
  formatINR,
  FREE_DELIVERY_THRESHOLD,
  getDiscountPercent,
  getProductTypeSignature,
  matchCategoryName,
  resolveVoiceActions,
  STANDARD_DELIVERY_FEE,
  validateAddressInput,
  validatePaymentDetails,
  validateProductInput,
} from './groceryEngine';
import { GROCERY_CATEGORIES } from '../types';
import { SEED_PRODUCTS } from '../data/seedCatalog';

test('calculateCartTotals computes subtotal, savings, and free delivery threshold accurately', () => {
  const apples = SEED_PRODUCTS.find((p) => p.id === 'prod-kashmir-apples')!;
  const milk = SEED_PRODUCTS.find((p) => p.id === 'prod-farm-milk')!;

  const belowThreshold = calculateCartTotals([{ product: milk, quantity: 2 }]);
  assert.equal(belowThreshold.itemCount, 2);
  assert.equal(belowThreshold.subtotal, milk.price * 2);
  assert.equal(belowThreshold.deliveryFee, STANDARD_DELIVERY_FEE);
  assert.equal(belowThreshold.freeDeliveryRemaining, FREE_DELIVERY_THRESHOLD - milk.price * 2);
  assert.equal(belowThreshold.total, milk.price * 2 + STANDARD_DELIVERY_FEE);

  const aboveThreshold = calculateCartTotals([
    { product: apples, quantity: 2 },
    { product: milk, quantity: 1 },
  ]);
  assert.equal(aboveThreshold.deliveryFee, 0);
  assert.equal(aboveThreshold.freeDeliveryRemaining, 0);
  assert.equal(aboveThreshold.savings, (apples.mrp - apples.price) * 2 + (milk.mrp - milk.price));
  assert.equal(aboveThreshold.total, aboveThreshold.subtotal);
});

test('filterAndSortProducts filters by category, search query, and sorts by price ascending', () => {
  const vegs = filterAndSortProducts(SEED_PRODUCTS, {
    category: 'Vegetables',
    searchQuery: '',
    sortBy: 'price-asc',
  });
  assert.ok(vegs.length >= 28);
  assert.ok(vegs.every((p) => p.category === 'Vegetables'));
  for (let i = 1; i < vegs.length; i++) {
    assert.ok(vegs[i].price >= vegs[i - 1].price);
  }

  const riceResults = filterAndSortProducts(SEED_PRODUCTS, {
    category: 'All',
    searchQuery: 'rice',
  });
  assert.ok(riceResults.length >= 2);
  assert.ok(
    riceResults.every(
      (p) =>
        p.name.toLowerCase().includes('rice') ||
        p.category.toLowerCase().includes('rice') ||
        p.description.toLowerCase().includes('rice')
    )
  );
});

test('findCheapestProduct returns Everyday Sona Masoori Rice for "rice" even with cheaper non-rice grain', () => {
  const withCheapDal = [
    ...SEED_PRODUCTS,
    {
      ...SEED_PRODUCTS[0],
      id: 'prod-cheap-dal',
      name: 'Budget Chana Dal',
      category: 'Rice and grains' as const,
      price: 30,
      mrp: 40,
      stock: 10,
    },
  ];
  const cheapestRice = findCheapestProduct(withCheapDal, 'rice');
  assert.ok(cheapestRice);
  assert.equal(cheapestRice.id, 'prod-daily-sona-rice');
  assert.equal(cheapestRice.price, 64);
});

test('matchCategoryName resolves natural voice category phrases including Ice creams & Soft drinks', () => {
  assert.equal(matchCategoryName('vegetables'), 'Vegetables');
  assert.equal(matchCategoryName('milk'), 'Milk and dairy');
  assert.equal(matchCategoryName('bread'), 'Bakery products');
  assert.equal(matchCategoryName('ice cream'), 'Ice creams');
  assert.equal(matchCategoryName('kulfi cornetto'), 'Ice creams');
  assert.equal(matchCategoryName('soft drinks'), 'Soft drinks');
  assert.equal(matchCategoryName('thums up cola soda'), 'Soft drinks');
  assert.equal(matchCategoryName('unknown-xyz'), null);
});

test('resolveVoiceActions translates Full Control AI 22-action intents into concrete app updates', () => {
  const outcome = resolveVoiceActions(
    [
      { type: 'ADD_TO_CART', productId: 'prod-kashmir-apples', quantity: 1 },
      { type: 'FILTER_CATEGORY', category: 'Soft drinks' },
      { type: 'FIND_CHEAPEST', searchQuery: 'rice' },
      { type: 'NAVIGATE_PAGE', page: 'account' },
      { type: 'SET_SORT', sortBy: 'discount' },
      { type: 'TOGGLE_OFFERS', onlyOffers: true },
      { type: 'UPDATE_CART_QTY', productId: 'prod-kashmir-apples', quantity: 3 },
      { type: 'TOGGLE_WISHLIST', productId: 'prod-kashmir-apples' },
      { type: 'OPEN_PRODUCT', productId: 'prod-kashmir-apples' },
      { type: 'OPEN_CHECKOUT' },
      { type: 'OPEN_SMART_FUTURE', smartTab: 'nutrition' },
      { type: 'OPEN_SHARE_SYNC' },
      { type: 'SET_LANGUAGE', languageCode: 'hi' },
      { type: 'SET_AI_VOICE', voiceName: 'Kore' },
      { type: 'CLEAR_CART' },
      { type: 'CLOSE_CART' },
      { type: 'RESET_FILTERS' },
    ],
    SEED_PRODUCTS
  );

  assert.equal(outcome.addedProducts.length, 1);
  assert.equal(outcome.addedProducts[0].product.id, 'prod-kashmir-apples');
  assert.equal(outcome.selectedCategory, 'Soft drinks');
  assert.equal(outcome.cheapestMatch?.id, 'prod-daily-sona-rice');
  assert.equal(outcome.navigatePage, 'account');
  assert.equal(outcome.sortBy, 'discount');
  assert.equal(outcome.onlyOffers, true);
  assert.equal(outcome.updatedCartQuantities.length, 1);
  assert.equal(outcome.updatedCartQuantities[0].quantity, 3);
  assert.equal(outcome.wishlistToggles.length, 1);
  assert.equal(outcome.openProduct?.id, 'prod-kashmir-apples');
  assert.equal(outcome.openCheckout, true);
  assert.equal(outcome.openSmartFutureTab, 'nutrition');
  assert.equal(outcome.openShareSync, true);
  assert.equal(outcome.languageCode, 'hi');
  assert.equal(outcome.voiceName, 'Kore');
  assert.equal(outcome.clearCart, true);
  assert.equal(outcome.closeCart, true);
  assert.equal(outcome.resetFilters, true);
});

test('validators reject invalid product, address, and payment payloads', () => {
  const badProduct = validateProductInput({
    name: 'A',
    category: 'Invalid',
    description: 'Too',
    unit: '',
    price: 100,
    mrp: 80,
    stock: -2,
  });
  assert.ok(badProduct.name);
  assert.ok(badProduct.category);
  assert.ok(badProduct.mrp);
  assert.ok(badProduct.stock);

  const badAddress = validateAddressInput({
    label: '',
    recipientName: 'A',
    phone: '123',
    street: 'No',
    city: 'X',
    postalCode: '12',
  });
  assert.equal(Object.keys(badAddress).length, 6);

  assert.ok(validatePaymentDetails({ method: 'UPI', upiId: 'invalid-upi' }).upiId);
  assert.deepEqual(validatePaymentDetails({ method: 'UPI', upiId: 'shopper@okhdfcbank' }), {});
  assert.deepEqual(validatePaymentDetails({ method: 'Cash on Delivery' }), {});
  assert.ok(
    validatePaymentDetails({
      method: 'Online Payment',
      cardNumber: '1234',
      cardExpiry: '15/28',
      cardCvv: '1',
    }).cardNumber
  );
  assert.equal(getDiscountPercent(169, 210), 20);
});

test('diversifyFeaturedProducts guarantees distinct product types & photos across all 11 categories with zero repeats', () => {
  assert.equal(GROCERY_CATEGORIES.length, 11);
  const featured = diversifyFeaturedProducts(SEED_PRODUCTS);
  assert.ok(featured.length >= 1200, `Expected >= 1200 products, got ${featured.length}`);

  const first24 = featured.slice(0, 24);
  const uniqueImages24 = new Set(first24.map((p) => p.imageUrl));
  const uniqueCategories24 = new Set(first24.map((p) => p.category));
  const uniqueTypes24 = new Set(first24.map((p) => getProductTypeSignature(p)));

  assert.equal(uniqueImages24.size, 24, 'Expected 24 completely distinct product photos on Page 1');
  assert.equal(uniqueCategories24.size, 11, 'Expected all 11 grocery categories represented on Page 1');
  assert.equal(uniqueTypes24.size, 24, 'Expected 24 completely distinct product types on Page 1');

  const first48 = featured.slice(0, 48);
  const uniqueTypes48 = new Set(first48.map((p) => getProductTypeSignature(p)));
  const uniqueImages48 = new Set(first48.map((p) => p.imageUrl));
  assert.equal(uniqueTypes48.size, 48, 'Expected 48 completely distinct product types across Pages 1-2');
  assert.ok(uniqueImages48.size >= 40, `Expected >= 40 unique images across Pages 1-2, got ${uniqueImages48.size}`);

  const allUniqueImages = new Set(SEED_PRODUCTS.map((p) => p.imageUrl));
  assert.ok(allUniqueImages.size >= 55, `Expected >= 55 distinct product images, got ${allUniqueImages.size}`);

  // Verify EVERY individual category has 24/24 completely distinct product types on Page 1
  for (const category of GROCERY_CATEGORIES) {
    const catProducts = filterAndSortProducts(SEED_PRODUCTS, {
      category,
      searchQuery: '',
      sortBy: 'featured',
    });
    assert.ok(catProducts.length >= 100, `Expected >= 100 items in ${category}, got ${catProducts.length}`);
    const catFirst24 = catProducts.slice(0, 24);
    const catTypeSigs = new Set(catFirst24.map((p) => getProductTypeSignature(p)));
    assert.equal(
      catTypeSigs.size,
      24,
      `Expected 24 completely distinct product types on Page 1 of ${category}, got ${catTypeSigs.size}`
    );
  }
});

test('Ice creams and Soft drinks categories feature major companies and diverse flavors', () => {
  const iceCreams = SEED_PRODUCTS.filter((p) => p.category === 'Ice creams');
  const softDrinks = SEED_PRODUCTS.filter((p) => p.category === 'Soft drinks');
  assert.ok(iceCreams.length >= 100, `Expected >= 100 ice cream SKUs, got ${iceCreams.length}`);
  assert.ok(softDrinks.length >= 100, `Expected >= 100 soft drink SKUs, got ${softDrinks.length}`);

  const iceNames = iceCreams.map((p) => p.name.toLowerCase()).join(' | ');
  for (const company of ["kwality wall's", 'amul', 'havmor', 'baskin robbins', 'naturals', 'vadilal']) {
    assert.ok(iceNames.includes(company), `Missing ice-cream company: ${company}`);
  }

  const drinkNames = softDrinks.map((p) => p.name.toLowerCase()).join(' | ');
  for (const company of ['thums up', 'coca-cola', 'sprite', 'pepsi', 'limca', 'fanta', 'red bull', 'lahori zeera']) {
    assert.ok(drinkNames.includes(company), `Missing soft-drink company: ${company}`);
  }
});

test('all catalog prices and formatINR strictly use Indian Rupees (₹ INR) with zero foreign currency symbols', () => {
  assert.equal(formatINR(124999), '₹1,24,999');
  assert.equal(formatINR(-50), '₹0');
  assert.ok(!formatINR(500).includes('$') && !formatINR(500).includes('USD'));

  for (const product of SEED_PRODUCTS) {
    assert.ok(product.price >= 15, `Invalid INR price for ${product.id}`);
    assert.ok(product.mrp >= product.price, `MRP < price for ${product.id}`);
    assert.ok(
      !product.description.includes('$') && !product.description.includes('USD'),
      `Non-Indian currency found in description of ${product.id}`
    );
  }
});

