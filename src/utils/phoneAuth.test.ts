import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAuthErrorMessage,
  getLinkedAuthProviders,
  normalizePhoneForOtp,
  validateOtpCode,
} from './phoneAuth';

test('normalizePhoneForOtp formats valid Indian 10-digit and +91 mobile numbers', () => {
  const r1 = normalizePhoneForOtp('9876543210');
  assert.equal(r1.valid, true);
  assert.equal(r1.e164, '+919876543210');
  assert.equal(r1.display, '+91 98765 43210');

  const r2 = normalizePhoneForOtp('+91 98765-43210');
  assert.equal(r2.valid, true);
  assert.equal(r2.e164, '+919876543210');

  const r3 = normalizePhoneForOtp('09876543210');
  assert.equal(r3.valid, true);
  assert.equal(r3.e164, '+919876543210');

  const invalid = normalizePhoneForOtp('12345');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);
});

test('validateOtpCode requires exact 6 digits', () => {
  assert.equal(validateOtpCode('123456').valid, true);
  assert.equal(validateOtpCode('123 456').cleaned, '123456');
  assert.equal(validateOtpCode('12345').valid, false);
  assert.equal(validateOtpCode('abcdef').valid, false);
});

test('getLinkedAuthProviders identifies Gmail-only, Phone-only, and Both', () => {
  assert.deepEqual(getLinkedAuthProviders(['google.com']), {
    hasGoogle: true,
    hasPhone: false,
    hasBoth: false,
  });
  assert.deepEqual(getLinkedAuthProviders(['phone']), {
    hasGoogle: false,
    hasPhone: true,
    hasBoth: false,
  });
  assert.deepEqual(getLinkedAuthProviders(['google.com', 'phone']), {
    hasGoogle: true,
    hasPhone: true,
    hasBoth: true,
  });
});

test('formatAuthErrorMessage provides helpful guidance for Firebase Phone Auth errors', () => {
  assert.match(
    formatAuthErrorMessage(new Error('Firebase: Error (auth/operation-not-allowed).')),
    /Firebase Console/i
  );
  assert.match(
    formatAuthErrorMessage(new Error('Firebase: Error (auth/invalid-verification-code).')),
    /6-digit OTP/i
  );
});
