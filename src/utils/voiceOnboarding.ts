export const VOICE_ONBOARDING_STORAGE_KEY = 'voicedost_ai_onboarding_v1';

export type VoiceOnboardingStatus = 'completed' | 'dismissed';

export interface VoiceOnboardingStep {
  id: string;
  title: string;
  description: string;
  examplePrompts?: string[];
  ctaLabel: string;
}

export interface KeyValueStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const VOICE_ONBOARDING_STEPS: readonly VoiceOnboardingStep[] = [
  {
    id: 'meet-ai-control',
    title: 'Shop hands-free with AI Full Control',
    description:
      'Tap the AI Full Control button anytime to speak your grocery list in English, Hindi, Telugu, Tamil, Kannada, or Marathi.',
    ctaLabel: 'Next',
  },
  {
    id: 'voice-examples',
    title: 'Just say what you need',
    description:
      'Ask to add items, browse aisles, compare prices, or filter offers. Tap any phrase below to try it right now:',
    examplePrompts: [
      'Add 1 kg Kashmir apples and Amul milk',
      'Show Ice creams on special offer',
      'Find the cheapest Basmati rice',
    ],
    ctaLabel: 'Next',
  },
  {
    id: 'full-control-checkout',
    title: 'Voice-to-doorstep checkout',
    description:
      'AI Full Control can open your cart, detect your live GPS address, and place your order with an instant UPI payment link.',
    ctaLabel: 'Try AI Full Control',
  },
] as const;

export function hasAutostartParam(search: string): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const value = params.get('autostart');
  return value === '1' || value === 'true';
}

export function shouldShowVoiceOnboarding(
  storage: KeyValueStorageLike | null | undefined,
  search = ''
): boolean {
  if (hasAutostartParam(search)) {
    return false;
  }
  if (!storage) {
    return true;
  }
  try {
    const saved = storage.getItem(VOICE_ONBOARDING_STORAGE_KEY);
    return saved !== 'completed' && saved !== 'dismissed';
  } catch {
    return false;
  }
}

export function markVoiceOnboardingSeen(
  storage: KeyValueStorageLike | null | undefined,
  status: VoiceOnboardingStatus
): void {
  if (!storage) return;
  try {
    storage.setItem(VOICE_ONBOARDING_STORAGE_KEY, status);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function getNextOnboardingStep(
  currentIndex: number,
  totalSteps = VOICE_ONBOARDING_STEPS.length
): number | null {
  if (totalSteps <= 0) return null;
  const next = currentIndex + 1;
  return next < totalSteps ? next : null;
}

export function getPrevOnboardingStep(currentIndex: number): number {
  return Math.max(0, currentIndex - 1);
}
