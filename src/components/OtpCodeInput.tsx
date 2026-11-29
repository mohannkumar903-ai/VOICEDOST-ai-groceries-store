import { ClipboardEvent, KeyboardEvent, useRef } from 'react';
import { applyOtpDigitChange, OTP_LENGTH, splitOtpDigits } from '../utils/phoneAuth';

interface OtpCodeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  testIdPrefix?: string;
  autoFocus?: boolean;
}

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  testIdPrefix = 'otp-digit',
  autoFocus = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = splitOtpDigits(value, OTP_LENGTH);

  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleDigitChange = (index: number, raw: string) => {
    const { nextCode, nextFocusIndex } = applyOtpDigitChange(value, index, raw, OTP_LENGTH);
    onChange(nextCode);
    if (raw.replace(/\D/g, '').length > 0 && nextFocusIndex !== index) {
      focusBox(nextFocusIndex);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        event.preventDefault();
        const { nextCode } = applyOtpDigitChange(value, index, '', OTP_LENGTH);
        onChange(nextCode);
      } else if (index > 0) {
        event.preventDefault();
        const { nextCode } = applyOtpDigitChange(value, index - 1, '', OTP_LENGTH);
        onChange(nextCode);
        focusBox(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text');
    if (!pasted) return;
    event.preventDefault();
    const { nextCode, nextFocusIndex } = applyOtpDigitChange(value, index, pasted, OTP_LENGTH);
    onChange(nextCode);
    focusBox(nextFocusIndex);
  };

  return (
    <div
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
      role="group"
      aria-label="6-digit OTP verification code"
      data-testid={`${testIdPrefix}-group`}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={OTP_LENGTH}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`OTP digit ${index + 1} of ${OTP_LENGTH}`}
          data-testid={`${testIdPrefix}-${index}`}
          onChange={(e) => handleDigitChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          className="w-full h-12 sm:h-13 rounded-xl border border-neutral-300 bg-white text-center text-lg sm:text-xl font-bold font-mono tabular-nums text-[#111814] focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/20 disabled:opacity-55 transition-colors"
        />
      ))}
    </div>
  );
}
