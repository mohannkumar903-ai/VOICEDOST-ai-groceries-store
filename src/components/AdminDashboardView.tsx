import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Lock,
  Package,
  Percent,
  PhoneCall,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  DeliveryStatus,
  GROCERY_CATEGORIES,
  GroceryCategory,
  Order,
  PaymentStatus,
  Product,
  UserProfile,
} from '../types';
import { formatINR, validateProductInput } from '../utils/groceryEngine';
import {
  ALLOWED_OFFER_PERCENTS,
  applyOfferOnlyUpdate,
  computeOfferOnlyPrice,
  detectCurrentOfferPercent,
} from '../utils/fixedPricing';
import { ProductVisual } from './ProductVisual';

interface AdminDashboardViewProps {
  products: Product[];
  orders: Order[];
  customers: UserProfile[];
  isCloudAdmin: boolean;
  onSaveProduct: (product: Product, isNew: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onUpdateOrderStatus: (
    orderId: string,
    deliveryStatus: DeliveryStatus,
    paymentStatus?: PaymentStatus
  ) => Promise<void>;
  onSeedCloudCatalog: () => Promise<void>;
  onSignInAdmin: () => Promise<void>;
  onCallCustomerOrder: (order: Order) => void;
}

const DEFAULT_IMAGES_BY_CATEGORY: Record<GroceryCategory, string> = {
  Fruits: '/src/assets/images/grocery_fruits_1795839972623.jpg',
  Vegetables: '/src/assets/images/grocery_vegetables_1795839971194.jpg',
  'Milk and dairy': '/src/assets/images/grocery_dairy_bakery_1795839974962.jpg',
  'Ice creams': '/src/assets/images/sku_icecream_tubs_scoops_1795859314924.jpg',
  'Soft drinks': '/src/assets/images/sku_soft_drinks_cola_fizz_1795859317081.jpg',
  Snacks: '/src/assets/images/grocery_snacks_drinks_1795839977643.jpg',
  Beverages: '/src/assets/images/brand_tea_coffee_1795842625031.jpg',
  'Rice and grains': '/src/assets/images/grocery_rice_grains_1795839976049.jpg',
  'Bakery products': '/src/assets/images/sku_artisan_croissants_1795857939277.jpg',
  'Household essentials': '/src/assets/images/brand_household_clean_1795842626611.jpg',
  'Personal care': '/src/assets/images/brand_personal_care_1795842627820.jpg',
};

const DELIVERY_STATUS_OPTIONS: DeliveryStatus[] = [
  'Placed',
  'Processing',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const PAGE_SIZE = 25;

export function AdminDashboardView({
  products,
  orders,
  customers,
  isCloudAdmin,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onSeedCloudCatalog,
  onSignInAdmin,
  onCallCustomerOrder,
}: AdminDashboardViewProps) {
  const [tab, setTab] = useState<'products' | 'orders' | 'customers'>('products');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<GroceryCategory | 'All'>('All');
  const [onlyOffersFilter, setOnlyOffersFilter] = useState(false);
  const [page, setPage] = useState(1);
  const [seeding, setSeeding] = useState(false);

  // Add Product / Manage Offers Modal State (Fixed MRP — No Price Edit on Existing Products!)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<GroceryCategory>('Fruits');
  const [formDescription, setFormDescription] = useState('');
  const [formUnit, setFormUnit] = useState('1 kg');
  const [formMrp, setFormMrp] = useState('');
  const [formOfferPercent, setFormOfferPercent] = useState<number>(0);
  const [formStock, setFormStock] = useState('50');
  const [formPopular, setFormPopular] = useState(false);
  const [formOfferLabel, setFormOfferLabel] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [savingProduct, setSavingProduct] = useState(false);

  const totalRevenue = orders
    .filter((o) => o.deliveryStatus !== 'Cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const activeOrdersCount = orders.filter(
    (o) => o.deliveryStatus !== 'Delivered' && o.deliveryStatus !== 'Cancelled'
  ).length;
  const activeOffersCount = products.filter((p) => p.isSpecialOffer).length;

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (onlyOffersFilter && !p.isSpecialOffer) return false;
      if (!q) return true;
      return `${p.name} ${p.category} ${p.unit}`.toLowerCase().includes(q);
    });
  }, [products, search, categoryFilter, onlyOffersFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = visibleProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openCreateModal = () => {
    setIsNewProduct(true);
    setEditingProduct({
      id: `prod-${Date.now()}`,
      name: '',
      category: 'Fruits',
      description: '',
      unit: '1 kg',
      price: 100,
      mrp: 100,
      stock: 50,
      imageUrl: DEFAULT_IMAGES_BY_CATEGORY.Fruits,
      isPopular: false,
      isSpecialOffer: false,
    });
    setFormName('');
    setFormCategory('Fruits');
    setFormDescription('');
    setFormUnit('1 kg');
    setFormMrp('120');
    setFormOfferPercent(0);
    setFormStock('50');
    setFormPopular(false);
    setFormOfferLabel('');
    setFormErrors({});
  };

  const openOfferModal = (product: Product) => {
    setIsNewProduct(false);
    setEditingProduct(product);
    setFormName(product.name);
    setFormCategory(product.category);
    setFormDescription(product.description);
    setFormUnit(product.unit);
    setFormMrp(String(product.mrp));
    setFormOfferPercent(
      product.isSpecialOffer ? detectCurrentOfferPercent(product.price, product.mrp) : 0
    );
    setFormStock(String(product.stock));
    setFormPopular(product.isPopular);
    setFormOfferLabel(product.offerLabel || '');
    setFormErrors({});
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const effectiveMrp = isNewProduct ? Number(formMrp) : editingProduct.mrp;
    const computedPrice = computeOfferOnlyPrice(effectiveMrp, formOfferPercent);
    const stock = Number(formStock);

    const errs = validateProductInput({
      name: formName,
      category: formCategory,
      description: formDescription,
      unit: formUnit,
      price: computedPrice,
      mrp: effectiveMrp,
      stock,
    });

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSavingProduct(true);
    try {
      const updatedProduct: Product = isNewProduct
        ? {
            ...editingProduct,
            name: formName.trim(),
            category: formCategory,
            description: formDescription.trim(),
            unit: formUnit.trim(),
            mrp: Math.max(1, Math.round(effectiveMrp)),
            price: computedPrice,
            stock: Math.max(0, Math.round(stock)),
            imageUrl: DEFAULT_IMAGES_BY_CATEGORY[formCategory],
            isPopular: formPopular,
            isSpecialOffer: formOfferPercent > 0,
            offerLabel:
              formOfferPercent > 0
                ? formOfferLabel.trim() || `${formOfferPercent}% off`
                : undefined,
          }
        : applyOfferOnlyUpdate(editingProduct, {
            name: formName,
            description: formDescription,
            unit: formUnit,
            stock,
            isPopular: formPopular,
            offerPercent: formOfferPercent,
            offerLabel: formOfferLabel,
          });

      await onSaveProduct(updatedProduct, isNewProduct);
      setEditingProduct(null);
    } finally {
      setSavingProduct(false);
    }
  };

  const previewFixedMrp = editingProduct
    ? isNewProduct
      ? Math.max(1, Math.round(Number(formMrp) || 0))
      : editingProduct.mrp
    : 0;
  const previewOfferPrice = computeOfferOnlyPrice(previewFixedMrp, formOfferPercent);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#115E38]">Store Operations · Fixed MRP Mode</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111814]">
            VOICE DOST Admin Dashboard
          </h1>
          <p className="text-sm text-[#526058] mt-0.5">
            {isCloudAdmin
              ? 'Signed in as verified store admin — base MRPs are locked; only offers & stock sync to Firestore.'
              : 'Fixed MRP protection enabled — base prices cannot be edited; manage special offers only.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isCloudAdmin ? (
            <button
              type="button"
              onClick={() => void onSignInAdmin()}
              className="h-10 px-4 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#111814] hover:border-[#115E38] cursor-pointer"
            >
              Sign In as Admin
            </button>
          ) : (
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedCloudCatalog();
                } finally {
                  setSeeding(false);
                }
              }}
              className="h-10 px-4 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#111814] hover:border-[#115E38] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4 text-[#115E38]" />
              {seeding ? 'Syncing...' : 'Sync Flagship Catalog'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="h-10 px-4 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* 4 Tabular KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-[#526058]">Gross Revenue</p>
          <p className="font-display text-2xl font-bold text-[#111814] tabular-nums mt-1">
            {formatINR(totalRevenue)}
          </p>
          <p className="text-xs text-[#115E38] mt-1 tabular-nums">{orders.length} total orders</p>
        </div>
        <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-[#526058]">Active Deliveries</p>
          <p className="font-display text-2xl font-bold text-[#111814] tabular-nums mt-1">
            {activeOrdersCount}
          </p>
          <p className="text-xs text-[#526058] mt-1">In progress right now</p>
        </div>
        <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-[#526058]">Catalog SKUs</p>
          <p
            data-testid="admin-sku-count"
            className="font-display text-2xl font-bold text-[#111814] tabular-nums mt-1"
          >
            {products.length.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#526058] mt-1">Fixed MRP across 9 categories</p>
        </div>
        <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-5">
          <p className="text-xs text-[#526058]">Active Special Offers</p>
          <p className="font-display text-2xl font-bold text-[#115E38] tabular-nums mt-1">
            {activeOffersCount.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#526058] mt-1">Prices locked · Offers only</p>
        </div>
      </div>

      {/* Admin Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex items-center gap-2 border-b border-neutral-200 pb-3 overflow-x-auto"
      >
        {(
          [
            {
              id: 'products',
              label: `Products & Offers (${products.length.toLocaleString('en-IN')})`,
              icon: ShoppingBag,
            },
            { id: 'orders', label: `Orders & Delivery (${orders.length})`, icon: Package },
            { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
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
              className={`h-10 px-4 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#115E38] text-white'
                  : 'bg-[#F7F9F7] text-[#526058] hover:text-[#111814]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Products & Offers (Fixed MRP Protection) */}
      {tab === 'products' && (
        <section className="space-y-4">
          <div className="rounded-xl bg-[#EBF5EF] border border-[#BFE3CD] px-4 py-3 flex items-center gap-2.5 text-xs text-[#0B3D24]">
            <Lock className="w-4 h-4 text-[#115E38] shrink-0" aria-hidden="true" />
            <span>
              <strong>Fixed Price Policy Active:</strong> Base MRP is locked and cannot be edited or
              changed. Use <strong>Manage Offers</strong> to toggle or update discount offers only.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <label htmlFor="admin-product-search" className="sr-only">
                Search inventory
              </label>
              <Search className="w-4 h-4 text-[#526058] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-product-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={`Search ${products.length.toLocaleString('en-IN')}+ products by name or brand...`}
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
              />
            </div>

            <select
              aria-label="Filter inventory by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as GroceryCategory | 'All');
                setPage(1);
              }}
              className="h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#111814] cursor-pointer"
            >
              <option value="All">All 9 Categories</option>
              {GROCERY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setOnlyOffersFilter((v) => !v);
                setPage(1);
              }}
              aria-pressed={onlyOffersFilter}
              className={`h-10 px-3.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                onlyOffersFilter
                  ? 'bg-[#115E38] text-white border-[#115E38]'
                  : 'bg-white text-[#111814] border-neutral-200 hover:border-[#115E38]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              Offers Only
            </button>
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#F7F9F7] text-xs text-[#526058]">
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Fixed MRP / Offer Price</th>
                  <th className="py-3 px-4 font-semibold">Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {paginatedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-[#F7F9F7]/60">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F7F9F7] shrink-0">
                          <ProductVisual imageUrl={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111814] truncate max-w-[260px]">
                            {product.name}
                          </p>
                          <p className="text-xs text-[#526058]">{product.unit}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#526058] whitespace-nowrap">{product.category}</td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#111814]">
                          {formatINR(product.price)}
                        </span>
                        {product.price < product.mrp ? (
                          <span className="text-xs text-[#526058] line-through">
                            MRP {formatINR(product.mrp)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#526058] inline-flex items-center gap-0.5">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            Fixed
                          </span>
                        )}
                      </div>
                      {product.isSpecialOffer && (
                        <span className="inline-block mt-0.5 text-[11px] font-semibold text-[#115E38]">
                          Offer: {product.offerLabel || 'Special Offer'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          product.stock === 0
                            ? 'text-red-700'
                            : product.stock <= 25
                              ? 'text-amber-700'
                              : 'text-[#115E38]'
                        }`}
                      >
                        {product.stock} units
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        data-testid={`admin-manage-offer-${product.id}`}
                        onClick={() => openOfferModal(product)}
                        aria-label={`Manage offers for ${product.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#BFE3CD] bg-[#EBF5EF] text-xs font-semibold text-[#0B3D24] hover:bg-[#115E38] hover:text-white mr-2 cursor-pointer transition-colors"
                      >
                        <Percent className="w-3.5 h-3.5" aria-hidden="true" />
                        Manage Offers
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteProduct(product.id)}
                        aria-label={`Delete ${product.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#526058]">
            <p className="tabular-nums">
              Showing{' '}
              <strong className="text-[#111814]">
                {visibleProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, visibleProducts.length)}
              </strong>{' '}
              of <strong className="text-[#111814]">{visibleProducts.length.toLocaleString('en-IN')}</strong>{' '}
              matching SKUs
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-lg border border-neutral-200 bg-white text-[#111814] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="font-semibold text-[#111814] tabular-nums">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-3 rounded-lg border border-neutral-200 bg-white text-[#111814] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: Orders & Delivery Management */}
      {tab === 'orders' && (
        <section className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#F7F9F7] border border-neutral-200 rounded-2xl p-10 text-center text-sm text-[#526058]">
              No customer orders recorded yet.
            </div>
          ) : (
            <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-[#F7F9F7] text-xs text-[#526058]">
                    <th className="py-3 px-4 font-semibold">Order ID</th>
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Items</th>
                    <th className="py-3 px-4 font-semibold">Total & Payment</th>
                    <th className="py-3 px-4 font-semibold">Delivery Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F7F9F7]/60">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#111814]">
                        {order.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#111814]">{order.customerName}</p>
                        <p className="text-xs text-[#526058]">{order.customerPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#526058] max-w-xs">
                        {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        <p className="font-semibold text-[#111814]">{formatINR(order.total)}</p>
                        <p className="text-xs text-[#526058]">
                          {order.paymentMethod} · {order.paymentStatus}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <label htmlFor={`status-${order.id}`} className="sr-only">
                            Delivery status for {order.id}
                          </label>
                          <select
                            id={`status-${order.id}`}
                            value={order.deliveryStatus}
                            onChange={(e) => {
                              const nextStatus = e.target.value as DeliveryStatus;
                              const nextPayment: PaymentStatus =
                                nextStatus === 'Delivered' ? 'Paid' : order.paymentStatus;
                              void onUpdateOrderStatus(order.id, nextStatus, nextPayment);
                            }}
                            className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#111814] focus:outline-none focus:border-[#115E38] cursor-pointer"
                          >
                            {DELIVERY_STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => onCallCustomerOrder(order)}
                            className="h-9 px-2.5 rounded-lg border border-[#BFE3CD] bg-[#EBF5EF] hover:bg-[#DCF0E4] text-xs font-semibold text-[#0B3D24] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                            Call
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Customers Directory */}
      {tab === 'customers' && (
        <section className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F7F9F7] text-xs text-[#526058]">
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Orders</th>
                <th className="py-3 px-4 font-semibold text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {customers.map((customer) => {
                const custOrders = orders.filter(
                  (o) =>
                    o.userId === customer.uid ||
                    o.customerEmail.toLowerCase() === customer.email.toLowerCase()
                );
                const spend = custOrders.reduce((acc, o) => acc + o.total, 0);
                return (
                  <tr key={customer.uid} className="hover:bg-[#F7F9F7]/60">
                    <td className="py-3.5 px-4 font-semibold text-[#111814]">
                      {customer.displayName}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-sm text-[#111814]">{customer.email}</p>
                      <p className="text-xs text-[#526058]">{customer.phone || '—'}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#115E38] capitalize">
                      {customer.role}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{custOrders.length}</td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums">
                      {formatINR(spend)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Add Product / Fixed-MRP Offers-Only Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          data-testid="admin-offer-modal"
          aria-label={isNewProduct ? 'Add grocery product' : 'Manage product offers'}
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-neutral-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111814]">
                  {isNewProduct ? 'Add New Grocery Product' : `Manage Offers · ${editingProduct.name}`}
                </h2>
                {!isNewProduct && (
                  <p className="text-xs text-[#115E38] inline-flex items-center gap-1 mt-0.5">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    Base MRP ({formatINR(editingProduct.mrp)}) is fixed & locked — offers only
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close product form"
                className="w-8 h-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center text-[#526058] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleProductSubmit(e)} className="p-6 space-y-4" noValidate>
              {/* Fixed MRP + Offers-Only Control Box */}
              <div className="rounded-xl border border-[#BFE3CD] bg-[#F7FBF8] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold text-[#0B3D24]">
                        {isNewProduct ? 'Set Permanent Fixed MRP (₹)' : 'Locked Fixed MRP (Not Editable)'}
                      </p>
                      <p className="text-[11px] text-[#526058]">
                        Selling price is strictly derived from Fixed MRP & active offer %.
                      </p>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <p
                      data-testid="admin-offer-computed-price"
                      className="font-display text-xl font-bold text-[#115E38]"
                    >
                      {formatINR(previewOfferPrice)}
                    </p>
                    <p className="text-[11px] text-[#526058]">
                      Fixed MRP: {formatINR(previewFixedMrp)}
                    </p>
                  </div>
                </div>

                {isNewProduct ? (
                  <div>
                    <label htmlFor="prod-mrp" className="block text-xs font-medium mb-1">
                      Permanent Fixed MRP (₹)
                    </label>
                    <input
                      id="prod-mrp"
                      type="number"
                      min={1}
                      value={formMrp}
                      onChange={(e) => setFormMrp(e.target.value)}
                      placeholder="145"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm tabular-nums focus:outline-none focus:border-[#115E38]"
                    />
                    {formErrors.mrp && <p className="text-xs text-red-600 mt-1">{formErrors.mrp}</p>}
                  </div>
                ) : (
                  <div
                    data-testid="admin-fixed-price-notice"
                    className="rounded-lg bg-white border border-[#DCEEE3] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#526058]">
                      Base price editing is disabled. Only store offers can be applied.
                    </span>
                    <span className="font-semibold text-[#0B3D24] tabular-nums">
                      Fixed MRP {formatINR(editingProduct.mrp)} → Offer Price {formatINR(previewOfferPrice)}
                    </span>
                  </div>
                )}

                {/* Offer Tier Selector (Offers Only!) */}
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-[#111814]">
                    Select Special Offer Discount (Offers Only):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ALLOWED_OFFER_PERCENTS.map((pct) => {
                      const active = formOfferPercent === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          data-testid={`admin-offer-pct-${pct}`}
                          onClick={() => {
                            setFormOfferPercent(pct);
                            setFormOfferLabel(pct > 0 ? `${pct}% off` : '');
                          }}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[#115E38] text-white border-[#115E38]'
                              : 'bg-white text-[#111814] border-neutral-200 hover:border-[#115E38]'
                          }`}
                        >
                          {pct === 0 ? 'No Offer (MRP)' : `${pct}% OFF`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formOfferPercent > 0 && (
                  <div>
                    <label htmlFor="prod-offer-label" className="block text-xs font-medium mb-1">
                      Offer Badge Label
                    </label>
                    <input
                      id="prod-offer-label"
                      type="text"
                      value={formOfferLabel}
                      onChange={(e) => setFormOfferLabel(e.target.value)}
                      placeholder={`e.g. ${formOfferPercent}% off · Festive Deal`}
                      className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm focus:outline-none focus:border-[#115E38]"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="prod-name" className="block text-xs font-medium mb-1">
                    Product Name
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Organic Alphonso Mangoes"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prod-category" className="block text-xs font-medium mb-1">
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as GroceryCategory)}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm bg-white focus:outline-none focus:border-[#115E38]"
                  >
                    {GROCERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prod-unit" className="block text-xs font-medium mb-1">
                    Pack Unit
                  </label>
                  <input
                    id="prod-unit"
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="1 kg, 500 ml, 6 pcs"
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                  />
                  {formErrors.unit && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.unit}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="prod-stock" className="block text-xs font-medium mb-1">
                    Inventory Stock
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-neutral-200 text-sm tabular-nums focus:outline-none focus:border-[#115E38]"
                  />
                  {formErrors.stock && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.stock}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="prod-desc" className="block text-xs font-medium mb-1">
                    Description
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Freshness, origin, and usage notes..."
                    className="w-full p-3 rounded-lg border border-neutral-200 text-sm focus:outline-none focus:border-[#115E38]"
                  />
                  {formErrors.description && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.description}</p>
                  )}
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-[#111814] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formPopular}
                      onChange={(e) => setFormPopular(e.target.checked)}
                      className="rounded border-neutral-300 text-[#115E38] focus:ring-[#115E38]"
                    />
                    Popular Product
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-10 px-4 rounded-lg border border-neutral-200 text-xs font-medium text-[#111814] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="admin-save-offer-btn"
                  disabled={savingProduct}
                  className="h-10 px-5 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] disabled:opacity-50 cursor-pointer"
                >
                  {savingProduct ? 'Saving...' : isNewProduct ? 'Add Product' : 'Save Offer Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
