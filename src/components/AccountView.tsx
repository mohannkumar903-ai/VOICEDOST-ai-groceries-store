import { useEffect, useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import {
  ArrowLeftRight,
  Award,
  Bike,
  CheckCircle2,
  Cloud,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Package,
  PhoneCall,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import {
  Address,
  LoyaltyRewardOption,
  LoyaltyTransaction,
  LoyaltyVoucher,
  Order,
  Product,
  UserProfile,
} from '../types';
import { formatINR, validateAddressInput } from '../utils/groceryEngine';
import { summarizeLoyalty } from '../utils/loyaltyPoints';
import { AuthMethodsCard } from './AuthMethodsCard';
import { DostPointsSection } from './DostPointsSection';
import { LiveDeliveryMapTracker } from './LiveDeliveryMapTracker';
import { ProductVisual } from './ProductVisual';

interface AccountViewProps {
  userProfile: UserProfile | null;
  authProviderIds: string[];
  verifiedPhoneNumber?: string | null;
  authLoading: boolean;
  onSignInGoogle: () => Promise<void>;
  onSwitchGoogleAccount: () => Promise<void>;
  onStartPhoneOtp: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onConfirmPhoneOtp: (confirmation: ConfirmationResult, otpCode: string) => Promise<void>;
  onStartLinkPhone: (phoneE164: string, recaptchaContainerId: string) => Promise<ConfirmationResult>;
  onLinkGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (displayName: string, phone: string) => Promise<void>;
  addresses: Address[];
  onSaveAddress: (address: Address, isNew: boolean) => Promise<void>;
  onDeleteAddress: (addressId: string) => Promise<void>;
  orders: Order[];
  onCancelOrder: (orderId: string) => Promise<void>;
  onCallCustomerOrder: (order: Order) => void;
  wishlistIds: string[];
  products: Product[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  loyaltyTransactions: LoyaltyTransaction[];
  loyaltyVouchers: LoyaltyVoucher[];
  onRedeemReward: (reward: LoyaltyRewardOption) => Promise<LoyaltyVoucher>;
  onOpenShareAndSync: () => void;
  onGoShop: () => void;
}

const TRACKING_STEPS = ['Placed', 'Processing', 'Packed', 'Out for Delivery', 'Delivered'] as const;

export function AccountView({
  userProfile,
  authProviderIds,
  verifiedPhoneNumber,
  authLoading,
  onSignInGoogle,
  onSwitchGoogleAccount,
  onStartPhoneOtp,
  onConfirmPhoneOtp,
  onStartLinkPhone,
  onLinkGoogle,
  onSignOut,
  onUpdateProfile,
  addresses,
  onSaveAddress,
  onDeleteAddress,
  orders,
  onCancelOrder,
  onCallCustomerOrder,
  wishlistIds,
  products,
  onToggleWishlist,
  onAddToCart,
  loyaltyTransactions,
  loyaltyVouchers,
  onRedeemReward,
  onOpenShareAndSync,
  onGoShop,
}: AccountViewProps) {
  const [tab, setTab] = useState<'orders' | 'rewards' | 'wishlist' | 'addresses' | 'profile'>(
    'orders'
  );
  const [authError, setAuthError] = useState('');

  // Profile form
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [profileSaved, setProfileSaved] = useState(false);

  // Add Address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(userProfile?.displayName || '');
  const [addrPhone, setAddrPhone] = useState(userProfile?.phone || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setDisplayName(userProfile?.displayName || '');
    setPhone(userProfile?.phone || '');
    setAddrName(userProfile?.displayName || '');
    setAddrPhone(userProfile?.phone || '');
  }, [userProfile]);

  const wishlistedProducts = products.filter((p) => wishlistIds.includes(p.id));
  const loyaltySummary = summarizeLoyalty(loyaltyTransactions, loyaltyVouchers);

  const handleGoogleAuth = async () => {
    setAuthError('');
    try {
      await onSignInGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleSaveAddressForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateAddressInput({
      label: addrLabel,
      recipientName: addrName,
      phone: addrPhone,
      street: addrStreet,
      city: addrCity,
      postalCode: addrPostal,
    });
    if (Object.keys(errs).length > 0) {
      setAddrErrors(errs);
      return;
    }
    setAddrErrors({});
    await onSaveAddress(
      {
        id: `addr-${Date.now()}`,
        userId: userProfile?.uid || 'guest-user',
        label: addrLabel.trim(),
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        postalCode: addrPostal.trim(),
        isDefault: addresses.length === 0,
      },
      true
    );
    setShowAddAddress(false);
    setAddrStreet('');
    setAddrCity('');
    setAddrPostal('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Account Header & Auth Card */}
      <section className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#115E38] text-white flex items-center justify-center font-display text-xl font-bold shrink-0">
            {userProfile ? userProfile.displayName.charAt(0).toUpperCase() : <User className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-xs font-medium text-[#115E38]">
              {userProfile
                ? `${userProfile.role === 'admin' ? 'Store Admin' : 'Verified Member'} · Synced with Cloud`
                : 'Guest Session · Sign in to sync across devices'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#111814]">
              {userProfile ? userProfile.displayName : 'Your VOICE DOST Account'}
            </h1>
            <p className="text-sm text-[#526058]">
              {userProfile
                ? userProfile.email
                : 'Sign in with Google to save your addresses, wishlist, and order history securely.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center md:justify-end gap-3">
          <button
            type="button"
            onClick={() => setTab('rewards')}
            className="h-11 px-4 rounded-lg bg-[#EBF5EF] border border-[#BFE3CD] text-[#0B3D24] text-sm font-semibold hover:bg-[#DCF0E4] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Award className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
            <span className="tabular-nums">{loyaltySummary.availablePoints} Dost Points</span>
          </button>

          <button
            type="button"
            onClick={onOpenShareAndSync}
            data-testid="account-sync-share-btn"
            className="h-11 px-4 rounded-lg border border-neutral-200 bg-white text-[#111814] text-sm font-medium hover:border-[#115E38] hover:text-[#115E38] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Cloud className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
            Sync & Live Link
          </button>

          {userProfile ? (
            <>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSwitchGoogleAccount()}
                className="h-11 px-4 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-[#111814] hover:border-[#115E38] hover:text-[#115E38] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Change Account
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="h-11 px-5 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-[#111814] hover:border-red-500 hover:text-red-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void handleGoogleAuth()}
              className="h-11 px-6 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-50 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {authLoading ? 'Signing in...' : 'Sign In / Sign Up with Google'}
            </button>
          )}
          {authError && <p className="w-full text-xs text-red-700">{authError}</p>}
        </div>
      </section>

      {/* Phone Number OTP, Gmail Account, or Both Authentication Card */}
      <AuthMethodsCard
        userProfile={userProfile}
        providerIds={authProviderIds}
        verifiedPhoneNumber={verifiedPhoneNumber}
        authLoading={authLoading}
        onSignInGoogle={onSignInGoogle}
        onSwitchGoogleAccount={onSwitchGoogleAccount}
        onStartPhoneOtp={onStartPhoneOtp}
        onConfirmPhoneOtp={onConfirmPhoneOtp}
        onStartLinkPhone={onStartLinkPhone}
        onLinkGoogle={onLinkGoogle}
        onSignOut={onSignOut}
      />

      {/* Section Tabs */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="flex items-center gap-2 overflow-x-auto border-b border-neutral-200 pb-3"
      >
        {(
          [
            { id: 'orders', label: `Orders & Tracking (${orders.length})`, icon: Package },
            {
              id: 'rewards',
              label: `Dost Points (${loyaltySummary.availablePoints} pts)`,
              icon: Award,
            },
            { id: 'wishlist', label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
            { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            { id: 'profile', label: 'Profile Settings', icon: User },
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
              onClick={() => setTab(item.id)}
              className={`h-10 px-4 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#115E38] text-white'
                  : 'bg-[#F7F9F7] text-[#526058] hover:text-[#111814]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab: Dost Points Loyalty Rewards */}
      {tab === 'rewards' && (
        <DostPointsSection
          transactions={loyaltyTransactions}
          vouchers={loyaltyVouchers}
          onRedeemReward={onRedeemReward}
          onGoShop={onGoShop}
        />
      )}

      {/* Tab 1: Orders & Live Delivery Tracking */}
      {tab === 'orders' && (
        <section className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#111814] mb-1">
                No orders placed yet
              </p>
              <p className="text-sm text-[#526058]">
                Once you check out, you can track your live delivery status right here.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const currentStepIndex = TRACKING_STEPS.indexOf(
                order.deliveryStatus as (typeof TRACKING_STEPS)[number]
              );
              const isCancelled = order.deliveryStatus === 'Cancelled';

              return (
                <article
                  key={order.id}
                  className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
                    <div>
                      <p className="text-xs text-[#526058] tabular-nums">
                        Order <span className="font-mono font-semibold text-[#111814]">{order.id}</span> ·{' '}
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                      <p className="text-sm font-medium text-[#111814] mt-1">
                        {order.deliveryAddress}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right">
                        <p className="text-base font-bold text-[#111814] tabular-nums">
                          {formatINR(order.total)}
                        </p>
                        <p className="text-xs text-[#526058]">
                          {order.paymentMethod} · {order.paymentStatus}
                        </p>
                      </div>
                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => onCallCustomerOrder(order)}
                          className="px-3 py-1.5 rounded-lg border border-[#BFE3CD] bg-[#EBF5EF] text-xs font-semibold text-[#0B3D24] hover:bg-[#DCF0E4] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                          Order Call
                        </button>
                      )}
                      {order.deliveryStatus === 'Placed' && (
                        <button
                          type="button"
                          onClick={() => void onCancelOrder(order.id)}
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Delivery Tracker */}
                  {isCancelled ? (
                    <p className="text-sm font-medium text-red-700">
                      Status: Cancelled — this order will not be delivered.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#526058] mb-2">
                          <span className="font-semibold text-[#115E38] inline-flex items-center gap-1.5">
                            <Bike className="w-4 h-4" aria-hidden="true" />
                            Delivery Status: {order.deliveryStatus}
                          </span>
                          <span>Express Doorstep Delivery</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {TRACKING_STEPS.map((step, idx) => {
                            const completed = currentStepIndex >= idx;
                            return (
                              <div
                                key={step}
                                className={`py-2 px-2.5 rounded-lg border text-center text-xs font-medium ${
                                  completed
                                    ? 'border-[#115E38] bg-[#EBF5EF] text-[#0B3D24]'
                                    : 'border-neutral-200 bg-[#F7F9F7] text-[#526058]'
                                }`}
                              >
                                {completed && (
                                  <CheckCircle2 className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-[#115E38]" />
                                )}
                                {step}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {order.deliveryStatus === 'Out for Delivery' && (
                        <LiveDeliveryMapTracker order={order} />
                      )}
                    </div>
                  )}

                  {/* Line Items */}
                  <div className="flex flex-wrap gap-3 pt-1">
                    {order.items.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center gap-2.5 bg-[#F7F9F7] rounded-lg px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#111814]">{item.name}</span>
                        <span className="text-[#526058] tabular-nums">
                          × {item.quantity} ({formatINR(item.price * item.quantity)})
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Tab 2: Wishlist */}
      {tab === 'wishlist' && (
        <section>
          {wishlistedProducts.length === 0 ? (
            <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#111814] mb-1">
                Your wishlist is empty
              </p>
              <p className="text-sm text-[#526058]">
                Tap the heart icon on any grocery item to save it for quick re-ordering.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {wishlistedProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F7F9F7]">
                    <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#526058]">
                        {product.category} · {product.unit}
                      </p>
                      <p className="font-semibold text-sm text-[#111814] mt-0.5">{product.name}</p>
                      <p className="text-sm font-bold text-[#111814] tabular-nums mt-1">
                        {formatINR(product.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, 1)}
                        className="flex-1 h-9 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Add to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-[#526058] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Saved Addresses */}
      {tab === 'addresses' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#111814]">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="h-10 px-4 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Address
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={(e) => void handleSaveAddressForm(e)}
              className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
              noValidate
            >
              <div>
                <label htmlFor="save-addr-label" className="block text-xs font-medium mb-1">
                  Label (Home / Work)
                </label>
                <input
                  id="save-addr-label"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-neutral-200 text-sm"
                />
                {addrErrors.label && <p className="text-xs text-red-600 mt-1">{addrErrors.label}</p>}
              </div>
              <div>
                <label htmlFor="save-addr-name" className="block text-xs font-medium mb-1">
                  Recipient Name
                </label>
                <input
                  id="save-addr-name"
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-neutral-200 text-sm"
                />
                {addrErrors.recipientName && (
                  <p className="text-xs text-red-600 mt-1">{addrErrors.recipientName}</p>
                )}
              </div>
              <div>
                <label htmlFor="save-addr-phone" className="block text-xs font-medium mb-1">
                  Phone Number
                </label>
                <input
                  id="save-addr-phone"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-neutral-200 text-sm"
                />
                {addrErrors.phone && <p className="text-xs text-red-600 mt-1">{addrErrors.phone}</p>}
              </div>
              <div>
                <label htmlFor="save-addr-postal" className="block text-xs font-medium mb-1">
                  Postal / PIN Code
                </label>
                <input
                  id="save-addr-postal"
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-neutral-200 text-sm"
                />
                {addrErrors.postalCode && (
                  <p className="text-xs text-red-600 mt-1">{addrErrors.postalCode}</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="save-addr-street" className="block text-xs font-medium mb-1">
                  Street Address
                </label>
                <input
                  id="save-addr-street"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-neutral-200 text-sm"
                />
                {addrErrors.street && (
                  <p className="text-xs text-red-600 mt-1">{addrErrors.street}</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="save-addr-city" className="block text-xs font-medium mb-1">
                  City
                </label>
                <input
                  id="save-addr-city"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-white border border-neutral-200 text-sm"
                />
                {addrErrors.city && <p className="text-xs text-red-600 mt-1">{addrErrors.city}</p>}
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAddress(false)}
                  className="px-4 py-2 rounded-lg border border-neutral-200 bg-white text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] cursor-pointer"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white border border-neutral-200 rounded-2xl p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#115E38] mb-1">
                    {addr.label} {addr.isDefault ? '· Default' : ''}
                  </p>
                  <p className="font-semibold text-sm text-[#111814]">{addr.recipientName}</p>
                  <p className="text-sm text-[#526058] mt-0.5">
                    {addr.street}, {addr.city} {addr.postalCode}
                  </p>
                  <p className="text-xs text-[#526058] mt-1">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteAddress(addr.id)}
                  aria-label={`Delete ${addr.label} address`}
                  className="p-2 rounded-lg text-[#526058] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Profile */}
      {tab === 'profile' && (
        <section className="max-w-xl bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#111814]">Profile Details</h2>
          {!userProfile ? (
            <p className="text-sm text-[#526058]">
              Sign in with Google above to edit and sync your customer profile.
            </p>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!displayName.trim()) return;
                await onUpdateProfile(displayName, phone);
                setProfileSaved(true);
                setTimeout(() => setProfileSaved(false), 3000);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium mb-1">
                  Display Name
                </label>
                <input
                  id="profile-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>
              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium mb-1">
                  Email (Google Verified)
                </label>
                <input
                  id="profile-email"
                  value={userProfile.email}
                  disabled
                  className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-neutral-50 text-sm text-[#526058]"
                />
              </div>
              <div>
                <label htmlFor="profile-phone" className="block text-xs font-medium mb-1">
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] cursor-pointer"
                >
                  Save Changes
                </button>
                {profileSaved && (
                  <span className="text-xs font-medium text-[#115E38]">Profile updated.</span>
                )}
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
