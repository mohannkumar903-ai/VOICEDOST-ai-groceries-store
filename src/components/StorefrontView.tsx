import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Crosshair,
  GitBranch,
  Globe,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  Mic,
  Minus,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  CartItem,
  GROCERY_CATEGORIES,
  GroceryCategory,
  LiveLocation,
  Product,
  SortOption,
  UserProfile,
} from '../types';
import { HERO_BANNER_IMAGE } from '../data/seedCatalog';
import { formatIndianPriceBreakdown, formatINR } from '../utils/groceryEngine';
import { getTranslations, LanguageCode } from '../utils/i18n';
import {
  buildVisualCategoryTiles,
  computeFreeDeliveryProgress,
  EXPRESS_COMBO_PRESETS,
  resolveExpressComboItems,
  ROTATING_SEARCH_HINTS,
  selectQuickShelfProducts,
} from '../utils/quickCommerce';
import { ProductVisual } from './ProductVisual';

interface StorefrontViewProps {
  products: Product[];
  filteredProducts: Product[];
  selectedCategory: GroceryCategory | 'All';
  onSelectCategory: (cat: GroceryCategory | 'All') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onlyOffers: boolean;
  onToggleOffers: () => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartItems: CartItem[];
  wishlistIds: string[];
  onAddToCart: (product: Product, qty?: number) => void;
  onAddComboToCart: (items: Product[], comboTitle: string) => void;
  onUpdateCartQty: (productId: string, qty: number) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenVoice: (prefillPrompt?: string) => void;
  onOpenChat: () => void;
  onOpenCart: () => void;
  userProfile: UserProfile | null;
  onAuthAction: () => void;
  catalogRef: React.RefObject<HTMLElement | null>;
  language: LanguageCode;
  liveLocation: LiveLocation | null;
  detectingLocation: boolean;
  onDetectLiveLocation: () => Promise<LiveLocation | null>;
  onOpenShareAndSync: () => void;
  onOpenSmartFuture: () => void;
}

