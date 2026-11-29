import {
  ActivePage,
  CartItem,
  GROCERY_CATEGORIES,
  GroceryCategory,
  PaymentMethod,
  Product,
  SmartFutureTab,
  SortOption,
  VoiceAction,
} from '../types';

export const FREE_DELIVERY_THRESHOLD = 299;
export const STANDARD_DELIVERY_FEE = 25;

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  savings: number;
  deliveryFee: number;
  freeDeliveryRemaining: number;
  total: number;
}

export function calculateCartTotals(items: CartItem[]): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  let mrpTotal = 0;

  for (const entry of items) {
    const qty = Math.max(0, Math.floor(entry.quantity));
    if (qty === 0) continue;
    itemCount += qty;
    subtotal += entry.product.price * qty;
    mrpTotal += Math.max(entry.product.mrp, entry.product.price) * qty;
  }

  const savings = Math.max(0, mrpTotal - subtotal);
  const deliveryFee =
    subtotal === 0 ? 0 : subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const freeDeliveryRemaining =
    subtotal === 0 ? FREE_DELIVERY_THRESHOLD : Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const total = subtotal + deliveryFee;

  return {
    itemCount,
    subtotal,
    mrpTotal,
    savings,
    deliveryFee,
    freeDeliveryRemaining,
    total,
  };
}

