import { ChangeEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  Download,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquarePlus,
  Mic,
  Minimize2,
  PanelLeft,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CartItem,
  ChatMessage,
  ChatMode,
  LiveLocation,
  Order,
  PaymentLinkInfo,
  Product,
  VoiceAction,
} from '../types';
import { formatINR, resolveVoiceActions, VoiceActionOutcome } from '../utils/groceryEngine';
import { selectCatalogSliceForAi } from '../utils/fixedPricing';
import {
  getLanguageOption,
  getTranslations,
  LanguageCode,
  SUPPORTED_LANGUAGES,
} from '../utils/i18n';
import {
  CHAT_MODE_OPTIONS,
  ChatThread,
  createNewChatThread,
  deleteChatThread,
  deriveThreadTitle,
  exportChatThreadToMarkdown,
  filterChatThreads,
  loadChatThreads,
  loadCustomInstructions,
  saveChatThreads,
  saveCustomInstructions,
  sliceMessagesForEdit,
  sliceMessagesForRegenerate,
  togglePinChatThread,
  upsertChatThread,
} from '../utils/chatWorkspace';
import { loadSavedAiVoice, speakWithAiVoice, stopAiVoice } from '../utils/aiVoicePlayer';
import { ProductVisual } from './ProductVisual';
import { LiveLocationMap } from './LiveLocationMap';
import { PaymentLinkCard } from './PaymentLinkCard';
import { ChatMarkdown } from './ChatMarkdown';

interface AiControlExecutionResult {
  steps: string[];
  placedOrder?: Order;
  paymentLink?: PaymentLinkInfo;
  location?: LiveLocation | null;
}

interface AiChatDrawerProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  cartItems: CartItem[];
  appStateSummary: string;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onSwitchToVoice: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onExecuteAiControl: (outcome: VoiceActionOutcome) => Promise<AiControlExecutionResult>;
  liveLocation: LiveLocation | null;
  detectingLocation: boolean;
  locationError: string;
  onDetectLiveLocation: () => Promise<LiveLocation | null>;
  onSelectCoordinates: (lat: number, lng: number) => Promise<LiveLocation | null>;
  onOpenPaymentModal: (orderId: string) => void;
}

interface AttachedImagePayload {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
  previewUrl: string;
  name: string;
}

const JARVIS_CHAT_AUTO_ORDER: Record<LanguageCode, string> = {
  en: 'Jarvis, order 1 kg apples and Amul milk, auto detect my live location, place the order and send me a payment link.',
  hi: 'जार्विस, 1 किलो सेब और अमूल दूध ऑर्डर करो, मेरी लाइव लोकेशन लेकर ऑर्डर प्लेस करो और पेमेंट लिंक भेजो।',
  te: 'జార్విస్, 1 కిలో యాపిల్స్ మరియు అమూల్ పాలు ఆర్డర్ చేసి, నా లైవ్ లొకేషన్‌తో పేమెంట్ లింక్ పంపు.',
  ta: 'ஜார்விஸ், 1 கிலோ ஆப்பிள் மற்றும் அமுல் பால் ஆர்டர் செய்து, என் நேரடி இருப்பிடத்துடன் பேமெண்ட் லிங்க் அனுப்பு.',
  kn: 'ಜಾರ್ವಿಸ್, 1 ಕಿಲೋ ಸೇಬು ಮತ್ತು ಅಮೂಲ್ ಹಾಲು ಆರ್ಡರ್ ಮಾಡಿ, ನನ್ನ ಲೈವ್ ಲೊಕೇಶನ್‌ನೊಂದಿಗೆ ಪೇಮೆಂಟ್ ಲಿಂಕ್ ಕಳುಹಿಸು.',
  mr: 'जार्विस, 1 किलो सफरचंद आणि अमूल दूध ऑर्डर कर, माझे लाइव्ह लोकेशन घेऊन पेमेंट लिंक पाठव.',
};

const CUSTOM_INSTRUCTION_PRESETS = [
  {
    label: 'Vegetarian family of 4',
    value: 'Vegetarian Indian family of 4, high protein, low sugar',
  },
  {
    label: 'Student budget ₹1,200/wk',
    value: 'Student budget under ₹1,200/week, quick 15-min recipes',
  },
  {
    label: 'Organic & Amul dairy',
    value: 'Prefer organic produce, Amul dairy, and maximum MRP offers',
  },
];

