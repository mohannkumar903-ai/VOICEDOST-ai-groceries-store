import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Ear,
  Globe,
  Link2,
  Loader2,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CartItem,
  GroceryCategory,
  LiveLocation,
  Order,
  PaymentLinkInfo,
  PaymentMethod,
  Product,
  VoiceAiResponse,
} from '../types';
import { formatINR, resolveVoiceActions, VoiceActionOutcome } from '../utils/groceryEngine';
import {
  getLanguageOption,
  getTranslations,
  LanguageCode,
  SUPPORTED_LANGUAGES,
} from '../utils/i18n';
import { selectCatalogSliceForAi } from '../utils/fixedPricing';
import {
  AI_VOICE_PERSONAS,
  AiVoiceName,
  computeCarefulPauseProgress,
  loadSavedAiVoice,
  saveAiVoicePreference,
  speakWithAiVoice,
  stopAiVoice,
} from '../utils/aiVoicePlayer';
import { ProductVisual } from './ProductVisual';
import { LiveLocationMap } from './LiveLocationMap';
import { PaymentLinkCard } from './PaymentLinkCard';

interface JarvisOrderResult {
  order: Order;
  paymentLink: PaymentLinkInfo;
  location: LiveLocation | null;
  steps: string[];
}

interface AiControlExecutionResult {
  steps: string[];
  placedOrder?: Order;
  paymentLink?: PaymentLinkInfo;
  location?: LiveLocation | null;
}

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
  initialPrompt?: string;
  products: Product[];
  cartItems: CartItem[];
  appStateSummary: string;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onSwitchToChat: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onExecuteAiControl: (outcome: VoiceActionOutcome) => Promise<AiControlExecutionResult>;
  liveLocation: LiveLocation | null;
  detectingLocation: boolean;
  locationError: string;
  onDetectLiveLocation: () => Promise<LiveLocation | null>;
  onSelectCoordinates: (lat: number, lng: number) => Promise<LiveLocation | null>;
  onAutoPlaceOrder: (
    addedItems: { product: Product; quantity: number }[],
    paymentMethod?: PaymentMethod
  ) => Promise<JarvisOrderResult>;
  onOpenPaymentModal: (orderId: string) => void;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VoiceStage = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';

const CAREFUL_PAUSE_MS = 2200;

const JARVIS_AUTO_PROMPTS: Record<LanguageCode, string> = {
  en: 'Jarvis, order 1 kg apples and Amul milk, detect my live location, place order and send payment link.',
  hi: 'जार्विस, 1 किलो सेब और अमूल दूध ऑर्डर करो, मेरी लाइव लोकेशन लेकर ऑर्डर प्लेस करो और पेमेंट लिंक भेजो।',
  te: 'జార్విస్, 1 కిలో యాపిల్స్ మరియు అమూల్ పాలు ఆర్డర్ చేసి, నా లైవ్ లొకేషన్‌తో పేమెంట్ లింక్ పంపు.',
  ta: 'ஜார்விஸ், 1 கிலோ ஆப்பிள் மற்றும் அமுல் பால் ஆர்டர் செய்து, என் நேரடி இருப்பிடத்துடன் பேமெண்ட் லிங்க் அனுப்பு.',
  kn: 'ಜಾರ್ವಿಸ್, 1 ಕಿಲೋ ಸೇಬು ಮತ್ತು ಅಮೂಲ್ ಹಾಲು ಆರ್ಡರ್ ಮಾಡಿ, ನನ್ನ ಲೈವ್ ಲೊಕೇಶನ್‌ನೊಂದಿಗೆ ಪೇಮೆಂಟ್ ಲಿಂಕ್ ಕಳುಹಿಸು.',
  mr: 'जार्विस, 1 किलो सफरचंद आणि अमूल दूध ऑर्डर कर, माझे लाइव्ह लोकेशन घेऊन पेमेंट लिंक पाठव.',
};

const FULL_CONTROL_QUICK_COMMANDS = [
  'Show Ice creams sorted by lowest price',
  'Show Soft drinks on special offer',
  'Add Thums Up and Amul Rajbhog ice cream to cart',
  'Open Smart Vision AI Chef & Nutrition Lab',
  'Open my orders and loyalty points',
  'Switch app language to Hindi',
];

