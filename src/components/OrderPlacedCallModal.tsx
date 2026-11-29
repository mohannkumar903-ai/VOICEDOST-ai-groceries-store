import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Phone,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Order } from '../types';
import { formatINR } from '../utils/groceryEngine';
import { getLanguageOption, LanguageCode } from '../utils/i18n';
import {
  buildOrderConfirmationCallScript,
  buildTelCallUri,
  formatCallDuration,
} from '../utils/orderCall';
import { speakWithAiVoice, stopAiVoice } from '../utils/aiVoicePlayer';

interface OrderPlacedCallModalProps {
  order: Order | null;
  language: LanguageCode;
  onClose: () => void;
  onConfirmCallHandled?: (orderId: string) => void;
}

type CallPhase = 'ringing' | 'connected' | 'confirmed' | 'ended';

export function OrderPlacedCallModal({
  order,
  language,
  onClose,
  onConfirmCallHandled,
}: OrderPlacedCallModalProps) {
  const [phase, setPhase] = useState<CallPhase>('ringing');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const speechStartedRef = useRef(false);

  const callScript = useMemo(
    () => (order ? buildOrderConfirmationCallScript(order, language) : ''),
    [order, language]
  );

  const telUri = useMemo(() => (order ? buildTelCallUri(order.customerPhone) : null), [order]);
  const speechLang = getLanguageOption(language).speechLang;

  const stopSpeech = useCallback(() => {
    stopAiVoice();
    setSpeaking(false);
  }, []);

  const speakScript = useCallback(() => {
    if (!callScript || muted) return;
    void speakWithAiVoice(callScript, {
      style: 'Warm, polite Indian customer care representative calling to confirm a grocery order',
      speechLang,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }, [callScript, muted, speechLang]);

  useEffect(() => {
    if (!order) {
      stopSpeech();
      speechStartedRef.current = false;
      return;
    }

    setPhase('ringing');
    setElapsedSec(0);
    setMuted(false);
    speechStartedRef.current = false;

    const connectTimer = window.setTimeout(() => {
      setPhase('connected');
    }, 950);

    return () => {
      window.clearTimeout(connectTimer);
      stopSpeech();
    };
  }, [order, stopSpeech]);

  useEffect(() => {
    if (!order || phase !== 'connected') return;

    if (!speechStartedRef.current && !muted) {
      speechStartedRef.current = true;
      speakScript();
    }

    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [order, phase, muted, speakScript]);

  if (!order) return null;

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      if (next) {
        stopSpeech();
      } else if (phase === 'connected') {
        speakScript();
      }
      return next;
    });
  };

  const handleConfirmCall = () => {
    stopSpeech();
    setPhase('confirmed');
    onConfirmCallHandled?.(order.id);
  };

  const handleEndCall = () => {
    stopSpeech();
    setPhase('ended');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Order Placed Customer Confirmation Call"
      data-testid="order-placed-call-modal"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden">
        {/* Call Header */}
        <div className="bg-[#0B3D24] text-white px-5 py-5 relative">
          <button
            type="button"
            onClick={handleEndCall}
            aria-label="Close customer call"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                phase === 'ringing'
                  ? 'bg-emerald-400/25 text-[#A7E3BE]'
                  : phase === 'confirmed'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white/15 text-[#A7E3BE]'
              }`}
            >
              {phase === 'confirmed' ? (
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              ) : (
                <PhoneCall className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p
                data-testid="order-call-phase-label"
                className="text-[11px] font-semibold uppercase tracking-wider text-[#A7E3BE]"
              >
                {phase === 'ringing'
                  ? 'Calling Customer for Order Confirmation...'
                  : phase === 'connected'
                    ? `Connected · AI Voice Call · ${formatCallDuration(elapsedSec)}`
                    : phase === 'confirmed'
                      ? 'Customer Confirmed on Call'
                      : 'Call Ended'}
              </p>
              <h2 className="font-display text-lg font-bold truncate mt-0.5">
                {order.customerName}
              </h2>
              <p className="text-xs text-white/80 font-mono truncate">{order.customerPhone}</p>
            </div>
          </div>

          {/* Order Summary Pill */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs">
            <span className="font-mono text-white/90">Order #{order.id.toUpperCase()}</span>
            <span className="font-semibold text-[#A7E3BE] tabular-nums">
              {order.items.reduce((s, i) => s + i.quantity, 0)} items · {formatINR(order.total)}
            </span>
          </div>
        </div>

        {/* Live AI Voice Script Body */}
        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-[#F7F9F7] border border-neutral-200 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#115E38]">
                VOICE DOST Automated AI Voice Call
              </span>
              {speaking && !muted && (
                <span className="text-[11px] font-semibold text-[#115E38]">AI Voice Speaking...</span>
              )}
            </div>
            <p
              data-testid="order-call-script-text"
              className="text-xs sm:text-sm text-[#111814] leading-relaxed"
            >
              “{callScript}”
            </p>
          </div>

          {/* Direct Dial & Voice Controls */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleToggleMute}
              className="h-10 px-3 rounded-lg border border-neutral-200 bg-white hover:bg-[#F7F9F7] text-xs font-semibold text-[#111814] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-red-600" aria-hidden="true" />
                  Unmute Voice
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                  Mute Voice
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMuted(false);
                if (phase !== 'connected') setPhase('connected');
                speakScript();
              }}
              className="h-10 px-3 rounded-lg border border-neutral-200 bg-white hover:bg-[#F7F9F7] text-xs font-semibold text-[#111814] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              Replay AI Call
            </button>
          </div>

          {telUri && (
            <a
              href={telUri}
              data-testid="order-call-direct-tel"
              className="w-full h-11 px-4 rounded-xl bg-[#EBF5EF] border border-[#BFE3CD] text-[#0B3D24] hover:bg-[#DCF0E4] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              Dial Customer Directly ({order.customerPhone})
            </a>
          )}

          {/* Primary Call Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            {phase !== 'confirmed' ? (
              <button
                type="button"
                data-testid="order-call-confirm-btn"
                onClick={handleConfirmCall}
                className="flex-1 h-11 px-4 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Confirm Order on Call
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndCall}
                className="flex-1 h-11 px-4 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Done · Close Call
              </button>
            )}

            <button
              type="button"
              data-testid="order-call-end-btn"
              onClick={handleEndCall}
              className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" aria-hidden="true" />
              End
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
