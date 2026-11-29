import { useState } from 'react';
import {
  Award,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import {
  Address,
  CartItem,
  LiveLocation,
  LoyaltyVoucher,
  Order,
  PaymentMethod,
  UserProfile,
} from '../types';
import {
  calculateCartTotals,
  formatINR,
  validateAddressInput,
  validatePaymentDetails,
} from '../utils/groceryEngine';
import {
  calculateEarnedDostPoints,
  calculateVoucherDiscount,
} from '../utils/loyaltyPoints';
import { LiveLocationMap } from './LiveLocationMap';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  addresses: Address[];
  userProfile: UserProfile | null;
  liveLocation: LiveLocation | null;
  detectingLocation: boolean;
  locationError: string;
  onDetectLiveLocation: () => Promise<LiveLocation | null>;
  onSelectCoordinates: (lat: number, lng: number) => Promise<LiveLocation | null>;
  loyaltyVouchers: LoyaltyVoucher[];
  onPlaceOrder: (order: Order, newAddress?: Address, appliedVoucherId?: string) => Promise<void>;
  onViewOrderHistory: () => void;
}

const DELIVERY_STEPS = ['Placed', 'Packed', 'Out for Delivery', 'Delivered'] as const;

export function CheckoutModal({
  open,
  onClose,
  items,
  addresses,
  userProfile,
  liveLocation,
  detectingLocation,
  locationError,
  onDetectLiveLocation,
  onSelectCoordinates,
  loyaltyVouchers,
  onPlaceOrder,
  onViewOrderHistory,
}: CheckoutModalProps) {
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddress ? defaultAddress.id : 'new'
  );
  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState(userProfile?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedVoucherId, setSelectedVoucherId] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedEarnedPoints, setConfirmedEarnedPoints] = useState<number>(0);

  const handleUseLiveGps = async () => {
    const loc = await onDetectLiveLocation();
    if (loc) {
      setSelectedAddressId('new');
      setLabel('Live GPS');
      setStreet(loc.street);
      setCity(loc.city);
      setPostalCode(loc.postalCode);
    }
  };

  if (!open) return null;

  const totals = calculateCartTotals(items);
  const activeVouchers = loyaltyVouchers.filter((v) => v.status === 'active');
  const selectedVoucher =
    activeVouchers.find((v) => v.id === selectedVoucherId) || null;
  const voucherCalc = calculateVoucherDiscount(
    totals.subtotal,
    totals.deliveryFee,
    selectedVoucher
  );
  const payableTotal = voucherCalc.finalTotal;
  const earnedDostPointsPreview = calculateEarnedDostPoints(payableTotal);

  const chosenSavedAddress = addresses.find((a) => a.id === selectedAddressId) || null;
  const usingNewAddress = selectedAddressId === 'new' || !chosenSavedAddress;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const nextErrors: Record<string, string> = {};
    const emailVal = (userProfile?.email || customerEmail).trim();
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      nextErrors.email = 'Enter a valid email address for your order receipt.';
    }

    let finalName = chosenSavedAddress?.recipientName || recipientName.trim();
    let finalPhone = chosenSavedAddress?.phone || phone.trim();
    let finalAddressText = chosenSavedAddress
      ? `${chosenSavedAddress.street}, ${chosenSavedAddress.city} ${chosenSavedAddress.postalCode}`
      : '';
    let newAddressObj: Address | undefined;

    if (usingNewAddress) {
      const addrErrors = validateAddressInput({
        label,
        recipientName,
        phone,
        street,
        city,
        postalCode,
      });
      Object.assign(nextErrors, addrErrors);
      finalName = recipientName.trim();
      finalPhone = phone.trim();
      finalAddressText = `${street.trim()}, ${city.trim()} ${postalCode.trim()}`;
      newAddressObj = {
        id: `addr-${Date.now()}`,
        userId: userProfile?.uid || 'guest-user',
        label: label.trim() || 'Home',
        recipientName: finalName,
        phone: finalPhone,
        street: street.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        isDefault: addresses.length === 0,
      };
    }

    const payErrors = validatePaymentDetails({
      method: paymentMethod,
      upiId,
      cardNumber,
      cardExpiry,
      cardCvv,
    });
    Object.assign(nextErrors, payErrors);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const orderId = `VD-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();
    const order: Order = {
      id: orderId,
      userId: userProfile?.uid || 'guest-user',
      customerName: finalName,
      customerEmail: emailVal,
      customerPhone: finalPhone,
      deliveryAddress: finalAddressText,
      items: items.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        unit: product.unit,
        price: product.price,
        quantity,
        imageUrl: product.imageUrl,
      })),
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      discount: totals.savings + voucherCalc.appliedDiscount,
      total: payableTotal,
      paymentMethod,
      paymentReference:
        paymentMethod === 'UPI'
          ? upiId.trim()
          : paymentMethod === 'Online Payment'
          ? `Card •••• ${cardNumber.replace(/\s+/g, '').slice(-4)}`
          : 'Pay at Doorstep',
      paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
      deliveryStatus: 'Placed',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      const voucherIdToUse =
        voucherCalc.eligible && selectedVoucher ? selectedVoucher.id : undefined;
      await onPlaceOrder(order, newAddressObj, voucherIdToUse);
      setConfirmedEarnedPoints(calculateEarnedDostPoints(order.total));
      setSelectedVoucherId(null);
      setConfirmedOrder(order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-3xl w-full my-auto max-h-[92vh] overflow-y-auto border border-neutral-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#111814]">
              {confirmedOrder ? `Order #${confirmedOrder.id} Confirmed` : 'Secure Checkout'}
            </h2>
            <p className="text-xs text-[#526058]">
              {confirmedOrder
                ? 'Preparing your fresh groceries for doorstep delivery'
                : 'Select delivery address and payment method'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close checkout"
            className="w-9 h-9 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-[#526058] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-[#F4FAF6] border border-[#DCEEE3] rounded-xl p-5 flex items-start gap-4">
              <CheckCircle2 className="w-7 h-7 text-[#115E38] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B3D24]">
                  Thank you, {confirmedOrder.customerName}!
                </h3>
                <p className="text-sm text-[#526058] mt-0.5">
                  Order <span className="font-mono font-semibold text-[#111814]">{confirmedOrder.id}</span>{' '}
                  has been placed via {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus}).
                  Estimated arrival: 12 minutes.
                </p>
                {confirmedEarnedPoints > 0 && (
                  <p
                    data-testid="checkout-earned-points-notice"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#115E38] bg-white border border-[#BFE3CD] rounded-lg px-2.5 py-1"
                  >
                    <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />+
                    {confirmedEarnedPoints} Dost Points earned & added to your account!
                  </p>
                )}
              </div>
            </div>

            {/* Delivery Tracking Stepper */}
            <div>
              <p className="text-xs font-semibold text-[#526058] mb-3">Live Delivery Tracking</p>
              <div className="grid grid-cols-4 gap-2">
                {DELIVERY_STEPS.map((step, index) => {
                  const active = index === 0;
                  return (
                    <div
                      key={step}
                      className={`p-3 rounded-xl border text-center ${
                        active
                          ? 'border-[#115E38] bg-[#EBF5EF] text-[#0B3D24]'
                          : 'border-neutral-200 bg-white text-[#526058]'
                      }`}
                    >
                      <div className="flex justify-center mb-1.5">
                        {index === 0 ? (
                          <CheckCircle2 className="w-4 h-4 text-[#115E38]" />
                        ) : index === 1 ? (
                          <Package className="w-4 h-4" />
                        ) : index === 2 ? (
                          <Truck className="w-4 h-4" />
                        ) : (
                          <MapPin className="w-4 h-4" />
                        )}
                      </div>
                      <p className="text-xs font-semibold">{step}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Receipt Summary */}
            <div className="border border-neutral-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#526058] pb-2 border-b border-neutral-100">
                <span>Delivering to</span>
                <span className="text-[#111814] font-medium text-right max-w-sm">
                  {confirmedOrder.deliveryAddress}
                </span>
              </div>
              <ul className="space-y-2 text-sm">
                {confirmedOrder.items.map((item) => (
                  <li key={item.productId} className="flex justify-between">
                    <span className="text-[#111814]">
                      {item.name} ({item.unit}) × {item.quantity}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-neutral-200 flex justify-between font-bold text-[#111814]">
                <span>Total Paid / Payable</span>
                <span className="tabular-nums">{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                  onViewOrderHistory();
                }}
                className="px-5 py-2.5 rounded-lg border border-neutral-200 text-sm font-medium text-[#111814] hover:border-[#115E38] cursor-pointer"
              >
                Track in Order History
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="px-5 py-2.5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 space-y-6" noValidate>
            {submitError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {submitError}
              </div>
            )}

            {/* Step 1: Delivery Address */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-bold text-[#111814]">
                1. Delivery Address
              </h3>

              <LiveLocationMap
                location={liveLocation}
                detecting={detectingLocation}
                error={locationError}
                compact
                onDetectLiveLocation={() => void handleUseLiveGps()}
                onSelectCoordinates={async (lat, lng) => {
                  const loc = await onSelectCoordinates(lat, lng);
                  if (loc) {
                    setSelectedAddressId('new');
                    setLabel('Live GPS');
                    setStreet(loc.street);
                    setCity(loc.city);
                    setPostalCode(loc.postalCode);
                  }
                }}
              />

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'border-[#115E38] bg-[#F4FAF6]'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-[#115E38]">{addr.label}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-[#115E38]" />}
                        </div>
                        <p className="text-sm font-semibold text-[#111814]">{addr.recipientName}</p>
                        <p className="text-xs text-[#526058] mt-0.5 line-clamp-2">
                          {addr.street}, {addr.city} {addr.postalCode}
                        </p>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedAddressId('new')}
                    className={`text-left p-3.5 rounded-xl border border-dashed transition-colors cursor-pointer flex items-center justify-center text-sm font-medium ${
                      usingNewAddress
                        ? 'border-[#115E38] bg-[#F4FAF6] text-[#115E38]'
                        : 'border-neutral-300 text-[#526058] hover:border-[#115E38]'
                    }`}
                  >
                    + Deliver to a New Address
                  </button>
                </div>
              )}

              {!userProfile?.email && (
                <div>
                  <label htmlFor="checkout-email" className="block text-xs font-medium text-[#111814] mb-1">
                    Email for Order Confirmation
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>
              )}

              {usingNewAddress && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label htmlFor="addr-label" className="block text-xs font-medium text-[#111814] mb-1">
                      Address Label
                    </label>
                    <input
                      id="addr-label"
                      type="text"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Home, Work"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.label && <p className="text-xs text-red-600 mt-1">{errors.label}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-name" className="block text-xs font-medium text-[#111814] mb-1">
                      Full Name
                    </label>
                    <input
                      id="addr-name"
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Recipient full name"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.recipientName && (
                      <p className="text-xs text-red-600 mt-1">{errors.recipientName}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="addr-phone" className="block text-xs font-medium text-[#111814] mb-1">
                      Phone Number
                    </label>
                    <input
                      id="addr-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                  </div>
                  <div>
                    <label htmlFor="addr-postal" className="block text-xs font-medium text-[#111814] mb-1">
                      PIN / Postal Code
                    </label>
                    <input
                      id="addr-postal"
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="560038"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.postalCode && (
                      <p className="text-xs text-red-600 mt-1">{errors.postalCode}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="addr-street" className="block text-xs font-medium text-[#111814] mb-1">
                      Street / Flat / Landmark
                    </label>
                    <input
                      id="addr-street"
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="House / Flat no., Building, Street"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.street && <p className="text-xs text-red-600 mt-1">{errors.street}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="addr-city" className="block text-xs font-medium text-[#111814] mb-1">
                      City
                    </label>
                    <input
                      id="addr-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Payment Method */}
            <div className="space-y-3 pt-2 border-t border-neutral-200">
              <h3 className="font-display text-base font-bold text-[#111814]">
                2. Payment Method
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'UPI', label: 'UPI', sub: 'GPay, PhonePe, Paytm', icon: Smartphone },
                    { id: 'Cash on Delivery', label: 'Cash on Delivery', sub: 'Pay at doorstep', icon: Banknote },
                    { id: 'Online Payment', label: 'Online Payment', sub: 'Debit / Credit Card', icon: CreditCard },
                  ] as const
                ).map((option) => {
                  const Icon = option.icon;
                  const active = paymentMethod === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setPaymentMethod(option.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#115E38] bg-[#F4FAF6]'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 mb-2 ${active ? 'text-[#115E38]' : 'text-[#526058]'}`}
                      />
                      <p className="text-sm font-semibold text-[#111814]">{option.label}</p>
                      <p className="text-xs text-[#526058]">{option.sub}</p>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'UPI' && (
                <div>
                  <label htmlFor="upi-id" className="block text-xs font-medium text-[#111814] mb-1">
                    Enter UPI ID
                  </label>
                  <input
                    id="upi-id"
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                  />
                  {errors.upiId && <p className="text-xs text-red-600 mt-1">{errors.upiId}</p>}
                </div>
              )}

              {paymentMethod === 'Online Payment' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-3">
                    <label htmlFor="card-number" className="block text-xs font-medium text-[#111814] mb-1">
                      Card Number
                    </label>
                    <input
                      id="card-number"
                      type="text"
                      inputMode="numeric"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm font-mono focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.cardNumber && (
                      <p className="text-xs text-red-600 mt-1">{errors.cardNumber}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="card-expiry" className="block text-xs font-medium text-[#111814] mb-1">
                      Expiry (MM/YY)
                    </label>
                    <input
                      id="card-expiry"
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="08/29"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm font-mono focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.cardExpiry && (
                      <p className="text-xs text-red-600 mt-1">{errors.cardExpiry}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="card-cvv" className="block text-xs font-medium text-[#111814] mb-1">
                      CVV
                    </label>
                    <input
                      id="card-cvv"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm font-mono focus:outline-none focus:border-[#115E38]"
                    />
                    {errors.cardCvv && (
                      <p className="text-xs text-red-600 mt-1">{errors.cardCvv}</p>
                    )}
                  </div>
                </div>
              )}

              {paymentMethod === 'Cash on Delivery' && (
                <p className="text-xs text-[#526058] bg-[#F7F9F7] p-3 rounded-lg border border-neutral-200">
                  Pay {formatINR(payableTotal)} in cash or via QR scan directly to your delivery
                  partner upon arrival.
                </p>
              )}
            </div>

            {/* Step 3: Dost Points Rewards & Vouchers */}
            <div className="space-y-3 pt-2 border-t border-neutral-200">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#111814] inline-flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                  3. Dost Points Rewards
                </h3>
                {earnedDostPointsPreview > 0 && (
                  <span
                    data-testid="checkout-points-preview"
                    className="text-xs font-semibold text-[#115E38] bg-[#EBF5EF] border border-[#BFE3CD] px-2.5 py-1 rounded-md tabular-nums"
                  >
                    +{earnedDostPointsPreview} Dost Points on this order
                  </span>
                )}
              </div>

              {activeVouchers.length > 0 ? (
                <div className="space-y-2" data-testid="checkout-voucher-list">
                  <p className="text-xs text-[#526058]">
                    Apply one of your redeemed Dost Points discount vouchers:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeVouchers.map((voucher) => {
                      const check = calculateVoucherDiscount(
                        totals.subtotal,
                        totals.deliveryFee,
                        voucher
                      );
                      const isSelected = selectedVoucherId === voucher.id;
                      return (
                        <button
                          key={voucher.id}
                          type="button"
                          data-testid={`apply-voucher-btn-${voucher.id}`}
                          disabled={!check.eligible}
                          onClick={() =>
                            setSelectedVoucherId(isSelected ? null : voucher.id)
                          }
                          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                            isSelected
                              ? 'border-[#115E38] bg-[#EBF5EF]'
                              : 'border-neutral-200 bg-white hover:border-[#115E38]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0B3D24]">
                              <Tag className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                              {voucher.code}
                            </span>
                            <span className="text-xs font-bold text-[#115E38] tabular-nums">
                              -{formatINR(voucher.discountAmount)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[#111814] mt-1">
                            {voucher.label}
                          </p>
                          <p className="text-[11px] text-[#526058] mt-0.5">
                            {check.eligible
                              ? isSelected
                                ? 'Applied to this order (click to remove)'
                                : 'Tap to apply discount'
                              : check.reason}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#526058] bg-[#F7F9F7] px-3.5 py-2.5 rounded-lg border border-neutral-200">
                  You’ll earn <strong className="text-[#115E38]">+{earnedDostPointsPreview} Dost Points</strong>{' '}
                  on this order (1 pt per ₹10). Redeem Dost Points for discount vouchers anytime in
                  Account → Dost Points.
                </p>
              )}
            </div>

            {/* Order Total & Submit */}
            <div className="pt-4 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5 text-xs text-[#526058]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#115E38] shrink-0" />
                  <span>
                    Encrypted checkout · {totals.itemCount} items · Total{' '}
                    <strong className="text-[#111814] tabular-nums">
                      {formatINR(payableTotal)}
                    </strong>
                  </span>
                </div>
                {voucherCalc.appliedDiscount > 0 && selectedVoucher && (
                  <p
                    data-testid="checkout-applied-discount-line"
                    className="text-[#115E38] font-semibold pl-6 tabular-nums"
                  >
                    Dost Points Voucher ({selectedVoucher.code}) saved you{' '}
                    {formatINR(voucherCalc.appliedDiscount)}!
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting || items.length === 0}
                className="h-12 px-7 rounded-xl bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Placing Order...' : `Place Order · ${formatINR(payableTotal)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