export function VoiceAssistantModal({
  open,
  onClose,
  initialPrompt,
  products,
  cartItems,
  appStateSummary,
  language,
  onLanguageChange,
  onSwitchToChat,
  onAddToCart,
  onRemoveFromCart,
  onExecuteAiControl,
  liveLocation,
  detectingLocation,
  locationError,
  onDetectLiveLocation,
  onSelectCoordinates,
  onAutoPlaceOrder,
  onOpenPaymentModal,
}: VoiceAssistantModalProps) {
  const [transcript, setTranscript] = useState('');
  const [voiceStage, setVoiceStage] = useState<VoiceStage>('idle');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [mediaRecorderSupported, setMediaRecorderSupported] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [pauseElapsedMs, setPauseElapsedMs] = useState(0);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState<AiVoiceName>(() => loadSavedAiVoice());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [outcome, setOutcome] = useState<VoiceActionOutcome | null>(null);
  const [jarvisSteps, setJarvisSteps] = useState<string[]>([]);
  const [placedPaymentLink, setPlacedPaymentLink] = useState<PaymentLinkInfo | null>(null);
  const [lastHeard, setLastHeard] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const liveTranscriptRef = useRef('');
  const pauseTimerRef = useRef<number | null>(null);
  const pauseIntervalRef = useRef<number | null>(null);
  const autoRunRef = useRef<string | undefined>(undefined);

  const t = getTranslations(language);
  const langOption = getLanguageOption(language);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    setMediaRecorderSupported(
      typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof MediaRecorder !== 'undefined'
    );
  }, []);

  const clearPauseTimers = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (pauseIntervalRef.current !== null) {
      window.clearInterval(pauseIntervalRef.current);
      pauseIntervalRef.current = null;
    }
    setPauseElapsedMs(0);
  }, []);

  const speakAnswer = useCallback(
    (replyText: string) => {
      if (!speakReplies || !replyText.trim()) {
        setVoiceStage('idle');
        return;
      }
      void speakWithAiVoice(replyText, {
        voiceName: selectedVoice,
        speechLang: langOption.speechLang,
        onStart: () => setVoiceStage('speaking'),
        onEnd: () => setVoiceStage('idle'),
        onError: () => setVoiceStage('idle'),
      });
    },
    [langOption.speechLang, selectedVoice, speakReplies]
  );

  const executeVoiceQuery = useCallback(
    async (spokenText: string) => {
      const cleaned = spokenText.trim();
      if (!cleaned) {
        setError('Speak or type a grocery request first.');
        setVoiceStage('idle');
        return;
      }

      clearPauseTimers();
      stopAiVoice();
      setError('');
      setLoading(true);
      setVoiceStage('thinking');
      setLastHeard(cleaned);
      setAiReply('');
      setOutcome(null);
      setJarvisSteps([]);
      setPlacedPaymentLink(null);

      try {
        const cartSummary =
          cartItems.length === 0
            ? 'Empty cart'
            : cartItems.map((i) => `${i.product.name} x${i.quantity}`).join(', ');

        const aiCatalogSlice = selectCatalogSliceForAi(products, cleaned, 55);

        const res = await fetch('/api/ai/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: cleaned,
            cartSummary,
            appStateSummary,
            liveLocationSummary: liveLocation ? liveLocation.formattedAddress : undefined,
            languageName: `${langOption.name} (${langOption.nativeName})`,
            catalog: aiCatalogSlice.map((p) => ({
              id: p.id,
              name: p.name,
              category: p.category,
              unit: p.unit,
              price: p.price,
              mrp: p.mrp,
              stock: p.stock,
            })),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not reach VOICE DOST AI service.');
        }

        const parsed = data as VoiceAiResponse;
        const resolved = resolveVoiceActions(parsed.actions || [], products);
        const execResult = await onExecuteAiControl(resolved);
        if (execResult.paymentLink) {
          setPlacedPaymentLink(execResult.paymentLink);
        }
        if (resolved.voiceName) {
          setSelectedVoice(resolved.voiceName as AiVoiceName);
        }

        const finalReply = parsed.reply || 'Done!';
        setJarvisSteps(execResult.steps);
        setAiReply(finalReply);
        setOutcome(resolved);
        setTranscript('');
        setLoading(false);

        speakAnswer(finalReply);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to process voice command.');
        setVoiceStage('idle');
        setLoading(false);
      }
    },
    [
      appStateSummary,
      cartItems,
      clearPauseTimers,
      langOption.name,
      langOption.nativeName,
      liveLocation,
      onExecuteAiControl,
      products,
      speakAnswer,
    ]
  );

  const stopAllListening = useCallback(() => {
    clearPauseTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setRecordingAudio(false);
  }, [clearPauseTimers]);

  useEffect(() => {
    if (open && initialPrompt && initialPrompt !== autoRunRef.current) {
      autoRunRef.current = initialPrompt;
      setTranscript(initialPrompt);
      void executeVoiceQuery(initialPrompt);
    }
    if (!open) {
      autoRunRef.current = undefined;
      stopAllListening();
      stopAiVoice();
      setVoiceStage('idle');
    }
  }, [open, initialPrompt, executeVoiceQuery, stopAllListening]);

  // Finish listening carefully & immediately answer what was captured
  const finishListeningAndAnswer = useCallback(() => {
    clearPauseTimers();

    if (recordingAudio && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      return;
    }

    const captured = liveTranscriptRef.current.trim() || transcript.trim();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (captured) {
      void executeVoiceQuery(captured);
    } else {
      setVoiceStage('idle');
    }
  }, [clearPauseTimers, executeVoiceQuery, recordingAudio, transcript]);

  // Universal Studio Mic Recording -> Gemini 3.5 Transcribe -> Careful AI Answer
  const startGeminiStudioRecording = async () => {
    stopAiVoice();
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setRecordingAudio(false);
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 200) {
          setVoiceStage('idle');
          return;
        }
        setVoiceStage('transcribing');
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Could not read recorded voice audio.'));
            reader.readAsDataURL(blob);
          });
          const base64Audio = dataUrl.split(',')[1] || '';
          const res = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: blob.type || 'audio/webm',
              languageName: `${langOption.name} (${langOption.nativeName})`,
            }),
          });
          const payload = await res.json();
          if (!res.ok) {
            throw new Error(payload?.error || 'Could not transcribe voice recording.');
          }
          const heard = String(payload.transcript || '').trim();
          setTranscript(heard);
          await executeVoiceQuery(heard);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unable to transcribe audio.');
          setVoiceStage('idle');
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingAudio(true);
      setVoiceStage('listening');
      recorder.start();
    } catch {
      setError('Microphone permission is required for voice recording. You can also type below.');
      setVoiceStage('idle');
    }
  };

  // Continuous "Listen Carefully" mode: waits for full sentence + 2.2s pause before answering
  const toggleListening = () => {
    if (voiceStage === 'listening') {
      finishListeningAndAnswer();
      return;
    }

    stopAiVoice();
    setError('');

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      if (mediaRecorderSupported) {
        void startGeminiStudioRecording();
        return;
      }
      setError('Live microphone capture is unavailable in this browser. Type your request below.');
      return;
    }

    liveTranscriptRef.current = '';
    setTranscript('');
    clearPauseTimers();

    const recognition = new SpeechRec();
    recognition.lang = langOption.speechLang;
    recognition.interimResults = true;
    recognition.continuous = true;

    const resetCarefulPauseTimer = () => {
      clearPauseTimers();
      const startedAt = Date.now();
      pauseIntervalRef.current = window.setInterval(() => {
        setPauseElapsedMs(Date.now() - startedAt);
      }, 120);
      pauseTimerRef.current = window.setTimeout(() => {
        const readyText = liveTranscriptRef.current.trim();
        if (readyText) {
          finishListeningAndAnswer();
        }
      }, CAREFUL_PAUSE_MS);
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      liveTranscriptRef.current = combined;
      setTranscript(combined);
      if (combined.trim()) {
        resetCarefulPauseTimer();
      }
    };

    recognition.onerror = (event) => {
      clearPauseTimers();
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      setVoiceStage('idle');
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setError(`Microphone error (${event.error}). You can record HD voice or type below.`);
      }
    };

    recognition.onend = () => {
      clearPauseTimers();
      const wasActiveSession = recognitionRef.current === recognition;
      if (wasActiveSession) {
        recognitionRef.current = null;
      }
      const readyText = liveTranscriptRef.current.trim();
      if (wasActiveSession && readyText) {
        void executeVoiceQuery(readyText);
      } else {
        setVoiceStage((curr) => (curr === 'listening' ? 'idle' : curr));
      }
    };

    recognitionRef.current = recognition;
    setVoiceStage('listening');
    recognition.start();
  };

  if (!open) return null;

  const isListening = voiceStage === 'listening';
  const pauseProgress = computeCarefulPauseProgress(pauseElapsedMs, CAREFUL_PAUSE_MS);
  const jarvisPrompt = JARVIS_AUTO_PROMPTS[language] || JARVIS_AUTO_PROMPTS.en;
  const quickCollectProducts = products.slice(0, 6);
  const basketItemCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const basketSubtotal = cartItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  const handleDirectPlaceAndSendLink = async () => {
    setError('');
    setLoading(true);
    setVoiceStage('thinking');
    try {
      const itemsToOrder =
        cartItems.length > 0
          ? []
          : products.slice(0, 2).map((p) => ({ product: p, quantity: 1 }));
      const orderResult = await onAutoPlaceOrder(itemsToOrder, 'UPI');
      setJarvisSteps(orderResult.steps);
      setPlacedPaymentLink(orderResult.paymentLink);
      const reply = `Order #${orderResult.order.id} placed for your live delivery location! Your instant UPI and shareable payment link for ${formatINR(orderResult.order.total)} is ready below.`;
      setAiReply(reply);
      setLoading(false);
      speakAnswer(reply);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to place live-location order right now.'
      );
      setVoiceStage('idle');
      setLoading(false);
    }
  };

  const pipelineSteps = [
    {
      label: '1. Collect Products',
      done: basketItemCount > 0 || Boolean(placedPaymentLink),
      icon: ShoppingBag,
    },
    {
      label: '2. Live Location',
      done: Boolean(liveLocation) || Boolean(placedPaymentLink),
      icon: MapPin,
    },
    {
      label: '3. Place Order',
      done: Boolean(placedPaymentLink),
      icon: CheckCircle2,
    },
    {
      label: '4. Payment Link',
      done: Boolean(placedPaymentLink),
      icon: Link2,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-assistant-title"
      data-testid="voice-assistant-modal"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-neutral-200 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B3D24] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="voice-assistant-title" className="font-display text-lg font-bold truncate flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#A7E3BE] shrink-0" aria-hidden="true" />
              {t.voiceModal.title} · JARVIS Voice AI
            </h2>
            <p className="text-xs text-[#A7E3BE]">
              Listens carefully until you finish, then answers aloud in natural Gemini AI Voice
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSpeakReplies((v) => {
                  const next = !v;
                  if (!next) {
                    stopAiVoice();
                    setVoiceStage((curr) => (curr === 'speaking' ? 'idle' : curr));
                  }
                  return next;
                });
              }}
              aria-label={speakReplies ? 'Mute AI voice replies' : 'Enable AI voice replies'}
              className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              {speakReplies ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close voice assistant"
              className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode, Language & AI Voice Persona Controls Bar */}
        <div className="px-6 py-2.5 bg-[#F4FAF6] border-b border-[#DCEEE3] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B3D24]">
              <Globe className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
              <label htmlFor="voice-lang-select" className="sr-only">
                Voice assistant language
              </label>
              <select
                id="voice-lang-select"
                aria-label="Voice assistant language"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                className="bg-white border border-[#DCEEE3] rounded-md px-2 py-1 text-xs font-semibold text-[#0B3D24] focus:outline-none focus:border-[#115E38] cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} · {lang.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B3D24]">
              <Volume2 className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
              <label htmlFor="ai-voice-persona-select" className="sr-only">
                Gemini AI Voice Persona
              </label>
              <select
                id="ai-voice-persona-select"
                data-testid="ai-voice-persona-select"
                aria-label="Gemini AI Voice Persona"
                value={selectedVoice}
                onChange={(e) => {
                  const next = e.target.value as AiVoiceName;
                  setSelectedVoice(next);
                  saveAiVoicePreference(next);
                }}
                className="bg-white border border-[#DCEEE3] rounded-md px-2 py-1 text-xs font-semibold text-[#0B3D24] focus:outline-none focus:border-[#115E38] cursor-pointer"
              >
                {AI_VOICE_PERSONAS.map((persona) => (
                  <option key={persona.voiceName} value={persona.voiceName}>
                    {persona.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToChat}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-[#DCEEE3] text-xs font-semibold text-[#115E38] hover:bg-[#115E38] hover:text-white transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            {t.voiceModal.switchToChat}
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Listen Carefully → Understand → Answer Aloud Stage Console */}
          <div
            data-testid="listen-carefully-console"
            className="rounded-2xl border border-[#DCEEE3] bg-[#F7FBF8] p-5 flex flex-col items-center text-center space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#115E38]">
              <Ear className="w-4 h-4" aria-hidden="true" />
              <span data-testid="voice-stage-label">
                {voiceStage === 'listening'
                  ? recordingAudio
                    ? 'Listening Carefully (HD Voice Recording)... Tap Done when finished'
                    : 'Listening Carefully... Finish speaking — I wait 2.2s before answering'
                  : voiceStage === 'transcribing'
                    ? 'Listening back & transcribing your exact words...'
                    : voiceStage === 'thinking'
                      ? `Understanding your request across ${products.length.toLocaleString('en-IN')}+ products...`
                      : voiceStage === 'speaking'
                        ? `Answering Aloud · ${selectedVoice} AI Voice`
                        : 'Tap Mic & Speak Freely — I Will Listen Carefully First'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="voice-mic-trigger-btn"
                onClick={toggleListening}
                aria-label={isListening ? 'Finish speaking and get answer' : 'Start listening carefully'}
                className={`w-18 h-18 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg ${
                  isListening
                    ? 'bg-red-600 text-white scale-105 ring-8 ring-red-100'
                    : voiceStage === 'speaking'
                      ? 'bg-[#0B3D24] text-[#A7E3BE] ring-8 ring-[#DCEEE3]'
                      : 'bg-[#115E38] text-white hover:bg-[#0B3D24] ring-8 ring-[#EBF5EF]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-7 h-7" />
                ) : voiceStage === 'thinking' || voiceStage === 'transcribing' ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : (
                  <Mic className="w-7 h-7" />
                )}
              </button>
            </div>

            {/* Careful Pause Countdown + Explicit Done Button while Listening */}
            {isListening && (
              <div className="w-full max-w-sm space-y-2 pt-1">
                {!recordingAudio && pauseProgress > 0 && (
                  <div className="w-full h-1.5 rounded-full bg-neutral-200 overflow-hidden">
                    <div
                      className="h-full bg-[#115E38] transition-all duration-100"
                      style={{ width: `${pauseProgress}%` }}
                    />
                  </div>
                )}
                <button
                  type="button"
                  data-testid="voice-done-speaking-btn"
                  onClick={finishListeningAndAnswer}
                  className="h-9 px-4 rounded-lg bg-[#0B3D24] text-white text-xs font-semibold hover:bg-[#115E38] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Done Speaking — Answer Now
                </button>
              </div>
            )}

            {voiceStage === 'speaking' && (
              <button
                type="button"
                onClick={() => {
                  stopAiVoice();
                  setVoiceStage('idle');
                }}
                className="h-8 px-3.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-[#111814] hover:border-red-500 hover:text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                Stop Speaking
              </button>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#526058]">
              <span>
                {langOption.nativeName} ({langOption.speechLang}) · Gemini AI Voice ({selectedVoice})
              </span>
              {mediaRecorderSupported && speechSupported && !isListening && (
                <button
                  type="button"
                  onClick={() => void startGeminiStudioRecording()}
                  className="underline font-semibold text-[#115E38] hover:text-[#0B3D24] cursor-pointer"
                >
                  Use HD Studio Mic
                </button>
              )}
            </div>
          </div>

          {/* Typed / Editable Voice Transcript Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executeVoiceQuery(transcript);
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="voice-transcript-input" className="sr-only">
              Voice command text
            </label>
            <input
              id="voice-transcript-input"
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t.voiceModal.inputPlaceholder}
              className="flex-1 h-11 px-4 rounded-xl border border-neutral-200 text-sm text-[#111814] focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/15"
            />
            <button
              type="submit"
              disabled={loading || !transcript.trim()}
              aria-label="Send voice command"
              className="h-11 px-4 rounded-xl bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {t.voiceModal.runBtn}
            </button>
          </form>

          {/* AI Response & Executed Actions */}
          {aiReply && (
            <div
              data-testid="voice-ai-reply-card"
              className="rounded-xl border border-[#DCEEE3] bg-[#F4FAF6] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2 className="w-5 h-5 text-[#115E38] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    {lastHeard && (
                      <p className="text-xs text-[#526058] mb-0.5">
                        {t.voiceModal.youSaid} “{lastHeard}”
                      </p>
                    )}
                    <p className="text-sm font-medium text-[#0B3D24]">{aiReply}</p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="voice-replay-answer-btn"
                  onClick={() => speakAnswer(aiReply)}
                  className="h-8 px-2.5 rounded-lg bg-white border border-[#BFE3CD] text-xs font-semibold text-[#0B3D24] hover:bg-[#EBF5EF] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                  Replay Voice
                </button>
              </div>

              {jarvisSteps.length > 0 && (
                <ul className="space-y-1 pt-2 border-t border-[#DCEEE3] text-xs text-[#0B3D24]">
                  {jarvisSteps.map((step, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#115E38] shrink-0" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              )}

              {placedPaymentLink && (
                <PaymentLinkCard
                  paymentLink={placedPaymentLink}
                  onOpenPaymentModal={(orderId) => {
                    onClose();
                    onOpenPaymentModal(orderId);
                  }}
                />
              )}

              {!placedPaymentLink && outcome && outcome.addedProducts.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#DCEEE3]">
                  {outcome.addedProducts.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 bg-white rounded-lg p-2.5 border border-neutral-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                          <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111814] truncate">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-[#526058] tabular-nums">
                            × {quantity} · {formatINR(product.price * quantity)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          void onExecuteAiControl(
                            resolveVoiceActions([{ type: 'OPEN_CART' }], products)
                          );
                        }}
                        className="text-xs font-semibold text-[#115E38] hover:underline whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {t.voiceModal.viewCart}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {outcome?.cheapestMatch && (
                <div className="pt-2 border-t border-[#DCEEE3]">
                  <p className="text-xs font-semibold text-[#115E38] mb-2">
                    {t.voiceModal.cheapestFound}
                  </p>
                  <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-3 border border-neutral-200">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                        <ProductVisual
                          imageUrl={outcome.cheapestMatch.imageUrl}
                          alt={outcome.cheapestMatch.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111814] truncate">
                          {outcome.cheapestMatch.name}
                        </p>
                        <p className="text-xs text-[#526058] tabular-nums">
                          {outcome.cheapestMatch.unit} · {formatINR(outcome.cheapestMatch.price)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToCart(outcome.cheapestMatch!, 1)}
                      className="px-3.5 py-2 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] whitespace-nowrap cursor-pointer"
                    >
                      {t.voiceModal.addToCart}
                    </button>
                  </div>
                </div>
              )}

              {outcome?.selectedCategory && (
                <div className="pt-2 border-t border-[#DCEEE3] flex items-center justify-between">
                  <span className="text-xs text-[#0B3D24]">
                    {t.voiceModal.filteredTo}{' '}
                    <strong>
                      {outcome.selectedCategory === 'All'
                        ? 'All'
                        : t.categories[outcome.selectedCategory]}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-semibold text-[#115E38] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {t.voiceModal.browseNow}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Error Feedback */}
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* 4-Step Live AI Order & Payment Link Pipeline */}
          <div
            data-testid="ai-pipeline-steps"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {pipelineSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.label}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                    step.done
                      ? 'border-[#115E38] bg-[#EBF5EF] text-[#0B3D24]'
                      : 'border-neutral-200 bg-[#F7F9F7] text-[#526058]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      step.done ? 'text-[#115E38]' : 'text-[#526058]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{step.label}</span>
                </div>
              );
            })}
          </div>

          {/* Interactive AI Product Collector Tray */}
          <div
            data-testid="ai-product-collector"
            className="rounded-xl border border-neutral-200 bg-[#F7F9F7] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#111814] flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                  AI Collected Products ({basketItemCount})
                </p>
                <p className="text-[11px] text-[#526058]">
                  Tap items to collect or speak above — then place order to your live GPS pin.
                </p>
              </div>
              {basketItemCount > 0 && (
                <span className="text-xs font-bold text-[#115E38] tabular-nums">
                  Basket: {formatINR(basketSubtotal)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {quickCollectProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  data-testid={`ai-collect-${product.id}`}
                  disabled={loading}
                  onClick={() => onAddToCart(product, 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-[#115E38] hover:bg-[#EBF5EF] text-[11px] font-medium text-[#111814] inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#115E38]" aria-hidden="true" />
                  <span className="max-w-[130px] truncate">{product.name.split('(')[0].trim()}</span>
                  <span className="text-[#115E38] font-semibold tabular-nums">
                    {formatINR(product.price)}
                  </span>
                </button>
              ))}
            </div>

            {cartItems.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-neutral-200">
                <div className="flex flex-wrap gap-2">
                  {cartItems.map(({ product, quantity }) => (
                    <span
                      key={product.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#DCEEE3] text-xs text-[#111814]"
                    >
                      <span className="font-medium truncate max-w-[150px]">{product.name}</span>
                      <span className="text-[#115E38] font-bold tabular-nums">×{quantity}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="text-[#526058] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="ai-place-live-order-btn"
                  disabled={loading}
                  onClick={() => void handleDirectPlaceAndSendLink()}
                  className="w-full h-10 px-4 rounded-xl bg-[#115E38] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-55 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Link2 className="w-4 h-4" aria-hidden="true" />
                  )}
                  Place Order for Live Location & Send Payment Link ({formatINR(basketSubtotal)})
                </button>
              </div>
            )}
          </div>

          {/* Live GPS Location Map Bar */}
          <LiveLocationMap
            location={liveLocation}
            detecting={detectingLocation}
            error={locationError}
            language={language}
            compact
            onDetectLiveLocation={() => void onDetectLiveLocation()}
            onSelectCoordinates={(lat, lng) => void onSelectCoordinates(lat, lng)}
          />

          {/* Featured 1-Tap Jarvis Autonomous Order + Live GPS + Payment Link */}
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setTranscript(jarvisPrompt);
              void executeVoiceQuery(jarvisPrompt);
            }}
            className="w-full text-left px-4 py-3 rounded-xl border border-[#115E38]/35 bg-[#EBF5EF] hover:bg-[#DCEEE3] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#115E38] flex items-center gap-1">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Jarvis 1-Tap Auto-Order + Live GPS + Payment Link
              </p>
              <p className="text-xs font-semibold text-[#0B3D24] mt-0.5 line-clamp-2">
                “{jarvisPrompt}”
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
          </button>

          {/* Full Control AI Quick Commands */}
          <div>
            <p className="text-xs font-semibold text-[#0B3D24] mb-2">
              Full Control AI Commands — Control filters, Ice Creams, Soft Drinks, Cart, Language & Pages
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FULL_CONTROL_QUICK_COMMANDS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setTranscript(prompt);
                    void executeVoiceQuery(prompt);
                  }}
                  className="text-left px-3 py-2 rounded-lg border border-neutral-200 bg-[#F7F9F7] hover:border-[#115E38] hover:bg-[#EBF5EF] text-xs font-medium text-[#111814] transition-colors cursor-pointer disabled:opacity-50"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
