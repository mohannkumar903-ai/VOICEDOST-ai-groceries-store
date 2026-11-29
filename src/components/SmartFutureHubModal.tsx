import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Cpu,
  HeartPulse,
  Loader2,
  MapPin,
  RefreshCw,
  ScanLine,
  ShoppingBag,
  Sliders,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LiveLocation, Order, PaymentLinkInfo, PaymentMethod, Product } from '../types';
import { formatINR } from '../utils/groceryEngine';
import { getLanguageOption, LanguageCode } from '../utils/i18n';
import {
  buildSmartBudgetCombo,
  buildSmartNutritionMealPlans,
  computeSmartRestockPredictions,
  SMART_VISION_PRESETS,
  SmartVisionDetectedItem,
} from '../utils/smartRestock';
import { selectCatalogSliceForAi } from '../utils/fixedPricing';
import { speakWithAiVoice, stopAiVoice } from '../utils/aiVoicePlayer';
import { ProductVisual } from './ProductVisual';

interface SmartFutureHubModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: HubTab;
  products: Product[];
  orders: Order[];
  language: LanguageCode;
  liveLocation: LiveLocation | null;
  onAddToCart: (product: Product, qty?: number) => void;
  onAutoPlaceOrder: (
    addedItems: { product: Product; quantity: number }[],
    paymentMethod?: PaymentMethod
  ) => Promise<{
    order: Order;
    paymentLink: PaymentLinkInfo;
    location: LiveLocation | null;
    steps: string[];
  }>;
  onOpenPaymentModal: (orderId: string) => void;
}

type HubTab = 'vision' | 'autopilot' | 'budget' | 'nutrition';

const AUTOPILOT_STORAGE_KEY = 'voicedost.autopilot.items.v1';