export function StorefrontView({
  products,
  filteredProducts,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onlyOffers,
  onToggleOffers,
  sortBy,
  onSortChange,
  cartItems,
  wishlistIds,
  onAddToCart,
  onAddComboToCart,
  onUpdateCartQty,
  onToggleWishlist,
  onSelectProduct,
  onOpenVoice,
  onOpenChat,
  onOpenCart,
  userProfile,
  onAuthAction,
  catalogRef,
  language,
  liveLocation,
  detectingLocation,
  onDetectLiveLocation,
  onOpenShareAndSync,
  onOpenSmartFuture,
}: StorefrontViewProps) {
  const t = getTranslations(language);
  const [visibleCount, setVisibleCount] = useState(24);
  const [hintIndex, setHintIndex] = useState(0);

  useEffect(() => {
    setVisibleCount(24);
  }, [selectedCategory, searchQuery, onlyOffers, sortBy]);

  useEffect(() => {
    if (searchQuery.trim().length > 0) return;
    const timer = window.setInterval(() => {
      setHintIndex((prev) => (prev + 1) % ROTATING_SEARCH_HINTS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [searchQuery]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredProducts.length - displayedProducts.length);

  const visualCategoryTiles = useMemo(() => buildVisualCategoryTiles(products), [products]);
  const dairyBakeryShelf = useMemo(
    () => selectQuickShelfProducts(products, ['Milk and dairy', 'Bakery products'], 8),
    [products]
  );
  const chilledTreatShelf = useMemo(
    () => selectQuickShelfProducts(products, ['Ice creams', 'Soft drinks'], 8),
    [products]
  );
  const resolvedCombos = useMemo(
    () =>
      EXPRESS_COMBO_PRESETS.map((preset) => {
        const items = resolveExpressComboItems(products, preset);
        const total = items.reduce((sum, item) => sum + item.price, 0);
        return { preset, items, total };
      }).filter((entry) => entry.items.length > 0),
    [products]
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const freeDelivery = computeFreeDeliveryProgress(cartSubtotal);

  const getCartQty = (productId: string) =>
    cartItems.find((i) => i.product.id === productId)?.quantity ?? 0;

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToCategory = (cat: GroceryCategory | 'All') => {
    onSelectCategory(cat);
    window.setTimeout(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const showQuickShelves =
    selectedCategory === 'All' && !searchQuery.trim() && !onlyOffers && sortBy === 'featured';

  const renderCompactShelfCard = (product: Product) => {
    const qty = getCartQty(product.id);
    const pricing = formatIndianPriceBreakdown(product.price, product.mrp);
    const outOfStock = product.stock <= 0;

    return (
      <article
        key={product.id}
        className="w-[186px] sm:w-[200px] shrink-0 bg-white border border-neutral-200/90 rounded-2xl overflow-hidden flex flex-col hover:border-[#115E38]/40 hover:shadow-md transition-all"
      >
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`View details for ${product.name}`}
          className="relative aspect-[4/3] bg-[#F9FAF9] overflow-hidden border-b border-neutral-100 block w-full cursor-pointer"
        >
          <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
          {pricing.discountPercent > 0 && (
            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-[#115E38] text-white text-[10px] font-bold tabular-nums">
              {pricing.discountPercent}% OFF
            </span>
          )}
        </button>

        <div className="p-3 flex flex-col flex-1">
          <div className="flex items-center justify-between gap-1 text-[10px] text-[#526058] mb-1">
            <span className="inline-flex items-center gap-0.5 font-bold text-[#0B3D24] bg-[#EBF5EF] px-1.5 py-0.5 rounded">
              <Zap className="w-2.5 h-2.5 fill-current text-[#115E38]" aria-hidden="true" />
              8 MINS
            </span>
            <span className="truncate font-medium">{product.unit}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="text-left text-xs sm:text-[13px] font-semibold text-[#111814] hover:text-[#115E38] line-clamp-2 leading-snug min-h-[2.25rem] mb-2.5 cursor-pointer"
          >
            {product.name}
          </button>

          <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-neutral-100">
            <div className="leading-tight">
              <p className="text-sm font-bold text-[#111814] tabular-nums">
                {pricing.priceFormatted}
              </p>
              {pricing.savings > 0 && (
                <p className="text-[11px] text-[#526058] line-through tabular-nums">
                  {pricing.mrpFormatted}
                </p>
              )}
            </div>

            {outOfStock ? (
              <span className="text-[11px] font-semibold text-red-700">Sold out</span>
            ) : qty === 0 ? (
              <button
                type="button"
                onClick={() => onAddToCart(product, 1)}
                aria-label={`Add ${product.name} to cart`}
                className="h-8 px-3.5 rounded-lg border border-[#115E38] bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white text-xs font-bold tracking-wide transition-colors cursor-pointer"
              >
                ADD
              </button>
            ) : (
              <div className="inline-flex items-center rounded-lg bg-[#115E38] text-white h-8">
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(product.id, qty - 1)}
                  aria-label={`Decrease quantity of ${product.name}`}
                  className="w-7 h-8 flex items-center justify-center hover:bg-[#0B3D24] rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-6 text-center text-xs font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCartQty(product.id, Math.min(product.stock, qty + 1))
                  }
                  aria-label={`Increase quantity of ${product.name}`}
                  className="w-7 h-8 flex items-center justify-center hover:bg-[#0B3D24] rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="bg-white">
      {/* Blinkit-Speed Instant Delivery Location, Rotating Search & OTP Login Bar */}
      <section
        aria-label="Grocery search, live location, and AI tools"
        className="border-b border-neutral-200 bg-[#F7F9F7]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* 8-10 Min Live Delivery Location Selector */}
          <button
            type="button"
            data-testid="storefront-live-location-btn"
            onClick={() => void onDetectLiveLocation()}
            disabled={detectingLocation}
            className="h-11 px-3.5 rounded-xl bg-white border border-neutral-200 hover:border-[#115E38] transition-colors inline-flex items-center gap-2.5 text-left shrink-0 cursor-pointer disabled:opacity-60 lg:max-w-[260px]"
          >
            <div className="w-8 h-8 rounded-lg bg-[#F5B700]/20 text-[#0B3D24] flex items-center justify-center shrink-0">
              {detectingLocation ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#115E38]" aria-hidden="true" />
              ) : liveLocation ? (
                <MapPin className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              ) : (
                <Zap className="w-4 h-4 fill-[#F5B700] text-[#0B3D24]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-xs font-extrabold text-[#111814] tracking-tight">
                Delivery in 8 mins
              </p>
              <p className="text-[11px] text-[#526058] font-medium truncate inline-flex items-center gap-1">
                {detectingLocation
                  ? 'Detecting live GPS…'
                  : liveLocation
                    ? `${liveLocation.city}, ${liveLocation.postalCode}`
                    : 'Tap to detect live GPS location'}
              </p>
            </div>
          </button>

          {/* Rotating Instant Search + Speak */}
          <div className="relative flex-1">
            <label htmlFor="grocery-search" className="sr-only">
              Search groceries
            </label>
            <Search
              className="w-4 h-4 text-[#526058] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="grocery-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                language === 'en' ? ROTATING_SEARCH_HINTS[hintIndex] : t.search.placeholder
              }
              className="w-full h-11 pl-10 pr-24 rounded-xl bg-white border border-neutral-200 text-sm text-[#111814] placeholder:text-[#526058]/80 focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-20 top-1/2 -translate-y-1/2 p-1.5 text-[#526058] hover:text-[#111814] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenVoice()}
              aria-label="Search with Voice Assistant"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-2.5 rounded-lg bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.search.speak}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="open-smart-future-btn"
              onClick={onOpenSmartFuture}
              className="flex-1 lg:flex-none h-11 px-3.5 rounded-xl bg-[#EBF5EF] border border-[#BFE3CD] text-xs sm:text-sm font-semibold text-[#0B3D24] hover:bg-[#115E38] hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ScanLine className="w-4 h-4 shrink-0" aria-hidden="true" />
              Smart Vision
            </button>
            <button
              type="button"
              onClick={onOpenChat}
              className="flex-1 lg:flex-none h-11 px-3.5 rounded-xl bg-white border border-neutral-200 text-xs sm:text-sm font-semibold text-[#111814] hover:border-[#115E38] hover:text-[#115E38] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
              {t.search.aiChat}
            </button>
            <button
              type="button"
              data-testid="storefront-login-btn"
              onClick={onAuthAction}
              className={`flex-1 lg:flex-none h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                userProfile
                  ? 'bg-white border border-neutral-200 text-[#111814] hover:border-[#115E38]'
                  : 'bg-[#0B3D24] text-white hover:bg-[#115E38]'
              }`}
            >
              {userProfile ? (
                <User className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
              ) : (
                <Smartphone className="w-4 h-4 text-[#F5B700] shrink-0" aria-hidden="true" />
              )}
              <span className="max-w-[130px] truncate">
                {userProfile ? userProfile.displayName : 'OTP Login'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* VOICE DOST Instant Hero Banner + 3 Quick-Commerce Promo Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#0B3D24] text-white border border-[#115E38]/30">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#F5B700] mb-2.5">
                <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>VOICE DOST EXPRESS · 8–10 MIN INDIAN GROCERY DELIVERY</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-[1.12] [text-wrap:balance] mb-3">
                {t.hero.headline}
              </h1>
              <p className="text-sm sm:text-base text-[#D5F0DF] leading-relaxed max-w-xl">
                {t.hero.subcopy}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="h-11 px-5 rounded-xl bg-[#F5B700] text-[#0B3D24] text-sm font-bold hover:bg-[#ffca2c] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {t.hero.shopNow}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenVoice()}
                className="h-11 px-5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#A7E3BE]" aria-hidden="true" />
                {t.hero.startVoice}
              </button>
              <button
                type="button"
                onClick={onOpenChat}
                className="h-11 px-4 rounded-xl bg-white text-[#0B3D24] hover:bg-[#EBF5EF] text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                ChatGPT Studio
              </button>
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-3 text-xs">
              <div>
                <p className="font-display text-base sm:text-lg font-bold text-white tabular-nums">
                  {t.hero.statDeliveryTitle}
                </p>
                <p className="text-[#A7E3BE]">{t.hero.statDeliverySub}</p>
              </div>
              <div>
                <p
                  data-testid="hero-sku-count"
                  className="font-display text-base sm:text-lg font-bold text-white tabular-nums"
                >
                  {products.length.toLocaleString('en-IN')}+
                </p>
                <p className="text-[#A7E3BE]">{t.hero.statItemsSub}</p>
              </div>
              <div>
                <p className="font-display text-base sm:text-lg font-bold text-white tabular-nums">
                  {t.hero.statFreeTitle}
                </p>
                <p className="text-[#A7E3BE]">{t.hero.statFreeSub}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Fresh red apples, baby spinach, chilled milk bottle, heirloom tomatoes, artisan sourdough bread, and basmati rice arranged on a white marble table"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 text-white">
              <p className="text-[11px] font-semibold text-[#F5B700] mb-0.5">
                {t.hero.bannerCaption}
              </p>
              <p className="font-display text-sm sm:text-base font-semibold leading-snug">
                {t.hero.bannerHint}
              </p>
            </div>
          </div>
        </div>

        {/* 3 Signature VOICE DOST Quick-Promo Cards (Blinkit-style strip, customized for VOICE DOST) */}
        <div
          data-testid="quick-promo-strip"
          className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
        >
          <button
            type="button"
            onClick={() => jumpToCategory('Ice creams')}
            className="text-left rounded-2xl bg-[#FFF6D6] border border-[#F3DC8B] p-4 sm:p-5 hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#8A5A00]">
                Frozen in 8 Mins
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#111814] leading-snug">
                Ice Creams & Chilled Soft Drinks
              </h2>
              <p className="text-xs text-[#526058]">
                Amul, Kwality Wall’s, Havmor, Coke & Thums Up
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-[#0B3D24] text-white flex items-center justify-center shrink-0">
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenChat}
            className="text-left rounded-2xl bg-[#EBF5EF] border border-[#BFE3CD] p-4 sm:p-5 hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#115E38]">
                Only on VOICE DOST
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#111814] leading-snug">
                AI ChatGPT Meal & Budget Planner
              </h2>
              <p className="text-xs text-[#526058]">
                Deep Think tables, recipes & auto-fill cart in 1 chat
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-[#115E38] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!onlyOffers) onToggleOffers();
              scrollToCatalog();
            }}
            className="text-left rounded-2xl bg-[#F3F6FA] border border-[#D4DFEE] p-4 sm:p-5 hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#1D4E89]">
                Fixed Indian MRP ₹
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#111814] leading-snug">
                Daily Store Offers & Zero Fee ₹299+
              </h2>
              <p className="text-xs text-[#526058]">
                Verified Indian prices with instant store savings
              </p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-[#1D4E89] text-white flex items-center justify-center shrink-0">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>

        {/* Blinkit-Style Visual Category Photo Tile Grid (All 11 Categories) */}
        <div className="pt-2">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#111814]">
              Shop by Category
            </h2>
            <button
              type="button"
              onClick={() => jumpToCategory('All')}
              className="text-xs font-semibold text-[#115E38] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all {products.length.toLocaleString('en-IN')}+ items
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            data-testid="visual-category-grid"
            className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2.5"
          >
            {visualCategoryTiles.map((tile) => {
              const active = selectedCategory === tile.category;
              return (
                <button
                  key={tile.category}
                  type="button"
                  onClick={() => jumpToCategory(tile.category)}
                  className={`group rounded-2xl p-2 text-center border transition-all flex flex-col items-center cursor-pointer ${
                    active
                      ? 'bg-[#EBF5EF] border-[#115E38] shadow-xs'
                      : 'bg-[#F8FAF8] border-neutral-200/80 hover:border-[#115E38]/50 hover:bg-white'
                  }`}
                >
                  <div className="w-full aspect-square rounded-xl overflow-hidden bg-white border border-neutral-100 mb-1.5">
                    <ProductVisual
                      imageUrl={tile.imageUrl}
                      alt={t.categories[tile.category]}
                      className="transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[#111814] leading-tight line-clamp-2">
                    {t.categories[tile.category]}
                  </span>
                  <span className="text-[10px] text-[#115E38] font-medium mt-0.5 tabular-nums">
                    From {formatINR(tile.startingPrice)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* VOICE DOST Exclusive Upgrade: Free Delivery Progress + 1-Tap Express Combos */}
      <section
        aria-label="Free delivery progress and 1-tap express combos"
        data-testid="express-combos-strip"
        className="border-t border-neutral-200 bg-[#F4FAF6] py-6"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="bg-white border border-[#DCEEE3] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-[#0B3D24] inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#115E38] fill-[#F5B700]" aria-hidden="true" />
                  {freeDelivery.unlocked
                    ? 'FREE 8-Min Express Delivery Unlocked!'
                    : `Add ${formatINR(freeDelivery.remaining)} more for FREE 8-min delivery`}
                </span>
                <span className="text-[#526058] tabular-nums">
                  {formatINR(cartSubtotal)} / {formatINR(freeDelivery.threshold)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#EBF5EF] overflow-hidden">
                <div
                  className="h-full bg-[#115E38] rounded-full transition-[width] duration-300"
                  style={{ width: `${freeDelivery.percent}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-[#526058] hidden sm:inline">
                1-Tap Express Baskets:
              </span>
              <button
                type="button"
                onClick={() => onOpenVoice('Build a ₹300 daily essentials basket and add to cart')}
                className="h-9 px-3.5 rounded-lg bg-[#0B3D24] text-white text-xs font-semibold hover:bg-[#115E38] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 text-[#F5B700]" aria-hidden="true" />
                Voice Auto-Fill
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {resolvedCombos.map(({ preset, items, total }) => (
              <div
                key={preset.id}
                className="bg-white border border-neutral-200 rounded-2xl p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111814] truncate">{preset.title}</p>
                  <p className="text-[11px] text-[#526058] truncate">{preset.subtitle}</p>
                  <p className="text-xs font-bold text-[#115E38] mt-1 tabular-nums">
                    {items.length} items · {formatINR(total)}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={`express-combo-${preset.id}`}
                  onClick={() => onAddComboToCart(items, preset.title)}
                  className="h-9 px-3 rounded-lg border border-[#115E38] bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                >
                  + Add All
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Blinkit-Style Curated Horizontal Category Shelves */}
      {showQuickShelves && (
        <section
          aria-label="Quick category shelves"
          data-testid="quick-commerce-shelves"
          className="border-t border-neutral-200 bg-white py-8 space-y-8"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#111814]">
                Dairy, Bread & Morning Essentials
              </h2>
              <button
                type="button"
                onClick={() => jumpToCategory('Milk and dairy')}
                className="text-xs sm:text-sm font-semibold text-[#115E38] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                see all
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-3.5 overflow-x-auto pb-2">
              {dairyBakeryShelf.map(renderCompactShelfCard)}
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#111814]">
                Ice Creams & Chilled Soft Drinks
              </h2>
              <button
                type="button"
                onClick={() => jumpToCategory('Ice creams')}
                className="text-xs sm:text-sm font-semibold text-[#115E38] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                see all
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-3.5 overflow-x-auto pb-2">
              {chilledTreatShelf.map(renderCompactShelfCard)}
            </div>
          </div>
        </section>
      )}

      {/* Full Filterable Catalog & Categories Section */}
      <section
        ref={catalogRef}
        id="catalog"
        className="scroll-mt-16 border-t border-neutral-200 bg-[#F7F9F7] py-10 sm:py-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-[#115E38] mb-1">{t.catalog.eyebrow}</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111814]">
                {selectedCategory === 'All'
                  ? onlyOffers
                    ? t.catalog.headingOffers
                    : t.catalog.headingDefault
                  : t.categories[selectedCategory]}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleOffers}
                aria-pressed={onlyOffers}
                className={`h-10 px-4 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  onlyOffers
                    ? 'bg-[#115E38] text-white border-[#115E38]'
                    : 'bg-white text-[#111814] border-neutral-200 hover:border-[#115E38]'
                }`}
              >
                {t.catalog.specialOffers}
              </button>
              <div className="inline-flex items-center gap-2 bg-white border border-neutral-200 rounded-lg px-3 h-10">
                <SlidersHorizontal className="w-4 h-4 text-[#526058]" aria-hidden="true" />
                <label htmlFor="sort-products" className="sr-only">
                  Sort products
                </label>
                <select
                  id="sort-products"
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as SortOption)}
                  className="text-sm text-[#111814] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="featured">{t.catalog.sortFeatured}</option>
                  <option value="price-asc">{t.catalog.sortPriceAsc}</option>
                  <option value="price-desc">{t.catalog.sortPriceDesc}</option>
                  <option value="discount">{t.catalog.sortDiscount}</option>
                </select>
              </div>
            </div>
          </div>

          {/* 11 Grocery Categories Interactive Filter Bar */}
          <div
            role="tablist"
            aria-label="Grocery categories"
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-4 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'All'}
              onClick={() => onSelectCategory('All')}
              className={`h-9 px-3.5 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#115E38] text-white'
                  : 'bg-white text-[#526058] border border-neutral-200 hover:text-[#111814] hover:border-neutral-300'
              }`}
            >
              {t.catalog.allGroceries}
            </button>
            {GROCERY_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(category)}
                  className={`h-9 px-3.5 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#115E38] text-white'
                      : 'bg-white text-[#526058] border border-neutral-200 hover:text-[#111814] hover:border-neutral-300'
                  }`}
                >
                  {t.categories[category]}
                </button>
              );
            })}
          </div>

          {/* Active Search Context */}
          {(searchQuery || selectedCategory !== 'All' || onlyOffers) && (
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6 text-sm text-[#526058]">
              <p className="tabular-nums">
                <span className="font-semibold text-[#111814]">{filteredProducts.length}</span>{' '}
                {searchQuery ? `· “${searchQuery}”` : ''}
                {selectedCategory !== 'All' ? ` · ${t.categories[selectedCategory]}` : ''}
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('All');
                  onSearchChange('');
                  if (onlyOffers) onToggleOffers();
                }}
                className="text-[#115E38] font-medium hover:underline cursor-pointer"
              >
                {t.catalog.resetFilters}
              </button>
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-12 text-center">
              <p className="font-display text-xl font-semibold text-[#111814] mb-2">
                {t.catalog.noMatchTitle}
              </p>
              <p className="text-sm text-[#526058] mb-5">{t.catalog.noMatchSub}</p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('All');
                    onSearchChange('');
                    if (onlyOffers) onToggleOffers();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#115E38] text-white text-sm font-medium hover:bg-[#0B3D24] transition-colors cursor-pointer"
                >
                  {t.catalog.showAll}
                </button>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="px-4 py-2 rounded-lg border border-neutral-200 bg-white text-sm font-medium text-[#111814] hover:border-[#115E38] cursor-pointer"
                >
                  {t.catalog.askAi}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526058]">
                <p data-testid="catalog-showing-count" className="tabular-nums">
                  Showing <strong className="text-[#111814]">{displayedProducts.length}</strong> of{' '}
                  <strong className="text-[#111814]">
                    {filteredProducts.length.toLocaleString('en-IN')}
                  </strong>{' '}
                  products · Only Indian ₹ Fixed MRP with Special Offers
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {displayedProducts.map((product) => {
                  const qty = getCartQty(product.id);
                  const isWishlisted = wishlistIds.includes(product.id);
                  const pricing = formatIndianPriceBreakdown(product.price, product.mrp);
                  const outOfStock = product.stock <= 0;

                  return (
                    <article
                      key={product.id}
                      className="group bg-white border border-neutral-200/90 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="relative aspect-square bg-[#F9FAF9] overflow-hidden border-b border-neutral-100">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          aria-label={`View details for ${product.name}`}
                          className="w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#115E38]"
                        >
                          <ProductVisual
                            imageUrl={product.imageUrl}
                            alt={product.name}
                            className="transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product.id)}
                          aria-label={
                            isWishlisted
                              ? `Remove ${product.name} from wishlist`
                              : `Save ${product.name} to wishlist`
                          }
                          aria-pressed={isWishlisted}
                          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-neutral-200/80 flex items-center justify-center text-[#526058] hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`}
                          />
                        </button>
                      </div>

                      <div className="p-4 flex flex-col flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#526058] mb-1.5">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#111814] bg-[#F4F7F4] px-1.5 py-0.5 rounded shrink-0">
                            <Clock className="w-3 h-3 text-[#115E38]" aria-hidden="true" />
                            8 MINS
                          </span>
                          <span className="truncate">{product.unit}</span>
                          {pricing.discountPercent > 0 && (
                            <span className="text-[#115E38] font-semibold shrink-0 tabular-nums">
                              {pricing.discountPercent}
                              {t.catalog.offSuffix}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left font-semibold text-[15px] text-[#111814] hover:text-[#115E38] transition-colors line-clamp-1 mb-1 cursor-pointer"
                        >
                          {product.name}
                        </button>

                        <p className="text-xs text-[#526058] line-clamp-2 mb-4 flex-1">
                          {product.description}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-100">
                          <div>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-base font-bold text-[#111814] tabular-nums">
                                {pricing.priceFormatted}
                              </span>
                              {pricing.savings > 0 && (
                                <span className="text-xs text-[#526058] line-through tabular-nums">
                                  {t.catalog.mrpLabel} {pricing.mrpFormatted}
                                </span>
                              )}
                            </div>
                            {outOfStock ? (
                              <span className="text-[11px] font-medium text-red-700">
                                {t.catalog.outOfStock}
                              </span>
                            ) : pricing.savings > 0 ? (
                              <span className="text-[11px] font-medium text-[#115E38] tabular-nums">
                                {t.catalog.savePrefix} {pricing.savingsFormatted}
                              </span>
                            ) : product.stock <= 10 ? (
                              <span className="text-[11px] font-medium text-amber-700 tabular-nums">
                                {t.catalog.onlyLeftPrefix} {product.stock} {t.catalog.onlyLeftSuffix}
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#526058]">{t.catalog.inStock}</span>
                            )}
                          </div>

                          {outOfStock ? (
                            <button
                              type="button"
                              disabled
                              className="h-9 px-3.5 rounded-lg bg-neutral-100 text-neutral-400 text-xs font-semibold cursor-not-allowed"
                            >
                              {t.catalog.soldOut}
                            </button>
                          ) : qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => onAddToCart(product, 1)}
                              aria-label={`Add ${product.name} to cart`}
                              className="h-9 px-4 rounded-lg border border-[#115E38] bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {t.catalog.addBtn}
                            </button>
                          ) : (
                            <div className="inline-flex items-center rounded-lg bg-[#115E38] text-white h-9">
                              <button
                                type="button"
                                onClick={() => onUpdateCartQty(product.id, qty - 1)}
                                aria-label={`Decrease quantity of ${product.name}`}
                                className="w-8 h-9 flex items-center justify-center hover:bg-[#0B3D24] rounded-l-lg transition-colors cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span
                                className="w-7 text-center text-xs font-semibold tabular-nums"
                                aria-label={`${qty} of ${product.name} in cart`}
                              >
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCartQty(product.id, Math.min(product.stock, qty + 1))
                                }
                                aria-label={`Increase quantity of ${product.name}`}
                                className="w-8 h-9 flex items-center justify-center hover:bg-[#0B3D24] rounded-r-lg transition-colors cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              {remainingCount > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                  <button
                    type="button"
                    data-testid="load-more-products-btn"
                    onClick={() => setVisibleCount((prev) => prev + 36)}
                    className="h-11 px-6 rounded-xl bg-white border border-[#115E38] text-[#115E38] hover:bg-[#115E38] hover:text-white text-sm font-semibold transition-colors cursor-pointer tabular-nums"
                  >
                    Load More Products (+{Math.min(36, remainingCount)} of{' '}
                    {remainingCount.toLocaleString('en-IN')} left)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Voice & AI Assistant Editorial Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#0B3D24] text-white rounded-2xl p-8 sm:p-10">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#A7E3BE] tracking-[0.06em] mb-2">
              {t.voiceStrip.eyebrow}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold [text-wrap:balance] mb-3">
              {t.voiceStrip.heading}
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl mb-6">
              {t.voiceStrip.subcopy}
            </p>
            <div className="flex flex-wrap gap-2.5">
              {t.voiceModal.sampleCommands.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onOpenVoice(cmd)}
                  className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs sm:text-sm text-white transition-colors cursor-pointer text-left"
                >
                  “{cmd}”
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="button"
              onClick={() => onOpenVoice()}
              className="w-full py-3.5 px-5 rounded-xl bg-white text-[#0B3D24] font-semibold text-sm hover:bg-[#EBF5EF] transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Mic className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              {t.voiceStrip.openVoice}
            </button>
            <button
              type="button"
              onClick={onOpenChat}
              className="w-full py-3.5 px-5 rounded-xl border border-white/25 bg-white/5 text-white font-semibold text-sm hover:bg-white/15 transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#A7E3BE]" aria-hidden="true" />
              {t.voiceStrip.openChat}
            </button>
          </div>
        </div>
      </section>

      {/* Clean Quiet Footer with Live App, GitHub & Sync Actions */}
      <footer className="border-t border-neutral-200 bg-white pb-20 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-sm text-[#526058]">
          <div>
            <p className="font-display font-bold text-[#111814]">VOICE DOST</p>
            <p className="text-xs mt-0.5">{t.footer.tagline}</p>
            <p className="text-xs mt-1">{t.footer.note}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="footer-github-live-btn"
              onClick={onOpenShareAndSync}
              className="h-9 px-3.5 rounded-lg border border-neutral-200 bg-[#F7F9F7] hover:border-[#115E38] hover:text-[#115E38] text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
              GitHub & Live App Link
            </button>
            <button
              type="button"
              data-testid="footer-sync-btn"
              onClick={onOpenShareAndSync}
              className="h-9 px-3.5 rounded-lg bg-[#EBF5EF] border border-[#BFE3CD] hover:bg-[#DCF0E4] text-xs font-semibold text-[#0B3D24] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
              App Sync
            </button>
            <button
              type="button"
              onClick={onOpenShareAndSync}
              aria-label="Open shareable live app link"
              className="h-9 px-3 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              Live Link
            </button>
          </div>
        </div>
      </footer>

      {/* Blinkit-Style Floating Cart Pill Bar (bottom-left so it never overlaps AI Full Control FAB) */}
      {cartCount > 0 && (
        <div
          data-testid="floating-cart-bar"
          className="fixed left-4 sm:left-6 bottom-5 z-30 max-w-[calc(100vw-11.5rem)] sm:max-w-sm"
        >
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full px-4 py-3 rounded-2xl bg-[#115E38] hover:bg-[#0B3D24] text-white shadow-xl border border-white/15 flex items-center justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-[#F5B700]" aria-hidden="true" />
              </div>
              <div className="text-left leading-tight min-w-0">
                <p className="text-xs font-bold tabular-nums truncate">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatINR(cartSubtotal)}
                </p>
                <p className="text-[11px] text-[#A7E3BE] truncate">
                  {freeDelivery.unlocked
                    ? 'FREE 8-min delivery'
                    : `+${formatINR(freeDelivery.remaining)} for free delivery`}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
              View Cart
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