export function getDiscountPercent(price: number, mrp: number): number {
  if (mrp <= 0 || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export interface ProductFilterOptions {
  category: GroceryCategory | 'All';
  searchQuery: string;
  onlyOffers?: boolean;
  onlyPopular?: boolean;
  sortBy?: SortOption;
}

/**
 * Extracts a normalized product-type signature so pack/brand editions of the same base item
 * (e.g. "(Family Pack)", "(Super Saver)", "(Select Edition)") are never clustered together.
 */
export function getProductTypeSignature(product: Product): string {
  const stripped = product.name
    .toLowerCase()
    .replace(/\((family pack|select edition|super saver|value pack|pack of \d+)\)/g, '')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = stripped.split(' ').filter((w) => w.length > 2);
  // Drop leading brand token when name has >= 3 meaningful words so cross-brand editions share type key
  const coreWords = words.length >= 3 ? words.slice(1, 4) : words.slice(0, 3);
  return `${product.category.toLowerCase()}::${coreWords.join('-')}`;
}

/**
 * Orders featured products so shoppers immediately see maximum product-type & photo diversity:
 * Pass 1: Round-robin across categories picking ONLY unseen photos AND unseen product types.
 * Pass 2: Round-robin across categories picking ONLY unseen product types (so every single
 *         category tab shows 28+ genuinely different types of products before any pack edition repeats).
 * Pass 3: Round-robin remaining pack/brand editions evenly across aisles.
 */
export function diversifyFeaturedProducts(items: Product[]): Product[] {
  if (items.length <= 1) return [...items];

  const baseOrder = [...items].sort((a, b) => {
    if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
    const aIsEdition = /\((Family Pack|Select Edition|Super Saver)\)/.test(a.name);
    const bIsEdition = /\((Family Pack|Select Edition|Super Saver)\)/.test(b.name);
    if (aIsEdition !== bIsEdition) return aIsEdition ? 1 : -1;
    if (a.isSpecialOffer !== b.isSpecialOffer) return a.isSpecialOffer ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const byCategory = new Map<string, Product[]>();
  for (const item of baseOrder) {
    const bucket = byCategory.get(item.category);
    if (bucket) {
      bucket.push(item);
    } else {
      byCategory.set(item.category, [item]);
    }
  }

  const orderedCategories = [
    ...GROCERY_CATEGORIES.filter((cat) => byCategory.has(cat)),
    ...Array.from(byCategory.keys()).filter(
      (cat) => !(GROCERY_CATEGORIES as readonly string[]).includes(cat)
    ),
  ];

  const result: Product[] = [];
  const usedIds = new Set<string>();
  const usedImages = new Set<string>();
  const usedTypes = new Set<string>();

  // Pass 1: Round-robin across categories picking ONLY distinct photos + distinct product types
  let progress = true;
  while (progress) {
    progress = false;
    for (const cat of orderedCategories) {
      const bucket = byCategory.get(cat);
      if (!bucket) continue;
      const nextUnique = bucket.find(
        (p) =>
          !usedIds.has(p.id) &&
          !usedImages.has(p.imageUrl) &&
          !usedTypes.has(getProductTypeSignature(p))
      );
      if (nextUnique) {
        result.push(nextUnique);
        usedIds.add(nextUnique.id);
        usedImages.add(nextUnique.imageUrl);
        usedTypes.add(getProductTypeSignature(nextUnique));
        progress = true;
      }
    }
  }

  // Pass 2: Round-robin picking ALL remaining distinct product types (zero repeat types!)
  let uniqueTypeProgress = true;
  while (uniqueTypeProgress) {
    uniqueTypeProgress = false;
    for (const cat of orderedCategories) {
      const bucket = byCategory.get(cat);
      if (!bucket) continue;
      const nextDistinctType = bucket.find(
        (p) => !usedIds.has(p.id) && !usedTypes.has(getProductTypeSignature(p))
      );
      if (nextDistinctType) {
        result.push(nextDistinctType);
        usedIds.add(nextDistinctType.id);
        usedTypes.add(getProductTypeSignature(nextDistinctType));
        uniqueTypeProgress = true;
      }
    }
  }

  // Pass 3: Round-robin remaining brand/pack editions evenly across aisles
  let more = true;
  while (more) {
    more = false;
    for (const cat of orderedCategories) {
      const bucket = byCategory.get(cat);
      if (!bucket) continue;
      const next = bucket.find((p) => !usedIds.has(p.id));
      if (next) {
        result.push(next);
        usedIds.add(next.id);
        more = true;
      }
    }
  }

  return result;
}

export function filterAndSortProducts(
  products: Product[],
  options: ProductFilterOptions
): Product[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (options.category !== 'All' && product.category !== options.category) {
      return false;
    }
    if (options.onlyOffers && !product.isSpecialOffer) {
      return false;
    }
    if (options.onlyPopular && !product.isPopular) {
      return false;
    }
    if (query) {
      const haystack = `${product.name} ${product.category} ${product.description} ${product.unit}`.toLowerCase();
      return haystack.includes(query);
    }
    return true;
  });

  switch (options.sortBy) {
    case 'price-asc':
      return [...filtered].sort((a, b) => a.price - b.price);
    case 'price-desc':
      return [...filtered].sort((a, b) => b.price - a.price);
    case 'discount':
      return [...filtered].sort(
        (a, b) => getDiscountPercent(b.price, b.mrp) - getDiscountPercent(a.price, a.mrp)
      );
    case 'featured':
    default:
      return diversifyFeaturedProducts(filtered);
  }
}

export function findCheapestProduct(products: Product[], searchTerm: string): Product | null {
  const query = searchTerm.trim().toLowerCase();
  const inStock = products.filter((p) => p.stock > 0);
  if (inStock.length === 0) return null;
  if (!query) {
    return [...inStock].sort((a, b) => a.price - b.price)[0];
  }

  const nameMatches = inStock.filter((p) => p.name.toLowerCase().includes(query));
  if (nameMatches.length > 0) {
    return [...nameMatches].sort((a, b) => a.price - b.price)[0];
  }

  const broadMatches = inStock.filter((p) =>
    `${p.category} ${p.description}`.toLowerCase().includes(query)
  );
  if (broadMatches.length === 0) return null;
  return [...broadMatches].sort((a, b) => a.price - b.price)[0];
}

export function matchCategoryName(input: string): GroceryCategory | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  for (const cat of GROCERY_CATEGORIES) {
    if (cat.toLowerCase() === normalized || cat.toLowerCase().includes(normalized) || normalized.includes(cat.toLowerCase())) {
      return cat;
    }
  }
  if (
    normalized.includes('ice cream') ||
    normalized.includes('ice-cream') ||
    normalized.includes('icecream') ||
    normalized.includes('kulfi') ||
    normalized.includes('cornetto') ||
    normalized.includes('magnum') ||
    normalized.includes('cassata') ||
    normalized.includes('gelato') ||
    normalized.includes('आइसक्रीम') ||
    normalized.includes('आईस्क्रीम') ||
    normalized.includes('ఐస్ క్రీమ్') ||
    normalized.includes('ஐஸ்கிரீம்') ||
    normalized.includes('ಐಸ್ ಕ್ರೀಮ್')
  ) {
    return 'Ice creams';
  }
  if (
    normalized.includes('soft drink') ||
    normalized.includes('cold drink') ||
    normalized.includes('cola') ||
    normalized.includes('soda') ||
    normalized.includes('thums up') ||
    normalized.includes('pepsi') ||
    normalized.includes('sprite') ||
    normalized.includes('fanta') ||
    normalized.includes('limca') ||
    normalized.includes('red bull') ||
    normalized.includes('सॉफ्ट ड्रिंक') ||
    normalized.includes('సాఫ్ట్ డ్రింక్') ||
    normalized.includes('குளிர்பான') ||
    normalized.includes('ಸಾಫ್ಟ್ ಡ್ರಿಂಕ್')
  ) {
    return 'Soft drinks';
  }
  if (normalized.includes('dairy') || normalized.includes('milk') || normalized.includes('दूध') || normalized.includes('పాలు') || normalized.includes('பால்') || normalized.includes('ಹಾಲು')) return 'Milk and dairy';
  if (normalized.includes('rice') || normalized.includes('grain') || normalized.includes('dal') || normalized.includes('चावल') || normalized.includes('तांदूळ') || normalized.includes('బియ్యం') || normalized.includes('அரிசி') || normalized.includes('ಅಕ್ಕಿ')) return 'Rice and grains';
  if (normalized.includes('bakery') || normalized.includes('bread') || normalized.includes('बेकरी') || normalized.includes('బేకరీ') || normalized.includes('பேக்கரி') || normalized.includes('ಬೇಕರಿ')) return 'Bakery products';
  if (normalized.includes('drink') || normalized.includes('juice') || normalized.includes('tea') || normalized.includes('पेय') || normalized.includes('పానీయ') || normalized.includes('பான') || normalized.includes('ಪಾನೀಯ')) return 'Beverages';
  if (normalized.includes('clean') || normalized.includes('household') || normalized.includes('घरेलू') || normalized.includes('घरगुती') || normalized.includes('గృహ') || normalized.includes('வீட்டு') || normalized.includes('ಗೃಹ')) return 'Household essentials';
  if (normalized.includes('care') || normalized.includes('soap') || normalized.includes('face') || normalized.includes('पर्सनल') || normalized.includes('వ్యక్తిగత') || normalized.includes('தனிப்பட்ட') || normalized.includes('ವೈಯಕ್ತಿಕ')) return 'Personal care';
  if (normalized.includes('veggie') || normalized.includes('veg') || normalized.includes('सब्ज़') || normalized.includes('सब्ज') || normalized.includes('भाज्या') || normalized.includes('కూరగాయ') || normalized.includes('காய்கறி') || normalized.includes('ತರಕಾರಿ')) return 'Vegetables';
  if (normalized.includes('fruit') || normalized.includes('फल') || normalized.includes('फळे') || normalized.includes('పండ్లు') || normalized.includes('பழ') || normalized.includes('ಹಣ್ಣು')) return 'Fruits';
  if (normalized.includes('snack') || normalized.includes('स्नैक्स') || normalized.includes('स्नॅक्स') || normalized.includes('స్నాక్స్') || normalized.includes('தின்பண்ட') || normalized.includes('ತಿಂಡಿ')) return 'Snacks';
  return null;
}

export interface ProductInput {
  name: string;
  category: string;
  description: string;
  unit: string;
  price: number;
  mrp: number;
  stock: number;
}

export function validateProductInput(input: ProductInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const desc = input.description.trim();
  const unit = input.unit.trim();

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Product name must be between 2 and 120 characters.';
  }
  if (!GROCERY_CATEGORIES.includes(input.category as GroceryCategory)) {
    errors.category = 'Please choose a valid grocery category.';
  }
  if (desc.length < 5 || desc.length > 600) {
    errors.description = 'Description must be between 5 and 600 characters.';
  }
  if (unit.length < 1 || unit.length > 40) {
    errors.unit = 'Unit (e.g. 1 kg, 500 ml) is required.';
  }
  if (!Number.isFinite(input.price) || input.price <= 0 || input.price > 100000) {
    errors.price = 'Price must be greater than ₹0.';
  }
  if (!Number.isFinite(input.mrp) || input.mrp < input.price || input.mrp > 150000) {
    errors.mrp = 'MRP must be greater than or equal to the selling price.';
  }
  if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > 100000) {
    errors.stock = 'Stock must be a whole number of 0 or more.';
  }
  return errors;
}

