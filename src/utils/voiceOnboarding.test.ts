import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextOnboardingStep,
  getPrevOnboardingStep,
  hasAutostartParam,
  KeyValueStorageLike,
  markVoiceOnboardingSeen,
  shouldShowVoiceOnboarding,
  VOICE_ONBOARDING_STEPS,
  VOICE_ONBOARDING_STORAGE_KEY,
} from './voiceOnboarding';

function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (store.has(key) ? store.get(key)! : null),
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

test('VOICE_ONBOARDING_STEPS defines a clear 3-step sequence with example voice prompts', () => {
  assert.equal(VOICE_ONBOARDING_STEPS.length, 3);
  assert.ok(VOICE_ONBOARDING_STEPS[0].title.includes('AI Full Control'));
  assert.ok(
    Array.isArray(VOICE_ONBOARDING_STEPS[1].examplePrompts) &&
      VOICE_ONBOARDING_STEPS[1].examplePrompts.length >= 3
  );
  assert.equal(VOICE_ONBOARDING_STEPS[2].ctaLabel, 'Try AI Full Control');
});

test('shouldShowVoiceOnboarding shows once for new users and stays hidden after completion or dismissal', () => {
  const storage = createMemoryStorage();
  assert.equal(shouldShowVoiceOnboarding(storage, ''), true);

  markVoiceOnboardingSeen(storage, 'completed');
  assert.equal(storage.getItem(VOICE_ONBOARDING_STORAGE_KEY), 'completed');
  assert.equal(shouldShowVoiceOnboarding(storage, ''), false);

  const dismissedStorage = createMemoryStorage();
  markVoiceOnboardingSeen(dismissedStorage, 'dismissed');
  assert.equal(shouldShowVoiceOnboarding(dismissedStorage, ''), false);
});

test('shouldShowVoiceOnboarding respects ?autostart=1 and handles storage errors safely', () => {
  const storage = createMemoryStorage();
  assert.equal(hasAutostartParam('?autostart=1'), true);
  assert.equal(hasAutostartParam('?view=shop&autostart=true'), true);
  assert.equal(hasAutostartParam('?view=shop'), false);
  assert.equal(shouldShowVoiceOnboarding(storage, '?autostart=1'), false);

  const brokenStorage: KeyValueStorageLike = {
    getItem: () => {
      throw new Error('Blocked');
    },
    setItem: () => {
      throw new Error('Blocked');
    },
  };
  assert.equal(shouldShowVoiceOnboarding(brokenStorage, ''), false);
  assert.doesNotThrow(() => markVoiceOnboardingSeen(brokenStorage, 'dismissed'));
});

test('step navigation helpers advance, clamp, and signal completion cleanly', () => {
  assert.equal(getNextOnboardingStep(0, 3), 1);
  assert.equal(getNextOnboardingStep(1, 3), 2);
  assert.equal(getNextOnboardingStep(2, 3), null);
  assert.equal(getPrevOnboardingStep(2), 1);
  assert.equal(getPrevOnboardingStep(0), 0);
});
