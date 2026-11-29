import { Order, Product } from '../types';

export type RestockCadence = 'every-2-days' | 'weekly' | 'biweekly';

export interface RestockPrediction {
  product: Product;
  orderCount: number;
  daysRemaining: number;
  urgency: 'due-now' | 'soon' | 'stocked';
  recommendedQty: number;
  suggestedCadence: RestockCadence;
  reason: string;
}

export interface SmartVisionDetectedItem {
  product: Product;
  quantity: number;
  reason: string;
}

export interface SmartVisionPreset {
  id: string;
  title: string;
  subtitle: string;
  items: { productId: string; quantity: number; reason: string }[];
}

export const SMART_VISION_PRESETS: SmartVisionPreset[] = [
  {
    id: 'vision-fridge-dairy',
    title: 'Fridge & Morning Essentials Scan',
    subtitle: 'Detects low milk, paneer, bread, and fresh Kashmir apples',
    items: [
      { productId: 'prod-farm-milk', quantity: 2, reason: 'Daily chai & breakfast dairy refill' },
      { productId: 'prod-kashmir-apples', quantity: 1, reason: 'Fresh fruit drawer low' },
      { productId: 'prod-multigrain-bread', quantity: 1, reason: 'Morning whole wheat toast loaf' },
      { productId: 'prod-malai-paneer', quantity: 1, reason: 'High-protein dinner prep ready' },
    ],
  },
  {
    id: 'vision-biryani-recipe',
    title: 'Hyderabadi Biryani Recipe Scan',
    subtitle: 'Extracts aged basmati, onions, tomatoes, dahi, and dhania',
    items: [
      { productId: 'prod-royal-basmati-rice', quantity: 1, reason: '24-month aged long-grain basmati base' },
      { productId: 'prod-red-onions', quantity: 1, reason: 'Golden fried birista garnish' },
      { productId: 'prod-heirloom-tomatoes', quantity: 1, reason: 'Rich spiced masala gravy' },
      { productId: 'prod-greek-curd', quantity: 1, reason: 'Marinade and cooling raita' },
      { productId: 'prod-coriander-chilli', quantity: 1, reason: 'Fresh aromatic finish' },
    ],
  },
  {
    id: 'vision-family-pantry',
    title: 'Indian Family Pantry Refill Scan',
    subtitle: 'Chakki atta, unpolished toor dal, sona masoori rice, and tea',
    items: [
      { productId: 'prod-aashirvaad-atta', quantity: 1, reason: '5 kg Sharbati atta staple' },
      { productId: 'prod-unpolished-toor-dal', quantity: 1, reason: 'Unpolished protein-rich daily dal' },
      { productId: 'prod-daily-sona-rice', quantity: 2, reason: 'Everyday steamed rice stock' },
      { productId: 'prod-assam-tea', quantity: 1, reason: 'Morning & evening chai leaves' },
    ],
  },
];

function getCategoryCycleDays(category: Product['category']): {
  cycleDays: number;
  cadence: RestockCadence;
} {
  switch (category) {
    case 'Milk and dairy':
    case 'Bakery products':
      return { cycleDays: 3, cadence: 'every-2-days' };
    case 'Fruits':
    case 'Vegetables':
      return { cycleDays: 5, cadence: 'weekly' };
    case 'Snacks':
    case 'Beverages':
      return { cycleDays: 9, cadence: 'weekly' };
    default:
      return { cycleDays: 14, cadence: 'biweekly' };
  }
}

