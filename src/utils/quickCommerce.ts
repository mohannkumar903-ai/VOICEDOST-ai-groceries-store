import { GROCERY_CATEGORIES, GroceryCategory, Product } from '../types';

export const FREE_DELIVERY_THRESHOLD_INR = 299;

export const ROTATING_SEARCH_HINTS: string[] = [
  'Search "Amul milk"',
  'Search "ice cream"',
  'Search "Coca-Cola or Thums Up"',
  'Search "fresh apples"',
  'Search "basmati rice"',
  'Search "paneer & butter"',
  'Search "crispy snacks"',
];

export interface FreeDeliveryProgress {
  threshold: number;
  remaining: number;
  percent: number;
  unlocked: boolean;
}

export function computeFreeDeliveryProgress(
  cartSubtotal: number,
  threshold = FREE_DELIVERY_THRESHOLD_INR
): FreeDeliveryProgress {
  const safeSubtotal = Math.max(0, Math.round(cartSubtotal));
  const safeThreshold = Math.max(1, Math.round(threshold));
  const remaining = Math.max(0, safeThreshold - safeSubtotal);
  const percent = Math.min(100, Math.round((safeSubtotal / safeThreshold) * 100));
  return {
    threshold: safeThreshold,
    remaining,
    percent,
    unlocked: remaining === 0 && safeSubtotal > 0,
  };
}

export interface VisualCategoryTile {
  category: GroceryCategory;
  imageUrl: string;
  productCount: number;
  startingPrice: number;
}

/**
 * Builds visual category tiles (with real product photography and lowest ₹ price)
 * for all 11 VOICE DOST grocery categories.
 */
export function buildVisualCategoryTiles(products: Product[]): VisualCategoryTile[] {
  return GROCERY_CATEGORIES.map((category) => {
    const items = products.filter((p) => p.category === category);
    const featured = items.find((p) => Boolean(p.imageUrl)) || items[0];
    const minPrice = items.reduce(
      (min, p) => (p.price > 0 && p.price < min ? p.price : min),
      items[0]?.price ?? 0
    );
    return {
      category,
      imageUrl: featured?.imageUrl || '',
      productCount: items.length,
      startingPrice: minPrice,
    };
  });
}

export interface ExpressComboPreset {
  id: string;
  title: string;
  subtitle: string;
  keywords: string[];
}

export const EXPRESS_COMBO_PRESETS: ExpressComboPreset[] = [
  {
    id: 'morning-breakfast',
    title: 'Morning Chai & Dairy',
    subtitle: 'Milk + bread + butter in 1 tap',
    keywords: ['milk', 'bread', 'butter'],
  },
  {
    id: 'chilled-party',
    title: 'Ice Cream & Chilled Fizz',
    subtitle: 'Ice cream tub + cold drink + namkeen',
    keywords: ['ice cream', 'cola', 'bhujia'],
  },
  {
    id: 'indian-dinner',
    title: 'Quick Dal-Chawal Basket',
    subtitle: 'Basmati rice + onion/tomato + paneer',
    keywords: ['rice', 'tomato', 'paneer'],
  },
];

/**
 * Resolves 1 distinct in-stock product per keyword for a 1-tap Express Basket combo.
 */
export function resolveExpressComboItems(
  products: Product[],
  preset: ExpressComboPreset
): Product[] {
  const chosen: Product[] = [];
  const usedIds = new Set<string>();

  for (const kw of preset.keywords) {
    const lower = kw.toLowerCase();
    const match = products.find(
      (p) =>
        p.stock > 0 &&
        !usedIds.has(p.id) &&
        (p.name.toLowerCase().includes(lower) ||
          p.category.toLowerCase().includes(lower) ||
          p.description.toLowerCase().includes(lower))
    );
    if (match) {
      chosen.push(match);
      usedIds.add(match.id);
    }
  }

  return chosen;
}

/**
 * Selects a compact horizontal shelf of distinct-photo products from target categories.
 */
export function selectQuickShelfProducts(
  products: Product[],
  categories: GroceryCategory[],
  limit = 8
): Product[] {
  const catSet = new Set(categories);
  const pool = products.filter((p) => catSet.has(p.category) && p.stock > 0);
  const picked: Product[] = [];
  const seenImages = new Set<string>();

  for (const item of pool) {
    if (picked.length >= limit) break;
    if (item.imageUrl && seenImages.has(item.imageUrl)) continue;
    picked.push(item);
    if (item.imageUrl) seenImages.add(item.imageUrl);
  }

  if (picked.length < limit) {
    const pickedIds = new Set(picked.map((p) => p.id));
    for (const item of pool) {
      if (picked.length >= limit) break;
      if (!pickedIds.has(item.id)) {
        picked.push(item);
        pickedIds.add(item.id);
      }
    }
  }

  return picked;
}