export interface AddressInput {
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
}

export function validateAddressInput(input: AddressInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.label.trim().length < 1 || input.label.trim().length > 40) {
    errors.label = 'Label is required (e.g. Home, Work).';
  }
  if (input.recipientName.trim().length < 2 || input.recipientName.trim().length > 100) {
    errors.recipientName = 'Recipient name must be at least 2 characters.';
  }
  const phoneDigits = input.phone.replace(/[^\d+]/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 24) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (input.street.trim().length < 4 || input.street.trim().length > 240) {
    errors.street = 'Enter a complete street address (at least 4 characters).';
  }
  if (input.city.trim().length < 2 || input.city.trim().length > 80) {
    errors.city = 'City is required.';
  }
  if (input.postalCode.trim().length < 4 || input.postalCode.trim().length > 16) {
    errors.postalCode = 'Enter a valid postal/PIN code.';
  }
  return errors;
}

export interface PaymentValidationInput {
  method: PaymentMethod;
  upiId?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
}

export function validatePaymentDetails(input: PaymentValidationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.method === 'UPI') {
    const upi = (input.upiId ?? '').trim();
    if (!/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,32}$/.test(upi)) {
      errors.upiId = 'Enter a valid UPI ID (e.g. name@okaxis or mobile@upi).';
    }
  } else if (input.method === 'Online Payment') {
    const digits = (input.cardNumber ?? '').replace(/\s+/g, '');
    if (!/^\d{16}$/.test(digits)) {
      errors.cardNumber = 'Enter a valid 16-digit card number.';
    }
    const expiry = (input.cardExpiry ?? '').trim();
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      errors.cardExpiry = 'Use MM/YY format.';
    }
    const cvv = (input.cardCvv ?? '').trim();
    if (!/^\d{3,4}$/.test(cvv)) {
      errors.cardCvv = 'Enter a 3 or 4 digit CVV.';
    }
  }
  return errors;
}

