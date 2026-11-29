export interface NormalizedPhoneResult {
  valid: boolean;
  e164: string;
  display: string;
  error?: string;
}

export interface LinkedProvidersStatus {
  hasGoogle: boolean;
  hasPhone: boolean;
  hasBoth: boolean;
}

export interface CountryDialCode {
  code: string;
  country: string;
  flagLabel: string;
  placeholder: string;
}

export const OTP_LENGTH = 6;
export const OTP_RESEND_COOLDOWN_SECONDS = 30;
export const FIREBASE_CONSOLE_AUTH_PROVIDERS_URL =
  'https://console.firebase.google.com/project/coherent-concord-1drm3/authentication/providers';
export const FIREBASE_CONSOLE_MFA_SETTINGS_URL =
  'https://console.firebase.google.com/project/coherent-concord-1drm3/authentication/settings';

export interface EmailPasswordValidationResult {
  valid: boolean;
  email: string;
  password: string;
  error?: string;
}

export interface MfaFactorSummary {
  uid: string;
  displayName: string;
  phoneNumber: string;
  enrollmentTime?: string;
  factorId: string;
}

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  { code: '+91', country: 'India', flagLabel: 'IN +91', placeholder: '98765 43210' },
  { code: '+1', country: 'USA / Canada', flagLabel: 'US +1', placeholder: '415 555 0199' },
  { code: '+44', country: 'United Kingdom', flagLabel: 'UK +44', placeholder: '7700 900077' },
  { code: '+971', country: 'UAE', flagLabel: 'AE +971', placeholder: '50 123 4567' },
  { code: '+65', country: 'Singapore', flagLabel: 'SG +65', placeholder: '8123 4567' },
  { code: '+61', country: 'Australia', flagLabel: 'AU +61', placeholder: '412 345 678' },
];

/**
 * Validates email and password input for Firebase Email/Password authentication.
 */
export function validateEmailPasswordInput(
  rawEmail: string,
  rawPassword: string,
  isSignUp = false
): EmailPasswordValidationResult {
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    return {
      valid: false,
      email,
      password: '',
      error: 'Enter a valid email address (e.g. name@example.com).',
    };
  }

  if (!password || password.length < 6) {
    return {
      valid: false,
      email,
      password: '',
      error: isSignUp
        ? 'Create a password with at least 6 characters.'
        : 'Enter your password (at least 6 characters).',
    };
  }

  if (password.length > 128) {
    return {
      valid: false,
      email,
      password: '',
      error: 'Password must be 128 characters or fewer.',
    };
  }

  return { valid: true, email, password };
}

/**
 * Sanitizes an SMS MFA factor display label (defaults to "My personal phone number").
 */
export function normalizeMfaDisplayName(rawLabel: string): string {
  const cleaned = rawLabel.replace(/\s+/g, ' ').trim().slice(0, 48);
  return cleaned || 'My personal phone number';
}

/**
 * Extracts normalized UI summaries from Firebase MultiFactorInfo / PhoneMultiFactorInfo arrays.
 */
export function extractMfaFactorSummaries(
  factors: ReadonlyArray<{
    uid: string;
    displayName?: string | null;
    factorId: string;
    enrollmentTime?: string;
    phoneNumber?: string;
  }>
): MfaFactorSummary[] {
  return factors.map((factor, idx) => ({
    uid: factor.uid,
    displayName: normalizeMfaDisplayName(factor.displayName || `Phone #${idx + 1}`),
    phoneNumber: factor.phoneNumber || 'Enrolled phone number',
    enrollmentTime: factor.enrollmentTime,
    factorId: factor.factorId,
  }));
}

/**
 * Combines a selected country dial code (e.g. "+91") with user-entered digits
 * unless the user already typed an international "+" prefix.
 */
export function buildPhoneInputWithDialCode(dialCode: string, localInput: string): string {
  const trimmed = localInput.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  if (dialCode === '+91') {
    return trimmed;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return `${dialCode}${digits}`;
}

/**
 * Normalizes an Indian mobile number (10 digits, 0-prefixed, or +91-prefixed)
 * or international E.164 phone number for Firebase Phone OTP authentication.
 */
export function normalizePhoneForOtp(rawInput: string): NormalizedPhoneResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      e164: '',
      display: '',
      error: 'Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).',
    };
  }

  const stripped = trimmed.replace(/[\s\-()]/g, '');

  // International E.164 format (+ followed by 8..15 digits)
  if (stripped.startsWith('+')) {
    if (!/^\+[1-9]\d{7,14}$/.test(stripped)) {
      return {
        valid: false,
        e164: '',
        display: '',
        error: 'Enter a valid phone number with country code (e.g. +91 98765 43210).',
      };
    }
    if (stripped.startsWith('+91') && stripped.length === 13) {
      const local = stripped.slice(3);
      if (!/^[6-9]\d{9}$/.test(local)) {
        return {
          valid: false,
          e164: '',
          display: '',
          error: 'Enter a valid 10-digit Indian mobile number starting with 6–9.',
        };
      }
      return {
        valid: true,
        e164: stripped,
        display: `+91 ${local.slice(0, 5)} ${local.slice(5)}`,
      };
    }
    return {
      valid: true,
      e164: stripped,
      display: stripped,
    };
  }

  // Local Indian 10-digit or leading-0 11-digit mobile number
  const digitsOnly = stripped.replace(/\D/g, '');
  let local10 = digitsOnly;
  if (local10.length === 11 && local10.startsWith('0')) {
    local10 = local10.slice(1);
  } else if (local10.length === 12 && local10.startsWith('91')) {
    local10 = local10.slice(2);
  }

  if (!/^[6-9]\d{9}$/.test(local10)) {
    return {
      valid: false,
      e164: '',
      display: '',
      error: 'Enter a valid 10-digit Indian mobile number starting with 6–9.',
    };
  }

  return {
    valid: true,
    e164: `+91${local10}`,
    display: `+91 ${local10.slice(0, 5)} ${local10.slice(5)}`,
  };
}

