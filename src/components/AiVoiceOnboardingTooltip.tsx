import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Mic, X } from 'lucide-react';
import { VOICE_ONBOARDING_STEPS } from '../utils/voiceOnboarding';

interface AiVoiceOnboardingTooltipProps {
  open: boolean;
  stepIndex: number;
  onNext: () => void;
  onPrev: () => void;
  onDismiss: () => void;
  onTryNow: (prefillPrompt?: string) => void;
}

export function AiVoiceOnboardingTooltip({
  open,
  stepIndex,
  onNext,
  onPrev,
  onDismiss,
  onTryNow,
}: AiVoiceOnboardingTooltipProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onDismiss]);

  if (!open) return null;

  const totalSteps = VOICE_ONBOARDING_STEPS.length;
  const safeIndex = Math.min(Math.max(0, stepIndex), totalSteps - 1);
  const step = VOICE_ONBOARDING_STEPS[safeIndex];
  const isFirstStep = safeIndex === 0;
  const isLastStep = safeIndex === totalSteps - 1;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="voice-onboarding-title"
      aria-describedby="voice-onboarding-description"
      data-testid="voice-onboarding-tooltip"
      className="fixed bottom-[5.25rem] right-4 sm:right-5 z-45 w-[min(22rem,calc(100vw-2rem))] rounded-2xl bg-white border border-neutral-200 shadow-2xl p-5 text-[#111814] transition-opacity duration-200"
    >
      {/* Header metadata + close affordance */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#526058]">
          <span className="tabular-nums font-semibold text-[#115E38]">
            Step {safeIndex + 1} of {totalSteps}
          </span>
          <span aria-hidden="true">·</span>
          <span>Voice guide</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close voice onboarding guide"
          className="w-8 h-8 -mr-1.5 -mt-1 rounded-lg inline-flex items-center justify-center text-[#526058] hover:text-[#111814] hover:bg-neutral-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Hairline progress indicator */}
      <div className="mt-2.5 flex items-center gap-1.5" aria-hidden="true">
        {VOICE_ONBOARDING_STEPS.map((item, idx) => (
          <div
            key={item.id}
            className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
              idx <= safeIndex ? 'bg-[#115E38]' : 'bg-neutral-200'
            }`}
          />
        ))}
      </div>

      {/* Step copy */}
      <div className="mt-4">
        <h2
          id="voice-onboarding-title"
          className="text-base font-bold tracking-tight text-[#111814] leading-snug"
        >
          {step.title}
        </h2>
        <p
          id="voice-onboarding-description"
          className="mt-1.5 text-sm text-[#4B5851] leading-relaxed"
        >
          {step.description}
        </p>
      </div>

      {/* Interactive voice examples on Step 2 */}
      {step.examplePrompts && step.examplePrompts.length > 0 && (
        <div className="mt-3.5 space-y-1.5">
          {step.examplePrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onTryNow(prompt)}
              className="w-full text-left px-3 py-2 rounded-xl bg-[#F6F7F5] hover:bg-[#EBF5EF] border border-neutral-200/80 hover:border-[#BFE3CD] text-xs font-medium text-[#111814] transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
            >
              <span className="truncate">&ldquo;{prompt}&rdquo;</span>
              <Mic className="w-3.5 h-3.5 text-[#115E38] shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {/* Footer navigation controls */}
      <div className="mt-4 pt-3.5 border-t border-neutral-100 flex items-center justify-between gap-2">
        {isFirstStep ? (
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-10 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#526058] hover:text-[#111814] hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
          >
            Skip
          </button>
        ) : (
          <button
            type="button"
            onClick={onPrev}
            className="min-h-10 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#526058] hover:text-[#111814] hover:bg-neutral-100 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {isLastStep && (
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-10 px-3 py-2 rounded-lg text-xs font-semibold text-[#526058] hover:text-[#111814] hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
            >
              Done
            </button>
          )}
          <button
            type="button"
            onClick={() => (isLastStep ? onTryNow() : onNext())}
            className="min-h-10 px-4 py-2 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
          >
            {isLastStep ? (
              <>
                <Mic className="w-3.5 h-3.5 text-[#A7E3BE]" aria-hidden="true" />
                {step.ctaLabel}
              </>
            ) : (
              <>
                {step.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Downward pointer caret aligned directly over the AI Full Control FAB */}
      <div
        aria-hidden="true"
        className="w-3.5 h-3.5 bg-white border-r border-b border-neutral-200 rotate-45 absolute -bottom-[7px] right-10"
      />
    </div>
  );
}