export function SmartFutureHubModal({
  open,
  onClose,
  initialTab,
  products,
  orders,
  language,
  liveLocation,
  onAddToCart,
  onAutoPlaceOrder,
  onOpenPaymentModal,
}: SmartFutureHubModalProps) {
  const [tab, setTab] = useState<HubTab>(initialTab || 'vision');

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  // Vision Scanner state
  const [scanning, setScanning] = useState(false);
  const [visionSummary, setVisionSummary] = useState('');
  const [detectedItems, setDetectedItems] = useState<SmartVisionDetectedItem[]>([]);
  const [visionError, setVisionError] = useState('');
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [orderingVision, setOrderingVision] = useState(false);
  const [addedBanner, setAddedBanner] = useState('');
  const [speakingSummary, setSpeakingSummary] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Autopilot state
  const [autopilotIds, setAutopilotIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(AUTOPILOT_STORAGE_KEY);
      if (!raw) return ['prod-farm-milk'];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return ['prod-farm-milk'];
    }
  });

  // Smart Budget Optimizer state
  const [budgetInr, setBudgetInr] = useState(500);

  // AI Chef & Nutrition Lab selected plan
  const [selectedMealId, setSelectedMealId] = useState('meal-high-protein-veg');

  useEffect(() => {
    try {
      window.localStorage.setItem(AUTOPILOT_STORAGE_KEY, JSON.stringify(autopilotIds));
    } catch {
      // Ignore storage restrictions
    }
  }, [autopilotIds]);

  useEffect(() => {
    if (!open) {
      stopAiVoice();
      setSpeakingSummary(false);
    }
  }, [open]);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const predictions = useMemo(
    () => computeSmartRestockPredictions(orders, products),
    [orders, products]
  );
  const budgetCombo = useMemo(
    () => buildSmartBudgetCombo(products, budgetInr),
    [products, budgetInr]
  );
  const mealPlans = useMemo(() => buildSmartNutritionMealPlans(products), [products]);
  const activeMealPlan =
    mealPlans.find((m) => m.id === selectedMealId) || mealPlans[0] || null;

  if (!open) return null;

  const speechLang = getLanguageOption(language).speechLang;

  const speakSummaryText = (text: string) => {
    if (speakingSummary) {
      stopAiVoice();
      setSpeakingSummary(false);
      return;
    }
    void speakWithAiVoice(text, {
      speechLang,
      onStart: () => setSpeakingSummary(true),
      onEnd: () => setSpeakingSummary(false),
      onError: () => setSpeakingSummary(false),
    });
  };

  const flashAdded = (msg: string) => {
    setAddedBanner(msg);
    window.setTimeout(() => setAddedBanner(''), 2600);
  };

  const runVisionPreset = (presetId: string) => {
    const preset = SMART_VISION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setVisionError('');
    setPreviewImageUrl(null);
    setScanning(true);

    window.setTimeout(() => {
      const matched: SmartVisionDetectedItem[] = preset.items
        .map((item) => {
          const prod = productById.get(item.productId);
          return prod ? { product: prod, quantity: item.quantity, reason: item.reason } : null;
        })
        .filter((x): x is SmartVisionDetectedItem => Boolean(x));

      setDetectedItems(matched);
      setVisionSummary(
        `AI Vision matched ${matched.length} Indian groceries from “${preset.title}”. Ready to add or auto-order to live location.`
      );
      setScanning(false);
    }, 320);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setVisionError('Please upload a JPG, PNG, or WebP photo of your fridge, recipe, or grocery list.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setVisionError('Image must be under 5 MB.');
      return;
    }

    setVisionError('');
    setScanning(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      setPreviewImageUrl(dataUrl);
      const base64Data = dataUrl.split(',')[1] || '';
      const aiCatalogSlice = selectCatalogSliceForAi(products, '', 55);

      const res = await fetch('/api/ai/vision-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: file.type,
          languageName: getLanguageOption(language).name,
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

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Vision scan failed.');
      }

      const rawItems = Array.isArray(payload.items) ? payload.items : [];
      const matched: SmartVisionDetectedItem[] = rawItems
        .map((item: { productId?: string; quantity?: number; reason?: string }) => {
          const prod = item.productId ? productById.get(item.productId) : undefined;
          if (!prod) return null;
          return {
            product: prod,
            quantity: Math.max(1, Math.min(prod.stock, Math.round(Number(item.quantity || 1)))),
            reason: String(item.reason || 'Detected by AI Vision'),
          };
        })
        .filter((x: SmartVisionDetectedItem | null): x is SmartVisionDetectedItem => Boolean(x));

      setDetectedItems(matched);
      setVisionSummary(
        String(
          payload.summary ||
            `AI Vision identified ${matched.length} matching groceries from your photo.`
        )
      );
    } catch (err) {
      setVisionError(
        err instanceof Error ? err.message : 'Unable to scan image right now. Try a preset scan below.'
      );
    } finally {
      setScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddDetectedToCart = () => {
    for (const item of detectedItems) {
      onAddToCart(item.product, item.quantity);
    }
    flashAdded(`Added ${detectedItems.length} AI Vision items to cart`);
  };

  const handleAutoOrderDetected = async () => {
    if (detectedItems.length === 0) return;
    setOrderingVision(true);
    setVisionError('');
    try {
      const result = await onAutoPlaceOrder(
        detectedItems.map((d) => ({ product: d.product, quantity: d.quantity })),
        'UPI'
      );
      onClose();
      onOpenPaymentModal(result.order.id);
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : 'Could not place automated order.');
    } finally {
      setOrderingVision(false);
    }
  };

  const toggleAutopilot = (productId: string) => {
    setAutopilotIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleRefillAllDue = () => {
    const dueItems = predictions.filter((p) => p.urgency === 'due-now' || autopilotIds.includes(p.product.id));
    const list = dueItems.length > 0 ? dueItems : predictions.slice(0, 3);
    for (const item of list) {
      onAddToCart(item.product, item.recommendedQty);
    }
    flashAdded(`Added ${list.length} predicted pantry refills to cart`);
  };

  const handleAddBudgetCombo = () => {
    for (const item of budgetCombo.items) {
      onAddToCart(item.product, item.quantity);
    }
    flashAdded(
      `Added ${budgetCombo.items.length} Smart Budget items (${formatINR(budgetCombo.totalPrice)}) to cart`
    );
  };

  const handleAddMealKit = () => {
    if (!activeMealPlan) return;
    for (const item of activeMealPlan.items) {
      onAddToCart(item.product, item.quantity);
    }
    flashAdded(
      `Added ${activeMealPlan.items.length} ingredients for ${activeMealPlan.title} (${formatINR(activeMealPlan.totalPrice)})`
    );
  };

  const detectedTotal = detectedItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="VOICE DOST Smart Vision, Predictive Autopilot, Budget AI, and AI Chef Nutrition Lab"
      data-testid="smart-future-hub-modal"
    >
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B3D24] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 text-[#A7E3BE] flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A7E3BE]">
                VOICE DOST Next-Gen AI Engine · {products.length}+ SKUs
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold truncate">
                Smart Vision, Autopilot, Budget AI & Nutrition Lab
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smart Vision Hub"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Futuristic Mode Tabs */}
        <div
          role="tablist"
          aria-label="Futuristic AI modes"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-[#F7F9F7] border-b border-neutral-200"
        >
          {(
            [
              { id: 'vision', label: 'AI Vision Scan', icon: ScanLine },
              { id: 'autopilot', label: 'Autopilot', icon: RefreshCw },
              { id: 'budget', label: 'Budget AI', icon: Sliders },
              { id: 'nutrition', label: 'AI Chef & Health', icon: ChefHat },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`future-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`h-10 px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#115E38] text-white shadow-xs'
                    : 'bg-white border border-neutral-200 text-[#526058] hover:text-[#111814]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {addedBanner && (
          <div
            role="status"
            data-testid="future-hub-status-banner"
            className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-[#EBF5EF] border border-[#BFE3CD] text-xs font-semibold text-[#0B3D24] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
            {addedBanner}
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* TAB 1: AI Vision Scanner */}
          {tab === 'vision' && (
            <div className="space-y-5" data-testid="future-vision-panel">
              <div className="rounded-xl border border-dashed border-[#115E38]/40 bg-[#F7FBF8] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#111814] inline-flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                    Scan Fridge, Handwritten List, or Indian Dish Photo
                  </h3>
                  <p className="text-xs text-[#526058] max-w-md">
                    Upload any kitchen photo or handwritten list — Gemini Vision extracts every needed
                    product from our Indian catalog with exact quantities.
                  </p>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={(e) => void handleImageUpload(e)}
                    className="hidden"
                    id="smart-vision-upload"
                  />
                  <label
                    htmlFor="smart-vision-upload"
                    className="h-10 px-4 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    {scanning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {scanning ? 'Scanning with AI...' : 'Upload / Scan Photo'}
                  </label>
                </div>
              </div>

              {/* Instant Smart Scan Presets */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#526058]">
                  Or run an instant AI Smart Scan simulation:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SMART_VISION_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`vision-preset-${preset.id}`}
                      onClick={() => runVisionPreset(preset.id)}
                      className="text-left p-3.5 rounded-xl border border-neutral-200 bg-white hover:border-[#115E38] hover:bg-[#F7FBF8] transition-colors cursor-pointer space-y-1"
                    >
                      <p className="text-xs font-bold text-[#111814] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#115E38] shrink-0" aria-hidden="true" />
                        {preset.title}
                      </p>
                      <p className="text-[11px] text-[#526058] leading-snug">{preset.subtitle}</p>
                    </button>
                  ))}
                </div>
              </div>

              {visionError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {visionError}
                </p>
              )}

              {detectedItems.length > 0 && (
                <div
                  data-testid="vision-detected-results"
                  className="rounded-2xl border border-[#BFE3CD] bg-[#F7FBF8] p-4 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {previewImageUrl && (
                        <img
                          src={previewImageUrl}
                          alt="Scanned preview"
                          className="w-12 h-12 rounded-lg object-cover border border-neutral-200 shrink-0"
                        />
                      )}
                      <div>
                        <p className="text-xs font-bold text-[#0B3D24]">{visionSummary}</p>
                        <p className="text-[11px] text-[#526058] mt-0.5 tabular-nums">
                          {detectedItems.length} products matched · Total {formatINR(detectedTotal)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakSummaryText(
                          `${visionSummary} Total is ${formatINR(detectedTotal)} for ${detectedItems.map((i) => i.product.name).join(', ')}.`
                        )
                      }
                      className="h-8 px-3 rounded-lg bg-white border border-[#BFE3CD] text-xs font-semibold text-[#0B3D24] hover:bg-[#EBF5EF] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {speakingSummary ? (
                        <VolumeX className="w-3.5 h-3.5 text-red-600" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#115E38]" />
                      )}
                      {speakingSummary ? 'Stop Voice' : 'Speak Summary'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {detectedItems.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex items-center gap-3 bg-white border border-neutral-200 rounded-xl p-2.5"
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F7F9F7] shrink-0">
                          <ProductVisual imageUrl={item.product.imageUrl} alt={item.product.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#111814] truncate">
                            {item.product.name}
                          </p>
                          <p className="text-[11px] text-[#526058] truncate">{item.reason}</p>
                          <p className="text-xs font-bold text-[#115E38] tabular-nums mt-0.5">
                            ×{item.quantity} · {formatINR(item.product.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      data-testid="vision-add-all-btn"
                      onClick={handleAddDetectedToCart}
                      className="flex-1 h-10 px-4 rounded-xl bg-white border border-[#115E38] text-[#115E38] hover:bg-[#EBF5EF] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      Add All {detectedItems.length} to Cart
                    </button>
                    <button
                      type="button"
                      disabled={orderingVision}
                      onClick={() => void handleAutoOrderDetected()}
                      className="flex-1 h-10 px-4 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {orderingVision ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MapPin className="w-4 h-4" aria-hidden="true" />
                      )}
                      {liveLocation
                        ? 'Auto-Order to Live GPS & Send Link'
                        : 'Place Order for Live Location'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Predictive Smart Auto-Restock Autopilot */}
          {tab === 'autopilot' && (
            <div className="space-y-4" data-testid="future-autopilot-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F9F7] border border-neutral-200 rounded-xl p-4">
                <div>
                  <h3 className="text-sm font-bold text-[#111814]">
                    Predictive Pantry Depletion & Auto-Refill
                  </h3>
                  <p className="text-xs text-[#526058] mt-0.5">
                    Analyzes your order history to predict which Indian staples are running low and
                    schedule hands-free refills.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakSummaryText(
                        `Your predictive pantry autopilot found ${predictions.length} staples to watch. Top priority refills: ${predictions.slice(0, 3).map((p) => p.product.name).join(', ')}.`
                      )
                    }
                    className="h-9 px-3 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-[#111814] hover:border-[#115E38] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#115E38]" />
                    Speak
                  </button>
                  <button
                    type="button"
                    data-testid="autopilot-refill-due-btn"
                    onClick={handleRefillAllDue}
                    className="h-9 px-4 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    Refill Due Items
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {predictions.map((pred) => {
                  const autopilotOn = autopilotIds.includes(pred.product.id);
                  return (
                    <div
                      key={pred.product.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-neutral-200 bg-white"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F7F9F7] shrink-0">
                          <ProductVisual imageUrl={pred.product.imageUrl} alt={pred.product.name} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#111814] truncate">
                              {pred.product.name}
                            </p>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                pred.urgency === 'due-now'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : pred.urgency === 'soon'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-[#EBF5EF] text-[#115E38] border border-[#BFE3CD]'
                              }`}
                            >
                              {pred.daysRemaining === 0
                                ? 'Due Today'
                                : `~${pred.daysRemaining}d left`}
                            </span>
                          </div>
                          <p className="text-xs text-[#526058] mt-0.5">{pred.reason}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          data-testid={`autopilot-toggle-${pred.product.id}`}
                          onClick={() => toggleAutopilot(pred.product.id)}
                          aria-pressed={autopilotOn}
                          className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            autopilotOn
                              ? 'bg-[#EBF5EF] border-[#115E38] text-[#0B3D24]'
                              : 'bg-white border-neutral-200 text-[#526058] hover:text-[#111814]'
                          }`}
                        >
                          {autopilotOn && <Check className="w-3.5 h-3.5 text-[#115E38]" />}
                          {autopilotOn ? 'Autopilot On' : 'Enable Autopilot'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onAddToCart(pred.product, pred.recommendedQty);
                            flashAdded(`Added ${pred.recommendedQty}× ${pred.product.name}`);
                          }}
                          className="h-9 px-3 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold cursor-pointer tabular-nums"
                        >
                          +{pred.recommendedQty} · {formatINR(pred.product.price * pred.recommendedQty)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Smart ₹ Budget Optimizer */}
          {tab === 'budget' && (
            <div className="space-y-4" data-testid="future-budget-panel">
              <div className="rounded-xl bg-[#F7F9F7] border border-neutral-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#111814]">
                      Smart ₹ Budget Basket Optimizer
                    </h3>
                    <p className="text-xs text-[#526058]">
                      Slide to your exact budget to auto-compose a balanced Indian kitchen basket
                      with maximum offer savings across {products.length}+ SKUs.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        speakSummaryText(
                          `For your ${formatINR(budgetInr)} budget, I built a ${budgetCombo.items.length} item Indian basket totaling ${formatINR(budgetCombo.totalPrice)}, saving you ${formatINR(budgetCombo.totalSavings)}.`
                        )
                      }
                      aria-label="Speak budget summary"
                      className="h-8 px-2.5 rounded-lg bg-white border border-neutral-200 hover:border-[#115E38] text-xs font-semibold text-[#115E38] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Speak
                    </button>
                    <span
                      data-testid="budget-slider-value"
                      className="font-display text-2xl font-bold text-[#115E38] tabular-nums"
                    >
                      {formatINR(budgetInr)}
                    </span>
                  </div>
                </div>

                <input
                  type="range"
                  min={200}
                  max={1200}
                  step={50}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(Number(e.target.value))}
                  aria-label="Target grocery budget in Indian Rupees"
                  data-testid="smart-budget-slider"
                  className="w-full accent-[#115E38] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-[#526058] tabular-nums">
                  <span>₹200</span>
                  <span>
                    Basket: <strong className="text-[#111814]">{formatINR(budgetCombo.totalPrice)}</strong> ·
                    Save <strong className="text-[#115E38]">{formatINR(budgetCombo.totalSavings)}</strong> ·
                    Unspent {formatINR(budgetCombo.remainingBudget)}
                  </span>
                  <span>₹1,200</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {budgetCombo.items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-neutral-200 bg-white"
                  >
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F7F9F7] shrink-0">
                      <ProductVisual imageUrl={item.product.imageUrl} alt={item.product.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#111814] truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-[#526058]">
                        {item.product.category} · {item.product.unit}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#111814] tabular-nums">
                      {formatINR(item.product.price)}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                data-testid="budget-add-basket-btn"
                onClick={handleAddBudgetCombo}
                className="w-full h-11 px-4 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                Add Smart {formatINR(budgetCombo.totalPrice)} Basket ({budgetCombo.items.length} items)
              </button>
            </div>
          )}

          {/* TAB 4: AI Chef & Nutrition Lab (New Futuristic Smart Feature) */}
          {tab === 'nutrition' && activeMealPlan && (
            <div className="space-y-4" data-testid="future-nutrition-panel">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {mealPlans.map((plan) => {
                  const active = plan.id === activeMealPlan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      data-testid={`meal-plan-${plan.id}`}
                      onClick={() => setSelectedMealId(plan.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#115E38] bg-[#EBF5EF]'
                          : 'border-neutral-200 bg-white hover:border-[#115E38]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#115E38]">{plan.goalTag}</span>
                        <span className="text-[11px] font-semibold text-[#526058] tabular-nums">
                          Score {plan.healthScore}/100
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#111814] mt-1">{plan.title}</p>
                      <p className="text-[11px] text-[#526058] mt-0.5 line-clamp-2">{plan.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              {/* Nutrition Telemetry Card */}
              <div className="rounded-2xl border border-[#BFE3CD] bg-[#F7FBF8] p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0B3D24] inline-flex items-center gap-1.5">
                      <HeartPulse className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                      {activeMealPlan.title}
                    </h3>
                    <p className="text-xs text-[#526058] mt-1">{activeMealPlan.chefTip}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakSummaryText(
                        `${activeMealPlan.title}. Nutrition score ${activeMealPlan.healthScore} out of 100 with ${activeMealPlan.proteinGrams} grams protein and ${activeMealPlan.fiberGrams} grams fibre. ${activeMealPlan.chefTip} Complete basket costs ${formatINR(activeMealPlan.totalPrice)}.`
                      )
                    }
                    className="h-8 px-3 rounded-lg bg-white border border-[#BFE3CD] text-xs font-semibold text-[#0B3D24] hover:bg-[#EBF5EF] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#115E38]" />
                    Speak Chef Plan
                  </button>
                </div>

                {/* Macro Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-white rounded-xl border border-neutral-200 p-3">
                    <p className="text-[11px] text-[#526058]">Health Score</p>
                    <p className="font-display text-xl font-bold text-[#115E38] tabular-nums">
                      {activeMealPlan.healthScore}/100
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-neutral-200 p-3">
                    <p className="text-[11px] text-[#526058]">Protein</p>
                    <p className="font-display text-xl font-bold text-[#111814] tabular-nums">
                      {activeMealPlan.proteinGrams}g
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-neutral-200 p-3">
                    <p className="text-[11px] text-[#526058]">Dietary Fibre</p>
                    <p className="font-display text-xl font-bold text-[#111814] tabular-nums">
                      {activeMealPlan.fiberGrams}g
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-neutral-200 p-3">
                    <p className="text-[11px] text-[#526058]">Prep / Energy</p>
                    <p className="font-display text-base font-bold text-[#111814] tabular-nums mt-0.5">
                      {activeMealPlan.prepMinutes}m · {activeMealPlan.caloriesKcal} kcal
                    </p>
                  </div>
                </div>

                {/* Ingredients List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeMealPlan.items.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-neutral-200"
                    >
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F7F9F7] shrink-0">
                        <ProductVisual imageUrl={item.product.imageUrl} alt={item.product.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#111814] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-[11px] text-[#526058] truncate">{item.role}</p>
                      </div>
                      <span className="text-xs font-bold text-[#115E38] tabular-nums">
                        {formatINR(item.product.price)}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="nutrition-add-kit-btn"
                  onClick={handleAddMealKit}
                  className="w-full h-11 px-4 rounded-xl bg-[#115E38] hover:bg-[#0B3D24] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  Add {activeMealPlan.items.length}-Item Nutrition Kit ({formatINR(activeMealPlan.totalPrice)})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