/**
 * Validates a 6-digit SMS OTP verification code.
 */
export function validateOtpCode(rawOtp: string): {
  valid: boolean;
  cleaned: string;
  error?: string;
} {
  const cleaned = rawOtp.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Enter the exact 6-digit OTP sent to your phone.',
    };
  }
  return { valid: true, cleaned };
}

/**
 * Splits an OTP string into a fixed 6-cell array of single digit strings.
 */
export function splitOtpDigits(code: string, length = OTP_LENGTH): string[] {
  const digits = code.replace(/\D/g, '').slice(0, length);
  return Array.from({ length }, (_, idx) => digits[idx] || '');
}

/**
 * Applies a single-digit entry, clear, or multi-digit paste across the 6 OTP boxes
 * and returns the updated OTP string plus the next box index to focus.
 */
export function applyOtpDigitChange(
  currentCode: string,
  index: number,
  rawValue: string,
  length = OTP_LENGTH
): { nextCode: string; nextFocusIndex: number } {
  const cells = splitOtpDigits(currentCode, length);
  const clampedIndex = Math.max(0, Math.min(length - 1, index));
  const incomingDigits = rawValue.replace(/\D/g, '');

  if (!incomingDigits) {
    cells[clampedIndex] = '';
    return {
      nextCode: cells.join(''),
      nextFocusIndex: clampedIndex,
    };
  }

  // Handle full paste or multi-digit autofill starting from clampedIndex (or 0 if full 6 digits)
  const startAt = incomingDigits.length >= length ? 0 : clampedIndex;
  let cursor = startAt;
  for (let i = 0; i < incomingDigits.length && cursor < length; i += 1) {
    cells[cursor] = incomingDigits[i];
    cursor += 1;
  }

  return {
    nextCode: cells.join(''),
    nextFocusIndex: Math.min(length - 1, cursor),
  };
}

/**
 * Checks whether all 6 OTP digits are filled.
 */
export function isOtpComplete(code: string, length = OTP_LENGTH): boolean {
  return new RegExp(`^\\d{${length}}$`).test(code.replace(/\s+/g, ''));
}

/**
 * Computes which login providers are connected on a Firebase Auth user record.
 */
export function getLinkedAuthProviders(providerIds: string[]): LinkedProvidersStatus {
  const normalized = new Set(providerIds.map((id) => id.toLowerCase()));
  const hasGoogle = normalized.has('google.com');
  const hasPhone = normalized.has('phone');
  return {
    hasGoogle,
    hasPhone,
    hasBoth: hasGoogle && hasPhone,
  };
}

/**
 * Detects Firebase's auth/multi-factor-auth-required challenge error.
 */
export function isMultiFactorRequiredError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code || '') : '';
  const msg = error instanceof Error ? error.message : String(error);
  return code === 'auth/multi-factor-auth-required' || msg.includes('auth/multi-factor-auth-required');
}

/**
 * Returns true if the Firebase error indicates the Phone Auth or SMS MFA provider
 * still needs to be enabled in Firebase Console.
 */
export function isFirebasePhoneProviderSetupError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const combined = `${code} ${raw}`;
  return (
    combined.includes('auth/operation-not-allowed') ||
    combined.includes('auth/billing-not-enabled') ||
    combined.includes('auth/captcha-check-failed') ||
    combined.includes('auth/unauthorized-domain') ||
    combined.includes('auth/unsupported-first-factor')
  );
}

/**
 * Translates Firebase Phone, Email/Password, Google, and SMS MFA errors into clear user-facing guidance.
 */
export function formatAuthErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const combined = `${code} ${raw}`;

  if (combined.includes('auth/multi-factor-auth-required')) {
    return 'Two-step SMS verification is required to complete sign-in.';
  }
  if (combined.includes('auth/unverified-email')) {
    return 'Verify your email address first before enrolling SMS 2-Step Verification.';
  }
  if (combined.includes('auth/requires-recent-login')) {
    return 'For security, please sign out and sign in again before updating your 2-Step Verification phone.';
  }
  if (combined.includes('auth/second-factor-already-in-use')) {
    return 'This phone number is already enrolled for 2-Step SMS Verification on your account.';
  }
  if (combined.includes('auth/maximum-second-factor-count-exceeded')) {
    return 'You have reached the maximum number of enrolled 2-Step Verification phone numbers.';
  }
  if (combined.includes('auth/unsupported-first-factor')) {
    return 'SMS 2-Step Verification requires signing in with Google or a verified Email & Password first.';
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'This sign-in or SMS Multi-Factor option is not enabled yet in Firebase Console. Enable it under Authentication -> Sign-in method / Settings.';
  }
  if (combined.includes('auth/billing-not-enabled')) {
    return 'SMS OTP & Multi-Factor Auth require Firebase Identity Platform / Phone Auth setup (or test phone numbers in Firebase Console).';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'This preview domain needs to be allowlisted under Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  if (combined.includes('auth/invalid-verification-code')) {
    return 'The 6-digit SMS code is incorrect. Please check your SMS and try again.';
  }
  if (combined.includes('auth/code-expired')) {
    return 'That SMS verification code has expired. Please request a fresh code.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many verification attempts right now. Please wait a minute before trying again.';
  }
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'Invalid email or password. Please check your details and try again.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In to continue.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  if (combined.includes('auth/credential-already-in-use') || combined.includes('auth/provider-already-linked')) {
    return 'This Gmail or phone number is already linked to an account.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing login.';
  }
  return raw || 'Authentication failed. Please try again.';
}
