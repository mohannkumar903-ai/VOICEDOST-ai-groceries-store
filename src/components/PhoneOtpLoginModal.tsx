import { FormEvent, useEffect, useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildPhoneInputWithDialCode,
  COUNTRY_DIAL_CODES,
  FIREBASE_CONSOLE_AUTH_PROVIDERS_URL,
  formatAuthErrorMessage,
  isFirebasePhoneProviderSetupError,
  isMultiFactorRequiredError,
  isOtpComplete,
  normalizePhoneForOtp,
  OTP_RESEND_COOLDOWN_SECONDS,
  validateEmailPasswordInput,
  validateOtpCode,
} from '../utils/phoneAuth';
import { OtpCodeInput } from './OtpCodeInput';

interface PhoneOtpLoginModalProps {
  open: boolean;
  onClose: () => void;
  authLoading: boolean;
  onStartPhoneOtp: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onConfirmPhoneOtp: (confirmation: ConfirmationResult, otpCode: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignInEmailPassword: (email: string, password: string) => Promise<void>;
  onSignUpEmailPassword: (email: string, password: string) => Promise<void>;
}

const MODAL_RECAPTCHA_CONTAINER_ID = 'voicedost-modal-phone-recaptcha';

export function PhoneOtpLoginModal({
  open,
  onClose,
  authLoading,
  onStartPhoneOtp,
  onConfirmPhoneOtp,
  onSignInGoogle,
  onSignInEmailPassword,
  onSignUpEmailPassword,
}: PhoneOtpLoginModalProps) {
  const [loginMethod, setLoginMethod] = useState<'phone' | 'email'>('phone');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  const [dialCode, setDialCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [pendingPhoneDisplay, setPendingPhoneDisplay] = useState('');
  const [pendingPhoneE164, setPendingPhoneE164] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [busyAction, setBusyAction] = useState<'send' | 'verify' | 'google' | 'email' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showFirebaseSetupHint, setShowFirebaseSetupHint] = useState(false);

  const selectedCountry =
    COUNTRY_DIAL_CODES.find((c) => c.code === dialCode) || COUNTRY_DIAL_CODES[0];

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
      setShowFirebaseSetupHint(false);
      setConfirmation(null);
      setOtpCode('');
      setPasswordInput('');
      setResendTimer(0);
      setBusyAction(null);
    }
  }, [open]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, onClose]);

  if (!open) return null;

  const requestOtpForPhone = async (e164: string, display: string) => {
    setErrorMsg('');
    setShowFirebaseSetupHint(false);
    setBusyAction('send');
    try {
      const result = await onStartPhoneOtp(e164, MODAL_RECAPTCHA_CONTAINER_ID);
      setConfirmation(result);
      setPendingPhoneE164(e164);
      setPendingPhoneDisplay(display);
      setOtpCode('');
      setResendTimer(OTP_RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowFirebaseSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendOtpSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const combined = buildPhoneInputWithDialCode(dialCode, phoneInput);
    const parsed = normalizePhoneForOtp(combined);
    if (!parsed.valid) {
      setErrorMsg(parsed.error || 'Enter a valid 10-digit mobile number.');
      setShowFirebaseSetupHint(false);
      return;
    }
    await requestOtpForPhone(parsed.e164, parsed.display);
  };

  const handleVerifyOtpSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    setShowFirebaseSetupHint(false);

    if (!confirmation) {
      setErrorMsg('Please request an OTP first.');
      return;
    }

    const check = validateOtpCode(otpCode);
    if (!check.valid) {
      setErrorMsg(check.error || 'Enter all 6 OTP digits.');
      return;
    }

    setBusyAction('verify');
    try {
      await onConfirmPhoneOtp(confirmation, check.cleaned);
      onClose();
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowFirebaseSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleEmailPasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    setShowFirebaseSetupHint(false);

    const check = validateEmailPasswordInput(emailInput, passwordInput, emailMode === 'signup');
    if (!check.valid) {
      setErrorMsg(check.error || 'Enter a valid email and password.');
      return;
    }

    setBusyAction('email');
    try {
      if (emailMode === 'signup') {
        await onSignUpEmailPassword(check.email, check.password);
      } else {
        await onSignInEmailPassword(check.email, check.password);
      }
      onClose();
    } catch (err) {
      if (isMultiFactorRequiredError(err)) {
        onClose();
        return;
      }
      setErrorMsg(formatAuthErrorMessage(err));
      setShowFirebaseSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setShowFirebaseSetupHint(false);
    setBusyAction('google');
    try {
      await onSignInGoogle();
      onClose();
    } catch (err) {
      if (isMultiFactorRequiredError(err)) {
        onClose();
        return;
      }
      setErrorMsg(formatAuthErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-otp-modal-title"
      data-testid="phone-otp-login-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Invisible Firebase reCAPTCHA anchor */}
        <div id={MODAL_RECAPTCHA_CONTAINER_ID} aria-hidden="true" />

        {/* VOICE DOST Brand Header */}
        <div className="bg-[#0B3D24] px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login dialog"
            className="absolute right-4 top-4 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-xl bg-[#F5B700] text-[#0B3D24] flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-base font-bold tracking-tight leading-none">
                VOICE DOST
              </p>
              <p className="text-[11px] text-[#A7E3BE] mt-0.5">
                8-Min Groceries · Voice &amp; AI Shopping
              </p>
            </div>
          </div>

          <h2 id="phone-otp-modal-title" className="font-display text-xl font-bold leading-snug">
            {confirmation
              ? 'Verify your mobile number'
              : loginMethod === 'email'
                ? emailMode === 'signup'
                  ? 'Create your VOICE DOST account'
                  : 'Sign in with Email & Password'
                : 'Log in or Sign up with Mobile OTP'}
          </h2>
          <p className="text-xs text-[#D5F0DF] mt-1">
            {confirmation
              ? `Enter the 6-digit SMS code sent to ${pendingPhoneDisplay}`
              : 'Supports Firebase Phone OTP, Email + SMS 2-Step Verification (MFA), and Google.'}
          </p>
        </div>

        <div className="p-6 space-y-4">
          {!confirmation && (
            <div
              role="tablist"
              aria-label="Sign-in method"
              className="grid grid-cols-2 gap-1.5 bg-[#F7F9F7] p-1 rounded-xl border border-neutral-200"
            >
              <button
                type="button"
                role="tab"
                aria-selected={loginMethod === 'phone'}
                data-testid="otp-modal-tab-phone"
                onClick={() => {
                  setLoginMethod('phone');
                  setErrorMsg('');
                  setShowFirebaseSetupHint(false);
                }}
                className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  loginMethod === 'phone'
                    ? 'bg-[#115E38] text-white'
                    : 'text-[#526058] hover:text-[#111814]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                Mobile OTP
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginMethod === 'email'}
                data-testid="otp-modal-tab-email"
                onClick={() => {
                  setLoginMethod('email');
                  setErrorMsg('');
                  setShowFirebaseSetupHint(false);
                }}
                className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  loginMethod === 'email'
                    ? 'bg-[#115E38] text-white'
                    : 'text-[#526058] hover:text-[#111814]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Email &amp; Password
              </button>
            </div>
          )}

          {!confirmation && loginMethod === 'phone' && (
            <form onSubmit={(e) => void handleSendOtpSubmit(e)} className="space-y-3.5" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="otp-modal-phone-input"
                  className="block text-xs font-semibold text-[#111814]"
                >
                  Mobile Number
                </label>
                <div className="flex items-stretch gap-2">
                  <label htmlFor="otp-modal-country" className="sr-only">
                    Country code
                  </label>
                  <select
                    id="otp-modal-country"
                    aria-label="Country dial code"
                    value={dialCode}
                    onChange={(e) => setDialCode(e.target.value)}
                    className="h-12 px-2.5 rounded-xl border border-neutral-300 bg-[#F7F9F7] text-xs font-bold text-[#111814] focus:outline-none focus:border-[#115E38] cursor-pointer shrink-0"
                  >
                    {COUNTRY_DIAL_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flagLabel}
                      </option>
                    ))}
                  </select>
                  <input
                    id="otp-modal-phone-input"
                    data-testid="otp-modal-phone-input"
                    type="tel"
                    inputMode="tel"
                    autoFocus
                    value={phoneInput}
                    onChange={(e) => {
                      setPhoneInput(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder={selectedCountry.placeholder}
                    className="flex-1 h-12 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm font-medium text-[#111814] focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                data-testid="otp-modal-send-btn"
                disabled={busyAction !== null || authLoading}
                className="w-full h-12 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'send' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                )}
                {busyAction === 'send' ? 'Sending 6-Digit OTP...' : 'Continue with OTP'}
              </button>
            </form>
          )}

          {!confirmation && loginMethod === 'email' && (
            <form
              onSubmit={(e) => void handleEmailPasswordSubmit(e)}
              className="space-y-3"
              noValidate
            >
              <div className="space-y-1">
                <label
                  htmlFor="otp-modal-email-input"
                  className="block text-xs font-semibold text-[#111814]"
                >
                  Email Address
                </label>
                <input
                  id="otp-modal-email-input"
                  data-testid="otp-modal-email-input"
                  type="email"
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/15"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="otp-modal-password-input"
                  className="block text-xs font-semibold text-[#111814]"
                >
                  Password
                </label>
                <input
                  id="otp-modal-password-input"
                  data-testid="otp-modal-password-input"
                  type="password"
                  autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={emailMode === 'signup' ? 'Create password (6+ chars)' : 'Enter your password'}
                  className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/15"
                />
              </div>

              <button
                type="submit"
                data-testid="otp-modal-email-submit-btn"
                disabled={busyAction !== null || authLoading}
                className="w-full h-11 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'email' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" aria-hidden="true" />
                )}
                {busyAction === 'email'
                  ? emailMode === 'signup'
                    ? 'Creating account...'
                    : 'Signing in...'
                  : emailMode === 'signup'
                    ? 'Create Account'
                    : 'Sign In with Email'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  data-testid="otp-modal-toggle-email-mode"
                  onClick={() => {
                    setEmailMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setErrorMsg('');
                  }}
                  className="text-xs font-semibold text-[#115E38] hover:underline cursor-pointer"
                >
                  {emailMode === 'signin'
                    ? 'New to VOICE DOST? Create an email account'
                    : 'Already have an account? Sign in'}
                </button>
              </div>
            </form>
          )}

          {!confirmation && (
            <>
              <div className="relative py-0.5">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-neutral-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-[#526058]">
                    or instant sign-in
                  </span>
                </div>
              </div>

              <button
                type="button"
                data-testid="otp-modal-google-btn"
                disabled={busyAction !== null || authLoading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full h-11 rounded-xl border border-neutral-200 bg-[#F7F9F7] hover:border-[#115E38] hover:bg-[#EBF5EF] text-[#111814] text-sm font-semibold disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#115E38]" />
                ) : (
                  <Mail className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                )}
                Continue with Google
              </button>
            </>
          )}

          {confirmation && (
            <form onSubmit={(e) => void handleVerifyOtpSubmit(e)} className="space-y-4" noValidate>
              <div className="flex items-center justify-between gap-2 bg-[#F4FAF6] border border-[#DCEEE3] rounded-xl px-3.5 py-2.5 text-xs">
                <span className="text-[#0B3D24] font-medium inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
                  OTP sent to <strong className="font-mono">{pendingPhoneDisplay}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setOtpCode('');
                    setErrorMsg('');
                    setResendTimer(0);
                  }}
                  className="text-[#115E38] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                  Change
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111814]">Enter 6-digit OTP</p>
                <OtpCodeInput
                  value={otpCode}
                  onChange={setOtpCode}
                  disabled={busyAction !== null}
                  testIdPrefix="otp-modal-digit"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                data-testid="otp-modal-verify-btn"
                disabled={busyAction !== null || !isOtpComplete(otpCode)}
                className="w-full h-12 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'verify' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                )}
                {busyAction === 'verify' ? 'Verifying OTP...' : 'Verify OTP & Sign In'}
              </button>

              <div className="flex items-center justify-between text-xs text-[#526058] pt-1">
                <span>Didn’t receive SMS?</span>
                {resendTimer > 0 ? (
                  <span className="font-semibold text-[#111814] tabular-nums">
                    Resend in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void requestOtpForPhone(pendingPhoneE164, pendingPhoneDisplay)}
                    className="font-semibold text-[#115E38] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}

          {errorMsg && (
            <div
              role="alert"
              data-testid="otp-modal-error"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2"
            >
              <div className="flex items-start gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
              {showFirebaseSetupHint && (
                <div className="pl-6 pt-1 border-t border-red-200/70 space-y-1.5 text-[11px] text-red-900">
                  <p>
                    Enable <strong>Phone</strong> &amp; <strong>Email/Password</strong> (or add free
                    test phone numbers) in Firebase Console:
                  </p>
                  <a
                    href={FIREBASE_CONSOLE_AUTH_PROVIDERS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#0B3D24] underline"
                  >
                    Open Firebase Auth Providers
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-[#526058] text-center flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#115E38] shrink-0" aria-hidden="true" />
            Secured by Firebase Authentication, SMS MFA &amp; reCAPTCHA
          </p>
        </div>
      </div>
    </div>
  );
}
