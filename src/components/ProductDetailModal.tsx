import { useState } from 'react';
import { Heart, Minus, Plus, ShoppingBag, Truck, X } from 'lucide-react';
import { Product } from '../types';
import { formatIndianPriceBreakdown, formatINR } from '../utils/groceryEngine';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const pricing = formatIndianPriceBreakdown(product.price, product.mrp);
  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden border border-neutral-200 shadow-2xl grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Gallery */}
        <div className="relative bg-[#F7F9F7] aspect-[4/3] md:aspect-auto md:min-h-[380px]">
          <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="md:hidden absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-neutral-200 flex items-center justify-center text-[#111814] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 mb-2">
              <p className="text-xs font-medium text-[#115E38]">
                {product.category} · {product.unit}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="hidden md:flex w-8 h-8 rounded-lg hover:bg-neutral-100 items-center justify-center text-[#526058] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2
              id="product-modal-title"
              className="font-display text-2xl font-bold text-[#111814] mb-3"
            >
              {product.name}
            </h2>

            <div className="mb-4">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-2xl font-bold text-[#111814] tabular-nums">
                  {pricing.priceFormatted}
                </span>
                {pricing.savings > 0 && (
                  <span className="text-sm text-[#526058] line-through tabular-nums">
                    MRP {pricing.mrpFormatted}
                  </span>
                )}
                {pricing.discountPercent > 0 && (
                  <span className="text-xs font-semibold text-[#115E38] tabular-nums">
                    Save {pricing.savingsFormatted} ({pricing.discountPercent}% off)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#526058] mt-0.5">
                Inclusive of all taxes · Indian Retail Price (₹ INR)
              </p>
            </div>

            <p className="text-sm text-[#526058] leading-relaxed mb-5">{product.description}</p>

            <div className="py-3 border-y border-neutral-200 flex items-center justify-between text-xs text-[#526058] mb-6">
              <span className="inline-flex items-center gap-1.5 text-[#111814] font-medium">
                <Truck className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                Delivered in 10–15 minutes
              </span>
              <span className="tabular-nums">
                {outOfStock ? 'Out of stock' : `${product.stock} units available`}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-neutral-200 rounded-lg h-11">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-11 flex items-center justify-center text-[#111814] hover:bg-neutral-100 rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-11 flex items-center justify-center text-[#111814] hover:bg-neutral-100 rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="flex-1 h-11 px-5 rounded-lg bg-[#115E38] text-white text-sm font-semibold hover:bg-[#0B3D24] disabled:bg-neutral-200 disabled:text-neutral-500 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                {outOfStock
                  ? 'Out of Stock'
                  : `Add to Cart · ${formatINR(product.price * quantity)}`}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className="w-full h-10 rounded-lg border border-neutral-200 text-sm font-medium text-[#111814] hover:border-[#115E38] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-[#526058]'}`}
              />
              {isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