export interface VoiceActionOutcome {
  addedProducts: { product: Product; quantity: number }[];
  updatedCartQuantities: { product: Product; quantity: number }[];
  removedProducts: Product[];
  clearCart: boolean;
  wishlistToggles: Product[];
  selectedCategory: GroceryCategory | 'All' | null;
  searchQuery: string | null;
  sortBy: SortOption | null;
  onlyOffers: boolean | null;
  resetFilters: boolean;
  cheapestMatch: Product | null;
  openProduct: Product | null;
  navigatePage: ActivePage | null;
  openCart: boolean;
  closeCart: boolean;
  openCheckout: boolean;
  openSmartFutureTab: SmartFutureTab | null;
  openShareSync: boolean;
  languageCode: string | null;
  voiceName: string | null;
  detectLiveLocation: boolean;
  placeOrderRequest: {
    paymentMethod?: PaymentMethod;
    customerPhone?: string;
    notes?: string;
  } | null;
}

const VALID_SORT_OPTIONS: SortOption[] = ['featured', 'price-asc', 'price-desc', 'discount'];
const VALID_PAGES: ActivePage[] = ['shop', 'account', 'admin'];
const VALID_SMART_TABS: SmartFutureTab[] = ['vision', 'autopilot', 'budget', 'nutrition'];
const VALID_VOICES = ['Kore', 'Fenrir', 'Puck', 'Zephyr', 'Charon'];

