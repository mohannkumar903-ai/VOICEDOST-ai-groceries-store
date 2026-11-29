import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { CartItem } from '../types';
import {
  calculateCartTotals,
  formatINR,
  FREE_DELIVERY_THRESHOLD,
} from '../utils/groceryEngine';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const totals = calculateCartTotals(items);
  const freeProgress = Math.min(100, Math.round((totals.subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111814]">Your Shopping Cart</h2>
            <p className="text-xs text-[#526058] tabular-nums">
              {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'} · 10–15 min delivery
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="w-9 h-9 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-[#526058] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F4FAF6] border-b border-[#DCEEE3]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#0B3D24] mb-1.5">
              <Truck className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
              {totals.freeDeliveryRemaining === 0 ? (
                <span>You unlocked free express delivery on this order.</span>
              ) : (
                <span className="tabular-nums">
                  Add {formatINR(totals.freeDeliveryRemaining)} more for free delivery.
                </span>
              )}
            </div>
            <div className="h-1.5 w-full bg-[#DCEEE3] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#115E38] transition-all duration-300"
                style={{ width: `${freeProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-neutral-100">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#EBF5EF] text-[#115E38] flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#111814] mb-1">
                Your cart is empty
              </h3>
              <p className="text-sm text-[#526058] max-w-xs mb-6">
                Add fresh produce, dairy, or pantry essentials—or tap Voice AI to order hands-free.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-[#115E38] text-white text-sm font-medium hover:bg-[#0B3D24] transition-colors cursor-pointer"
              >
                Explore Groceries
              </button>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div key={product.id} className="py-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F7F9F7] border border-neutral-200/80 shrink-0">
                  <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#111814] truncate">{product.name}</p>
                  <p className="text-xs text-[#526058] mb-2">
                    {product.unit} · {formatINR(product.price)} each
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-neutral-200 rounded-lg h-8">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product.id, quantity - 1)}
                        aria-label={`Decrease quantity of ${product.name}`}
                        className="w-7 h-8 flex items-center justify-center hover:bg-neutral-100 rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(product.id, Math.min(product.stock, quantity + 1))
                        }
                        aria-label={`Increase quantity of ${product.name}`}
                        className="w-7 h-8 flex items-center justify-center hover:bg-neutral-100 rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-[#111814] tabular-nums">
                        {formatINR(product.price * quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name} from cart`}
                        className="p-1.5 text-[#526058] hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-neutral-200 bg-[#F7F9F7] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#526058]">
                <span>Item subtotal</span>
                <span className="tabular-nums text-[#111814]">{formatINR(totals.subtotal)}</span>
              </div>
              {totals.savings > 0 && (
                <div className="flex justify-between text-[#115E38]">
                  <span>MRP savings</span>
                  <span className="tabular-nums font-medium">-{formatINR(totals.savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#526058]">
                <span>Delivery fee</span>
                <span className="tabular-nums text-[#111814]">
                  {totals.deliveryFee === 0 ? 'Free' : formatINR(totals.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base text-[#111814] pt-2 border-t border-neutral-200">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatINR(totals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-12 rounded-xl bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              Proceed to Checkout · {formatINR(totals.total)}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
