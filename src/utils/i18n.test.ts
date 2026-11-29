import test from 'node:test';
import assert from 'node:assert/strict';
import { GROCERY_CATEGORIES } from '../types';
import {
  DEFAULT_LANGUAGE,
  getLanguageOption,
  getTranslations,
  isValidLanguageCode,
  SUPPORTED_LANGUAGES,
} from './i18n';
import { formatIndianPriceBreakdown, formatINR, matchCategoryName } from './groceryEngine';

test('all 6 supported Indian + English languages have complete translations and Indian speech locales', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 6);
  assert.equal(DEFAULT_LANGUAGE, 'en');

  for (const lang of SUPPORTED_LANGUAGES) {
    assert.equal(isValidLanguageCode(lang.code), true);
    assert.ok(lang.speechLang.endsWith('-IN'), `${lang.code} must use an Indian BCP-47 speech locale`);
    const t = getTranslations(lang.code);
    assert.ok(t.hero.headline.length > 10);
    assert.equal(t.voiceModal.sampleCommands.length, 4);
    assert.equal(t.chatDrawer.starterPrompts.length, 4);
    for (const cat of GROCERY_CATEGORIES) {
      assert.ok(t.categories[cat]?.trim().length > 0, `Missing category ${cat} in ${lang.code}`);
    }
  }

  assert.equal(isValidLanguageCode('fr'), false);
  assert.equal(getLanguageOption('hi').nativeName, 'हिन्दी');
});

test('Indian currency formatting uses en-IN grouping and computes MRP savings accurately', () => {
  assert.equal(formatINR(169), '₹169');
  assert.equal(formatINR(1250), '₹1,250');
  assert.equal(formatINR(125000), '₹1,25,000');

  const breakdown = formatIndianPriceBreakdown(169, 210);
  assert.equal(breakdown.priceFormatted, '₹169');
  assert.equal(breakdown.mrpFormatted, '₹210');
  assert.equal(breakdown.savings, 41);
  assert.equal(breakdown.savingsFormatted, '₹41');
  assert.equal(breakdown.discountPercent, 20);
});

test('multilingual category matcher maps Hindi, Telugu, Tamil, Kannada, and Marathi terms', () => {
  assert.equal(matchCategoryName('सब्ज़ियाँ'), 'Vegetables');
  assert.equal(matchCategoryName('दूध'), 'Milk and dairy');
  assert.equal(matchCategoryName('కూరగాయలు'), 'Vegetables');
  assert.equal(matchCategoryName('பழங்கள்'), 'Fruits');
  assert.equal(matchCategoryName('ಅಕ್ಕಿ'), 'Rice and grains');
  assert.equal(matchCategoryName('भाज्या'), 'Vegetables');
});
