import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ConfirmationResult,
  MultiFactorResolver,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { AlertTriangle, CheckCircle2, ExternalLink, Mic, X } from 'lucide-react';
import {
  ActivePage,
  Address,
  CartItem,
  DeliveryStatus,
  GroceryCategory,
  LiveLocation,
  LoyaltyRewardOption,
  LoyaltyTransaction,
  LoyaltyVoucher,
  Order,
  PaymentLinkInfo,
  PaymentMethod,
  PaymentStatus,
  Product,
  SmartFutureTab,
  SortOption,
  UserProfile,
} from './types';
import {
  DEMO_ADDRESSES,
  DEMO_CUSTOMERS,
  DEMO_LOYALTY_TRANSACTIONS,
  DEMO_LOYALTY_VOUCHERS,
  DEMO_ORDERS,
  SEED_PRODUCTS,
} from './data/seedCatalog';
import {
  calculateCartTotals,
  filterAndSortProducts,
  formatINR,
  VoiceActionOutcome,
} from './utils/groceryEngine';
import {
  AiVoiceName,
  loadSavedAiVoice,
  saveAiVoicePreference,
  speakWithAiVoice,
  stopAiVoice,
} from './utils/aiVoicePlayer';
import {
  buildPaymentLinkInfo,
  createJarvisOrderPayload,
  parseGeocodingAddressComponents,
  parsePaymentLinkFromSearch,
} from './utils/jarvisOrderEngine';
import {
  DEFAULT_LANGUAGE,
  getLanguageOption,
  isValidLanguageCode,
  LanguageCode,
} from './utils/i18n';
import {
  buildOrderStatusMap,
  buildOutForDeliveryAnnouncement,
  detectTransitionToOutForDelivery,
  loadOutForDeliveryVoiceEnabled,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  OrderStatusNotification,
  saveOutForDeliveryVoiceEnabled,
  shouldAutoAnnounceOutForDelivery,
} from './utils/orderNotifications';
import {
  createPurchaseEarnTransaction,
  createRedemptionPayload,
  summarizeLoyalty,
} from './utils/loyaltyPoints';
import {
  broadcastLocalSyncSnapshot,
  createTabId,
  loadLocalSyncSnapshot,
  mergeCartItems,
  parseInitialViewFromSearch,
  subscribeCrossTabSync,
} from './utils/appSync';
import {
  getNextOnboardingStep,
  getPrevOnboardingStep,
  markVoiceOnboardingSeen,
  shouldShowVoiceOnboarding,
} from './utils/voiceOnboarding';
import {
  GeneratedTrackingLink,
  ParsedTrackingLink,
  parseTemporaryTrackingLink,
} from './utils/orderTrackingLink';
import { auth } from './lib/firebase';
import {
  completeSmsMfaEnrollment,
  createOrderInFirestore,
  deleteProductFromFirestore,
  deleteUserAddress,
  ensureUserProfile,
  extractMultiFactorResolver,
  getEnrolledMfaFactors,
  isUserBootstrappedAdmin,
  linkGoogleToCurrentUser,
  markVoucherUsedInFirestore,
  recordLoyaltyTransactionInFirestore,
  redeemDostPointsInFirestore,
  resendCurrentUserVerificationEmail,
  resolveSmsMfaSignIn,
  saveProductToFirestore,
  saveUserAddress,
  saveUserSyncStateInFirestore,
  seedCatalogToFirestore,
  sendSmsMfaChallengeCode,
  signInWithEmailPassword,
  signInWithGoogle,
  signOutUser,
  signUpWithEmailPassword,
  startLinkPhoneNumber,
  startPhoneOtpSignIn,
  startSmsMfaEnrollment,
  subscribeCustomersAdmin,
  subscribeOrders,
  subscribeProducts,
  subscribeUserAddresses,
  subscribeUserLoyaltyTransactions,
  subscribeUserSyncState,
  subscribeUserVouchers,
  subscribeUserWishlist,
  switchGoogleAccount,
  toggleWishlistInFirestore,
  unenrollSmsMfaFactor,
  updateOrderStatusInFirestore,
  updateUserProfileRecord,
  verifyPhoneOtpConfirmation,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { StorefrontView } from './components/StorefrontView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { AiChatDrawer } from './components/AiChatDrawer';
import { AccountView } from './components/AccountView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { PaymentLinkModal } from './components/PaymentLinkModal';
import { ShareAndSyncModal } from './components/ShareAndSyncModal';
import { OrderPlacedCallModal } from './components/OrderPlacedCallModal';
import { SmartFutureHubModal } from './components/SmartFutureHubModal';
import { AiVoiceOnboardingTooltip } from './components/AiVoiceOnboardingTooltip';
import { PhoneOtpLoginModal } from './components/PhoneOtpLoginModal';
import { MfaChallengeModal } from './components/MfaChallengeModal';
import {
  ActiveDeliveryAnnouncement,
  AiDeliveryAnnouncementBanner,
} from './components/AiDeliveryAnnouncementBanner';

const GMP_QUOTA_DOCS_URL =
  'https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors';

function VoiceDostApp() {
  const [activePage, setActivePage] = useState<ActivePage>('shop');
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const saved = window.localStorage.getItem('voicedost_lang');
      return isValidLanguageCode(saved) ? saved : DEFAULT_LANGUAGE;
    } catch {
      return DEFAULT_LANGUAGE;
    }
  });

  useEffect(() => {
    document.documentElement.lang = getLanguageOption(language).speechLang;
    try {
      window.localStorage.setItem('voicedost_lang', language);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [language]);

  // Google Maps Platform demo-key quota exceeded alert state (Case A two-tier defense)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Firebase Auth & Cloud State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [phoneLoginModalOpen, setPhoneLoginModalOpen] = useState(false);
  const [pendingMfaResolver, setPendingMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [mfaRefreshVersion, setMfaRefreshVersion] = useState(0);

  // Storefront Data State (hydrates synced local cart/preferences immediately and upgrades to Cloud Firestore on sign-in)
  const initialLocalSync = useMemo(() => loadLocalSyncSnapshot(), []);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [hasCloudProducts, setHasCloudProducts] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => initialLocalSync?.cartItems || []);
  const [wishlistIds, setWishlistIds] = useState<string[]>(['prod-kashmir-apples']);
  const [addresses, setAddresses] = useState<Address[]>(DEMO_ADDRESSES);
  const [orders, setOrders] = useState<Order[]>(DEMO_ORDERS);
  const [customers, setCustomers] = useState<UserProfile[]>(DEMO_CUSTOMERS);
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>(
    DEMO_LOYALTY_TRANSACTIONS
  );
  const [loyaltyVouchers, setLoyaltyVouchers] = useState<LoyaltyVoucher[]>(
    DEMO_LOYALTY_VOUCHERS
  );
  const [githubRepoUrl, setGithubRepoUrl] = useState<string>(
    () => initialLocalSync?.githubRepoUrl || ''
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    () => initialLocalSync?.updatedAt || new Date().toISOString()
  );
  const [syncingNow, setSyncingNow] = useState(false);

  // Live GPS & Google Maps Reverse-Geocoded Location State
  const [liveLocation, setLiveLocation] = useState<LiveLocation | null>(null);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Catalog Filters
  const [selectedCategory, setSelectedCategory] = useState<GroceryCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Interactive Overlays
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voicePrefill, setVoicePrefill] = useState<string | undefined>(undefined);
  const [chatOpen, setChatOpen] = useState(false);
  const [shareSyncOpen, setShareSyncOpen] = useState(false);
  const [smartFutureOpen, setSmartFutureOpen] = useState(false);
  const [smartFutureTab, setSmartFutureTab] = useState<SmartFutureTab>('vision');
  const [activeCallOrder, setActiveCallOrder] = useState<Order | null>(null);
  const [activePaymentOrderId, setActivePaymentOrderId] = useState<string | null>(null);
  const [trackedOrderLink, setTrackedOrderLink] = useState<ParsedTrackingLink | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [notifications, setNotifications] = useState<OrderStatusNotification[]>([]);
  const [voiceDeliveryAnnouncementsEnabled, setVoiceDeliveryAnnouncementsEnabled] =
    useState<boolean>(() =>
      loadOutForDeliveryVoiceEnabled(typeof window !== 'undefined' ? window.localStorage : null)
    );
  const [activeDeliveryAnnouncement, setActiveDeliveryAnnouncement] =
    useState<ActiveDeliveryAnnouncement | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() =>
    shouldShowVoiceOnboarding(
      typeof window !== 'undefined' ? window.localStorage : null,
      typeof window !== 'undefined' ? window.location.search : ''
    )
  );
  const [onboardingStep, setOnboardingStep] = useState<number>(0);

  const catalogRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cartItemsRef = useRef<CartItem[]>(cartItems);
  const liveLocationRef = useRef<LiveLocation | null>(liveLocation);
  const languageRef = useRef<LanguageCode>(language);
  const voiceAnnouncementsEnabledRef = useRef<boolean>(voiceDeliveryAnnouncementsEnabled);
  const prevOrderStatusesRef = useRef<Record<string, DeliveryStatus>>(
    buildOrderStatusMap(DEMO_ORDERS)
  );
  const prevAuthUidRef = useRef<string | null>(null);
  const cloudOrdersHydratedRef = useRef<boolean>(false);
  const tabIdRef = useRef<string>(createTabId());
  const applyingRemoteSyncRef = useRef<boolean>(false);
  const cloudSyncHydratedRef = useRef<boolean>(false);

  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);

  useEffect(() => {
    liveLocationRef.current = liveLocation;
  }, [liveLocation]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    voiceAnnouncementsEnabledRef.current = voiceDeliveryAnnouncementsEnabled;
  }, [voiceDeliveryAnnouncementsEnabled]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMessage(''), 3400);
  }, []);

  const playDeliveryVoiceAnnouncement = useCallback(
    (
      input: {
        orderId: string;
        customerName?: string;
        itemCount: number;
        total: number;
        deliveryAddress?: string;
      },
      isPreview = false
    ) => {
      const currentLang = languageRef.current;
      const script = buildOutForDeliveryAnnouncement(input, currentLang);
      setActiveDeliveryAnnouncement({
        orderId: input.orderId,
        text: script,
        status: 'speaking',
        isPreview,
      });

      void speakWithAiVoice(script, {
        voiceName: loadSavedAiVoice(),
        speechLang: getLanguageOption(currentLang).speechLang,
        onEnd: () => {
          setActiveDeliveryAnnouncement((curr) =>
            curr && curr.orderId === input.orderId && curr.text === script
              ? { ...curr, status: 'completed' }
              : curr
          );
        },
      });
    },
    []
  );

  const handleStopDeliveryAnnouncement = useCallback(() => {
    stopAiVoice();
    setActiveDeliveryAnnouncement((curr) => (curr ? { ...curr, status: 'completed' } : null));
  }, []);

  const handleDismissDeliveryAnnouncement = useCallback(() => {
    stopAiVoice();
    setActiveDeliveryAnnouncement(null);
  }, []);

  const handleToggleVoiceDeliveryAnnouncements = useCallback(
    (enabled: boolean) => {
      setVoiceDeliveryAnnouncementsEnabled(enabled);
      voiceAnnouncementsEnabledRef.current = enabled;
      saveOutForDeliveryVoiceEnabled(
        typeof window !== 'undefined' ? window.localStorage : null,
        enabled
      );
      if (!enabled) {
        stopAiVoice();
        setActiveDeliveryAnnouncement((curr) => (curr ? { ...curr, status: 'completed' } : null));
        showToast('AI Out for Delivery voice alerts muted');
      } else {
        showToast('AI voice alerts enabled for Out for Delivery orders');
      }
    },
    [showToast]
  );

  const handleAnnounceOrder = useCallback(
    (order: Order) => {
      const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
      playDeliveryVoiceAnnouncement(
        {
          orderId: order.id,
          customerName: order.customerName,
          itemCount,
          total: order.total,
          deliveryAddress: order.deliveryAddress,
        },
        false
      );
    },
    [playDeliveryVoiceAnnouncement]
  );

  const handlePlayNotificationAnnouncement = useCallback(
    (notif: OrderStatusNotification) => {
      const matched = orders.find((o) => o.id === notif.orderId);
      if (matched) {
        handleAnnounceOrder(matched);
        return;
      }
      playDeliveryVoiceAnnouncement(
        {
          orderId: notif.orderId,
          customerName: userProfile?.displayName,
          itemCount: notif.itemCount,
          total: notif.total,
        },
        false
      );
    },
    [orders, handleAnnounceOrder, playDeliveryVoiceAnnouncement, userProfile?.displayName]
  );

  const handlePreviewVoiceAnnouncement = useCallback(() => {
    const sampleOrder =
      orders.find((o) => o.deliveryStatus === 'Out for Delivery') || orders[0] || null;
    if (sampleOrder) {
      const itemCount = sampleOrder.items.reduce((sum, item) => sum + item.quantity, 0);
      playDeliveryVoiceAnnouncement(
        {
          orderId: sampleOrder.id,
          customerName: sampleOrder.customerName,
          itemCount,
          total: sampleOrder.total,
          deliveryAddress: sampleOrder.deliveryAddress,
        },
        true
      );
      return;
    }
    playDeliveryVoiceAnnouncement(
      {
        orderId: 'VD-2492',
        customerName: userProfile?.displayName || 'Customer',
        itemCount: 3,
        total: 545,
      },
      true
    );
  }, [orders, playDeliveryVoiceAnnouncement, userProfile?.displayName]);

  // Detect any pre-delivery -> Out for Delivery status transitions (both local & real-time Firestore)
  useEffect(() => {
    const currentUid = firebaseUser?.uid ?? null;
    if (prevAuthUidRef.current !== currentUid) {
      prevAuthUidRef.current = currentUid;
      prevOrderStatusesRef.current = buildOrderStatusMap(orders);
      return;
    }

    const newAlerts = detectTransitionToOutForDelivery(prevOrderStatusesRef.current, orders);
    prevOrderStatusesRef.current = buildOrderStatusMap(orders);

    if (newAlerts.length > 0) {
      setNotifications((prev) => [...newAlerts, ...prev].slice(0, 20));

      if (shouldAutoAnnounceOutForDelivery(voiceAnnouncementsEnabledRef.current, newAlerts.length)) {
        const latestAlert = newAlerts[0];
        const matchedOrder = orders.find((o) => o.id === latestAlert.orderId);
        playDeliveryVoiceAnnouncement(
          {
            orderId: latestAlert.orderId,
            customerName: matchedOrder?.customerName || userProfile?.displayName,
            itemCount: latestAlert.itemCount,
            total: latestAlert.total,
            deliveryAddress: matchedOrder?.deliveryAddress,
          },
          false
        );
      }
    }
  }, [orders, firebaseUser, playDeliveryVoiceAnnouncement, userProfile?.displayName]);

  const isCloudAdmin = Boolean(
    firebaseUser && (isUserBootstrappedAdmin(firebaseUser) || userProfile?.role === 'admin')
  );

  // Open payment link modal, order tracking deep link, or deep-linked view (?view=voice|account|admin) automatically
  useEffect(() => {
    const parsed = parsePaymentLinkFromSearch(window.location.search);
    if (parsed?.orderId) {
      setActivePaymentOrderId(parsed.orderId);
    }
    const parsedTracking = parseTemporaryTrackingLink(window.location.search);
    if (parsedTracking) {
      setTrackedOrderLink(parsedTracking);
      setActivePage('account');
      return;
    }
    const initialView = parseInitialViewFromSearch(window.location.search);
    if (initialView === 'voice') {
      setVoiceOpen(true);
    } else if (initialView === 'account' || initialView === 'admin' || initialView === 'shop') {
      setActivePage(initialView);
    }
  }, []);

  const handleActivateTrackingLink = useCallback((link: GeneratedTrackingLink) => {
    try {
      const targetUrl = new URL(link.url);
      window.history.replaceState({}, '', `${targetUrl.pathname}${targetUrl.search}`);
    } catch {
      // Ignore history errors in restricted contexts
    }
    setTrackedOrderLink({
      status: 'active',
      orderId: link.orderId,
      token: link.token,
      expiresAt: link.expiresAt,
    });
    setActivePage('account');
  }, []);

  const handleDismissTrackedOrderLink = useCallback(() => {
    setTrackedOrderLink(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('trackOrder');
      url.searchParams.delete('exp');
      url.searchParams.delete('tk');
      const nextSearch = url.searchParams.toString();
      window.history.replaceState({}, '', `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}`);
    } catch {
      // Ignore history errors
    }
  }, []);

  // Real-time Cross-Tab Sync listener (BroadcastChannel + storage event)
  useEffect(() => {
    return subscribeCrossTabSync(tabIdRef.current, (remote) => {
      applyingRemoteSyncRef.current = true;
      setCartItems(remote.cartItems);
      setLanguage(remote.language);
      setGithubRepoUrl(remote.githubRepoUrl);
      setLastSyncedAt(remote.updatedAt);
      window.setTimeout(() => {
        applyingRemoteSyncRef.current = false;
      }, 60);
    });
  }, []);

  // Persist & broadcast local sync changes across tabs + debounced Firebase Cloud sync
  useEffect(() => {
    if (applyingRemoteSyncRef.current) return;
    const nowIso = new Date().toISOString();
    broadcastLocalSyncSnapshot({
      cartItems,
      language,
      githubRepoUrl,
      updatedAt: nowIso,
      sourceTabId: tabIdRef.current,
    });
    setLastSyncedAt(nowIso);

    if (!firebaseUser) return;
    const timer = window.setTimeout(() => {
      void saveUserSyncStateInFirestore(firebaseUser.uid, {
        cartItems,
        language,
        githubRepoUrl,
      }).catch(() => {
        // Silently keep local sync if offline
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [cartItems, language, githubRepoUrl, firebaseUser]);

  // Subscribe to public product catalog in Firestore and merge cloud overrides onto the 1,100+ catalog
  useEffect(() => {
    const unsub = subscribeProducts(
      (cloudProducts) => {
        if (cloudProducts.length > 0) {
          const cloudMap = new Map(cloudProducts.map((p) => [p.id, p]));
          const seedIds = new Set(SEED_PRODUCTS.map((p) => p.id));
          const customCloudOnly = cloudProducts.filter((p) => !seedIds.has(p.id));
          const mergedSeed = SEED_PRODUCTS.map((p) => cloudMap.get(p.id) || p);
          setProducts([...customCloudOnly, ...mergedSeed]);
          setHasCloudProducts(true);
        }
      },
      () => {
        // Keep seeded catalog gracefully if offline
      }
    );
    return () => unsub();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const profile = await ensureUserProfile(user);
          setUserProfile(profile);
        } catch {
          setUserProfile({
            uid: user.uid,
            displayName: user.displayName || 'Shopper',
            email: user.email || '',
            role: isUserBootstrappedAdmin(user) ? 'admin' : 'customer',
          });
        }
      } else {
        setUserProfile(null);
        setAddresses(DEMO_ADDRESSES);
        setOrders(DEMO_ORDERS);
        setCustomers(DEMO_CUSTOMERS);
        setLoyaltyTransactions(DEMO_LOYALTY_TRANSACTIONS);
        setLoyaltyVouchers(DEMO_LOYALTY_VOUCHERS);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Authenticated Firestore subscriptions (only attached when authReady && firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      cloudOrdersHydratedRef.current = false;
      return;
    }
    cloudOrdersHydratedRef.current = false;

    const unsubAddresses = subscribeUserAddresses(firebaseUser.uid, (list) => {
      setAddresses(list);
    });
    const unsubWishlist = subscribeUserWishlist(firebaseUser.uid, (ids) => {
      setWishlistIds(ids);
    });
    const unsubOrders = subscribeOrders(firebaseUser.uid, isCloudAdmin, (list) => {
      if (!cloudOrdersHydratedRef.current) {
        cloudOrdersHydratedRef.current = true;
        prevOrderStatusesRef.current = buildOrderStatusMap(list);
      }
      setOrders(list);
    });
    const unsubLoyaltyTx = subscribeUserLoyaltyTransactions(firebaseUser.uid, (list) => {
      setLoyaltyTransactions(list);
    });
    const unsubVouchers = subscribeUserVouchers(firebaseUser.uid, (list) => {
      setLoyaltyVouchers(list);
    });
    cloudSyncHydratedRef.current = false;
    const unsubSyncState = subscribeUserSyncState(firebaseUser.uid, (cloudSync) => {
      if (!cloudSync) {
        cloudSyncHydratedRef.current = true;
        return;
      }
      applyingRemoteSyncRef.current = true;
      if (!cloudSyncHydratedRef.current) {
        cloudSyncHydratedRef.current = true;
        setCartItems((prev) => mergeCartItems(prev, cloudSync.cartItems));
      } else {
        setCartItems(cloudSync.cartItems);
      }
      setLanguage(cloudSync.language);
      if (cloudSync.githubRepoUrl) {
        setGithubRepoUrl(cloudSync.githubRepoUrl);
      }
      setLastSyncedAt(cloudSync.updatedAt);
      window.setTimeout(() => {
        applyingRemoteSyncRef.current = false;
      }, 60);
    });

    let unsubCustomers: (() => void) | undefined;
    if (isCloudAdmin) {
      unsubCustomers = subscribeCustomersAdmin((list) => {
        setCustomers(list);
      });
    }

    return () => {
      unsubAddresses();
      unsubWishlist();
      unsubOrders();
      unsubLoyaltyTx();
      unsubVouchers();
      unsubSyncState();
      if (unsubCustomers) unsubCustomers();
    };
  }, [authReady, firebaseUser, isCloudAdmin]);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        category: selectedCategory,
        searchQuery,
        onlyOffers,
        sortBy,
      }),
    [products, selectedCategory, searchQuery, onlyOffers, sortBy]
  );

  const cartTotals = useMemo(() => calculateCartTotals(cartItems), [cartItems]);

  const activePaymentOrder = useMemo(
    () => orders.find((o) => o.id === activePaymentOrderId) || null,
    [orders, activePaymentOrderId]
  );

  const reverseGeocodeCoordinates = useCallback(
    async (lat: number, lng: number, accuracyMeters?: number): Promise<LiveLocation | null> => {
      setLocationError('');
      try {
        const res = await fetch('/api/location/reverse-geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng, accuracyMeters }),
        });
        const data = await res.json().catch(() => ({}));

        // Tier-2 Google Maps Platform Demo Key Quota Defense
        if (res.status === 429 || data?.code === 'RESOURCE_EXHAUSTED') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setLocationError('Google Maps quota reached. Please check billing or try again later.');
          return null;
        }

        if (!res.ok) {
          throw new Error(data?.error || 'Could not resolve street address for your GPS coordinates.');
        }

        const resolved: LiveLocation = parseGeocodingAddressComponents({
          lat: Number(data.lat ?? lat),
          lng: Number(data.lng ?? lng),
          formattedAddress: typeof data.formattedAddress === 'string' ? data.formattedAddress : undefined,
          components: Array.isArray(data.components) ? data.components : undefined,
          plusCode: typeof data.plusCode === 'string' ? data.plusCode : undefined,
          placeId: typeof data.placeId === 'string' ? data.placeId : undefined,
          accuracyMeters: typeof data.accuracyMeters === 'number' ? data.accuracyMeters : accuracyMeters,
        });

        setLiveLocation(resolved);
        liveLocationRef.current = resolved;
        showToast(`Live GPS locked: ${resolved.city}, ${resolved.postalCode}`);
        return resolved;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to resolve address from live coordinates.';
        setLocationError(message);
        return null;
      }
    },
    [showToast]
  );

  const handleDetectLiveLocation = useCallback(async (): Promise<LiveLocation | null> => {
    setLocationError('');
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationError('Live GPS geolocation is not supported in this browser.');
      return null;
    }

    setDetectingLocation(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
      });

      const resolved = await reverseGeocodeCoordinates(
        position.coords.latitude,
        position.coords.longitude,
        Math.round(position.coords.accuracy)
      );
      return resolved;
    } catch (err) {
      const geoErr = err as GeolocationPositionError | Error;
      if (geoErr && 'code' in geoErr && geoErr.code === 1) {
        setLocationError('Location permission denied. Allow GPS access or click on the map to drop a pin.');
      } else {
        setLocationError('Could not read live GPS signal. Try again or click on the map.');
      }
      return null;
    } finally {
      setDetectingLocation(false);
    }
  }, [reverseGeocodeCoordinates]);

  const handleSelectLocationCoordinates = useCallback(
    async (lat: number, lng: number): Promise<LiveLocation | null> => {
      setDetectingLocation(true);
      try {
        return await reverseGeocodeCoordinates(lat, lng);
      } finally {
        setDetectingLocation(false);
      }
    },
    [reverseGeocodeCoordinates]
  );

  const handleAddToCart = (product: Product, qty = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(product.stock, i.quantity + qty) }
            : i
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock, Math.max(1, qty)) }];
    });
    showToast(`Added ${product.name} to cart`);
  };

  const handleAddComboToCart = (items: Product[], comboTitle: string) => {
    if (items.length === 0) return;
    setCartItems((prev) => {
      let next = [...prev];
      for (const product of items) {
        const existing = next.find((i) => i.product.id === product.id);
        if (existing) {
          next = next.map((i) =>
            i.product.id === product.id
              ? { ...i, quantity: Math.min(product.stock, i.quantity + 1) }
              : i
          );
        } else {
          next.push({ product, quantity: 1 });
        }
      }
      return next;
    });
    showToast(`Added ${comboTitle} (${items.length} items) to cart`);
  };

  const handleUpdateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i))
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleToggleWishlist = async (productId: string) => {
    const currentlySaved = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(currentlySaved ? 'Removed from wishlist' : 'Saved to wishlist');

    if (firebaseUser) {
      await toggleWishlistInFirestore(firebaseUser.uid, productId, currentlySaved);
    }
  };

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      showToast('Signed in with Gmail account');
    } catch (err) {
      const resolver = extractMultiFactorResolver(err);
      if (resolver) {
        setPhoneLoginModalOpen(false);
        setPendingMfaResolver(resolver);
        showToast('Enter your 6-digit SMS 2-Step code to finish signing in');
      }
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignInEmailPassword = async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const user = await signInWithEmailPassword(email, password);
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      showToast('Signed in with Email & Password');
    } catch (err) {
      const resolver = extractMultiFactorResolver(err);
      if (resolver) {
        setPhoneLoginModalOpen(false);
        setPendingMfaResolver(resolver);
        showToast('Enter your 6-digit SMS 2-Step code to finish signing in');
      }
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignUpEmailPassword = async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const user = await signUpWithEmailPassword(email, password);
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      showToast('Account created! Verification email sent.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStartPhoneOtp = async (
    phoneE164: string,
    recaptchaContainerId: string
  ): Promise<ConfirmationResult> => {
    return startPhoneOtpSignIn(phoneE164, recaptchaContainerId);
  };

  const handleStartLinkPhone = async (
    phoneE164: string,
    recaptchaContainerId: string
  ): Promise<ConfirmationResult> => {
    return startLinkPhoneNumber(phoneE164, recaptchaContainerId);
  };

  const handleConfirmPhoneOtp = async (
    confirmation: ConfirmationResult,
    otpCode: string
  ): Promise<void> => {
    setAuthLoading(true);
    try {
      const user = await verifyPhoneOtpConfirmation(confirmation, otpCode);
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      showToast('Phone number verified via OTP');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLinkGoogle = async (): Promise<void> => {
    setAuthLoading(true);
    try {
      const user = await linkGoogleToCurrentUser();
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      showToast('Gmail account linked to your profile');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchGoogleAccount = async () => {
    setAuthLoading(true);
    try {
      const user = await switchGoogleAccount();
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      showToast(`Switched account to ${profile.displayName}`);
    } catch (err) {
      const resolver = extractMultiFactorResolver(err);
      if (resolver) {
        setPendingMfaResolver(resolver);
        showToast('Enter your 6-digit SMS 2-Step code to finish signing in');
      }
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStartSmsMfaEnroll = async (
    phoneE164: string,
    recaptchaContainerId: string
  ): Promise<string> => {
    return startSmsMfaEnrollment(phoneE164, recaptchaContainerId);
  };

  const handleCompleteSmsMfaEnroll = async (
    verificationId: string,
    otpCode: string,
    displayName: string
  ): Promise<void> => {
    const updatedUser = await completeSmsMfaEnrollment(verificationId, otpCode, displayName);
    setFirebaseUser(updatedUser);
    setMfaRefreshVersion((v) => v + 1);
    showToast('2-Step SMS Verification enabled on your account');
  };

  const handleUnenrollSmsMfaFactor = async (factorUid: string): Promise<void> => {
    const updatedUser = await unenrollSmsMfaFactor(factorUid);
    setFirebaseUser(updatedUser);
    setMfaRefreshVersion((v) => v + 1);
    showToast('Removed SMS 2-Step Verification phone');
  };

  const handleSendMfaChallengeCode = async (
    resolver: MultiFactorResolver,
    hintIndex: number,
    recaptchaContainerId: string
  ): Promise<string> => {
    return sendSmsMfaChallengeCode(resolver, hintIndex, recaptchaContainerId);
  };

  const handleVerifyMfaChallengeCode = async (
    resolver: MultiFactorResolver,
    verificationId: string,
    otpCode: string
  ): Promise<void> => {
    setAuthLoading(true);
    try {
      const user = await resolveSmsMfaSignIn(resolver, verificationId, otpCode);
      setFirebaseUser(user);
      const profile = await ensureUserProfile(user);
      setUserProfile(profile);
      setPendingMfaResolver(null);
      setMfaRefreshVersion((v) => v + 1);
      showToast('2-Step SMS Verification passed — signed in!');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerificationEmail = async (): Promise<void> => {
    await resendCurrentUserVerificationEmail();
    showToast('Verification email sent');
  };

  const enrolledMfaFactors = useMemo(
    () => getEnrolledMfaFactors(firebaseUser),
    [firebaseUser, mfaRefreshVersion]
  );

  const handleSignOut = async () => {
    await signOutUser();
    setPendingMfaResolver(null);
    showToast('Signed out');
  };

  const handleSyncNow = async () => {
    setSyncingNow(true);
    try {
      const nowIso = new Date().toISOString();
      broadcastLocalSyncSnapshot({
        cartItems: cartItemsRef.current,
        language,
        githubRepoUrl,
        updatedAt: nowIso,
        sourceTabId: tabIdRef.current,
      });
      if (firebaseUser) {
        await saveUserSyncStateInFirestore(firebaseUser.uid, {
          cartItems: cartItemsRef.current,
          language,
          githubRepoUrl,
        });
      }
      setLastSyncedAt(nowIso);
      showToast(
        firebaseUser
          ? 'Synced cart, rewards & links with Firebase Cloud'
          : 'Synced cart & preferences across browser tabs'
      );
    } finally {
      setSyncingNow(false);
    }
  };

  const handleSaveGitHubRepoUrl = (url: string) => {
    setGithubRepoUrl(url);
    showToast(url ? 'GitHub repository link saved & synced' : 'GitHub repository link cleared');
  };

  const handleUpdateProfile = async (displayName: string, phone: string) => {
    if (!firebaseUser) return;
    await updateUserProfileRecord(firebaseUser.uid, { displayName, phone });
    setUserProfile((prev) => (prev ? { ...prev, displayName, phone } : prev));
    showToast('Profile saved');
  };

  const handleSaveAddress = async (address: Address, isNew: boolean) => {
    if (firebaseUser) {
      await saveUserAddress(firebaseUser.uid, address, isNew);
    } else {
      setAddresses((prev) =>
        isNew ? [address, ...prev] : prev.map((a) => (a.id === address.id ? address : a))
      );
    }
    showToast('Address saved');
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (firebaseUser) {
      await deleteUserAddress(firebaseUser.uid, addressId);
    } else {
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    }
    showToast('Address deleted');
  };

  const handlePlaceOrder = useCallback(
    async (order: Order, newAddress?: Address, appliedVoucherId?: string) => {
      const effectiveOrder: Order = firebaseUser
        ? { ...order, userId: firebaseUser.uid }
        : order;
      const earnTx = createPurchaseEarnTransaction(effectiveOrder);

      if (firebaseUser) {
        if (newAddress) {
          await saveUserAddress(
            firebaseUser.uid,
            { ...newAddress, userId: firebaseUser.uid },
            true
          );
        }
        await createOrderInFirestore(effectiveOrder);
        if (appliedVoucherId) {
          await markVoucherUsedInFirestore(firebaseUser.uid, appliedVoucherId, effectiveOrder.id);
        }
        if (earnTx) {
          await recordLoyaltyTransactionInFirestore(firebaseUser.uid, earnTx);
        }
      } else {
        if (newAddress) {
          setAddresses((prev) => [newAddress, ...prev]);
        }
        setOrders((prev) => [effectiveOrder, ...prev]);
        if (appliedVoucherId) {
          const nowIso = new Date().toISOString();
          setLoyaltyVouchers((prev) =>
            prev.map((v) =>
              v.id === appliedVoucherId
                ? { ...v, status: 'used', usedOrderId: effectiveOrder.id, updatedAt: nowIso }
                : v
            )
          );
        }
        if (earnTx) {
          setLoyaltyTransactions((prev) => [earnTx, ...prev]);
        }
      }
      setCartItems([]);
      cartItemsRef.current = [];
      setActiveCallOrder(effectiveOrder);
      showToast(
        earnTx
          ? `Order #${effectiveOrder.id} confirmed · Calling customer · +${earnTx.points} Dost Points`
          : `Order #${effectiveOrder.id} confirmed · Calling customer`
      );
    },
    [firebaseUser, showToast]
  );

  const handleRedeemLoyaltyReward = useCallback(
    async (reward: LoyaltyRewardOption): Promise<LoyaltyVoucher> => {
      const summary = summarizeLoyalty(loyaltyTransactions, loyaltyVouchers);
      const userId = firebaseUser?.uid || 'guest-user';
      const { transaction, voucher } = createRedemptionPayload({
        userId,
        availablePoints: summary.availablePoints,
        reward,
      });

      if (firebaseUser) {
        await redeemDostPointsInFirestore(firebaseUser.uid, transaction, voucher);
      } else {
        setLoyaltyTransactions((prev) => [transaction, ...prev]);
        setLoyaltyVouchers((prev) => [voucher, ...prev]);
      }

      showToast(`Redeemed ${reward.shortLabel} voucher (${voucher.code})`);
      return voucher;
    },
    [firebaseUser, loyaltyTransactions, loyaltyVouchers, showToast]
  );

  // Jarvis Autonomous Ordering Pipeline: Items -> Auto Live GPS -> Place Order -> Payment Link
  const handleJarvisAutoPlaceOrder = useCallback(
    async (
      addedItems: { product: Product; quantity: number }[],
      paymentMethod?: PaymentMethod
    ): Promise<{
      order: Order;
      paymentLink: PaymentLinkInfo;
      location: LiveLocation | null;
      steps: string[];
    }> => {
      const steps: string[] = [];

      // Merge current cart with newly parsed Jarvis items
      const mergedMap = new Map<string, CartItem>();
      for (const item of cartItemsRef.current) {
        mergedMap.set(item.product.id, { ...item });
      }
      for (const added of addedItems) {
        const existing = mergedMap.get(added.product.id);
        if (existing) {
          existing.quantity = Math.min(added.product.stock, existing.quantity + added.quantity);
        } else {
          mergedMap.set(added.product.id, {
            product: added.product,
            quantity: Math.min(added.product.stock, Math.max(1, added.quantity)),
          });
        }
      }

      const finalItems = Array.from(mergedMap.values());
      if (finalItems.length === 0) {
        throw new Error('Your cart is empty. Tell Jarvis which groceries to order first.');
      }

      const itemSummary = finalItems
        .map((i) => `${i.quantity}x ${i.product.name}`)
        .slice(0, 4)
        .join(', ');
      steps.push(`Cart ready: ${itemSummary}${finalItems.length > 4 ? ` (+${finalItems.length - 4} more)` : ''}`);

      // Step 2: Auto-detect live GPS location if not already locked
      let resolvedLocation = liveLocationRef.current;
      if (resolvedLocation) {
        steps.push(`Live GPS address confirmed: ${resolvedLocation.formattedAddress}`);
      } else {
        resolvedLocation = await handleDetectLiveLocation();
        if (resolvedLocation) {
          steps.push(`Auto-detected live GPS via Google Maps: ${resolvedLocation.formattedAddress}`);
        }
      }

      const fallbackAddress = addresses.find((a) => a.isDefault) || addresses[0];
      let deliveryAddressString = '';
      let liveNewAddress: Address | undefined;

      if (resolvedLocation) {
        deliveryAddressString = resolvedLocation.formattedAddress;
        liveNewAddress = {
          id: `addr-gps-${Date.now()}`,
          userId: firebaseUser?.uid || 'guest-user',
          label: 'Live GPS',
          recipientName: userProfile?.displayName || 'VOICE DOST Shopper',
          phone: userProfile?.phone || fallbackAddress?.phone || '+91 98765 43210',
          street: resolvedLocation.street,
          city: resolvedLocation.city,
          postalCode: resolvedLocation.postalCode,
          isDefault: false,
        };
      } else if (fallbackAddress) {
        deliveryAddressString = `${fallbackAddress.street}, ${fallbackAddress.city} - ${fallbackAddress.postalCode}`;
        steps.push(`GPS unavailable — delivering to saved address: ${deliveryAddressString}`);
      } else {
        throw new Error('Please allow live GPS location or save a delivery address before ordering.');
      }

      // Step 3: Build & persist order
      const order = createJarvisOrderPayload({
        items: finalItems,
        deliveryAddress: deliveryAddressString,
        userProfile,
        paymentMethod: paymentMethod || 'UPI',
        customerPhone: userProfile?.phone || fallbackAddress?.phone,
      });

      await handlePlaceOrder(order, liveNewAddress);
      steps.push(`Order #${order.id} placed autonomously · Total ${formatINR(order.total)}`);

      // Step 4: Generate shareable Web Payment Link & NPCI UPI Deep Link
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://voicedost.in';
      const paymentLink = buildPaymentLinkInfo({ order, origin });
      steps.push(`Instant Payment Link & UPI link ready for #${order.id}`);

      return {
        order,
        paymentLink,
        location: resolvedLocation,
        steps,
      };
    },
    [addresses, firebaseUser, handleDetectLiveLocation, handlePlaceOrder, userProfile]
  );

  const handleCompletePaymentLink = async (
    orderId: string,
    method: PaymentMethod,
    reference: string
  ) => {
    const nowIso = new Date().toISOString();
    const targetOrder = orders.find((o) => o.id === orderId);

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              paymentMethod: method,
              paymentReference: reference,
              paymentStatus: 'Paid',
              updatedAt: nowIso,
            }
          : o
      )
    );

    if (isCloudAdmin && targetOrder) {
      await updateOrderStatusInFirestore(orderId, targetOrder.deliveryStatus, 'Paid');
    }

    showToast(`Payment completed for Order #${orderId}`);
  };

  const handleCancelOrder = async (orderId: string) => {
    if (firebaseUser) {
      await updateOrderStatusInFirestore(orderId, 'Cancelled');
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, deliveryStatus: 'Cancelled' } : o))
      );
    }
    showToast(`Order #${orderId} cancelled`);
  };

  const handleSaveProductAdmin = async (product: Product, isNew: boolean) => {
    if (isCloudAdmin) {
      if (!hasCloudProducts) {
        await seedCatalogToFirestore();
      }
      await saveProductToFirestore(product, isNew);
    } else {
      setProducts((prev) =>
        isNew ? [product, ...prev] : prev.map((p) => (p.id === product.id ? product : p))
      );
    }
    showToast(isNew ? `Added ${product.name}` : `Updated ${product.name}`);
  };

  const handleDeleteProductAdmin = async (productId: string) => {
    if (isCloudAdmin && hasCloudProducts) {
      await deleteProductFromFirestore(productId);
    } else {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    }
    showToast('Product removed from catalog');
  };

  const handleUpdateOrderStatusAdmin = async (
    orderId: string,
    deliveryStatus: DeliveryStatus,
    paymentStatus?: PaymentStatus
  ) => {
    if (isCloudAdmin) {
      await updateOrderStatusInFirestore(orderId, deliveryStatus, paymentStatus);
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                deliveryStatus,
                paymentStatus: paymentStatus || o.paymentStatus,
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
    }
    showToast(`Order #${orderId} marked ${deliveryStatus}`);
  };

  const handleJumpToCategories = () => {
    setActivePage('shop');
    window.setTimeout(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleDismissOnboarding = useCallback(() => {
    setOnboardingOpen(false);
    markVoiceOnboardingSeen(
      typeof window !== 'undefined' ? window.localStorage : null,
      'dismissed'
    );
  }, []);

  const handleNextOnboardingStep = useCallback(() => {
    const next = getNextOnboardingStep(onboardingStep);
    if (next === null) {
      setOnboardingOpen(false);
      markVoiceOnboardingSeen(
        typeof window !== 'undefined' ? window.localStorage : null,
        'completed'
      );
    } else {
      setOnboardingStep(next);
    }
  }, [onboardingStep]);

  const handlePrevOnboardingStep = useCallback(() => {
    setOnboardingStep((prev) => getPrevOnboardingStep(prev));
  }, []);

  const handleOpenVoice = useCallback((prefill?: string) => {
    setOnboardingOpen((wasOpen) => {
      if (wasOpen) {
        markVoiceOnboardingSeen(
          typeof window !== 'undefined' ? window.localStorage : null,
          'completed'
        );
      }
      return false;
    });
    setVoicePrefill(prefill);
    setVoiceOpen(true);
  }, []);

  const appStateSummary = useMemo(
    () =>
      `page=${activePage} | category=${selectedCategory} | search=${searchQuery || 'none'} | offersOnly=${onlyOffers} | sort=${sortBy} | language=${language}`,
    [activePage, selectedCategory, searchQuery, onlyOffers, sortBy, language]
  );

  // Full Control AI Unified Executor — executes any combination of UI, cart, filter, language, navigation, and order actions
  const handleExecuteAiControl = useCallback(
    async (
      outcome: VoiceActionOutcome,
      source: 'voice' | 'chat'
    ): Promise<{
      steps: string[];
      placedOrder?: Order;
      paymentLink?: PaymentLinkInfo;
      location?: LiveLocation | null;
    }> => {
      const steps: string[] = [];
      let placedOrder: Order | undefined;
      let paymentLink: PaymentLinkInfo | undefined;
      let location: LiveLocation | null = null;

      if (outcome.languageCode && isValidLanguageCode(outcome.languageCode)) {
        setLanguage(outcome.languageCode);
        steps.push(`Switched language → ${getLanguageOption(outcome.languageCode).name}`);
      }

      if (outcome.voiceName) {
        saveAiVoicePreference(outcome.voiceName as AiVoiceName);
        steps.push(`Switched AI voice persona → ${outcome.voiceName}`);
      }

      if (outcome.resetFilters) {
        setActivePage('shop');
        setSelectedCategory('All');
        setSearchQuery('');
        setOnlyOffers(false);
        setSortBy('featured');
        steps.push('Reset all storefront filters & search');
      }

      if (outcome.selectedCategory) {
        setActivePage('shop');
        setSelectedCategory(outcome.selectedCategory);
        steps.push(`Filtered aisle → ${outcome.selectedCategory}`);
        window.setTimeout(() => {
          catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }

      if (outcome.searchQuery) {
        setActivePage('shop');
        if (!outcome.selectedCategory) {
          setSelectedCategory('All');
        }
        setSearchQuery(outcome.searchQuery);
        steps.push(`Searched catalog → "${outcome.searchQuery}"`);
        window.setTimeout(() => {
          catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }

      if (outcome.sortBy) {
        setActivePage('shop');
        setSortBy(outcome.sortBy);
        const sortLabel =
          outcome.sortBy === 'price-asc'
            ? 'Price: Low to High'
            : outcome.sortBy === 'price-desc'
              ? 'Price: High to Low'
              : outcome.sortBy === 'discount'
                ? 'Highest Discount'
                : 'Featured';
        steps.push(`Sorted products → ${sortLabel}`);
      }

      if (outcome.onlyOffers !== null) {
        setActivePage('shop');
        setOnlyOffers(outcome.onlyOffers);
        steps.push(outcome.onlyOffers ? 'Enabled Special Offers filter' : 'Disabled Special Offers filter');
      }

      if (outcome.clearCart) {
        setCartItems([]);
        steps.push('Cleared all items from cart');
      }

      if (outcome.placeOrderRequest) {
        const orderResult = await handleJarvisAutoPlaceOrder(
          outcome.addedProducts,
          outcome.placeOrderRequest.paymentMethod
        );
        placedOrder = orderResult.order;
        paymentLink = orderResult.paymentLink;
        location = orderResult.location;
        steps.push(...orderResult.steps);
      } else {
        for (const added of outcome.addedProducts) {
          handleAddToCart(added.product, added.quantity);
          steps.push(
            `Added ${added.product.name} × ${added.quantity} (${formatINR(added.product.price * added.quantity)})`
          );
        }
        for (const upd of outcome.updatedCartQuantities) {
          handleUpdateCartQty(upd.product.id, upd.quantity);
          steps.push(`Updated ${upd.product.name} quantity → ${upd.quantity}`);
        }
        for (const removed of outcome.removedProducts) {
          handleRemoveFromCart(removed.id);
          steps.push(`Removed ${removed.name} from cart`);
        }
        if (outcome.detectLiveLocation) {
          const detected = await handleDetectLiveLocation();
          if (detected) {
            location = detected;
            steps.push(`Live GPS locked: ${detected.formattedAddress}`);
          }
        }
      }

      for (const wishProd of outcome.wishlistToggles) {
        void handleToggleWishlist(wishProd.id);
        steps.push(`Updated wishlist → ${wishProd.name}`);
      }

      if (outcome.openProduct) {
        setSelectedProduct(outcome.openProduct);
        steps.push(`Opened product → ${outcome.openProduct.name}`);
      }

      if (outcome.navigatePage) {
        setActivePage(outcome.navigatePage);
        steps.push(
          outcome.navigatePage === 'account'
            ? 'Opened My Account, Orders & Dost Points'
            : outcome.navigatePage === 'admin'
              ? 'Opened Admin Offers & Orders Dashboard'
              : 'Opened Storefront'
        );
        if (source === 'voice') setVoiceOpen(false);
        if (source === 'chat') setChatOpen(false);
      }

      if (outcome.openSmartFutureTab) {
        setSmartFutureTab(outcome.openSmartFutureTab);
        setSmartFutureOpen(true);
        steps.push(`Opened Smart Vision AI → ${outcome.openSmartFutureTab} tab`);
        if (source === 'voice') setVoiceOpen(false);
        if (source === 'chat') setChatOpen(false);
      }

      if (outcome.openShareSync) {
        setShareSyncOpen(true);
        steps.push('Opened Share App Link & Cloud Sync');
        if (source === 'voice') setVoiceOpen(false);
        if (source === 'chat') setChatOpen(false);
      }

      if (outcome.openCart) {
        setCartOpen(true);
        steps.push('Opened Shopping Cart');
        if (source === 'voice') setVoiceOpen(false);
        if (source === 'chat') setChatOpen(false);
      } else if (outcome.closeCart) {
        setCartOpen(false);
        steps.push('Closed Shopping Cart');
      }

      if (outcome.openCheckout) {
        setCartOpen(false);
        setCheckoutOpen(true);
        steps.push('Opened Checkout');
        if (source === 'voice') setVoiceOpen(false);
        if (source === 'chat') setChatOpen(false);
      }

      if (steps.length > 0 && !placedOrder) {
        showToast(`AI Control: ${steps[0]}`);
      }

      return { steps, placedOrder, paymentLink, location };
    },
    [
      handleAddToCart,
      handleDetectLiveLocation,
      handleJarvisAutoPlaceOrder,
      handleRemoveFromCart,
      handleToggleWishlist,
      handleUpdateCartQty,
      showToast,
    ]
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111814]">
      {/* Google Maps Platform Demo-Key Quota Exceeded Banner (Case A Two-Tier Defense) */}
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 text-amber-950 px-4 py-2.5"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <p className="truncate sm:whitespace-normal">
                Google Maps Platform demo quota reached for this preview key.{' '}
                <a
                  href={GMP_QUOTA_DOCS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline inline-flex items-center gap-1 hover:text-amber-800"
                >
                  Learn how to upgrade your API key
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGmpQuotaExceeded(false)}
              aria-label="Dismiss Google Maps quota notice"
              className="p-1 rounded-md hover:bg-amber-200/70 text-amber-900 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        onJumpToCategories={handleJumpToCategories}
        onOpenVoice={() => handleOpenVoice()}
        cartCount={cartTotals.itemCount}
        cartTotal={cartTotals.total}
        onOpenCart={() => setCartOpen(true)}
        language={language}
        onLanguageChange={setLanguage}
        notifications={notifications}
        onMarkNotificationRead={(id) =>
          setNotifications((prev) => markNotificationAsRead(prev, id))
        }
        onMarkAllNotificationsRead={() =>
          setNotifications((prev) => markAllNotificationsAsRead(prev))
        }
        onOpenOrderTracking={(id) => {
          setNotifications((prev) => markNotificationAsRead(prev, id));
          setActivePage('account');
        }}
        voiceDeliveryAnnouncementsEnabled={voiceDeliveryAnnouncementsEnabled}
        onToggleVoiceDeliveryAnnouncements={handleToggleVoiceDeliveryAnnouncements}
        onPlayNotificationAnnouncement={handlePlayNotificationAnnouncement}
        speakingOrderId={
          activeDeliveryAnnouncement?.status === 'speaking'
            ? activeDeliveryAnnouncement.orderId
            : null
        }
      />

      <main className="flex-1">
        {activePage === 'shop' && (
          <StorefrontView
            products={products}
            filteredProducts={filteredProducts}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onlyOffers={onlyOffers}
            onToggleOffers={() => setOnlyOffers((v) => !v)}
            sortBy={sortBy}
            onSortChange={setSortBy}
            cartItems={cartItems}
            wishlistIds={wishlistIds}
            onAddToCart={handleAddToCart}
            onAddComboToCart={handleAddComboToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onToggleWishlist={(id) => void handleToggleWishlist(id)}
            onSelectProduct={setSelectedProduct}
            onOpenVoice={handleOpenVoice}
            onOpenChat={() => setChatOpen(true)}
            onOpenCart={() => setCartOpen(true)}
            userProfile={userProfile}
            onAuthAction={() => {
              if (userProfile) {
                setActivePage('account');
              } else {
                setPhoneLoginModalOpen(true);
              }
            }}
            catalogRef={catalogRef}
            language={language}
            liveLocation={liveLocation}
            detectingLocation={detectingLocation}
            onDetectLiveLocation={handleDetectLiveLocation}
            onOpenShareAndSync={() => setShareSyncOpen(true)}
            onOpenSmartFuture={() => setSmartFutureOpen(true)}
          />
        )}

        {activePage === 'account' && (
          <AccountView
            userProfile={userProfile}
            authProviderIds={
              firebaseUser?.providerData?.map((p) => p.providerId).filter(Boolean) || []
            }
            verifiedPhoneNumber={firebaseUser?.phoneNumber}
            emailVerified={Boolean(firebaseUser?.emailVerified)}
            enrolledMfaFactors={enrolledMfaFactors}
            authLoading={authLoading}
            onSignInGoogle={handleSignInGoogle}
            onOpenPhoneOtpModal={() => setPhoneLoginModalOpen(true)}
            onSwitchGoogleAccount={handleSwitchGoogleAccount}
            onSignInEmailPassword={handleSignInEmailPassword}
            onSignUpEmailPassword={handleSignUpEmailPassword}
            onStartPhoneOtp={handleStartPhoneOtp}
            onConfirmPhoneOtp={handleConfirmPhoneOtp}
            onStartLinkPhone={handleStartLinkPhone}
            onLinkGoogle={handleLinkGoogle}
            onStartSmsMfaEnroll={handleStartSmsMfaEnroll}
            onCompleteSmsMfaEnroll={handleCompleteSmsMfaEnroll}
            onUnenrollSmsMfaFactor={handleUnenrollSmsMfaFactor}
            onResendVerificationEmail={handleResendVerificationEmail}
            onSignOut={handleSignOut}
            onUpdateProfile={handleUpdateProfile}
            addresses={addresses}
            onSaveAddress={handleSaveAddress}
            onDeleteAddress={handleDeleteAddress}
            orders={orders}
            trackedOrderLink={trackedOrderLink}
            onActivateTrackingLink={handleActivateTrackingLink}
            onDismissTrackedOrderLink={handleDismissTrackedOrderLink}
            onShareTrackingFeedback={showToast}
            onCancelOrder={handleCancelOrder}
            onCallCustomerOrder={(order) => setActiveCallOrder(order)}
            wishlistIds={wishlistIds}
            products={products}
            onToggleWishlist={(id) => void handleToggleWishlist(id)}
            onAddToCart={handleAddToCart}
            loyaltyTransactions={loyaltyTransactions}
            loyaltyVouchers={loyaltyVouchers}
            onRedeemReward={handleRedeemLoyaltyReward}
            onOpenShareAndSync={() => setShareSyncOpen(true)}
            onGoShop={() => setActivePage('shop')}
            voiceDeliveryAnnouncementsEnabled={voiceDeliveryAnnouncementsEnabled}
            onToggleVoiceDeliveryAnnouncements={handleToggleVoiceDeliveryAnnouncements}
            onPreviewVoiceAnnouncement={handlePreviewVoiceAnnouncement}
            onAnnounceOrder={handleAnnounceOrder}
            speakingOrderId={
              activeDeliveryAnnouncement?.status === 'speaking'
                ? activeDeliveryAnnouncement.orderId
                : null
            }
          />
        )}

        {activePage === 'admin' && (
          <AdminDashboardView
            products={products}
            orders={orders}
            customers={customers}
            isCloudAdmin={isCloudAdmin}
            onSaveProduct={handleSaveProductAdmin}
            onDeleteProduct={handleDeleteProductAdmin}
            onUpdateOrderStatus={handleUpdateOrderStatusAdmin}
            onSeedCloudCatalog={async () => {
              await seedCatalogToFirestore();
              showToast('Seed catalog synced to Firestore');
            }}
            onSignInAdmin={handleSignInGoogle}
            onCallCustomerOrder={(order) => setActiveCallOrder(order)}
          />
        )}
      </main>

      {/* Persistent Floating Voice AI Trigger (Listen Carefully & Answer Aloud) */}
      {!voiceOpen &&
        !chatOpen &&
        !cartOpen &&
        !checkoutOpen &&
        !smartFutureOpen &&
        !activeCallOrder && (
          <>
            <AiVoiceOnboardingTooltip
              open={
                onboardingOpen &&
                activePage === 'shop' &&
                !selectedProduct &&
                !shareSyncOpen &&
                !activePaymentOrder
              }
              stepIndex={onboardingStep}
              onNext={handleNextOnboardingStep}
              onPrev={handlePrevOnboardingStep}
              onDismiss={handleDismissOnboarding}
              onTryNow={(prompt) => handleOpenVoice(prompt)}
            />
            <button
              type="button"
              data-testid="floating-voice-fab"
              onClick={() => handleOpenVoice()}
              aria-label="Talk to VOICE DOST AI Assistant"
              className={`fixed bottom-5 right-5 z-40 h-13 px-4 rounded-full bg-[#115E38] hover:bg-[#0B3D24] text-white shadow-xl border border-white/15 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold transition-transform hover:scale-[1.03] cursor-pointer ${
                onboardingOpen &&
                activePage === 'shop' &&
                !selectedProduct &&
                !shareSyncOpen &&
                !activePaymentOrder
                  ? 'ring-4 ring-[#115E38]/25 ring-offset-2 ring-offset-[#F6F7F5]'
                  : ''
              }`}
            >
              <Mic className="w-4 h-4 text-[#A7E3BE] shrink-0" aria-hidden="true" />
              <span>AI Full Control</span>
            </button>
          </>
        )}

      {/* Optional AI Voice Delivery Announcement Banner */}
      <AiDeliveryAnnouncementBanner
        announcement={activeDeliveryAnnouncement}
        autoVoiceEnabled={voiceDeliveryAnnouncementsEnabled}
        onReplay={() => {
          if (!activeDeliveryAnnouncement) return;
          const matched = orders.find((o) => o.id === activeDeliveryAnnouncement.orderId);
          if (matched) {
            playDeliveryVoiceAnnouncement(
              {
                orderId: matched.id,
                customerName: matched.customerName,
                itemCount: matched.items.reduce((sum, item) => sum + item.quantity, 0),
                total: matched.total,
                deliveryAddress: matched.deliveryAddress,
              },
              Boolean(activeDeliveryAnnouncement.isPreview)
            );
          } else {
            const currentLang = languageRef.current;
            const replayText = activeDeliveryAnnouncement.text;
            const replayOrderId = activeDeliveryAnnouncement.orderId;
            setActiveDeliveryAnnouncement((curr) => (curr ? { ...curr, status: 'speaking' } : null));
            void speakWithAiVoice(replayText, {
              voiceName: loadSavedAiVoice(),
              speechLang: getLanguageOption(currentLang).speechLang,
              onEnd: () => {
                setActiveDeliveryAnnouncement((curr) =>
                  curr && curr.orderId === replayOrderId ? { ...curr, status: 'completed' } : curr
                );
              },
            });
          }
        }}
        onStop={handleStopDeliveryAnnouncement}
        onDismiss={handleDismissDeliveryAnnouncement}
        onTrackOrder={(orderId) => {
          setNotifications((prev) =>
            prev.map((n) => (n.orderId === orderId ? { ...n, read: true } : n))
          );
          setActivePage('account');
        }}
        onDisableAutoVoice={() => handleToggleVoiceDeliveryAnnouncements(false)}
      />

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111814] text-white text-xs sm:text-sm font-medium shadow-xl inline-flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#A7E3BE] shrink-0" aria-hidden="true" />
          {toastMessage}
        </div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={(id) => void handleToggleWishlist(id)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cartItems}
        addresses={addresses}
        userProfile={userProfile}
        liveLocation={liveLocation}
        detectingLocation={detectingLocation}
        locationError={locationError}
        onDetectLiveLocation={handleDetectLiveLocation}
        onSelectCoordinates={handleSelectLocationCoordinates}
        loyaltyVouchers={loyaltyVouchers}
        onPlaceOrder={handlePlaceOrder}
        onViewOrderHistory={() => setActivePage('account')}
      />

      <VoiceAssistantModal
        open={voiceOpen}
        onClose={() => {
          setVoiceOpen(false);
          setVoicePrefill(undefined);
        }}
        initialPrompt={voicePrefill}
        products={products}
        cartItems={cartItems}
        appStateSummary={appStateSummary}
        language={language}
        onLanguageChange={setLanguage}
        onSwitchToChat={() => {
          setVoiceOpen(false);
          setVoicePrefill(undefined);
          setChatOpen(true);
        }}
        onAddToCart={handleAddToCart}
        onRemoveFromCart={handleRemoveFromCart}
        onExecuteAiControl={(outcome) => handleExecuteAiControl(outcome, 'voice')}
        liveLocation={liveLocation}
        detectingLocation={detectingLocation}
        locationError={locationError}
        onDetectLiveLocation={handleDetectLiveLocation}
        onSelectCoordinates={handleSelectLocationCoordinates}
        onAutoPlaceOrder={handleJarvisAutoPlaceOrder}
        onOpenPaymentModal={(orderId) => setActivePaymentOrderId(orderId)}
      />

      <AiChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        products={products}
        cartItems={cartItems}
        appStateSummary={appStateSummary}
        language={language}
        onLanguageChange={setLanguage}
        onSwitchToVoice={() => {
          setChatOpen(false);
          setVoiceOpen(true);
        }}
        onAddToCart={handleAddToCart}
        onExecuteAiControl={(outcome) => handleExecuteAiControl(outcome, 'chat')}
        liveLocation={liveLocation}
        detectingLocation={detectingLocation}
        locationError={locationError}
        onDetectLiveLocation={handleDetectLiveLocation}
        onSelectCoordinates={handleSelectLocationCoordinates}
        onOpenPaymentModal={(orderId) => setActivePaymentOrderId(orderId)}
      />

      <PaymentLinkModal
        order={activePaymentOrder}
        onClose={() => setActivePaymentOrderId(null)}
        onCompletePayment={handleCompletePaymentLink}
        onViewOrderHistory={() => {
          setActivePaymentOrderId(null);
          setActivePage('account');
        }}
      />

      <ShareAndSyncModal
        open={shareSyncOpen}
        onClose={() => setShareSyncOpen(false)}
        githubRepoUrl={githubRepoUrl}
        onSaveGitHubRepoUrl={handleSaveGitHubRepoUrl}
        isCloudSignedIn={Boolean(firebaseUser)}
        syncingNow={syncingNow}
        lastSyncedAt={lastSyncedAt}
        syncedSummary={{
          cartCount: cartTotals.itemCount,
          ordersCount: orders.length,
          wishlistCount: wishlistIds.length,
          dostPoints: summarizeLoyalty(loyaltyTransactions, loyaltyVouchers).availablePoints,
        }}
        onSyncNow={handleSyncNow}
      />

      <OrderPlacedCallModal
        order={activeCallOrder}
        language={language}
        onClose={() => setActiveCallOrder(null)}
        onConfirmCallHandled={(orderId) => {
          showToast(`Customer call confirmed for Order #${orderId}`);
        }}
      />

      <SmartFutureHubModal
        open={smartFutureOpen}
        initialTab={smartFutureTab}
        onClose={() => setSmartFutureOpen(false)}
        products={products}
        orders={orders}
        language={language}
        liveLocation={liveLocation}
        onAddToCart={handleAddToCart}
        onAutoPlaceOrder={handleJarvisAutoPlaceOrder}
        onOpenPaymentModal={(orderId) => setActivePaymentOrderId(orderId)}
      />

      <PhoneOtpLoginModal
        open={phoneLoginModalOpen}
        onClose={() => setPhoneLoginModalOpen(false)}
        authLoading={authLoading}
        onStartPhoneOtp={handleStartPhoneOtp}
        onConfirmPhoneOtp={handleConfirmPhoneOtp}
        onSignInGoogle={handleSignInGoogle}
        onSignInEmailPassword={handleSignInEmailPassword}
        onSignUpEmailPassword={handleSignUpEmailPassword}
      />

      <MfaChallengeModal
        resolver={pendingMfaResolver}
        onClose={() => setPendingMfaResolver(null)}
        onSendMfaCode={handleSendMfaChallengeCode}
        onVerifyMfaCode={handleVerifyMfaChallengeCode}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VoiceDostApp />
    </ErrorBoundary>
  );
}