export function resolveVoiceActions(
  actions: VoiceAction[],
  products: Product[]
): VoiceActionOutcome {
  const outcome: VoiceActionOutcome = {
    addedProducts: [],
    updatedCartQuantities: [],
    removedProducts: [],
    clearCart: false,
    wishlistToggles: [],
    selectedCategory: null,
    searchQuery: null,
    sortBy: null,
    onlyOffers: null,
    resetFilters: false,
    cheapestMatch: null,
    openProduct: null,
    navigatePage: null,
    openCart: false,
    closeCart: false,
    openCheckout: false,
    openSmartFutureTab: null,
    openShareSync: false,
    languageCode: null,
    voiceName: null,
    detectLiveLocation: false,
    placeOrderRequest: null,
  };

  for (const action of actions) {
    if (action.type === 'ADD_TO_CART') {
      const product = products.find((p) => p.id === action.productId);
      if (product && product.stock > 0) {
        const qty = Math.min(product.stock, Math.max(1, Math.floor(action.quantity ?? 1)));
        outcome.addedProducts.push({ product, quantity: qty });
      }
    } else if (action.type === 'UPDATE_CART_QTY') {
      const product = products.find((p) => p.id === action.productId);
      if (product && typeof action.quantity === 'number') {
        const qty = Math.min(product.stock, Math.max(0, Math.floor(action.quantity)));
        outcome.updatedCartQuantities.push({ product, quantity: qty });
      }
    } else if (action.type === 'REMOVE_FROM_CART') {
      const product = products.find((p) => p.id === action.productId);
      if (product) {
        outcome.removedProducts.push(product);
      }
    } else if (action.type === 'CLEAR_CART') {
      outcome.clearCart = true;
    } else if (action.type === 'TOGGLE_WISHLIST') {
      const product = products.find((p) => p.id === action.productId);
      if (product) {
        outcome.wishlistToggles.push(product);
      }
    } else if (action.type === 'FILTER_CATEGORY' && action.category) {
      if (action.category.trim().toLowerCase() === 'all') {
        outcome.selectedCategory = 'All';
      } else {
        const matched = matchCategoryName(action.category);
        if (matched) {
          outcome.selectedCategory = matched;
        }
      }
    } else if (action.type === 'SEARCH' && action.searchQuery) {
      outcome.searchQuery = action.searchQuery.trim();
    } else if (action.type === 'SET_SORT' && action.sortBy && VALID_SORT_OPTIONS.includes(action.sortBy)) {
      outcome.sortBy = action.sortBy;
    } else if (action.type === 'TOGGLE_OFFERS') {
      outcome.onlyOffers = typeof action.onlyOffers === 'boolean' ? action.onlyOffers : true;
    } else if (action.type === 'RESET_FILTERS') {
      outcome.resetFilters = true;
    } else if (action.type === 'FIND_CHEAPEST') {
      const term = action.searchQuery || '';
      const cheapest = findCheapestProduct(products, term);
      if (cheapest) {
        outcome.cheapestMatch = cheapest;
        outcome.searchQuery = term || cheapest.name;
      }
    } else if (action.type === 'OPEN_PRODUCT' && action.productId) {
      const product = products.find((p) => p.id === action.productId);
      if (product) {
        outcome.openProduct = product;
      }
    } else if (action.type === 'NAVIGATE_PAGE' && action.page && VALID_PAGES.includes(action.page)) {
      outcome.navigatePage = action.page;
    } else if (action.type === 'OPEN_CART') {
      outcome.openCart = true;
      outcome.closeCart = false;
    } else if (action.type === 'CLOSE_CART') {
      outcome.closeCart = true;
      outcome.openCart = false;
    } else if (action.type === 'OPEN_CHECKOUT') {
      outcome.openCheckout = true;
    } else if (action.type === 'OPEN_SMART_FUTURE') {
      outcome.openSmartFutureTab =
        action.smartTab && VALID_SMART_TABS.includes(action.smartTab) ? action.smartTab : 'vision';
    } else if (action.type === 'OPEN_SHARE_SYNC') {
      outcome.openShareSync = true;
    } else if (action.type === 'SET_LANGUAGE' && action.languageCode) {
      outcome.languageCode = action.languageCode.trim().toLowerCase();
    } else if (action.type === 'SET_AI_VOICE' && action.voiceName) {
      const matchedVoice = VALID_VOICES.find(
        (v) => v.toLowerCase() === action.voiceName!.trim().toLowerCase()
      );
      if (matchedVoice) {
        outcome.voiceName = matchedVoice;
      }
    } else if (action.type === 'DETECT_LIVE_LOCATION') {
      outcome.detectLiveLocation = true;
    } else if (action.type === 'PLACE_ORDER_WITH_PAYMENT_LINK') {
      outcome.detectLiveLocation = true;
      outcome.placeOrderRequest = {
        paymentMethod: action.paymentMethod || 'UPI',
        customerPhone: action.customerPhone,
        notes: action.notes,
      };
    }
  }

  return outcome;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export interface IndianPriceBreakdown {
  priceFormatted: string;
  mrpFormatted: string;
  savings: number;
  savingsFormatted: string;
  discountPercent: number;
}

export function formatIndianPriceBreakdown(price: number, mrp: number): IndianPriceBreakdown {
  const safePrice = Math.max(0, Math.round(price));
  const safeMrp = Math.max(safePrice, Math.round(mrp));
  const savings = Math.max(0, safeMrp - safePrice);
  const discountPercent = getDiscountPercent(safePrice, safeMrp);
  return {
    priceFormatted: formatINR(safePrice),
    mrpFormatted: formatINR(safeMrp),
    savings,
    savingsFormatted: formatINR(savings),
    discountPercent,
  };
}
