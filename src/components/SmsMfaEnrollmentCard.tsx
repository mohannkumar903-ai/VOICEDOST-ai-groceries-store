import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  buildPhoneInputWithDialCode,
  COUNTRY_DIAL_CODES,
  FIREBASE_CONSOLE_MFA_SETTINGS_URL,
  formatAuthErrorMessage,
  isFirebasePhoneProviderSetupError,
  isOtpComplete,
  MfaFactorSummary,
  normalizeMfaDisplayName,
  normalizePhoneForOtp,
  OTP_RESEND_COOLDOWN_SECONDS,
  validateOtpCode,
} from '../utils/phoneAuth';
import { OtpCodeInput } from './OtpCodeInput';

interface SmsMfaEnrollmentCardProps {
  isSignedIn: boolean;
  emailVerified: boolean;
  hasEmailOrGoogleFirstFactor: boolean;
  enrolledFactors: MfaFactorSummary[];
  onStartMfaEnroll: (phoneE164: string, recaptchaContainerId: string) => Promise<string>;
  onCompleteMfaEnroll: (
    verificationId: string,
    otpCode: string,
    displayName: string
  ) => Promise<void>;
  onUnenrollMfaFactor: (factorUid: string) => Promise<void>;
  onResendVerificationEmail: () => Promise<void>;
}

const MFA_ENROLL_RECAPTCHA_ID = 'voicedost-mfa-enroll-recaptcha';

