import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOtpDigitChange,
  buildPhoneInputWithDialCode,
  extractMfaFactorSummaries,
  formatAuthErrorMessage,
  getLinkedAuthProviders,
  isFirebasePhoneProviderSetupError,
  isMultiFactorRequiredError,
  isOtpComplete,
  normalizeMfaDisplayName,
  normalizePhoneForOtp,
  splitOtpDigits,
  validateEmailPasswordInput,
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

  const invalidIndianPrefix = normalizePhoneForOtp('+911234567890');
  assert.equal(invalidIndianPrefix.valid, false);
});

test('buildPhoneInputWithDialCode combines country dial codes cleanly', () => {
  assert.equal(buildPhoneInputWithDialCode('+91', '9876543210'), '9876543210');
  assert.equal(buildPhoneInputWithDialCode('+1', '415 555 0199'), '+14155550199');
  assert.equal(buildPhoneInputWithDialCode('+91', '+44 7700 900077'), '+44 7700 900077');
  assert.equal(buildPhoneInputWithDialCode('+91', '   '), '');
});

test('validateOtpCode requires exact 6 digits', () => {
  assert.equal(validateOtpCode('123456').valid, true);
  assert.equal(validateOtpCode('123 456').cleaned, '123456');
  assert.equal(validateOtpCode('12345').valid, false);
  assert.equal(validateOtpCode('abcdef').valid, false);
});

test('6-box OTP helpers support single typing, full paste, clearing, and completion checks', () => {
  assert.deepEqual(splitOtpDigits('12'), ['1', '2', '', '', '', '']);

  const step1 = applyOtpDigitChange('', 0, '4');
  assert.equal(step1.nextCode, '4');
  assert.equal(step1.nextFocusIndex, 1);

  const pasted = applyOtpDigitChange('', 0, '839201');
  assert.equal(pasted.nextCode, '839201');
  assert.equal(pasted.nextFocusIndex, 5);
  assert.equal(isOtpComplete(pasted.nextCode), true);

  const cleared = applyOtpDigitChange('839201', 2, '');
  assert.equal(cleared.nextCode, '83201');
  assert.equal(isOtpComplete(cleared.nextCode), false);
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

test('validateEmailPasswordInput validates email format and password length', () => {
  const ok = validateEmailPasswordInput('  Shopper@Example.com ', 'secret123');
  assert.equal(ok.valid, true);
  assert.equal(ok.email, 'shopper@example.com');
  assert.equal(ok.password, 'secret123');

  const badEmail = validateEmailPasswordInput('not-an-email', 'secret123');
  assert.equal(badEmail.valid, false);
  assert.match(badEmail.error || '', /valid email/i);

  const shortPwd = validateEmailPasswordInput('shopper@example.com', '12345', true);
  assert.equal(shortPwd.valid, false);
  assert.match(shortPwd.error || '', /at least 6/i);
});

test('MFA helpers normalize labels, map enrolled factors, and detect MFA challenge errors', () => {
  assert.equal(normalizeMfaDisplayName('   '), 'My personal phone number');
  assert.equal(normalizeMfaDisplayName('  Work   Mobile  '), 'Work Mobile');

  const summaries = extractMfaFactorSummaries([
    {
      uid: 'factor-1',
      displayName: 'My personal phone number',
      factorId: 'phone',
      phoneNumber: '+919876543210',
      enrollmentTime: '2026-11-29T10:00:00Z',
    },
  ]);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].displayName, 'My personal phone number');
  assert.equal(summaries[0].phoneNumber, '+919876543210');

  const mfaErr = Object.assign(new Error('Firebase: Error (auth/multi-factor-auth-required).'), {
    code: 'auth/multi-factor-auth-required',
  });
  assert.equal(isMultiFactorRequiredError(mfaErr), true);
  assert.match(formatAuthErrorMessage(mfaErr), /Two-step SMS verification/i);

  const unverifiedErr = Object.assign(new Error('Firebase: Error (auth/unverified-email).'), {
    code: 'auth/unverified-email',
  });
  assert.match(formatAuthErrorMessage(unverifiedErr), /Verify your email/i);
});

test('formatAuthErrorMessage and isFirebasePhoneProviderSetupError guide Firebase Phone Auth setup', () => {
  const notAllowedErr = new Error('Firebase: Error (auth/operation-not-allowed).');
  assert.equal(isFirebasePhoneProviderSetupError(notAllowedErr), true);
  assert.match(formatAuthErrorMessage(notAllowedErr), /Firebase Console/i);

  const wrongCodeErr = new Error('Firebase: Error (auth/invalid-verification-code).');
  assert.equal(isFirebasePhoneProviderSetupError(wrongCodeErr), false);
  assert.match(formatAuthErrorMessage(wrongCodeErr), /6-digit SMS code/i);
});
