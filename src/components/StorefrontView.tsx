import { useEffect, useState } from 'react';
import {
  ArrowRight,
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
  SlidersHorizontal,
  User,
  X,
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
import { formatIndianPriceBreakdown } from '../utils/groceryEngine';
import { getTranslations, LanguageCode } from '../utils/i18n';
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
  onUpdateCartQty: (productId: string, qty: number) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenVoice: (prefillPrompt?: string) => void;
  onOpenChat: () => void;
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
  onUpdateCartQty,
  onToggleWishlist,
  onSelectProduct,
  onOpenVoice,
  onOpenChat,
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

  useEffect(() => {
    setVisibleCount(24);
  }, [selectedCategory, searchQuery, onlyOffers, sortBy]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredProducts.length - displayedProducts.length);

  const getCartQty = (productId: string) =>
    cartItems.find((i) => i.product.id === productId)?.quantity ?? 0;

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-white">
      {/* Storefront Search, Live GPS Location & Quick Action Bar */}
      <section
        aria-label="Grocery search, live location, and AI tools"
        className="border-b border-neutral-200 bg-[#F7F9F7]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Blinkit/Instamart-style 10-Min Live Delivery Location Selector */}
          <button
            type="button"
            data-testid="storefront-live-location-btn"
            onClick={() => void onDetectLiveLocation()}
            disabled={detectingLocation}
            className="h-11 px-3.5 rounded-lg bg-white border border-neutral-200 hover:border-[#115E38] transition-colors inline-flex items-center gap-2.5 text-left shrink-0 cursor-pointer disabled:opacity-60 lg:max-w-[250px]"
          >
            <div className="w-7 h-7 rounded-md bg-[#EBF5EF] text-[#115E38] flex items-center justify-center shrink-0">
              {detectingLocation ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : liveLocation ? (
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[11px] font-bold text-[#115E38] tracking-tight">
                Delivery in 10 mins
              </p>
              <p className="text-xs text-[#111814] font-medium truncate">
                {detectingLocation
                  ? 'Detecting live GPS…'
                  : liveLocation
                    ? `${liveLocation.city}, ${liveLocation.postalCode}`
                    : 'Detect live GPS location'}
              </p>
            </div>
          </button>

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
              placeholder={t.search.placeholder}
              className="w-full h-11 pl-10 pr-24 rounded-lg bg-white border border-neutral-200 text-sm text-[#111814] placeholder:text-[#526058]/80 focus:outline-none focus:border-[#115E38] focus:ring-2 focus:ring-[#115E38]/15"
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
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 px-2.5 rounded-md bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white transition-colors inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.search.speak}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="open-smart-future-btn"
              onClick={onOpenSmartFuture}
              className="flex-1 lg:flex-none h-11 px-3.5 rounded-lg bg-[#EBF5EF] border border-[#BFE3CD] text-sm font-semibold text-[#0B3D24] hover:bg-[#115E38] hover:text-white transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ScanLine className="w-4 h-4 shrink-0" aria-hidden="true" />
              Smart Vision AI
            </button>
            <button
              type="button"
              onClick={onOpenChat}
              className="flex-1 lg:flex-none h-11 px-4 rounded-lg bg-white border border-neutral-200 text-sm font-medium text-[#111814] hover:border-[#115E38] hover:text-[#115E38] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              {t.search.aiChat}
            </button>
            <button
              type="button"
              onClick={onAuthAction}
              className="flex-1 lg:flex-none h-11 px-4 rounded-lg bg-white border border-neutral-200 text-sm font-medium text-[#111814] hover:border-[#115E38] hover:text-[#115E38] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <User className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
              <span className="max-w-[140px] truncate">
                {userProfile ? userProfile.displayName : t.search.signInSignUp}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Hero Section (Split 2-column balanced stretch) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-12 sm:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-[0.06em] text-[#115E38] mb-3">
                {t.hero.eyebrow}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#111814] leading-[1.1] [text-wrap:balance] mb-5">
                {t.hero.headline}
              </h1>
              <p className="text-base text-[#526058] leading-relaxed max-w-xl mb-7">
                {t.hero.subcopy}
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-8">
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="h-12 px-6 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
                >
                  {t.hero.shopNow}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVoice()}
                  className="h-12 px-6 rounded-lg bg-[#EBF5EF] text-[#0B3D24] text-sm font-semibold hover:bg-[#DCEEE3] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
                >
                  <Mic className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                  {t.hero.startVoice}
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-neutral-200 grid grid-cols-3 gap-3 sm:gap-4">
              <div>
                <p className="font-display text-base sm:text-xl font-bold text-[#111814] tabular-nums whitespace-nowrap">
                  {t.hero.statDeliveryTitle}
                </p>
                <p className="text-xs text-[#526058] mt-0.5">{t.hero.statDeliverySub}</p>
              </div>
              <div>
                <p
                  data-testid="hero-sku-count"
                  className="font-display text-base sm:text-xl font-bold text-[#111814] tabular-nums whitespace-nowrap"
                >
                  {products.length.toLocaleString('en-IN')}+
                </p>
                <p className="text-xs text-[#526058] mt-0.5">{t.hero.statItemsSub}</p>
              </div>
              <div>
                <p className="font-display text-base sm:text-xl font-bold text-[#111814] tabular-nums whitespace-nowrap">
                  {t.hero.statFreeTitle}
                </p>
                <p className="text-xs text-[#526058] mt-0.5">{t.hero.statFreeSub}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden bg-[#F7F9F7] border border-neutral-200/80">
              <img
                src={HERO_BANNER_IMAGE}
                alt="Fresh red apples, baby spinach, chilled milk bottle, heirloom tomatoes, artisan sourdough bread, and basmati rice arranged on a white marble table"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6 text-white">
                <p className="text-xs font-medium text-white/85 mb-1">{t.hero.bannerCaption}</p>
                <p className="font-display text-lg sm:text-xl font-semibold">
                  {t.hero.bannerHint}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog & Categories Section */}
      <section
        ref={catalogRef}
        id="catalog"
        className="scroll-mt-16 border-t border-neutral-200 bg-[#F7F9F7] py-10 sm:py-14"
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

          {/* 9 Grocery Categories Interactive Filter Bar */}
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
                  <strong className="text-[#111814]">{filteredProducts.length.toLocaleString('en-IN')}</strong>{' '}
                  products · Only Indian ₹ Fixed MRP with Special Offers
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
                          10 MINS
                        </span>
                        <span className="truncate">
                          {product.unit}
                        </span>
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
                            className="h-9 px-4 rounded-lg border border-[#115E38] bg-[#EBF5EF] text-[#115E38] hover:bg-[#115E38] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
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
                    Load More Products (+{Math.min(36, remainingCount)} of {remainingCount.toLocaleString('en-IN')} left)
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
      <footer className="border-t border-neutral-200 bg-white">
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
    </div>
  );
}
