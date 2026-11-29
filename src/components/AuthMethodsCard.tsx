import { useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  formatAuthErrorMessage,
  getLinkedAuthProviders,
  normalizePhoneForOtp,
  validateOtpCode,
} from '../utils/phoneAuth';

interface AuthMethodsCardProps {
  userProfile: UserProfile | null;
  providerIds: string[];
  verifiedPhoneNumber?: string | null;
  authLoading: boolean;
  onSignInGoogle: () => Promise<void>;
  onSwitchGoogleAccount: () => Promise<void>;
  onStartPhoneOtp: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onConfirmPhoneOtp: (confirmation: ConfirmationResult, otpCode: string) => Promise<void>;
  onStartLinkPhone: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onLinkGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

type AuthTab = 'phone' | 'gmail' | 'both';

const RECAPTCHA_CONTAINER_ID = 'voicedost-phone-recaptcha';

export function AuthMethodsCard({
  userProfile,
  providerIds,
  verifiedPhoneNumber,
  authLoading,
  onSignInGoogle,
  onSwitchGoogleAccount,
  onStartPhoneOtp,
  onConfirmPhoneOtp,
  onStartLinkPhone,
  onLinkGoogle,
  onSignOut,
}: AuthMethodsCardProps) {
  const [mode, setMode] = useState<AuthTab>('both');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [pendingPhoneDisplay, setPendingPhoneDisplay] = useState('');
  const [busyAction, setBusyAction] = useState<'google' | 'switch' | 'send-otp' | 'verify-otp' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const linked = getLinkedAuthProviders(providerIds);

  const handleSwitchAccount = async () => {
    setErrorMsg('');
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
      setErrorMsg(formatAuthErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendOtp = async (e: React.FormEvent, isLinking: boolean) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsed = normalizePhoneForOtp(phoneInput);
    if (!parsed.valid) {
      setErrorMsg(parsed.error || 'Enter a valid mobile number.');
      return;
    }

    setBusyAction('send-otp');
    try {
      const result = isLinking
        ? await onStartLinkPhone(parsed.e164, RECAPTCHA_CONTAINER_ID)
        : await onStartPhoneOtp(parsed.e164, RECAPTCHA_CONTAINER_ID);
      setConfirmation(result);
      setPendingPhoneDisplay(parsed.display);
      setOtpInput('');
      setSuccessMsg(`6-digit OTP sent to ${parsed.display}. Enter it below to verify.`);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent, isLinking: boolean) => {
    e.preventDefault();
    setErrorMsg('');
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
      setSuccessMsg(
        isLinking
          ? `Phone ${pendingPhoneDisplay} linked! Both Gmail & Phone OTP are now connected.`
          : `Signed in with ${pendingPhoneDisplay}.`
      );
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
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
          <div className="flex-1">
            <label htmlFor="auth-phone-input" className="sr-only">
              Mobile number for OTP
            </label>
            <input
              id="auth-phone-input"
              data-testid="auth-phone-input"
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-200 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38]"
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
          className="space-y-2.5 bg-[#F4FAF6] border border-[#DCEEE3] rounded-xl p-3.5"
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
              }}
              className="text-[#115E38] font-semibold hover:underline cursor-pointer"
            >
              Change number
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="auth-otp-input" className="sr-only">
              6-digit OTP code
            </label>
            <input
              id="auth-otp-input"
              data-testid="auth-otp-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="flex-1 h-11 px-3.5 rounded-lg border border-neutral-200 bg-white text-sm font-mono tracking-widest text-[#111814] focus:outline-none focus:border-[#115E38]"
            />
            <button
              type="submit"
              data-testid="auth-verify-otp-btn"
              disabled={busyAction !== null}
              className="h-11 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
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
      <div id={RECAPTCHA_CONTAINER_ID} aria-hidden="true" />

      {!userProfile ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#111814] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#115E38]" aria-hidden="true" />
                Sign In or Change Account (Phone OTP, Gmail, or Both)
              </h2>
              <p className="text-xs text-[#526058] mt-0.5">
                Choose your preferred sign-in method, switch Gmail accounts, or connect both Gmail and Phone Number OTP.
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

          {/* 3-Way Method Selector */}
          <div
            role="tablist"
            aria-label="Login methods"
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#F7F9F7] p-1.5 rounded-xl border border-neutral-200"
          >
            {(
              [
                { id: 'phone', label: 'Phone Number OTP', icon: Smartphone },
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
                  }}
                  className={`h-10 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#115E38] text-white shadow-xs'
                      : 'text-[#526058] hover:text-[#111814] hover:bg-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {item.label}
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
                    Option A · Gmail Account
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

              <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#115E38]">
                    Option B · Phone Number OTP
                  </span>
                  <Smartphone className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                </div>
                <p className="text-xs text-[#526058]">
                  Or verify with Phone OTP now and link your Gmail account right after sign-in.
                </p>
                {renderPhoneOtpForm(false)}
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
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </section>
  );
}
