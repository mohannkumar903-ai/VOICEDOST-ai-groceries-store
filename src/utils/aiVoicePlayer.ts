export type AiVoiceName = 'Kore' | 'Fenrir' | 'Puck' | 'Zephyr' | 'Charon';

export interface AiVoicePersona {
  voiceName: AiVoiceName;
  label: string;
  tagline: string;
  defaultStyle: string;
}

export const AI_VOICE_PERSONAS: AiVoicePersona[] = [
  {
    voiceName: 'Kore',
    label: 'Kore · Warm Assistant',
    tagline: 'Clear, helpful Indian grocery concierge',
    defaultStyle: 'Warm, clear, friendly Indian grocery concierge voice',
  },
  {
    voiceName: 'Fenrir',
    label: 'Fenrir · Jarvis Deep',
    tagline: 'Confident futuristic Jarvis AI voice',
    defaultStyle: 'Confident, calm, articulate futuristic AI assistant',
  },
  {
    voiceName: 'Puck',
    label: 'Puck · Upbeat Express',
    tagline: 'Energetic, bright voice helper',
    defaultStyle: 'Upbeat, bright, helpful voice shopping assistant',
  },
  {
    voiceName: 'Zephyr',
    label: 'Zephyr · Calm Studio',
    tagline: 'Smooth, composed customer care voice',
    defaultStyle: 'Calm, crisp, reassuring customer support voice',
  },
  {
    voiceName: 'Charon',
    label: 'Charon · Informative',
    tagline: 'Steady nutrition & order advisor',
    defaultStyle: 'Steady, informative, polite customer advisor',
  },
];

export const DEFAULT_AI_VOICE: AiVoiceName = 'Kore';
const VOICE_PREF_STORAGE_KEY = 'voicedost.ai.voice.persona.v1';

export function isValidAiVoiceName(value: string | null | undefined): value is AiVoiceName {
  return AI_VOICE_PERSONAS.some((v) => v.voiceName === value);
}

export function loadSavedAiVoice(): AiVoiceName {
  try {
    const raw = window.localStorage.getItem(VOICE_PREF_STORAGE_KEY);
    return isValidAiVoiceName(raw) ? raw : DEFAULT_AI_VOICE;
  } catch {
    return DEFAULT_AI_VOICE;
  }
}

export function saveAiVoicePreference(voiceName: AiVoiceName): void {
  try {
    window.localStorage.setItem(VOICE_PREF_STORAGE_KEY, voiceName);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Strips markdown symbols, URLs, and excessive symbols so Gemini TTS reads naturally.
 */
export function sanitizeTextForSpeech(input: string, maxChars = 650): string {
  return input
    .replace(/https?:\/\/\S+/gi, 'the payment link')
    .replace(/[*_`#~]+/g, '')
    .replace(/₹\s*(\d[\d,]*)/g, 'Rupees $1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxChars);
}

/**
 * Computes percentage progress (0..100) for the "Listen Carefully" silence pause countdown.
 */
export function computeCarefulPauseProgress(elapsedMs: number, pauseWindowMs: number): number {
  if (pauseWindowMs <= 0) return 100;
  const pct = Math.round((Math.max(0, elapsedMs) / pauseWindowMs) * 100);
  return Math.max(0, Math.min(100, pct));
}

export function base64ToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;
let activeAbortController: AbortController | null = null;

export function stopAiVoice(): void {
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // Ignore
    }
    activeAbortController = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore
    }
    activeAudioEl = null;
  }
  if (activeBlobUrl) {
    try {
      URL.revokeObjectURL(activeBlobUrl);
    } catch {
      // Ignore
    }
    activeBlobUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export interface SpeakAiVoiceOptions {
  voiceName?: AiVoiceName;
  style?: string;
  speechLang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

/**
 * Speaks text using real Gemini 3.8 Flash Lite TTS (`/api/ai/tts` returning unary WAV audio).
 * Safely falls back to browser speechSynthesis ONLY when voices exist (never stalling headless browsers).
 */
export async function speakWithAiVoice(
  rawText: string,
  options: SpeakAiVoiceOptions = {}
): Promise<'gemini-tts' | 'browser-fallback' | 'skipped'> {
  const text = sanitizeTextForSpeech(rawText);
  if (!text) {
    options.onEnd?.();
    return 'skipped';
  }

  stopAiVoice();

  const voiceName = options.voiceName || loadSavedAiVoice();
  const persona = AI_VOICE_PERSONAS.find((p) => p.voiceName === voiceName) || AI_VOICE_PERSONAS[0];
  const controller = new AbortController();
  activeAbortController = controller;

  try {
    const res = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text,
        voiceName: persona.voiceName,
        style: options.style || persona.defaultStyle,
      }),
    });

    if (res.ok) {
      const payload = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (payload.audioBase64 && !controller.signal.aborted) {
        const blob = base64ToBlob(payload.audioBase64, payload.mimeType || 'audio/wav');
        const url = URL.createObjectURL(blob);
        activeBlobUrl = url;
        const audio = new Audio(url);
        activeAudioEl = audio;

        return await new Promise<'gemini-tts' | 'skipped'>((resolve) => {
          audio.onplay = () => options.onStart?.();
          audio.onended = () => {
            stopAiVoice();
            options.onEnd?.();
            resolve('gemini-tts');
          };
          audio.onerror = () => {
            stopAiVoice();
            options.onEnd?.();
            resolve('skipped');
          };
          audio
            .play()
            .then(() => {
              // Playback started cleanly
            })
            .catch(() => {
              // Browser autoplay policy blocked audio; exit cleanly without throwing
              stopAiVoice();
              options.onEnd?.();
              resolve('skipped');
            });
        });
      }
    }
  } catch (err) {
    if (controller.signal.aborted) {
      options.onEnd?.();
      return 'skipped';
    }
    options.onError?.(err instanceof Error ? err.message : 'TTS request failed');
  }

  // Safe guarded browser SpeechSynthesis fallback (only when voices are available)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        return await new Promise<'browser-fallback'>((resolve) => {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = options.speechLang || 'en-IN';
          utterance.rate = 0.98;
          utterance.onstart = () => options.onStart?.();
          utterance.onend = () => {
            options.onEnd?.();
            resolve('browser-fallback');
          };
          utterance.onerror = () => {
            options.onEnd?.();
            resolve('browser-fallback');
          };
          window.speechSynthesis.speak(utterance);
        });
      }
    } catch {
      // Ignore browser speech errors
    }
  }

  options.onEnd?.();
  return 'skipped';
}
