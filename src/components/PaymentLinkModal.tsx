import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { Order, PaymentMethod } from '../types';
import { formatINR } from '../utils/groceryEngine';
import { buildPaymentLinkInfo } from '../utils/jarvisOrderEngine';

interface PaymentLinkModalProps {
  order: Order | null;
  onClose: () => void;
  onCompletePayment: (orderId: string, method: PaymentMethod, reference: string) => Promise<void>;
  onViewOrderHistory: () => void;
}

export function PaymentLinkModal({
  order,
  onClose,
  onCompletePayment,
  onViewOrderHistory,
}: PaymentLinkModalProps) {
  const [selectedApp, setSelectedApp] = useState<'GPay' | 'PhonePe' | 'Paytm' | 'Card'>('GPay');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [paying, setPaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://voicedost.in';
  const linkInfo = buildPaymentLinkInfo({ order, origin });
  const isPaid = order.paymentStatus === 'Paid';

  const handlePayNow = async () => {
    setError('');
    if (selectedApp !== 'Card') {
      const cleaned = upiId.trim();
      if (!/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,32}$/.test(cleaned)) {
        setError('Enter a valid UPI ID (e.g. name@okaxis or phone@ybl).');
        return;
      }
    }
    setPaying(true);
    try {
      const method: PaymentMethod = selectedApp === 'Card' ? 'Online Payment' : 'UPI';
      const ref =
        selectedApp === 'Card'
          ? `PayLink Card · ${order.id}`
          : `${selectedApp} (${upiId.trim()})`;
      await onCompletePayment(order.id, method, ref);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm payment right now.');
    } finally {
      setPaying(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(linkInfo.paymentUrl);
    } catch {
      // Ignore clipboard failure in headless contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-link-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full my-auto max-h-[92vh] overflow-y-auto border border-neutral-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B3D24] text-white flex items-center justify-between gap-3">
          <div>
            <h2 id="payment-link-modal-title" className="font-display text-lg font-bold">
              VOICE DOST · Instant Payment Link
            </h2>
            <p className="text-xs text-[#A7E3BE]">
              Order #{order.id} · Express 10-min Indian Grocery Delivery
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment link"
            className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Amount & Status Banner */}
          <div className="rounded-xl bg-[#F4FAF6] border border-[#DCEEE3] p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#526058]">
                {isPaid ? 'Amount Paid (₹ INR)' : 'Total Payable (₹ INR)'}
              </p>
              <p className="font-display text-3xl font-bold text-[#0B3D24] tabular-nums">
                {formatINR(order.total)}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                isPaid
                  ? 'bg-[#115E38] text-white'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
              }`}
            >
              {isPaid ? 'Payment Successful' : 'Awaiting Payment'}
            </span>
          </div>

          {/* Delivery Location */}
          <div className="rounded-xl border border-neutral-200 p-3.5 flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#115E38] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-semibold text-[#111814]">Delivering to Live Location</p>
              <p className="text-[#526058] mt-0.5">{order.deliveryAddress}</p>
            </div>
          </div>

          {/* Items Summary */}
          <div className="rounded-xl border border-neutral-200 p-3.5 space-y-2">
            <p className="text-xs font-semibold text-[#526058]">
              Order Items ({order.items.reduce((acc, i) => acc + i.quantity, 0)})
            </p>
            <ul className="space-y-1.5 text-xs">
              {order.items.map((item) => (
                <li key={item.productId} className="flex justify-between gap-2">
                  <span className="text-[#111814] truncate">
                    {item.name} ({item.unit}) × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums shrink-0">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Shareable Link Copy */}
          <div className="flex items-center gap-2 bg-[#F7F9F7] border border-neutral-200 rounded-lg px-3 py-2">
            <span className="text-xs font-mono text-[#526058] truncate flex-1">
              {linkInfo.paymentUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 text-xs font-semibold text-[#115E38] hover:border-[#115E38] inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          </div>

          {isPaid ? (
            <div className="rounded-xl bg-[#EBF5EF] border border-[#115E38]/30 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#115E38] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0B3D24]">
                    Payment Confirmed via {order.paymentReference || order.paymentMethod}
                  </p>
                  <p className="text-xs text-[#526058] mt-0.5">
                    Your order #{order.id} is being packed and will arrive in 10–12 minutes.
                  </p>
                </div>
              </div>
              <div className="flex gap-2.5 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrderHistory();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] cursor-pointer"
                >
                  Track Live Order
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* UPI App Selector */}
              <div>
                <p className="text-xs font-semibold text-[#111814] mb-2">
                  Choose Instant Payment Method
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {(['GPay', 'PhonePe', 'Paytm', 'Card'] as const).map((app) => (
                    <button
                      key={app}
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                        selectedApp === app
                          ? 'border-[#115E38] bg-[#EBF5EF] text-[#0B3D24]'
                          : 'border-neutral-200 text-[#526058] hover:border-[#115E38]'
                      }`}
                    >
                      {app === 'Card' ? (
                        <CreditCard className="w-4 h-4" />
                      ) : (
                        <Smartphone className="w-4 h-4" />
                      )}
                      {app}
                    </button>
                  ))}
                </div>
              </div>

              {selectedApp !== 'Card' && (
                <div>
                  <label htmlFor="paylink-upi-input" className="block text-xs font-medium text-[#111814] mb-1">
                    Your UPI ID (Merchant VPA: {linkInfo.merchantVpa})
                  </label>
                  <input
                    id="paylink-upi-input"
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs text-red-600 font-medium">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={paying}
                onClick={() => void handlePayNow()}
                className="w-full h-11 rounded-xl bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {paying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                {paying ? 'Confirming Payment...' : `Pay ${formatINR(order.total)} Now`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
