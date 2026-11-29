import { FormEvent, useEffect, useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  buildPhoneInputWithDialCode,
  COUNTRY_DIAL_CODES,
  FIREBASE_CONSOLE_AUTH_PROVIDERS_URL,
  formatAuthErrorMessage,
  getLinkedAuthProviders,
  isFirebasePhoneProviderSetupError,
  isMultiFactorRequiredError,
  isOtpComplete,
  normalizePhoneForOtp,
  OTP_RESEND_COOLDOWN_SECONDS,
  validateEmailPasswordInput,
  validateOtpCode,
} from '../utils/phoneAuth';
import { OtpCodeInput } from './OtpCodeInput';

interface AuthMethodsCardProps {
  userProfile: UserProfile | null;
  providerIds: string[];
  verifiedPhoneNumber?: string | null;
  authLoading: boolean;
  onSignInGoogle: () => Promise<void>;
  onSwitchGoogleAccount: () => Promise<void>;
  onSignInEmailPassword: (email: string, password: string) => Promise<void>;
  onSignUpEmailPassword: (email: string, password: string) => Promise<void>;
  onStartPhoneOtp: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onConfirmPhoneOtp: (confirmation: ConfirmationResult, otpCode: string) => Promise<void>;
  onStartLinkPhone: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onLinkGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

type AuthTab = 'phone' | 'email' | 'gmail' | 'both';

const ACCOUNT_RECAPTCHA_CONTAINER_ID = 'voicedost-account-phone-recaptcha';

export function AuthMethodsCard({
  userProfile,
  providerIds,
  verifiedPhoneNumber,
  authLoading,
  onSignInGoogle,
  onSwitchGoogleAccount,
  onSignInEmailPassword,
  onSignUpEmailPassword,
  onStartPhoneOtp,
  onConfirmPhoneOtp,
  onStartLinkPhone,
  onLinkGoogle,
  onSignOut,
}: AuthMethodsCardProps) {
  const [mode, setMode] = useState<AuthTab>('phone');
  const [emailAction, setEmailAction] = useState<'signin' | 'signup'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [dialCode, setDialCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [pendingPhoneDisplay, setPendingPhoneDisplay] = useState('');
  const [pendingPhoneE164, setPendingPhoneE164] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [busyAction, setBusyAction] = useState<
    'google' | 'switch' | 'send-otp' | 'verify-otp' | 'email' | null
  >(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSetupHint, setShowSetupHint] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const linked = getLinkedAuthProviders(providerIds);
  const selectedCountry =
    COUNTRY_DIAL_CODES.find((c) => c.code === dialCode) || COUNTRY_DIAL_CODES[0];

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const handleSwitchAccount = async () => {
    setErrorMsg('');
    setShowSetupHint(false);
    setSuccessMsg('');
    setBusyAction('switch');
    try {
      await onSwitchGoogleAccount();
      setSuccessMsg('Switched to your selected Gmail account.');
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleGoogleAction = async (isLinking: boolean) => {
    setErrorMsg('');
    setShowSetupHint(false);
    setSuccessMsg('');
    setBusyAction('google');
    try {
      if (isLinking) {
        await onLinkGoogle();
        setSuccessMsg('Gmail account linked! Both Gmail & Phone OTP are now verified.');
      } else {
        await onSignInGoogle();
        setSuccessMsg(
          mode === 'both'
            ? 'Step 1 complete: Gmail verified! Now verify your phone number below to link both.'
            : 'Signed in with your Gmail account.'
        );
      }
    } catch (err) {
      if (!isMultiFactorRequiredError(err)) {
        setErrorMsg(formatAuthErrorMessage(err));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleEmailPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setShowSetupHint(false);
    setSuccessMsg('');

    const check = validateEmailPasswordInput(emailInput, passwordInput, emailAction === 'signup');
    if (!check.valid) {
      setErrorMsg(check.error || 'Enter a valid email and password.');
      return;
    }

    setBusyAction('email');
    try {
      if (emailAction === 'signup') {
        await onSignUpEmailPassword(check.email, check.password);
        setSuccessMsg('Account created! Check your inbox to verify your email for 2-Step SMS MFA.');
      } else {
        await onSignInEmailPassword(check.email, check.password);
        setSuccessMsg('Signed in with your email and password.');
      }
      setPasswordInput('');
    } catch (err) {
      if (!isMultiFactorRequiredError(err)) {
        setErrorMsg(formatAuthErrorMessage(err));
        setShowSetupHint(isFirebasePhoneProviderSetupError(err));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const triggerOtpRequest = async (e164: string, display: string, isLinking: boolean) => {
    setErrorMsg('');
    setShowSetupHint(false);
    setSuccessMsg('');
    setBusyAction('send-otp');
    try {
      const result = isLinking
        ? await onStartLinkPhone(e164, ACCOUNT_RECAPTCHA_CONTAINER_ID)
        : await onStartPhoneOtp(e164, ACCOUNT_RECAPTCHA_CONTAINER_ID);
      setConfirmation(result);
      setPendingPhoneE164(e164);
      setPendingPhoneDisplay(display);
      setOtpInput('');
      setResendTimer(OTP_RESEND_COOLDOWN_SECONDS);
      setSuccessMsg(`6-digit OTP sent to ${display}. Enter it below to verify.`);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendOtp = async (e: FormEvent, isLinking: boolean) => {
    e.preventDefault();
    const combined = buildPhoneInputWithDialCode(dialCode, phoneInput);
    const parsed = normalizePhoneForOtp(combined);
    if (!parsed.valid) {
      setErrorMsg(parsed.error || 'Enter a valid mobile number.');
      setShowSetupHint(false);
      return;
    }
    await triggerOtpRequest(parsed.e164, parsed.display, isLinking);
  };

  const handleVerifyOtp = async (e: FormEvent, isLinking: boolean) => {
    e.preventDefault();
    setErrorMsg('');
    setShowSetupHint(false);
    setSuccessMsg('');

    if (!confirmation) {
      setErrorMsg('Please request an OTP first.');
      return;
    }

    const otpCheck = validateOtpCode(otpInput);
    if (!otpCheck.valid) {
      setErrorMsg(otpCheck.error || 'Enter a valid 6-digit OTP.');
      return;
    }

    setBusyAction('verify-otp');
    try {
      await onConfirmPhoneOtp(confirmation, otpCheck.cleaned);
      setConfirmation(null);
      setOtpInput('');
      setPhoneInput('');
      setResendTimer(0);
      setSuccessMsg(
        isLinking
          ? `Phone ${pendingPhoneDisplay} linked! Both Gmail & Phone OTP are now connected.`
          : `Signed in with ${pendingPhoneDisplay}.`
      );
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const renderPhoneOtpForm = (isLinking: boolean) => (
    <div className="space-y-3">
      {!confirmation ? (
        <form
          onSubmit={(e) => void handleSendOtp(e, isLinking)}
          className="flex flex-col sm:flex-row gap-2.5"
          noValidate
        >
          <div className="flex-1 flex items-stretch gap-2">
            <label htmlFor="auth-country-select" className="sr-only">
              Country code
            </label>
            <select
              id="auth-country-select"
              aria-label="Country dial code"
              value={dialCode}
              onChange={(e) => setDialCode(e.target.value)}
              className="h-11 px-2.5 rounded-lg border border-neutral-200 bg-[#F7F9F7] text-xs font-bold text-[#111814] focus:outline-none focus:border-[#115E38] cursor-pointer shrink-0"
            >
              {COUNTRY_DIAL_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flagLabel}
                </option>
              ))}
            </select>
            <label htmlFor="auth-phone-input" className="sr-only">
              Mobile number for OTP
            </label>
            <input
              id="auth-phone-input"
              data-testid="auth-phone-input"
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder={selectedCountry.placeholder}
              className="flex-1 h-11 px-3.5 rounded-lg border border-neutral-200 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38]"
            />
          </div>
          <button
            type="submit"
            data-testid="auth-send-otp-btn"
            disabled={busyAction !== null || authLoading}
            className="h-11 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            {busyAction === 'send-otp' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Smartphone className="w-4 h-4" aria-hidden="true" />
            )}
            {isLinking ? 'Send OTP to Link Phone' : 'Send Phone OTP'}
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => void handleVerifyOtp(e, isLinking)}
          className="space-y-3 bg-[#F4FAF6] border border-[#DCEEE3] rounded-xl p-4"
          noValidate
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#0B3D24]">
            <span>
              OTP sent to <strong className="font-mono">{pendingPhoneDisplay}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setOtpInput('');
                setResendTimer(0);
              }}
              className="text-[#115E38] font-semibold hover:underline cursor-pointer"
            >
              Change number
            </button>
          </div>

          <OtpCodeInput
            value={otpInput}
            onChange={setOtpInput}
            disabled={busyAction !== null}
            testIdPrefix="auth-otp-digit"
            autoFocus
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            {resendTimer > 0 ? (
              <span className="text-xs text-[#526058] tabular-nums">
                Resend OTP in <strong className="text-[#111814]">{resendTimer}s</strong>
              </span>
            ) : (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  void triggerOtpRequest(pendingPhoneE164, pendingPhoneDisplay, isLinking)
                }
                className="text-xs font-semibold text-[#115E38] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Resend OTP
              </button>
            )}

            <button
              type="submit"
              data-testid="auth-verify-otp-btn"
              disabled={busyAction !== null || !isOtpComplete(otpInput)}
              className="h-10 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {busyAction === 'verify-otp' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <KeyRound className="w-4 h-4" aria-hidden="true" />
              )}
              {isLinking ? 'Verify & Link Phone' : 'Verify OTP & Sign In'}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <section
      aria-label="Sign in with Phone OTP, Gmail, or Both"
      data-testid="auth-methods-card"
      className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4"
    >
      {/* Invisible reCAPTCHA anchor for Firebase Phone Auth */}
      <div id={ACCOUNT_RECAPTCHA_CONTAINER_ID} aria-hidden="true" />

      {!userProfile ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#111814] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#115E38]" aria-hidden="true" />
                Sign In with Mobile OTP, Email, or Gmail
              </h2>
              <p className="text-xs text-[#526058] mt-0.5">
                Log in with your Indian mobile OTP, Email &amp; Password (with 2-Step SMS MFA), or Gmail account.
              </p>
            </div>
            <button
              type="button"
              data-testid="auth-switch-account-btn"
              disabled={busyAction !== null || authLoading}
              onClick={() => void handleSwitchAccount()}
              className="h-9 px-3.5 rounded-lg border border-neutral-200 bg-[#F7F9F7] hover:border-[#115E38] hover:text-[#115E38] text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              Switch Gmail Account
            </button>
          </div>

          {/* 4-Way Method Selector */}
          <div
            role="tablist"
            aria-label="Login methods"
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-[#F7F9F7] p-1.5 rounded-xl border border-neutral-200"
          >
            {(
              [
                { id: 'phone', label: 'Phone Number OTP', icon: Smartphone },
                { id: 'email', label: 'Email & Password', icon: Lock },
                { id: 'gmail', label: 'Gmail Account', icon: Mail },
                { id: 'both', label: 'Both (Gmail + Phone)', icon: Link2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`auth-mode-${item.id}`}
                  onClick={() => {
                    setMode(item.id);
                    setErrorMsg('');
                    setShowSetupHint(false);
                  }}
                  className={`h-10 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#115E38] text-white shadow-xs'
                      : 'text-[#526058] hover:text-[#111814] hover:bg-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mode Content */}
          {mode === 'phone' && (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs text-[#526058]">
                Enter your Indian mobile number to receive a 6-digit SMS OTP via Firebase Phone
                Authentication.
              </p>
              {renderPhoneOtpForm(false)}
            </div>
          )}

          {mode === 'email' && (
            <form
              onSubmit={(e) => void handleEmailPasswordSubmit(e)}
              className="space-y-3 pt-1 bg-[#F7F9F7] border border-neutral-200 rounded-xl p-4"
              noValidate
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#526058]">
                  {emailAction === 'signin'
                    ? 'Sign in with Email & Password. Enrolled accounts automatically prompt for 2-Step SMS Verification.'
                    : 'Create an Email & Password account, then verify your email to enroll 2-Step SMS Verification.'}
                </p>
                <button
                  type="button"
                  data-testid="auth-email-toggle-mode"
                  onClick={() => {
                    setEmailAction((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setErrorMsg('');
                  }}
                  className="text-xs font-semibold text-[#115E38] hover:underline cursor-pointer"
                >
                  {emailAction === 'signin' ? 'Create Account instead' : 'Sign In instead'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label htmlFor="auth-email-input" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="auth-email-input"
                    data-testid="auth-email-input"
                    type="email"
                    autoComplete="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="auth-password-input" className="sr-only">
                    Password
                  </label>
                  <input
                    id="auth-password-input"
                    data-testid="auth-password-input"
                    type="password"
                    autoComplete={emailAction === 'signup' ? 'new-password' : 'current-password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={emailAction === 'signup' ? 'Create password (6+ chars)' : 'Password'}
                    className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38]"
                  />
                </div>
                <button
                  type="submit"
                  data-testid="auth-email-submit-btn"
                  disabled={busyAction !== null || authLoading}
                  className="sm:col-span-3 h-11 px-4 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  {busyAction === 'email' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  )}
                  {emailAction === 'signup' ? 'Create Account' : 'Sign In'}
                </button>
              </div>
            </form>
          )}

          {mode === 'gmail' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1 bg-[#F7F9F7] border border-neutral-200 rounded-xl p-4">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#111814]">
                  One-tap Gmail / Google Sign-In
                </p>
                <p className="text-xs text-[#526058]">
                  Instantly sync your saved addresses, orders, and Dost Points across devices.
                </p>
              </div>
              <button
                type="button"
                data-testid="auth-gmail-btn"
                disabled={busyAction !== null || authLoading}
                onClick={() => void handleGoogleAction(false)}
                className="h-11 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {busyAction === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Mail className="w-4 h-4" aria-hidden="true" />
                )}
                Continue with Gmail
              </button>
            </div>
          )}

          {mode === 'both' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
              <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#115E38]">
                    Option A · Phone Number OTP
                  </span>
                  <Smartphone className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                </div>
                <p className="text-xs text-[#526058]">
                  Verify with Phone OTP now and link your Gmail account right after sign-in.
                </p>
                {renderPhoneOtpForm(false)}
              </div>

              <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#115E38]">
                    Option B · Gmail Account
                  </span>
                  <Mail className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                </div>
                <p className="text-xs text-[#526058]">
                  Sign in with Gmail first, then link your mobile number via OTP to connect both on
                  one account.
                </p>
                <button
                  type="button"
                  data-testid="auth-both-gmail-btn"
                  disabled={busyAction !== null || authLoading}
                  onClick={() => void handleGoogleAction(false)}
                  className="w-full h-10 px-4 rounded-lg bg-[#115E38] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {busyAction === 'google' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  )}
                  Sign In with Gmail
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Signed-in state: Connected Login Methods & Link Second Method ("Both") */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#111814] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                Connected Sign-In Methods & Account Switching
              </h2>
              <p className="text-xs text-[#526058] mt-0.5">
                {linked.hasBoth
                  ? 'Both your Gmail account and Phone Number OTP are verified and linked.'
                  : 'Link both Gmail and Phone Number OTP or switch accounts anytime.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {linked.hasBoth && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#115E38] bg-[#EBF5EF] border border-[#BFE3CD] px-3 py-1 rounded-lg">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Gmail + Phone OTP Linked
                </span>
              )}
              <button
                type="button"
                data-testid="auth-switch-account-btn"
                disabled={busyAction !== null || authLoading}
                onClick={() => void handleSwitchAccount()}
                className="h-9 px-3 rounded-lg border border-neutral-200 bg-white hover:border-[#115E38] hover:text-[#115E38] text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                Switch Gmail Account
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="h-9 px-3 rounded-lg border border-neutral-200 bg-[#F7F9F7] hover:border-red-400 hover:text-red-700 text-xs font-semibold text-[#526058] cursor-pointer"
              >
                Use Different Phone
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Gmail Provider Status */}
            <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                  Gmail Account
                </p>
                <p className="text-xs text-[#526058] truncate mt-0.5">
                  {linked.hasGoogle
                    ? userProfile.email || 'Connected via Google'
                    : 'Not linked yet'}
                </p>
              </div>
              {linked.hasGoogle ? (
                <span className="text-xs font-semibold text-[#115E38] inline-flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Verified
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleGoogleAction(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] cursor-pointer shrink-0"
                >
                  Link Gmail
                </button>
              )}
            </div>

            {/* Phone OTP Provider Status */}
            <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                    Phone Number OTP
                  </p>
                  <p className="text-xs text-[#526058] truncate mt-0.5">
                    {linked.hasPhone
                      ? verifiedPhoneNumber || userProfile.phone || 'Verified mobile'
                      : 'Not linked yet'}
                  </p>
                </div>
                {linked.hasPhone && (
                  <span className="text-xs font-semibold text-[#115E38] inline-flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Verified
                  </span>
                )}
              </div>
              {!linked.hasPhone && renderPhoneOtpForm(true)}
            </div>
          </div>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="p-3 rounded-xl bg-[#EBF5EF] border border-[#BFE3CD] text-xs font-medium text-[#0B3D24] flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#115E38] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          data-testid="auth-error-alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2"
        >
          <div className="flex items-start gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          {showSetupHint && (
            <div className="pl-6 pt-1 border-t border-red-200/70 space-y-1 text-[11px] text-red-900">
              <p>
                Enable <strong>Phone</strong> sign-in (and optional test phone numbers) in your Firebase project:
              </p>
              <a
                href={FIREBASE_CONSOLE_AUTH_PROVIDERS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0B3D24] underline"
              >
                Open Firebase Phone Auth Settings
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