export function SmsMfaEnrollmentCard({
  isSignedIn,
  emailVerified,
  hasEmailOrGoogleFirstFactor,
  enrolledFactors,
  onStartMfaEnroll,
  onCompleteMfaEnroll,
  onUnenrollMfaFactor,
  onResendVerificationEmail,
}: SmsMfaEnrollmentCardProps) {
  const [dialCode, setDialCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [labelInput, setLabelInput] = useState('My personal phone number');
  const [verificationId, setVerificationId] = useState('');
  const [pendingPhoneDisplay, setPendingPhoneDisplay] = useState('');
  const [pendingPhoneE164, setPendingPhoneE164] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [busyAction, setBusyAction] = useState<
    'send' | 'verify' | 'email' | string | null
  >(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showSetupHint, setShowSetupHint] = useState(false);

  const selectedCountry =
    COUNTRY_DIAL_CODES.find((c) => c.code === dialCode) || COUNTRY_DIAL_CODES[0];

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const sendEnrollmentSms = async (e164: string, display: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    setShowSetupHint(false);
    setBusyAction('send');
    try {
      const nextVerificationId = await onStartMfaEnroll(e164, MFA_ENROLL_RECAPTCHA_ID);
      setVerificationId(nextVerificationId);
      setPendingPhoneE164(e164);
      setPendingPhoneDisplay(display);
      setOtpCode('');
      setResendTimer(OTP_RESEND_COOLDOWN_SECONDS);
      setSuccessMsg(`6-digit 2-Step SMS code sent to ${display}.`);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartEnrollSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const combined = buildPhoneInputWithDialCode(dialCode, phoneInput);
    const parsed = normalizePhoneForOtp(combined);
    if (!parsed.valid) {
      setErrorMsg(parsed.error || 'Enter a valid mobile number.');
      setShowSetupHint(false);
      return;
    }
    await sendEnrollmentSms(parsed.e164, parsed.display);
  };

  const handleConfirmEnrollSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setShowSetupHint(false);

    if (!verificationId) {
      setErrorMsg('Send a verification SMS first.');
      return;
    }
    const otpCheck = validateOtpCode(otpCode);
    if (!otpCheck.valid) {
      setErrorMsg(otpCheck.error || 'Enter the 6-digit SMS code.');
      return;
    }

    setBusyAction('verify');
    try {
      const cleanLabel = normalizeMfaDisplayName(labelInput);
      await onCompleteMfaEnroll(verificationId, otpCheck.cleaned, cleanLabel);
      setVerificationId('');
      setOtpCode('');
      setPhoneInput('');
      setResendTimer(0);
      setSuccessMsg(`2-Step SMS Verification enabled for "${cleanLabel}" (${pendingPhoneDisplay}).`);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
      setShowSetupHint(isFirebasePhoneProviderSetupError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveFactor = async (factor: MfaFactorSummary) => {
    setErrorMsg('');
    setSuccessMsg('');
    setShowSetupHint(false);
    setBusyAction(`unenroll-${factor.uid}`);
    try {
      await onUnenrollMfaFactor(factor.uid);
      setSuccessMsg(`Removed "${factor.displayName}" from 2-Step SMS Verification.`);
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendVerificationEmail = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setBusyAction('email');
    try {
      await onResendVerificationEmail();
      setSuccessMsg('Verification link sent to your email. Verify it, then reload to enroll SMS MFA.');
    } catch (err) {
      setErrorMsg(formatAuthErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const canEnroll = isSignedIn && hasEmailOrGoogleFirstFactor && emailVerified;

  return (
    <section
      aria-label="2-Step SMS Verification Multi-Factor Authentication"
      data-testid="sms-mfa-enrollment-card"
      className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div id={MFA_ENROLL_RECAPTCHA_ID} aria-hidden="true" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#111814] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#115E38]" aria-hidden="true" />
            2-Step SMS Verification (Multi-Factor Auth)
          </h2>
          <p className="text-xs text-[#526058] mt-0.5">
            Add a second SMS verification step to protect your VOICE DOST account whenever you sign
            in with Email &amp; Password or Google.
          </p>
        </div>

        <span
          data-testid="sms-mfa-status-badge"
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border shrink-0 self-start sm:self-center ${
            enrolledFactors.length > 0
              ? 'bg-[#EBF5EF] border-[#BFE3CD] text-[#0B3D24]'
              : 'bg-[#F7F9F7] border-neutral-200 text-[#526058]'
          }`}
        >
          {enrolledFactors.length > 0 ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
              Protected ({enrolledFactors.length} phone{enrolledFactors.length > 1 ? 's' : ''})
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5 text-[#526058]" aria-hidden="true" />
              Not enrolled yet
            </>
          )}
        </span>
      </div>

      {!isSignedIn ? (
        <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#111814]">
              Sign in with Email &amp; Password or Google to enroll 2-Step SMS Verification
            </p>
            <p className="text-xs text-[#526058]">
              Once enrolled, every sign-in automatically prompts for a 6-digit SMS verification code
              before granting account access.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Enrolled Second Factors List */}
          {enrolledFactors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#111814]">Enrolled SMS Second Factors</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {enrolledFactors.map((factor) => (
                  <div
                    key={factor.uid}
                    className="rounded-xl border border-[#DCEEE3] bg-[#F4FAF6] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B3D24] truncate">
                        {factor.displayName}
                      </p>
                      <p className="text-xs font-mono text-[#115E38] mt-0.5">{factor.phoneNumber}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleRemoveFactor(factor)}
                      aria-label={`Remove ${factor.displayName}`}
                      className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {busyAction === `unenroll-${factor.uid}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prerequisite Notices */}
          {!hasEmailOrGoogleFirstFactor ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              Link a verified Gmail or Email &amp; Password account above first—Firebase requires an
              email/Google primary factor before adding an SMS second factor.
            </div>
          ) : !emailVerified ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
              <span>
                Verify your email address first before enrolling an SMS second factor.
              </span>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleSendVerificationEmail()}
                className="h-9 px-3.5 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                {busyAction === 'email' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Send Verification Email
              </button>
            </div>
          ) : null}

          {/* Enroll New SMS Second Factor Form */}
          {canEnroll && (
            <div className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 space-y-3">
              <p className="text-xs font-bold text-[#111814]">
                {enrolledFactors.length > 0
                  ? 'Add a Backup SMS Phone Number'
                  : 'Enroll Your Phone Number for 2-Step SMS Verification'}
              </p>

              {!verificationId ? (
                <form
                  onSubmit={(e) => void handleStartEnrollSubmit(e)}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5"
                  noValidate
                >
                  <div className="md:col-span-5 flex items-stretch gap-2">
                    <label htmlFor="mfa-enroll-country" className="sr-only">
                      Country dial code
                    </label>
                    <select
                      id="mfa-enroll-country"
                      aria-label="2-Step SMS country dial code"
                      value={dialCode}
                      onChange={(e) => setDialCode(e.target.value)}
                      className="h-11 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs font-bold text-[#111814] focus:outline-none focus:border-[#115E38] cursor-pointer shrink-0"
                    >
                      {COUNTRY_DIAL_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flagLabel}
                        </option>
                      ))}
                    </select>
                    <label htmlFor="mfa-enroll-phone" className="sr-only">
                      Mobile number for 2-Step Verification
                    </label>
                    <input
                      id="mfa-enroll-phone"
                      data-testid="mfa-enroll-phone-input"
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder={selectedCountry.placeholder}
                      className="flex-1 min-w-0 h-11 px-3 rounded-lg border border-neutral-200 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38]"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label htmlFor="mfa-enroll-label" className="sr-only">
                      Phone label
                    </label>
                    <input
                      id="mfa-enroll-label"
                      data-testid="mfa-enroll-label-input"
                      type="text"
                      maxLength={48}
                      value={labelInput}
                      onChange={(e) => setLabelInput(e.target.value)}
                      placeholder="My personal phone number"
                      className="w-full h-11 px-3 rounded-lg border border-neutral-200 bg-white text-sm text-[#111814] focus:outline-none focus:border-[#115E38]"
                    />
                  </div>

                  <button
                    type="submit"
                    data-testid="mfa-enroll-send-btn"
                    disabled={busyAction !== null}
                    className="md:col-span-3 h-11 px-4 rounded-lg bg-[#115E38] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {busyAction === 'send' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Smartphone className="w-4 h-4" aria-hidden="true" />
                    )}
                    Send SMS Code
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => void handleConfirmEnrollSubmit(e)}
                  className="space-y-3 bg-white border border-[#DCEEE3] rounded-xl p-4"
                  noValidate
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#0B3D24]">
                    <span>
                      Enter the 6-digit SMS code sent to{' '}
                      <strong className="font-mono">{pendingPhoneDisplay}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVerificationId('');
                        setOtpCode('');
                        setResendTimer(0);
                      }}
                      className="text-[#115E38] font-semibold hover:underline cursor-pointer"
                    >
                      Change number
                    </button>
                  </div>

                  <OtpCodeInput
                    value={otpCode}
                    onChange={setOtpCode}
                    disabled={busyAction !== null}
                    testIdPrefix="mfa-enroll-digit"
                    autoFocus
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    {resendTimer > 0 ? (
                      <span className="text-xs text-[#526058] tabular-nums">
                        Resend SMS in <strong className="text-[#111814]">{resendTimer}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void sendEnrollmentSms(pendingPhoneE164, pendingPhoneDisplay)
                        }
                        className="text-xs font-semibold text-[#115E38] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        Resend SMS
                      </button>
                    )}

                    <button
                      type="submit"
                      data-testid="mfa-enroll-verify-btn"
                      disabled={busyAction !== null || !isOtpComplete(otpCode)}
                      className="h-10 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {busyAction === 'verify' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <KeyRound className="w-4 h-4" aria-hidden="true" />
                      )}
                      Confirm &amp; Enable 2-Step SMS
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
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
          data-testid="sms-mfa-error-alert"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2"
        >
          <div className="flex items-start gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          {showSetupHint && (
            <div className="pl-6 pt-1 border-t border-red-200/70 space-y-1 text-[11px] text-red-900">
              <p>
                Enable <strong>SMS Multi-Factor Authentication</strong> (Identity Platform) &amp;{' '}
                <strong>Phone</strong> in your Firebase Console:
              </p>
              <a
                href={FIREBASE_CONSOLE_MFA_SETTINGS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0B3D24] underline"
              >
                Open Firebase MFA Settings
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
