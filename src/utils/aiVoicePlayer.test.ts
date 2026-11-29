import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_VOICE_PERSONAS,
  computeCarefulPauseProgress,
  isValidAiVoiceName,
  sanitizeTextForSpeech,
} from './aiVoicePlayer';
import { buildSmartNutritionMealPlans } from './smartRestock';
import { SEED_PRODUCTS } from '../data/seedCatalog';

test('sanitizeTextForSpeech cleans markdown, URLs, and formats Indian Rupees naturally', () => {
  const cleaned = sanitizeTextForSpeech(
    '**Order placed!** Total is ₹345. Pay via https://voicedost.in/?payOrder=123 now!'
  );
  assert.equal(cleaned, 'Order placed! Total is Rupees 345. Pay via the payment link now!');
});

test('AI_VOICE_PERSONAS includes Kore and Fenrir and validates voice names', () => {
  assert.ok(AI_VOICE_PERSONAS.length >= 5);
  assert.equal(isValidAiVoiceName('Kore'), true);
  assert.equal(isValidAiVoiceName('Fenrir'), true);
  assert.equal(isValidAiVoiceName('InvalidVoice'), false);
});

test('computeCarefulPauseProgress bounds silence countdown percentage between 0 and 100', () => {
  assert.equal(computeCarefulPauseProgress(0, 2200), 0);
  assert.equal(computeCarefulPauseProgress(1100, 2200), 50);
  assert.equal(computeCarefulPauseProgress(3000, 2200), 100);
});

test('buildSmartNutritionMealPlans resolves real catalog ingredients and macro totals', () => {
  const plans = buildSmartNutritionMealPlans(SEED_PRODUCTS);
  assert.equal(plans.length, 4);
  for (const plan of plans) {
    assert.ok(plan.items.length >= 4, `Plan ${plan.id} should resolve catalog items`);
    assert.ok(plan.totalPrice > 0);
    assert.ok(plan.healthScore >= 85);
  }
});
