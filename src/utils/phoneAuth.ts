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
 * Translates Firebase Phone / Google Auth errors into clear user-facing guidance.
 */
export function formatAuthErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Phone OTP login is not enabled yet in Firebase Console. Enable it under Authentication -> Sign-in method -> Phone.';
  }
  if (raw.includes('auth/billing-not-enabled')) {
    return 'SMS OTP requires Firebase Phone Auth setup (or test phone numbers configured under Firebase Console -> Authentication -> Sign-in method -> Phone).';
  }
  if (raw.includes('auth/invalid-verification-code')) {
    return 'The 6-digit OTP code is incorrect. Please check the SMS and try again.';
  }
  if (raw.includes('auth/code-expired')) {
    return 'That OTP has expired. Please request a fresh OTP.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many OTP requests right now. Please wait a minute before trying again.';
  }
  if (raw.includes('auth/credential-already-in-use') || raw.includes('auth/provider-already-linked')) {
    return 'This Gmail or phone number is already linked to an account.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing login.';
  }
  return raw || 'Authentication failed. Please try again.';
}
