export const GROCERY_CATEGORIES = [
  'Fruits',
  'Vegetables',
  'Milk and dairy',
  'Ice creams',
  'Soft drinks',
  'Snacks',
  'Beverages',
  'Rice and grains',
  'Bakery products',
  'Household essentials',
  'Personal care',
] as const;

export type GroceryCategory = (typeof GROCERY_CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  category: GroceryCategory;
  description: string;
  unit: string;
  price: number;
  mrp: number;
  stock: number;
  imageUrl: string;
  isPopular: boolean;
  isSpecialOffer: boolean;
  offerLabel?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod = 'UPI' | 'Cash on Delivery' | 'Online Payment';
export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
export type DeliveryStatus =
  | 'Placed'
  | 'Processing'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  createdAt?: string;
  updatedAt?: string;
}

export interface LiveLocation {
  lat: number;
  lng: number;
  formattedAddress: string;
  street: string;
  city: string;
  postalCode: string;
  landmark?: string;
  plusCode?: string;
  placeId?: string;
  accuracyMeters?: number;
  detectedAt: string;
}

export interface PaymentLinkInfo {
  orderId: string;
  amount: number;
  paymentUrl: string;
  upiUri: string;
  merchantVpa: string;
  shareMessage: string;
  deliveryAddress: string;
  status: PaymentStatus;
  createdAt: string;
}

export type SmartFutureTab = 'vision' | 'autopilot' | 'budget' | 'nutrition';

export type VoiceActionType =
  | 'ADD_TO_CART'
  | 'UPDATE_CART_QTY'
  | 'REMOVE_FROM_CART'
  | 'CLEAR_CART'
  | 'TOGGLE_WISHLIST'
  | 'FILTER_CATEGORY'
  | 'SEARCH'
  | 'SET_SORT'
  | 'TOGGLE_OFFERS'
  | 'RESET_FILTERS'
  | 'FIND_CHEAPEST'
  | 'OPEN_PRODUCT'
  | 'NAVIGATE_PAGE'
  | 'OPEN_CART'
  | 'CLOSE_CART'
  | 'OPEN_CHECKOUT'
  | 'OPEN_SMART_FUTURE'
  | 'OPEN_SHARE_SYNC'
  | 'SET_LANGUAGE'
  | 'SET_AI_VOICE'
  | 'DETECT_LIVE_LOCATION'
  | 'PLACE_ORDER_WITH_PAYMENT_LINK'
  | 'NONE';

export interface VoiceAction {
  type: VoiceActionType;
  productId?: string;
  quantity?: number;
  category?: string;
  searchQuery?: string;
  sortBy?: SortOption;
  onlyOffers?: boolean;
  page?: ActivePage;
  smartTab?: SmartFutureTab;
  languageCode?: string;
  voiceName?: string;
  paymentMethod?: PaymentMethod;
  customerPhone?: string;
  notes?: string;
}

export interface VoiceAiResponse {
  reply: string;
  actions: VoiceAction[];
}

export interface ChatShoppingListItem {
  productId: string;
  quantity: number;
  reason: string;
}

export type ChatMode = 'fast' | 'deep-think' | 'chef-recipe' | 'budget-planner';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedProductIds?: string[];
  shoppingListTitle?: string;
  shoppingListItems?: ChatShoppingListItem[];
  executedSteps?: string[];
  placedOrder?: Order;
  paymentLink?: PaymentLinkInfo;
  liveLocation?: LiveLocation;
  reasoningSummary?: string;
  followUpSuggestions?: string[];
  imagePreview?: string;
  feedback?: 'up' | 'down';
  chatMode?: ChatMode;
  isError?: boolean;
  timestamp: string;
}

export type LoyaltyTransactionType = 'earned' | 'redeemed';

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  type: LoyaltyTransactionType;
  points: number;
  title: string;
  orderId?: string;
  voucherId?: string;
  discountAmount?: number;
  createdAt: string;
}

export type LoyaltyVoucherStatus = 'active' | 'used';

export interface LoyaltyVoucher {
  id: string;
  userId: string;
  code: string;
  label: string;
  discountAmount: number;
  minOrderAmount: number;
  pointsCost: number;
  status: LoyaltyVoucherStatus;
  usedOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyRewardOption {
  id: string;
  label: string;
  shortLabel: string;
  pointsCost: number;
  discountAmount: number;
  minOrderAmount: number;
  description: string;
}

export interface LoyaltyTierInfo {
  name: 'Fresh Starter' | 'Green Regular' | 'Dost Gold' | 'Dost Platinum';
  minPoints: number;
  nextTierName: string | null;
  nextTierPoints: number | null;
  pointsToNext: number;
  progressPercent: number;
}

export type ActivePage = 'shop' | 'account' | 'admin';
export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';
