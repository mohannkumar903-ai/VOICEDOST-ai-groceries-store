import { FormEvent, useEffect, useState } from 'react';
import { MultiFactorResolver, PhoneMultiFactorInfo } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  extractMfaFactorSummaries,
  FIREBASE_CONSOLE_MFA_SETTINGS_URL,
  formatAuthErrorMessage,
  isFirebasePhoneProviderSetupError,
  isOtpComplete,
  OTP_RESEND_COOLDOWN_SECONDS,
  validateOtpCode,
} from '../utils/phoneAuth';
import { OtpCodeInput } from './OtpCodeInput';

interface MfaChallengeModalProps {
  resolver: MultiFactorResolver | null;
  onClose: () => void;
  onSendMfaCode: (
    resolver: MultiFactorResolver,
    hintIndex: number,
    recaptchaContainerId: string
  ) => Promise<string>;
  onVerifyMfaCode: (
    resolver: MultiFactorResolver,
    verificationId: string,
    otpCode: string
  ) => Promise<void>;
}

const MFA_CHALLENGE_RECAPTCHA_ID = 'voicedost-mfa-challenge-recaptcha';

export function MfaChallengeModal({
  resolver,
  onClose,
  onSendMfaCode,
  onVerifyMfaCode,
}: MfaChallengeModalProps) {
  const [selectedHintIndex, setSelectedHintIndex] = useState(0);
  const [verificationId, setVerificationId] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [busyAction, setBusyAction] = useState<'send' | 'verify' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSetupHint, setShowSetupHint] = useState(false);

  useEffect(() => {
    if (!resolver) {
      setSelectedHintIndex(0);
      setVerificationId('');
      setOtpCode('');
      setResendTimer(0);
      setBusyAction(null);
      setErrorMsg('');
      setShowSetupHint(false);
    }
  }, [resolver]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  useEffect(() => {
    if (!resolver) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [resolver, onClose]);

  if (!resolver) return null;

  const hints = extractMfaFactorSummaries(
    resolver.hints as Array<PhoneMultiFactorInfo & { phoneNumber?: string }>
  );
  const activeHint = hints[selectedHintIndex] || hints[0];

  const handleSendChallengeSms = async () => {
    setErrorMsg('');
    setShowSetupHint(false);
    setBusyAction('send');
    try {
      const nextVerificationId = await onSendMfaCode(
        resolver,
        selectedHintIndex,
        MFA_CHALLENGE_RECAPTCHA_ID
      );
      setVerificationId(nextVerificationId);
      setOtpCode('');
      setResendTimer(OTP_RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyChallengeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setShowSetupHint(false);

    if (!verificationId) {
      setErrorMsg('Send the SMS verification code first.');
      return;
    }

    const otpCheck = validateOtpCode(otpCode);
    if (!otpCheck.valid) {
      setErrorMsg(otpCheck.error || 'Enter the 6-digit SMS code.');
      return;
    }

    setBusyAction('verify');
    try {
      await onVerifyMfaCode(resolver, verificationId, otpCheck.cleaned);
      onClose();
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mfa-challenge-title"
      data-testid="mfa-challenge-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div id={MFA_CHALLENGE_RECAPTCHA_ID} aria-hidden="true" />

        <div className="bg-[#0B3D24] px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel 2-step verification"
            className="absolute right-4 top-4 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-2 text-[#F5B700] text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            2-Step SMS Verification
          </div>
          <h2 id="mfa-challenge-title" className="font-display text-xl font-bold leading-snug">
            Confirm it’s really you
          </h2>
          <p className="text-xs text-[#D5F0DF] mt-1">
            Your account is protected with Firebase SMS Multi-Factor Authentication. Verify your
            enrolled phone to complete sign-in.
          </p>
        </div>

        <div className="p-6 space-y-4">
          {!verificationId ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111814]">
                  Choose your enrolled phone number
                </p>
                <div className="space-y-2" role="radiogroup" aria-label="Enrolled second factors">
                  {hints.map((hint, idx) => {
                    const selected = idx === selectedHintIndex;
                    return (
                      <button
                        key={hint.uid}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSelectedHintIndex(idx)}
                        className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          selected
                            ? 'border-[#115E38] bg-[#EBF5EF]'
                            : 'border-neutral-200 bg-[#F7F9F7] hover:border-neutral-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111814] truncate">
                            {hint.displayName}
                          </p>
                          <p className="text-xs font-mono text-[#526058] mt-0.5">
                            {hint.phoneNumber}
                          </p>
                        </div>
                        <Smartphone
                          className={`w-4 h-4 shrink-0 ${
                            selected ? 'text-[#115E38]' : 'text-[#526058]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                data-testid="mfa-challenge-send-btn"
                disabled={busyAction !== null}
                onClick={() => void handleSendChallengeSms()}
                className="w-full h-12 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'send' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                )}
                {busyAction === 'send' ? 'Sending SMS Code...' : 'Send 6-Digit SMS Code'}
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleVerifyChallengeSubmit(e)} className="space-y-4" noValidate>
              <div className="flex items-center justify-between gap-2 bg-[#F4FAF6] border border-[#DCEEE3] rounded-xl px-3.5 py-2.5 text-xs">
                <span className="text-[#0B3D24] font-medium inline-flex items-center gap-1.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    SMS sent to <strong className="font-mono">{activeHint?.phoneNumber}</strong>
                  </span>
                </span>
                {hints.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationId('');
                      setOtpCode('');
                      setResendTimer(0);
                    }}
                    className="text-[#115E38] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                    Switch
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111814]">
                  Enter 6-digit SMS verification code
                </p>
                <OtpCodeInput
                  value={otpCode}
                  onChange={setOtpCode}
                  disabled={busyAction !== null}
                  testIdPrefix="mfa-challenge-digit"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                data-testid="mfa-challenge-verify-btn"
                disabled={busyAction !== null || !isOtpComplete(otpCode)}
                className="w-full h-12 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busyAction === 'verify' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                )}
                {busyAction === 'verify' ? 'Verifying...' : 'Verify & Complete Sign-In'}
              </button>

              <div className="flex items-center justify-between text-xs text-[#526058]">
                <span>Didn’t get the SMS?</span>
                {resendTimer > 0 ? (
                  <span className="font-semibold text-[#111814] tabular-nums">
                    Resend in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleSendChallengeSms()}
                    className="font-semibold text-[#115E38] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Resend SMS
                  </button>
                )}
              </div>
            </form>
          )}

          {errorMsg && (
            <div
              role="alert"
              data-testid="mfa-challenge-error"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2"
            >
              <div className="flex items-start gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
              {showSetupHint && (
                <a
                  href={FIREBASE_CONSOLE_MFA_SETTINGS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pl-6 text-[11px] font-semibold text-[#0B3D24] underline"
                >
                  Open Firebase MFA Settings
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
