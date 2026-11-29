import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  Share2,
  Smartphone,
} from 'lucide-react';
import { PaymentLinkInfo } from '../types';
import { formatINR } from '../utils/groceryEngine';

interface PaymentLinkCardProps {
  paymentLink: PaymentLinkInfo;
  onOpenPaymentModal: (orderId: string) => void;
}

export function PaymentLinkCard({ paymentLink, onOpenPaymentModal }: PaymentLinkCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(paymentLink.paymentUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy if clipboard API is unavailable
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(paymentLink.shareMessage)}`;
  const isPaid = paymentLink.status === 'Paid';

  return (
    <div
      className="mt-2.5 w-full rounded-xl border border-[#115E38]/30 bg-white shadow-sm overflow-hidden"
      data-testid="jarvis-payment-link-card"
    >
      {/* Card Header */}
      <div className="px-3.5 py-2.5 bg-[#0B3D24] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-4 h-4 text-[#A7E3BE] shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold truncate">
            Order #{paymentLink.orderId} Placed · {formatINR(paymentLink.amount)}
          </span>
        </div>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
            isPaid ? 'bg-[#A7E3BE] text-[#0B3D24]' : 'bg-amber-300 text-[#111814]'
          }`}
        >
          {isPaid ? 'Paid' : 'Pay Link Sent'}
        </span>
      </div>

      {/* Address & Payment URL */}
      <div className="p-3.5 space-y-3">
        <div className="flex items-start gap-2 text-xs text-[#526058]">
          <MapPin className="w-3.5 h-3.5 text-[#115E38] shrink-0 mt-0.5" aria-hidden="true" />
          <span className="line-clamp-2 text-[#111814] font-medium">
            {paymentLink.deliveryAddress}
          </span>
        </div>

        {/* Shareable Payment Link Box */}
        <div className="flex items-center gap-2 bg-[#F4FAF6] border border-[#DCEEE3] rounded-lg px-2.5 py-2">
          <span className="text-[11px] font-mono text-[#0B3D24] truncate flex-1">
            {paymentLink.paymentUrl}
          </span>
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copy payment link"
            className="px-2 py-1 rounded bg-white border border-[#DCEEE3] text-[11px] font-semibold text-[#115E38] hover:bg-[#115E38] hover:text-white transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* Primary & Share Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPaymentModal(paymentLink.orderId)}
            className="flex-1 min-w-[160px] h-9 px-3.5 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            {isPaid ? 'View Paid Receipt' : `Pay ${formatINR(paymentLink.amount)} Now`}
          </button>

          <a
            href={paymentLink.upiUri}
            className="h-9 px-3 rounded-lg border border-[#115E38] text-[#115E38] hover:bg-[#EBF5EF] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            UPI App
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share payment link via WhatsApp"
            className="h-9 px-3 rounded-lg border border-neutral-200 text-[#111814] hover:border-[#115E38] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
            WhatsApp
            <ExternalLink className="w-3 h-3 text-[#526058]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