export function computeSmartRestockPredictions(
  orders: Order[],
  products: Product[],
  nowMs: number = Date.now()
): RestockPrediction[] {
  const productById = new Map(products.map((p) => [p.id, p]));
  const historyMap = new Map<
    string,
    { count: number; totalQty: number; lastOrderedMs: number }
  >();

  for (const order of orders) {
    if (order.deliveryStatus === 'Cancelled') continue;
    const orderTime = new Date(order.createdAt).getTime();
    const validTime = Number.isFinite(orderTime) ? orderTime : nowMs - 3 * 86400_000;
    for (const item of order.items) {
      const existing = historyMap.get(item.productId);
      if (existing) {
        existing.count += 1;
        existing.totalQty += item.quantity;
        existing.lastOrderedMs = Math.max(existing.lastOrderedMs, validTime);
      } else {
        historyMap.set(item.productId, {
          count: 1,
          totalQty: item.quantity,
          lastOrderedMs: validTime,
        });
      }
    }
  }

  // Fallback staples if user has no prior order history yet
  if (historyMap.size === 0) {
    const starterIds = [
      'prod-farm-milk',
      'prod-kashmir-apples',
      'prod-aashirvaad-atta',
      'prod-heirloom-tomatoes',
    ];
    starterIds.forEach((id, idx) => {
      if (productById.has(id)) {
        historyMap.set(id, {
          count: 1,
          totalQty: 1,
          lastOrderedMs: nowMs - (idx + 2) * 86400_000,
        });
      }
    });
  }

  const predictions: RestockPrediction[] = [];
  for (const [productId, stats] of historyMap.entries()) {
    const product = productById.get(productId);
    if (!product || product.stock <= 0) continue;

    const { cycleDays, cadence } = getCategoryCycleDays(product.category);
    const daysSinceOrder = Math.max(0, (nowMs - stats.lastOrderedMs) / 86400_000);
    const daysRemaining = Math.max(0, Math.round(cycleDays - daysSinceOrder));

    let urgency: RestockPrediction['urgency'] = 'stocked';
    let reason = `Predicted to last ~${daysRemaining} more days based on ${product.category.toLowerCase()} usage`;

    if (daysRemaining <= 1) {
      urgency = 'due-now';
      reason =
        daysRemaining === 0
          ? `Likely running out today · Ordered ${stats.count}x before`
          : `Running low (~1 day left) · Ideal for quick 10-min refill`;
    } else if (daysRemaining <= 3) {
      urgency = 'soon';
      reason = `Estimated ~${daysRemaining} days left · Ready to schedule autopilot refill`;
    }

    const recommendedQty = Math.min(
      product.stock,
      Math.max(1, Math.round(stats.totalQty / stats.count))
    );

    predictions.push({
      product,
      orderCount: stats.count,
      daysRemaining,
      urgency,
      recommendedQty,
      suggestedCadence: cadence,
      reason,
    });
  }

  return predictions
    .sort((a, b) => a.daysRemaining - b.daysRemaining || b.orderCount - a.orderCount)
    .slice(0, 8);
}

export function buildSmartBudgetCombo(
  products: Product[],
  maxBudgetInr: number
): {
  items: { product: Product; quantity: number }[];
  totalPrice: number;
  totalSavings: number;
  remainingBudget: number;
} {
  const budget = Math.max(100, Math.round(maxBudgetInr));
  const priorityCategories: Product['category'][] = [
    'Milk and dairy',
    'Vegetables',
    'Fruits',
    'Rice and grains',
    'Bakery products',
    'Snacks',
    'Beverages',
    'Household essentials',
  ];

  const chosen: { product: Product; quantity: number }[] = [];
  const usedIds = new Set<string>();
  let totalPrice = 0;
  let totalSavings = 0;

  // Pass 1: pick 1 affordable popular item from each essential category within budget
  for (const cat of priorityCategories) {
    const candidates = products
      .filter((p) => p.category === cat && p.stock > 0 && !usedIds.has(p.id))
      .sort((a, b) => a.price - b.price);
    const match = candidates.find((p) => totalPrice + p.price <= budget);
    if (match) {
      chosen.push({ product: match, quantity: 1 });
      usedIds.add(match.id);
      totalPrice += match.price;
      totalSavings += Math.max(0, match.mrp - match.price);
    }
  }

  // Pass 2: fill remaining budget with highest-savings in-stock essentials
  const extras = products
    .filter((p) => p.stock > 0 && !usedIds.has(p.id))
    .sort((a, b) => b.mrp - b.price - (a.mrp - a.price));

  for (const prod of extras) {
    if (chosen.length >= 8) break;
    if (totalPrice + prod.price <= budget) {
      chosen.push({ product: prod, quantity: 1 });
      usedIds.add(prod.id);
      totalPrice += prod.price;
      totalSavings += Math.max(0, prod.mrp - prod.price);
    }
  }

  return {
    items: chosen,
    totalPrice,
    totalSavings,
    remainingBudget: Math.max(0, budget - totalPrice),
  };
}

export interface SmartMealKitDefinition {
  id: string;
  title: string;
  goalTag: string;
  subtitle: string;
  caloriesKcal: number;
  proteinGrams: number;
  fiberGrams: number;
  healthScore: number;
  prepMinutes: number;
  chefTip: string;
  itemSpecs: Array<{ productId: string; quantity: number; role: string }>;
}

export interface ResolvedSmartMealKit extends Omit<SmartMealKitDefinition, 'itemSpecs'> {
  items: Array<{ product: Product; quantity: number; role: string }>;
  totalPrice: number;
  totalSavings: number;
}

