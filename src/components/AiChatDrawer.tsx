import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  Globe,
  Link2,
  Loader2,
  MapPin,
  Mic,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CartItem,
  ChatMessage,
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
import { ProductVisual } from './ProductVisual';
import { LiveLocationMap } from './LiveLocationMap';
import { PaymentLinkCard } from './PaymentLinkCard';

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

const JARVIS_CHAT_AUTO_ORDER: Record<LanguageCode, string> = {
  en: 'Jarvis, order 1 kg apples and Amul milk, auto detect my live location, place the order and send me a payment link.',
  hi: 'जार्विस, 1 किलो सेब और अमूल दूध ऑर्डर करो, मेरी लाइव लोकेशन लेकर ऑर्डर प्लेस करो और पेमेंट लिंक भेजो।',
  te: 'జార్విస్, 1 కిలో యాపిల్స్ మరియు అమూల్ పాలు ఆర్డర్ చేసి, నా లైవ్ లొకేషన్‌తో పేమెంట్ లింక్ పంపు.',
  ta: 'ஜார்விஸ், 1 கிலோ ஆப்பிள் மற்றும் அமுல் பால் ஆர்டர் செய்து, என் நேரடி இருப்பிடத்துடன் பேமெண்ட் லிங்க் அனுப்பு.',
  kn: 'ಜಾರ್ವಿಸ್, 1 ಕಿಲೋ ಸೇಬು ಮತ್ತು ಅಮೂಲ್ ಹಾಲು ಆರ್ಡರ್ ಮಾಡಿ, ನನ್ನ ಲೈವ್ ಲೊಕೇಶನ್‌ನೊಂದಿಗೆ ಪೇಮೆಂಟ್ ಲಿಂಕ್ ಕಳುಹಿಸು.',
  mr: 'जार्विस, 1 किलो सफरचंद आणि अमूल दूध ऑर्डर कर, माझे लाइव्ह लोकेशन घेऊन पेमेंट लिंक पाठव.',
};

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

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: t.chatDrawer.welcome,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showMapPanel, setShowMapPanel] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-1') {
        return [{ ...prev[0], text: getTranslations(language).chatDrawer.welcome }];
      }
      return prev;
    });
  }, [language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const cartSummary =
        cartItems.length === 0
          ? 'Empty cart'
          : cartItems.map((i) => `${i.product.name} x${i.quantity}`).join(', ');

      const aiCatalogSlice = selectCatalogSliceForAi(products, trimmed, 55);

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => !m.isError)
            .map((m) => ({ role: m.role, text: m.text })),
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
        throw new Error(data?.error || 'Could not reach AI Chat assistant.');
      }

      const actions: VoiceAction[] = Array.isArray(data.actions) ? data.actions : [];
      const resolved = resolveVoiceActions(actions, products);
      const execResult = await onExecuteAiControl(resolved);
      const executedSteps = execResult.steps;
      const placedOrder = execResult.placedOrder;
      const paymentLink = execResult.paymentLink;
      const detectedLoc = execResult.location || undefined;

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Done! Here is your update.',
        suggestedProductIds: Array.isArray(data.suggestedProductIds)
          ? data.suggestedProductIds
          : [],
        shoppingListTitle: typeof data.shoppingListTitle === 'string' ? data.shoppingListTitle : '',
        shoppingListItems: Array.isArray(data.shoppingListItems) ? data.shoppingListItems : [],
        executedSteps,
        placedOrder,
        paymentLink,
        liveLocation: detectedLoc,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Something went wrong reaching Gemini AI.',
          isError: true,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const jarvisQuickPrompt = JARVIS_CHAT_AUTO_ORDER[language] || JARVIS_CHAT_AUTO_ORDER.en;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="VOICE DOST Jarvis AI Assistant"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#0B3D24] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#A7E3BE]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold truncate">
                {t.chatDrawer.title} · JARVIS
              </h2>
              <p className="text-xs text-[#A7E3BE] truncate">
                Auto-order · Live GPS · Instant Payment Links
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI chat assistant"
            className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language, Live GPS & Voice Mode Bar */}
        <div className="px-4 py-2.5 bg-[#F4FAF6] border-b border-[#DCEEE3] flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
            <label htmlFor="chat-lang-select" className="sr-only">
              AI chat language
            </label>
            <select
              id="chat-lang-select"
              aria-label="AI chat language"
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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowMapPanel((v) => !v);
                if (!liveLocation) {
                  void onDetectLiveLocation();
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#DCEEE3] text-xs font-semibold text-[#0B3D24] hover:border-[#115E38] transition-colors cursor-pointer"
            >
              {detectingLocation ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#115E38]" />
              ) : (
                <Crosshair className="w-3.5 h-3.5 text-[#115E38]" />
              )}
              {liveLocation ? `${liveLocation.city}` : 'Live GPS'}
            </button>

            <button
              type="button"
              onClick={onSwitchToVoice}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-[#DCEEE3] text-xs font-semibold text-[#115E38] hover:bg-[#115E38] hover:text-white transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              {t.chatDrawer.switchToVoice}
            </button>
          </div>
        </div>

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

        {/* Messages */}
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

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#115E38] text-white'
                      : msg.isError
                      ? 'bg-red-50 border border-red-200 text-red-800'
                      : 'bg-white border border-neutral-200 text-[#111814]'
                  }`}
                >
                  {msg.isError && <AlertCircle className="w-4 h-4 inline mr-1.5 -mt-0.5" />}
                  {msg.text}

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
              </div>
            );
          })}

          {loading && (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-neutral-200 text-xs text-[#526058]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#115E38]" />
              {t.chatDrawer.thinking}
            </div>
          )}

          {/* Starter Prompts when chat has only welcome message */}
          {messages.length === 1 && !loading && (
            <div className="pt-1 space-y-2.5">
              {/* Featured Jarvis Autonomous Order Action */}
              <button
                type="button"
                onClick={() => void sendMessage(jarvisQuickPrompt)}
                className="w-full text-left px-3.5 py-3 rounded-xl bg-[#EBF5EF] border border-[#115E38]/40 hover:bg-[#DCEEE3] transition-colors cursor-pointer"
              >
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#115E38] flex items-center gap-1 mb-1">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  Jarvis Auto-Order · Live GPS · Payment Link
                </p>
                <p className="text-xs font-semibold text-[#0B3D24]">{jarvisQuickPrompt}</p>
              </button>

              <p className="text-xs font-medium text-[#526058]">{t.chatDrawer.quickQuestions}</p>
              <div className="flex flex-col gap-2">
                {t.chatDrawer.starterPrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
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
              <p className="text-xs font-bold text-[#0B3D24] truncate">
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
                  setMessages((prev) => [
                    ...prev,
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
                  ]);
                } catch (err) {
                  setMessages((prev) => [
                    ...prev,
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
                  ]);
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

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-neutral-200 bg-white flex items-center gap-2"
        >
          <label htmlFor="ai-chat-input" className="sr-only">
            Ask Jarvis AI grocery assistant
          </label>
          <input
            id="ai-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.chatDrawer.inputPlaceholder}
            className="flex-1 h-11 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send chat message"
            className="h-11 px-4 rounded-xl bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-50 inline-flex items-center justify-center cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