export function AiChatDrawer({
  open,
  onClose,
  products,
  cartItems,
  appStateSummary,
  language,
  onLanguageChange,
  onSwitchToVoice,
  onAddToCart,
  onExecuteAiControl,
  liveLocation,
  detectingLocation,
  locationError,
  onDetectLiveLocation,
  onSelectCoordinates,
  onOpenPaymentModal,
}: AiChatDrawerProps) {
  const t = getTranslations(language);
  const langOption = getLanguageOption(language);

  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = loadChatThreads(typeof window !== 'undefined' ? window.localStorage : null);
    if (saved.length > 0) return saved;
    return [createNewChatThread(getTranslations(language).chatDrawer.welcome, 'fast')];
  });
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id || '');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');
  const [customInstructions, setCustomInstructions] = useState<string>(() =>
    loadCustomInstructions(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [showInstructionsPanel, setShowInstructionsPanel] = useState(false);
  const [instructionsDraft, setInstructionsDraft] = useState(customInstructions);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showMapPanel, setShowMapPanel] = useState(false);
  const [attachedImage, setAttachedImage] = useState<AttachedImagePayload | null>(null);
  const [attachError, setAttachError] = useState('');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [expandedReasoningIds, setExpandedReasoningIds] = useState<Record<string, boolean>>({});
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeThread = useMemo(
    () => threads.find((th) => th.id === activeThreadId) || threads[0],
    [threads, activeThreadId]
  );

  const messages = activeThread?.messages || [];
  const chatMode: ChatMode = activeThread?.mode || 'fast';

  const visibleThreads = useMemo(
    () => filterChatThreads(threads, threadSearch),
    [threads, threadSearch]
  );

  useEffect(() => {
    saveChatThreads(typeof window !== 'undefined' ? window.localStorage : null, threads);
  }, [threads]);

  useEffect(() => {
    if (!activeThread) return;
    if (activeThread.messages.length === 1 && activeThread.messages[0].id === 'welcome-1') {
      const updatedWelcome = getTranslations(language).chatDrawer.welcome;
      if (activeThread.messages[0].text !== updatedWelcome) {
        setThreads((prev) =>
          prev.map((th) =>
            th.id === activeThread.id
              ? { ...th, messages: [{ ...th.messages[0], text: updatedWelcome }] }
              : th
          )
        );
      }
    }
  }, [language, activeThread]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, open, loading, activeThreadId]);

  useEffect(() => {
    if (!open) {
      stopAiVoice();
      setSpeakingMsgId(null);
    }
  }, [open]);

  const updateActiveThread = (updater: (thread: ChatThread) => ChatThread) => {
    if (!activeThread) return;
    setThreads((prev) => {
      const target = prev.find((th) => th.id === activeThread.id) || activeThread;
      return upsertChatThread(prev, updater(target));
    });
  };

  const handleSetChatMode = (mode: ChatMode) => {
    updateActiveThread((th) => ({ ...th, mode, updatedAt: new Date().toISOString() }));
  };

  const handleCreateNewThread = () => {
    abortControllerRef.current?.abort();
    setLoading(false);
    stopAiVoice();
    setSpeakingMsgId(null);
    const created = createNewChatThread(t.chatDrawer.welcome, chatMode);
    setThreads((prev) => upsertChatThread(prev, created));
    setActiveThreadId(created.id);
    setInput('');
    setAttachedImage(null);
    setEditingMsgId(null);
  };

  const handleDeleteThread = (threadId: string) => {
    setThreads((prev) => {
      const remaining = deleteChatThread(prev, threadId);
      if (remaining.length === 0) {
        const fresh = createNewChatThread(t.chatDrawer.welcome, 'fast');
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === threadId) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSaveInstructions = () => {
    const cleaned = instructionsDraft.trim().slice(0, 400);
    setCustomInstructions(cleaned);
    saveCustomInstructions(typeof window !== 'undefined' ? window.localStorage : null, cleaned);
    setShowInstructionsPanel(false);
  };

  const handleAttachPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    setAttachError('');
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAttachError('Please select a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 4_500_000) {
      setAttachError('Image must be smaller than 4.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) return;
      setAttachedImage({
        mimeType: file.type as 'image/jpeg' | 'image/png' | 'image/webp',
        data: result.slice(commaIdx + 1),
        previewUrl: result,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoading(false);
  };

  const runChatTurn = async (
    text: string,
    baseHistory: ChatMessage[],
    imageOverride?: AttachedImagePayload | null
  ) => {
    const trimmed = text.trim();
    const imageToSend = imageOverride !== undefined ? imageOverride : attachedImage;
    if ((!trimmed && !imageToSend) || loading || !activeThread) return;

    const effectiveText = trimmed || 'Inspect this photo and suggest matching groceries in ₹ INR.';
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: effectiveText,
      imagePreview: imageToSend?.previewUrl,
      chatMode,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...baseHistory, userMsg];
    const nowIso = new Date().toISOString();

    updateActiveThread((th) => ({
      ...th,
      title: deriveThreadTitle(nextHistory, th.title),
      messages: nextHistory,
      updatedAt: nowIso,
    }));

    setInput('');
    setAttachedImage(null);
    setAttachError('');
    setEditingMsgId(null);
    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const cartSummary =
        cartItems.length === 0
          ? 'Empty cart'
          : cartItems.map((i) => `${i.product.name} x${i.quantity}`).join(', ');

      const aiCatalogSlice = selectCatalogSliceForAi(products, effectiveText, 55);

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => !m.isError)
            .map((m) => ({ role: m.role, text: m.text })),
          cartSummary,
          appStateSummary,
          chatMode,
          customInstructions: customInstructions || undefined,
          attachedImage: imageToSend
            ? { mimeType: imageToSend.mimeType, data: imageToSend.data }
            : undefined,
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
        throw new Error(data?.error || 'Could not reach AI Chat assistant.');
      }

      const actions: VoiceAction[] = Array.isArray(data.actions) ? data.actions : [];
      const resolved = resolveVoiceActions(actions, products);
      const execResult = await onExecuteAiControl(resolved);

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Done! Here is your update.',
        reasoningSummary:
          typeof data.reasoningSummary === 'string' && data.reasoningSummary.trim()
            ? data.reasoningSummary.trim()
            : undefined,
        followUpSuggestions: Array.isArray(data.followUpSuggestions)
          ? data.followUpSuggestions
              .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
              .slice(0, 3)
          : [],
        suggestedProductIds: Array.isArray(data.suggestedProductIds)
          ? data.suggestedProductIds
          : [],
        shoppingListTitle: typeof data.shoppingListTitle === 'string' ? data.shoppingListTitle : '',
        shoppingListItems: Array.isArray(data.shoppingListItems) ? data.shoppingListItems : [],
        executedSteps: execResult.steps,
        placedOrder: execResult.placedOrder,
        paymentLink: execResult.paymentLink,
        liveLocation: execResult.location || undefined,
        chatMode,
        timestamp: new Date().toISOString(),
      };

      updateActiveThread((th) => ({
        ...th,
        messages: [...nextHistory, assistantMsg],
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        updateActiveThread((th) => ({
          ...th,
          messages: [
            ...nextHistory,
            {
              id: `stopped-${Date.now()}`,
              role: 'assistant',
              text: 'Generation stopped.',
              timestamp: new Date().toISOString(),
            },
          ],
          updatedAt: new Date().toISOString(),
        }));
      } else {
        updateActiveThread((th) => ({
          ...th,
          messages: [
            ...nextHistory,
            {
              id: `err-${Date.now()}`,
              role: 'assistant',
              text: err instanceof Error ? err.message : 'Something went wrong reaching Gemini AI.',
              isError: true,
              timestamp: new Date().toISOString(),
            },
          ],
          updatedAt: new Date().toISOString(),
        }));
      }
    } finally {
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const handleRegenerate = (assistantMsgId: string) => {
    if (loading) return;
    const sliced = sliceMessagesForRegenerate(messages, assistantMsgId);
    if (!sliced) return;
    void runChatTurn(sliced.userMessage.text, sliced.historyBeforeUser, null);
  };

  const handleSubmitEdit = (userMsgId: string) => {
    const trimmed = editingDraft.trim();
    if (!trimmed || loading) return;
    const before = sliceMessagesForEdit(messages, userMsgId);
    if (!before) return;
    void runChatTurn(trimmed, before, null);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedMsgId(msg.id);
      window.setTimeout(() => {
        setCopiedMsgId((curr) => (curr === msg.id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted iframe
    }
  };

  const handleReadAloud = async (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopAiVoice();
      setSpeakingMsgId(null);
      return;
    }
    stopAiVoice();
    setSpeakingMsgId(msg.id);
    try {
      await speakWithAiVoice(msg.text, {
        voiceName: loadSavedAiVoice(),
        speechLang: getLanguageOption(language).speechLang,
        onEnd: () => {
          setSpeakingMsgId((curr) => (curr === msg.id ? null : curr));
        },
        onError: () => {
          setSpeakingMsgId((curr) => (curr === msg.id ? null : curr));
        },
      });
    } catch {
      setSpeakingMsgId(null);
    }
  };

  const handleToggleFeedback = (msgId: string, vote: 'up' | 'down') => {
    updateActiveThread((th) => ({
      ...th,
      messages: th.messages.map((m) =>
        m.id === msgId ? { ...m, feedback: m.feedback === vote ? undefined : vote } : m
      ),
    }));
  };

  const handleExportMarkdown = () => {
    if (!activeThread) return;
    const md = exportChatThreadToMarkdown(activeThread);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeThread.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'voicedost-chat'}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void runChatTurn(input, messages);
    }
  };

  if (!open) return null;

  const jarvisQuickPrompt = JARVIS_CHAT_AUTO_ORDER[language] || JARVIS_CHAT_AUTO_ORDER.en;
  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="VOICE DOST AI Chat Workspace"
      data-testid="ai-chat-workspace"
      onClick={onClose}
    >
      <div
        className={`w-full bg-white h-full flex shadow-2xl transition-[max-width] duration-200 ${
          expanded ? 'max-w-6xl' : sidebarOpen ? 'max-w-4xl' : 'max-w-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ChatGPT-style Collapsible Chat History Sidebar */}
        {sidebarOpen && (
          <aside
            aria-label="Chat history"
            data-testid="chat-history-sidebar"
            className="w-64 shrink-0 border-r border-neutral-200 bg-[#F7F9F7] flex flex-col h-full"
          >
            <div className="p-3 border-b border-neutral-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCreateNewThread}
                className="flex-1 h-9 px-3 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                New chat
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close chat history sidebar"
                className="w-9 h-9 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 flex items-center justify-center text-[#526058] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 border-b border-neutral-200/80">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#526058] absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Search chats..."
                  aria-label="Search chat history"
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-white border border-neutral-200 text-xs text-[#111814] focus:outline-none focus:border-[#115E38]"
                />
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto p-2 space-y-1">
              {visibleThreads.map((thread) => {
                const isActive = thread.id === activeThread?.id;
                return (
                  <li key={thread.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveThreadId(thread.id);
                        setEditingMsgId(null);
                      }}
                      className={`w-full text-left px-2.5 py-2 pr-14 rounded-lg text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#EBF5EF] text-[#0B3D24] font-semibold'
                          : 'text-[#111814] hover:bg-white'
                      }`}
                    >
                      <p className="truncate">{thread.title}</p>
                      <p className="text-[11px] text-[#526058] font-normal mt-0.5 tabular-nums">
                        {Math.max(0, thread.messages.length - 1)} msgs ·{' '}
                        {CHAT_MODE_OPTIONS.find((m) => m.id === thread.mode)?.label || 'Instant'}
                      </p>
                    </button>
                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setThreads((prev) => togglePinChatThread(prev, thread.id))}
                        aria-label={thread.pinned ? `Unpin ${thread.title}` : `Pin ${thread.title}`}
                        className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                          thread.pinned
                            ? 'text-[#115E38]'
                            : 'text-[#526058] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteThread(thread.id)}
                        aria-label={`Delete ${thread.title}`}
                        className="w-6 h-6 rounded flex items-center justify-center text-[#526058] hover:text-red-600 opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}

        {/* Main ChatGPT Workspace Pane */}
        <div className="flex-1 min-w-0 flex flex-col h-full">
          {/* Top Header */}
          <div className="px-4 py-3 bg-[#0B3D24] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label={sidebarOpen ? 'Hide chat history' : 'Show chat history'}
                data-testid="toggle-chat-history"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCreateNewThread}
                aria-label="Start new chat"
                data-testid="header-new-chat"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
              <div className="min-w-0 ml-1">
                <h2 className="font-display text-sm sm:text-base font-bold truncate">
                  {t.chatDrawer.title} · ChatGPT Studio
                </h2>
                <p className="text-[11px] text-[#A7E3BE] truncate">
                  Multi-chat · Deep Think · Photo Vision · Full-Control AI
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleExportMarkdown}
                aria-label="Export conversation as Markdown"
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? 'Compact chat drawer' : 'Expand chat workspace'}
                className="hidden sm:flex w-8 h-8 rounded-lg hover:bg-white/10 items-center justify-center text-white/90 hover:text-white cursor-pointer"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI chat assistant"
                className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* ChatGPT Mode Switcher + Personalization + Controls Bar */}
          <div className="px-4 py-2 bg-[#F4FAF6] border-b border-[#DCEEE3] flex flex-wrap items-center justify-between gap-2">
            {/* Segmented Mode Control */}
            <div
              role="group"
              aria-label="AI chat mode"
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white border border-[#DCEEE3]"
            >
              {CHAT_MODE_OPTIONS.map((opt) => {
                const active = chatMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSetChatMode(opt.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#115E38] text-white'
                        : 'text-[#526058] hover:text-[#111814]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setInstructionsDraft(customInstructions);
                  setShowInstructionsPanel((v) => !v);
                }}
                data-testid="custom-instructions-btn"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  customInstructions || showInstructionsPanel
                    ? 'bg-[#EBF5EF] border-[#115E38] text-[#0B3D24]'
                    : 'bg-white border-[#DCEEE3] text-[#0B3D24] hover:border-[#115E38]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                {customInstructions ? 'Personalized' : 'Instructions'}
              </button>

              <div className="inline-flex items-center gap-1 bg-white border border-[#DCEEE3] rounded-md px-2 py-1">
                <Globe className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                <label htmlFor="chat-lang-select" className="sr-only">
                  AI chat language
                </label>
                <select
                  id="chat-lang-select"
                  aria-label="AI chat language"
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                  className="bg-transparent text-xs font-semibold text-[#0B3D24] focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowMapPanel((v) => !v);
                  if (!liveLocation) {
                    void onDetectLiveLocation();
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#DCEEE3] text-xs font-semibold text-[#0B3D24] hover:border-[#115E38] whitespace-nowrap transition-colors cursor-pointer"
              >
                {detectingLocation ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#115E38]" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5 text-[#115E38]" />
                )}
                {liveLocation ? liveLocation.city : 'Live GPS'}
              </button>

              <button
                type="button"
                onClick={onSwitchToVoice}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#DCEEE3] text-xs font-semibold text-[#115E38] hover:bg-[#115E38] hover:text-white whitespace-nowrap transition-colors cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                Voice
              </button>
            </div>
          </div>

          {/* ChatGPT Custom Instructions Panel */}
          {showInstructionsPanel && (
            <div
              data-testid="custom-instructions-panel"
              className="p-4 bg-white border-b border-neutral-200 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#111814]">Custom Instructions</p>
                  <p className="text-[11px] text-[#526058]">
                    Tell VOICE DOST AI your diet, family size, favorite brands, or budget. Applied to every chat.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstructionsPanel(false)}
                  aria-label="Close custom instructions"
                  className="w-7 h-7 rounded-md hover:bg-neutral-100 flex items-center justify-center text-[#526058] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={instructionsDraft}
                onChange={(e) => setInstructionsDraft(e.target.value)}
                placeholder="e.g., Vegetarian family of 4, prefer Amul dairy, low sugar snacks, budget ₹2,000/week..."
                aria-label="Custom instructions"
                className="w-full p-2.5 rounded-lg border border-neutral-200 text-xs text-[#111814] focus:outline-none focus:border-[#115E38] resize-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {CUSTOM_INSTRUCTION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setInstructionsDraft(preset.value)}
                      className="px-2.5 py-1 rounded-md bg-[#F7F9F7] hover:bg-[#EBF5EF] border border-neutral-200 text-[11px] font-medium text-[#111814] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {customInstructions && (
                    <button
                      type="button"
                      onClick={() => {
                        setInstructionsDraft('');
                        setCustomInstructions('');
                        saveCustomInstructions(
                          typeof window !== 'undefined' ? window.localStorage : null,
                          ''
                        );
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#526058] hover:text-red-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveInstructions}
                    className="px-3 py-1.5 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Instructions
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Live Location Google Map Drawer Strip */}
          {showMapPanel && (
            <div className="p-3 bg-white border-b border-neutral-200">
              <LiveLocationMap
                location={liveLocation}
                detecting={detectingLocation}
                error={locationError}
                language={language}
                compact
                onDetectLiveLocation={() => void onDetectLiveLocation()}
                onSelectCoordinates={(lat, lng) => void onSelectCoordinates(lat, lng)}
              />
            </div>
          )}

          {/* Messages Stream */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F7F9F7]">
            {messages.map((msg) => {
              const suggestedProducts = (msg.suggestedProductIds || [])
                .map((id) => products.find((p) => p.id === id))
                .filter((p): p is Product => Boolean(p));

              const validListItems = (msg.shoppingListItems || [])
                .map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  return product ? { ...item, product } : null;
                })
                .filter(
                  (x): x is { productId: string; quantity: number; reason: string; product: Product } =>
                    Boolean(x)
                );

              const isReasoningOpen = Boolean(expandedReasoningIds[msg.id]);
              const isEditingThis = editingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {/* Collapsible Deep Think Reasoning Summary */}
                  {msg.role === 'assistant' && msg.reasoningSummary && (
                    <div className="mb-1.5 max-w-[92%] w-full">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReasoningIds((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        aria-expanded={isReasoningOpen}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526058] hover:text-[#115E38] cursor-pointer"
                      >
                        <Brain className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                        <span>Thought process</span>
                        {isReasoningOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {isReasoningOpen && (
                        <div className="mt-1.5 px-3 py-2 rounded-xl bg-white border border-neutral-200 text-xs text-[#526058] leading-relaxed">
                          {msg.reasoningSummary}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message Bubble or Inline Edit Form */}
                  {isEditingThis ? (
                    <div className="w-full max-w-[92%] rounded-2xl bg-white border border-[#115E38] p-3 space-y-2 shadow-sm">
                      <textarea
                        rows={2}
                        value={editingDraft}
                        onChange={(e) => setEditingDraft(e.target.value)}
                        aria-label="Edit message"
                        className="w-full text-sm text-[#111814] focus:outline-none resize-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingMsgId(null)}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#526058] hover:bg-neutral-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmitEdit(msg.id)}
                          className="px-3 py-1 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] cursor-pointer"
                        >
                          Send & Update
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#115E38] text-white'
                          : msg.isError
                            ? 'bg-red-50 border border-red-200 text-red-800'
                            : 'bg-white border border-neutral-200 text-[#111814]'
                      }`}
                    >
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Attached grocery photo"
                          className="mb-2.5 max-h-44 rounded-lg object-cover border border-white/20"
                        />
                      )}
                      {msg.isError ? (
                        <div className="flex items-start gap-1.5">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{msg.text}</span>
                        </div>
                      ) : msg.role === 'assistant' ? (
                        <ChatMarkdown content={msg.text} />
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      )}

                      {/* Jarvis Executed Steps Timeline */}
                      {msg.executedSteps && msg.executedSteps.length > 0 && (
                        <ul className="mt-2.5 pt-2.5 border-t border-neutral-100 space-y-1 text-xs text-[#0B3D24]">
                          {msg.executedSteps.map((step, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#115E38] shrink-0 mt-0.5" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* ChatGPT Action Bar on User Messages (Edit & Resend) */}
                  {msg.role === 'user' && !isEditingThis && !loading && (
                    <div className="mt-1 flex items-center gap-1 pr-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingDraft(msg.text);
                        }}
                        aria-label="Edit message"
                        className="px-2 py-1 rounded-md text-[11px] text-[#526058] hover:text-[#111814] hover:bg-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </div>
                  )}

                  {/* ChatGPT Action Bar on Assistant Messages (Copy, Read Aloud, Regenerate, Feedback) */}
                  {msg.role === 'assistant' && msg.id !== 'welcome-1' && !msg.isError && (
                    <div
                      data-testid="assistant-message-actions"
                      className="mt-1.5 flex items-center gap-1 flex-wrap"
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(msg)}
                        aria-label="Copy response"
                        className="px-2 py-1 rounded-md text-[11px] font-medium text-[#526058] hover:text-[#111814] hover:bg-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedMsgId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#115E38]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleReadAloud(msg)}
                        aria-label={speakingMsgId === msg.id ? 'Stop reading aloud' : 'Read response aloud'}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                          speakingMsgId === msg.id
                            ? 'bg-[#EBF5EF] text-[#115E38]'
                            : 'text-[#526058] hover:text-[#111814] hover:bg-white'
                        }`}
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <VolumeX className="w-3 h-3" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            Listen
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleRegenerate(msg.id)}
                        aria-label="Regenerate response"
                        className="px-2 py-1 rounded-md text-[11px] font-medium text-[#526058] hover:text-[#111814] hover:bg-white disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Regenerate
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFeedback(msg.id, 'up')}
                        aria-label="Helpful response"
                        aria-pressed={msg.feedback === 'up'}
                        className={`w-6 h-6 rounded-md inline-flex items-center justify-center cursor-pointer ${
                          msg.feedback === 'up'
                            ? 'bg-[#EBF5EF] text-[#115E38]'
                            : 'text-[#526058] hover:text-[#111814] hover:bg-white'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFeedback(msg.id, 'down')}
                        aria-label="Unhelpful response"
                        aria-pressed={msg.feedback === 'down'}
                        className={`w-6 h-6 rounded-md inline-flex items-center justify-center cursor-pointer ${
                          msg.feedback === 'down'
                            ? 'bg-red-50 text-red-600'
                            : 'text-[#526058] hover:text-[#111814] hover:bg-white'
                        }`}
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Live Location Map Pin inside Chat when detected */}
                  {msg.liveLocation && (
                    <div className="mt-2.5 w-full">
                      <LiveLocationMap
                        location={msg.liveLocation}
                        detecting={detectingLocation}
                        language={language}
                        compact
                        onDetectLiveLocation={() => void onDetectLiveLocation()}
                        onSelectCoordinates={(lat, lng) => void onSelectCoordinates(lat, lng)}
                      />
                    </div>
                  )}

                  {/* Jarvis Autonomous Order Payment Link Card */}
                  {msg.paymentLink && (
                    <PaymentLinkCard
                      paymentLink={msg.paymentLink}
                      onOpenPaymentModal={(orderId) => {
                        onClose();
                        onOpenPaymentModal(orderId);
                      }}
                    />
                  )}

                  {/* Shopping List Card */}
                  {validListItems.length > 0 && (
                    <div className="mt-2.5 w-full bg-white border border-[#DCEEE3] rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-100">
                        <p className="font-display text-sm font-bold text-[#0B3D24]">
                          {msg.shoppingListTitle || t.chatDrawer.suggestedList}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            for (const item of validListItems) {
                              onAddToCart(item.product, Math.max(1, item.quantity));
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {t.chatDrawer.addAll} ({validListItems.length})
                        </button>
                      </div>
                      <ul className="space-y-2">
                        {validListItems.map((item) => (
                          <li
                            key={item.productId}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111814] truncate">
                                {item.product.name} × {item.quantity}
                              </p>
                              <p className="text-[#526058] truncate">{item.reason}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-semibold tabular-nums">
                                {formatINR(item.product.price * item.quantity)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onAddToCart(item.product, Math.max(1, item.quantity))}
                                aria-label={`Add ${item.product.name} to cart`}
                                className="w-7 h-7 rounded-md border border-[#115E38] text-[#115E38] hover:bg-[#115E38] hover:text-white flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Individual Suggested Product Cards */}
                  {suggestedProducts.length > 0 && validListItems.length === 0 && !msg.paymentLink && (
                    <div className="mt-2.5 w-full grid grid-cols-1 gap-2">
                      {suggestedProducts.map((product) => (
                        <div
                          key={product.id}
                          className="flex items-center justify-between gap-3 bg-white border border-neutral-200 rounded-xl p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-[#F7F9F7]">
                              <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#111814] truncate">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-[#526058] tabular-nums">
                                {product.unit} · {formatINR(product.price)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddToCart(product, 1)}
                            className="px-3 py-1.5 rounded-lg bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            {t.catalog.addBtn}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* ChatGPT Clickable Follow-Up Suggestions under latest assistant reply */}
                  {msg.id === lastAssistantId &&
                    !loading &&
                    msg.followUpSuggestions &&
                    msg.followUpSuggestions.length > 0 && (
                      <div className="mt-2.5 w-full flex flex-wrap gap-1.5">
                        {msg.followUpSuggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => void runChatTurn(suggestion, messages)}
                            className="text-left px-3 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-[#115E38] hover:bg-[#F4FAF6] text-xs font-medium text-[#111814] transition-colors cursor-pointer"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-neutral-200 text-xs text-[#526058]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#115E38]" />
                <span>
                  {chatMode === 'deep-think'
                    ? 'Deep Thinking through Indian prices, nutrition & options...'
                    : t.chatDrawer.thinking}
                </span>
              </div>
            )}

            {/* Starter Prompts when thread has only welcome message */}
            {messages.length === 1 && !loading && (
              <div className="pt-1 space-y-2.5">
                <button
                  type="button"
                  onClick={() => void runChatTurn(jarvisQuickPrompt, messages)}
                  className="w-full text-left px-3.5 py-3 rounded-xl bg-[#EBF5EF] border border-[#115E38]/35 hover:bg-[#DCEEE3] transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-semibold text-[#115E38] flex items-center gap-1 mb-1">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    Jarvis Auto-Order · Live GPS · UPI Payment Link
                  </p>
                  <p className="text-xs font-semibold text-[#0B3D24]">{jarvisQuickPrompt}</p>
                </button>

                <p className="text-xs font-medium text-[#526058]">{t.chatDrawer.quickQuestions}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    ...t.chatDrawer.starterPrompts,
                    'Compare Kwality Wall’s & Amul ice creams in a ₹ price table',
                    'Plan a ₹500 Indian family dinner & build the shopping list',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void runChatTurn(q, messages)}
                      className="text-left px-3.5 py-2.5 rounded-xl bg-white border border-neutral-200 hover:border-[#115E38] text-xs font-medium text-[#111814] transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* One-Click Collected Basket -> Live Location Order & Payment Link Bar */}
          {cartItems.length > 0 && (
            <div className="px-4 py-2.5 bg-[#EBF5EF] border-t border-[#BFE3CD] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0B3D24] truncate tabular-nums">
                  {cartItems.reduce((s, i) => s + i.quantity, 0)} items collected ·{' '}
                  {formatINR(cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0))}
                </p>
                <p className="text-[11px] text-[#115E38] truncate">
                  {liveLocation ? `GPS: ${liveLocation.city}` : 'Auto-detects live GPS & sends UPI link'}
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    const res = await onExecuteAiControl(
                      resolveVoiceActions(
                        [{ type: 'PLACE_ORDER_WITH_PAYMENT_LINK', paymentMethod: 'UPI' }],
                        products
                      )
                    );
                    updateActiveThread((th) => ({
                      ...th,
                      messages: [
                        ...th.messages,
                        {
                          id: `jarvis-order-${Date.now()}`,
                          role: 'assistant',
                          text: res.placedOrder
                            ? `Order #${res.placedOrder.id} placed for your live delivery location! Your instant payment link is ready below.`
                            : 'Order request processed.',
                          executedSteps: res.steps,
                          placedOrder: res.placedOrder,
                          paymentLink: res.paymentLink,
                          liveLocation: res.location || undefined,
                          timestamp: new Date().toISOString(),
                        },
                      ],
                      updatedAt: new Date().toISOString(),
                    }));
                  } catch (err) {
                    updateActiveThread((th) => ({
                      ...th,
                      messages: [
                        ...th.messages,
                        {
                          id: `err-${Date.now()}`,
                          role: 'assistant',
                          text:
                            err instanceof Error
                              ? err.message
                              : 'Unable to place live-location order.',
                          isError: true,
                          timestamp: new Date().toISOString(),
                        },
                      ],
                      updatedAt: new Date().toISOString(),
                    }));
                  } finally {
                    setLoading(false);
                  }
                }}
                className="px-3 py-2 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] disabled:opacity-55 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                Order & Send Link
              </button>
            </div>
          )}

          {/* Live GPS status strip above composer */}
          {liveLocation && (
            <div className="px-4 py-1.5 bg-[#F4FAF6] border-t border-[#DCEEE3] flex items-center justify-between gap-2 text-[11px] text-[#0B3D24]">
              <span className="inline-flex items-center gap-1.5 truncate">
                <MapPin className="w-3 h-3 text-[#115E38] shrink-0" aria-hidden="true" />
                <span className="truncate font-medium">{liveLocation.formattedAddress}</span>
              </span>
              <button
                type="button"
                onClick={() => setShowMapPanel((v) => !v)}
                className="text-[#115E38] font-semibold hover:underline shrink-0 cursor-pointer"
              >
                {showMapPanel ? 'Hide Map' : 'View Pin'}
              </button>
            </div>
          )}

          {/* Multimodal Photo Attachment Preview */}
          {(attachedImage || attachError) && (
            <div className="px-4 py-2 bg-[#F7F9F7] border-t border-neutral-200 flex items-center justify-between gap-2">
              {attachedImage ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={attachedImage.previewUrl}
                    alt={attachedImage.name}
                    className="w-10 h-10 rounded-lg object-cover border border-neutral-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111814] truncate">
                      {attachedImage.name}
                    </p>
                    <p className="text-[11px] text-[#526058]">Ready for Vision AI analysis</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-red-700">{attachError}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  setAttachedImage(null);
                  setAttachError('');
                }}
                aria-label="Remove attached photo"
                className="w-7 h-7 rounded-md hover:bg-neutral-200/70 flex items-center justify-center text-[#526058] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ChatGPT-style Multi-line Composer with Photo Upload & Stop Generating */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runChatTurn(input, messages);
            }}
            className="p-3.5 border-t border-neutral-200 bg-white flex items-end gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAttachPhoto}
              className="hidden"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              aria-label="Attach photo for AI vision"
              className="h-11 w-11 rounded-xl border border-neutral-200 bg-[#F7F9F7] hover:bg-[#EBF5EF] hover:border-[#115E38] text-[#115E38] disabled:opacity-50 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <label htmlFor="ai-chat-input" className="sr-only">
              Message VOICE DOST ChatGPT Studio
            </label>
            <textarea
              id="ai-chat-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder={
                chatMode === 'deep-think'
                  ? 'Ask for ₹ comparisons, recipes, or weekly budgets...'
                  : 'Message VOICE DOST AI (recipes, ₹ prices, cart)...'
              }
              className="flex-1 min-h-11 max-h-28 py-2.5 px-3.5 rounded-xl border border-neutral-200 text-sm text-[#111814] focus:outline-none focus:border-[#115E38] resize-none leading-6"
            />

            {loading ? (
              <button
                type="button"
                onClick={handleStopGenerating}
                aria-label="Stop generating response"
                className="h-11 px-4 rounded-xl bg-[#111814] text-white text-xs font-semibold hover:bg-neutral-800 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && !attachedImage}
                aria-label="Send chat message"
                className="h-11 px-4 rounded-xl bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-50 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