export const SMART_NUTRITION_MEAL_KITS: SmartMealKitDefinition[] = [
  {
    id: 'meal-high-protein-veg',
    title: 'High-Protein Vegetarian Indian Day',
    goalTag: '68g Protein · Muscle & Energy',
    subtitle: 'Malai paneer bhurji, thick probiotic dahi, toned milk smoothie & unpolished toor dal',
    caloriesKcal: 1840,
    proteinGrams: 68,
    fiberGrams: 32,
    healthScore: 95,
    prepMinutes: 20,
    chefTip: 'Pair malai paneer with spinach & multigrain bread for sustained slow-release protein.',
    itemSpecs: [
      { productId: 'prod-malai-paneer', quantity: 1, role: 'Primary 36g protein paneer' },
      { productId: 'prod-farm-milk', quantity: 1, role: 'Calcium & whey base' },
      { productId: 'prod-greek-curd', quantity: 1, role: 'Gut-friendly probiotic dahi' },
      { productId: 'prod-baby-spinach', quantity: 1, role: 'Iron & folate greens' },
      { productId: 'prod-multigrain-bread', quantity: 1, role: 'High-fibre wholegrain toast' },
    ],
  },
  {
    id: 'meal-low-gi-wellness',
    title: 'Low-GI Diabetic-Smart Wellness Basket',
    goalTag: 'Low GI · Heart Friendly',
    subtitle: 'Whole wheat atta, leafy palak, antioxidant pomegranate, apples & clean cooking oil',
    caloriesKcal: 1580,
    proteinGrams: 46,
    fiberGrams: 41,
    healthScore: 97,
    prepMinutes: 25,
    chefTip: 'High soluble fibre from Kashmir apples, palak, and chakki atta steadies post-meal glucose.',
    itemSpecs: [
      { productId: 'prod-aashirvaad-atta', quantity: 1, role: 'High-fibre whole wheat roti' },
      { productId: 'prod-baby-spinach', quantity: 1, role: 'Zero-spike leafy greens' },
      { productId: 'prod-kashmir-apples', quantity: 1, role: 'Pectin-rich smart snack' },
      { productId: 'prod-ruby-pomegranate', quantity: 1, role: 'Antioxidant polyphenols' },
      { productId: 'prod-sunflower-oil', quantity: 1, role: 'Light Vitamin A & D oil' },
    ],
  },
  {
    id: 'meal-kids-immunity',
    title: 'Kids Tiffin & Immunity Booster Kit',
    goalTag: 'Vitamin C + Calcium',
    subtitle: 'Sweet Nagpur oranges, Robusta bananas, Amul butter toast & chilled toned milk',
    caloriesKcal: 1620,
    proteinGrams: 42,
    fiberGrams: 26,
    healthScore: 92,
    prepMinutes: 10,
    chefTip: 'Fresh Nagpur orange segments + buttered whole wheat toast give natural Vitamin C before school.',
    itemSpecs: [
      { productId: 'prod-nagpur-oranges', quantity: 1, role: 'Natural Vitamin C immunity' },
      { productId: 'prod-robusta-bananas', quantity: 1, role: 'Instant school-day energy' },
      { productId: 'prod-amul-butter', quantity: 1, role: 'Healthy growing fats' },
      { productId: 'prod-farm-milk', quantity: 1, role: 'Strong bones calcium' },
      { productId: 'prod-multigrain-bread', quantity: 1, role: 'Tiffin sandwich base' },
    ],
  },
  {
    id: 'meal-15min-dinner',
    title: '15-Minute Express Family Dinner',
    goalTag: 'Fast Cook · 4 Servings',
    subtitle: 'Aromatic paneer-tomato masala with golden onions, fresh dhania & fluffy brown bread',
    caloriesKcal: 1960,
    proteinGrams: 54,
    fiberGrams: 28,
    healthScore: 89,
    prepMinutes: 15,
    chefTip: 'Sauté Nashik onions and tomatoes for 6 mins, fold in paneer cubes, finish with fresh dhania.',
    itemSpecs: [
      { productId: 'prod-malai-paneer', quantity: 1, role: 'Star curry protein' },
      { productId: 'prod-heirloom-tomatoes', quantity: 1, role: 'Rich tangy gravy base' },
      { productId: 'prod-red-onions', quantity: 1, role: 'Sweet caramelised masala' },
      { productId: 'prod-coriander-chilli', quantity: 1, role: 'Fresh tadka & garnish' },
      { productId: 'prod-agra-potatoes', quantity: 1, role: 'Crisp jeera aloo side' },
    ],
  },
];

export function buildSmartNutritionMealPlans(products: Product[]): ResolvedSmartMealKit[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return SMART_NUTRITION_MEAL_KITS.map((kit) => {
    const items = kit.itemSpecs
      .map((spec) => {
        const product = byId.get(spec.productId);
        return product ? { product, quantity: spec.quantity, role: spec.role } : null;
      })
      .filter((x): x is { product: Product; quantity: number; role: string } => Boolean(x));

    const totalPrice = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
    const totalSavings = items.reduce(
      (sum, i) => sum + Math.max(0, i.product.mrp - i.product.price) * i.quantity,
      0
    );

    return {
      id: kit.id,
      title: kit.title,
      goalTag: kit.goalTag,
      subtitle: kit.subtitle,
      caloriesKcal: kit.caloriesKcal,
      proteinGrams: kit.proteinGrams,
      fiberGrams: kit.fiberGrams,
      healthScore: kit.healthScore,
      prepMinutes: kit.prepMinutes,
      chefTip: kit.chefTip,
      items,
      totalPrice,
      totalSavings,
    };
  });
}

