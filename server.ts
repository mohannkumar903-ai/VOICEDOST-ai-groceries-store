import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const GMP_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getGoogleMapsApiKey(): string {
  const key = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  if (!key || key === 'MY_GOOGLE_MAPS_API_KEY') return '';
  return key.trim();
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

const FALLBACK_TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-4-neon'] as const;

function isQuotaExceededError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Quota exceeded');
}

function isTransientUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('502') ||
    msg.includes('504') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  );
}

function formatGeminiUpstreamError(err: unknown, fallbackMessage: string): string {
  if (isQuotaExceededError(err)) {
    return 'Daily free-tier AI request limit reached for now. Please try again shortly or upgrade your Gemini API quota.';
  }
  if (isTransientUnavailableError(err)) {
    return 'The AI assistant is temporarily busy due to high demand. Please try again in a few seconds.';
  }
  const raw = err instanceof Error ? err.message.trim() : fallbackMessage;
  if (!raw || raw.startsWith('{') || raw.length > 260) {
    return fallbackMessage;
  }
  return raw;
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isPermanent =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('NOT_FOUND') ||
        msg.includes('400') ||
        isQuotaExceededError(err);
      if (isPermanent || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function callGeminiAcrossModels<T>(
  models: readonly string[],
  fn: (model: string) => Promise<T>
): Promise<T> {
  let lastError: unknown;
  for (let idx = 0; idx < models.length; idx += 1) {
    try {
      return await callGeminiWithRetry(() => fn(models[idx]), 1);
    } catch (err) {
      lastError = err;
      const canFallback = isQuotaExceededError(err) || isTransientUnavailableError(err);
      if (!canFallback || idx === models.length - 1) {
        throw err;
      }
    }
  }
  throw lastError;
}

interface CatalogSummaryItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  mrp: number;
  stock: number;
  isSpecialOffer?: boolean;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'voice-dost',
      hasAiKey: Boolean(getGeminiClient()),
      hasMapsKey: Boolean(getGoogleMapsApiKey()),
    });
  });

  // Provides the browser-scoped Google Maps JS API key for @vis.gl/react-google-maps APIProvider
  app.get('/api/config/maps', (_req, res) => {
    const apiKey = getGoogleMapsApiKey();
    res.json({ apiKey, configured: Boolean(apiKey) });
  });

  // Server-side Reverse Geocoding proxy (avoids browser CORS CF1 and enforces GMP attribution header)
  app.post('/api/location/reverse-geocode', async (req, res) => {
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    const languageCode =
      typeof req.body?.languageCode === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(req.body.languageCode)
        ? req.body.languageCode
        : 'en';

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    }

    const apiKey = getGoogleMapsApiKey();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Google Maps API key is not configured on the server.',
        code: 'MISSING_MAPS_KEY',
      });
    }

    try {
      // Primary: Google Maps Platform Geocoding API v4
      const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/location');
      v4Url.searchParams.set('location.latitude', String(lat));
      v4Url.searchParams.set('location.longitude', String(lng));
      v4Url.searchParams.set('languageCode', languageCode);
      v4Url.searchParams.set('regionCode', 'IN');

      const v4Res = await fetch(v4Url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'results.placeId,results.formattedAddress,results.addressComponents,plusCode',
          'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_ID,
        },
      });

      if (v4Res.status === 429) {
        return res.status(429).json({
          error: 'Google Maps Platform quota reached.',
          code: 'RESOURCE_EXHAUSTED',
        });
      }

      if (v4Res.ok) {
        const v4Data = (await v4Res.json()) as {
          results?: Array<{
            placeId?: string;
            formattedAddress?: string;
            addressComponents?: Array<{
              longText?: string;
              shortText?: string;
              types?: string[];
            }>;
          }>;
          plusCode?: { compoundCode?: string; globalCode?: string };
        };
        const first = v4Data.results?.[0];
        if (first) {
          return res.json({
            lat,
            lng,
            placeId: first.placeId,
            formattedAddress: first.formattedAddress || '',
            components: first.addressComponents || [],
            plusCode: v4Data.plusCode?.compoundCode || v4Data.plusCode?.globalCode,
          });
        }
      }

      // Secondary: Geocoding REST JSON API (if v4 is not yet enabled on the key)
      const legacyRestUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      legacyRestUrl.searchParams.set('latlng', `${lat},${lng}`);
      legacyRestUrl.searchParams.set('language', languageCode);
      legacyRestUrl.searchParams.set('region', 'in');
      legacyRestUrl.searchParams.set('key', apiKey);

      const restRes = await fetch(legacyRestUrl.toString(), {
        method: 'GET',
        headers: { 'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_ID },
      });
      if (restRes.status === 429) {
        return res.status(429).json({
          error: 'Google Maps Platform quota reached.',
          code: 'RESOURCE_EXHAUSTED',
        });
      }
      const restData = (await restRes.json()) as {
        status?: string;
        error_message?: string;
        results?: Array<{
          place_id?: string;
          formatted_address?: string;
          address_components?: Array<{
            long_name?: string;
            short_name?: string;
            types?: string[];
          }>;
        }>;
        plus_code?: { compound_code?: string; global_code?: string };
      };

      if (restData.status === 'OVER_QUERY_LIMIT' || restData.status === 'OVER_DAILY_LIMIT') {
        return res.status(429).json({
          error: restData.error_message || 'Google Maps Platform quota reached.',
          code: 'RESOURCE_EXHAUSTED',
        });
      }

      const top = restData.results?.[0];
      if (!top) {
        return res.status(404).json({
          error: 'No street address was found for these GPS coordinates.',
          code: 'ADDRESS_NOT_FOUND',
        });
      }

      return res.json({
        lat,
        lng,
        placeId: top.place_id,
        formattedAddress: top.formatted_address || '',
        components: top.address_components || [],
        plusCode: restData.plus_code?.compound_code || restData.plus_code?.global_code,
      });
    } catch (err) {
      console.error('Reverse geocode error:', err);
      const message = err instanceof Error ? err.message : 'Unable to reverse-geocode live location.';
      return res.status(502).json({ error: message, code: 'GEOCODE_UPSTREAM_ERROR' });
    }
  });

  app.post('/api/ai/voice', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const transcript = typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : '';
    const catalog: CatalogSummaryItem[] = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 60) : [];
    const cartSummary = typeof req.body?.cartSummary === 'string' ? req.body.cartSummary : 'Empty cart';
    const liveLocationSummary =
      typeof req.body?.liveLocationSummary === 'string' && req.body.liveLocationSummary.trim()
        ? req.body.liveLocationSummary.trim().slice(0, 240)
        : 'Not detected yet (can be auto-detected via GPS)';
    const languageName =
      typeof req.body?.languageName === 'string' && req.body.languageName.trim()
        ? req.body.languageName.trim().slice(0, 60)
        : 'English';

    if (!transcript || transcript.length > 500) {
      return res.status(400).json({ error: 'Please provide a valid voice command (1-500 characters).' });
    }

    const catalogText = catalog
      .map(
        (p) =>
          `id=${p.id} | name=${p.name} | category=${p.category} | unit=${p.unit} | price=₹${p.price} | mrp=₹${p.mrp} | stock=${p.stock}`
      )
      .join('\n');

    const appStateSummary =
      typeof req.body?.appStateSummary === 'string' && req.body.appStateSummary.trim()
        ? req.body.appStateSummary.trim().slice(0, 300)
        : 'page=shop | category=All | offersOnly=false | sort=featured';

    try {
      const parsed = await callGeminiWithRetry(async () => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents:
            `Preferred response language: ${languageName}\n` +
            `Customer voice command: "${transcript}"\n\n` +
            `Current app state: ${appStateSummary}\n` +
            `Current cart: ${cartSummary}\n` +
            `Current live GPS location: ${liveLocationSummary}\n\n` +
            `Available store catalog (prices strictly in Indian Rupees ₹ INR):\n${catalogText}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              'You are VOICE DOST JARVIS — a FULL-CONTROL autonomous multilingual AI agent with complete control over the entire Indian grocery app (storefront, filters, sorting, cart, wishlist, checkout, orders, account, admin, language, voice persona, Smart Vision AI hub, GPS location, and autonomous ordering). ' +
              'Understand voice commands in English, Hindi, Telugu, Tamil, Kannada, Marathi, Hinglish, or any Indian language. ' +
              `Respond in ${languageName} using natural script for that language (unless the user explicitly asks to switch language, in which case reply in the newly selected language). ` +
              'STRICTLY quote ONLY Indian Rupee (₹ / INR, e.g., ₹45, ₹215) prices — NEVER use $, USD, EUR, £, or any foreign currency. ' +
              'CRITICAL: Action fields MUST use ONLY exact English productId values and exact canonical English category names: ' +
              'Fruits, Vegetables, Milk and dairy, Ice creams, Soft drinks, Snacks, Beverages, Rice and grains, Bakery products, Household essentials, Personal care (or "All"). ' +
              'FULL CONTROL AI EXECUTION RULES (emit MULTIPLE actions in sequence whenever the user gives multi-step instructions!): ' +
              '1) SHOPPING & CART: ADD_TO_CART (productId, quantity), UPDATE_CART_QTY (productId, quantity), REMOVE_FROM_CART (productId), CLEAR_CART (empties cart), TOGGLE_WISHLIST (productId). ' +
              '2) STOREFRONT BROWSING & FILTERS: FILTER_CATEGORY (category: one of the 11 categories or "All"), SEARCH (searchQuery: brand, company like Kwality Wall\'s / Amul / Havmor / Baskin Robbins / Thums Up / Coca-Cola / Pepsi / Sprite / Red Bull, or product name), SET_SORT (sortBy: "featured" | "price-asc" | "price-desc" | "discount"), TOGGLE_OFFERS (onlyOffers: true/false), RESET_FILTERS (clears all filters/search), FIND_CHEAPEST (searchQuery), OPEN_PRODUCT (productId). ' +
              '3) APP NAVIGATION & HUBS: NAVIGATE_PAGE (page: "shop" | "account" | "admin"), OPEN_CART, CLOSE_CART, OPEN_CHECKOUT, OPEN_SMART_FUTURE (smartTab: "vision" | "autopilot" | "budget" | "nutrition"), OPEN_SHARE_SYNC. ' +
              '4) LANGUAGE & VOICE CONTROL: SET_LANGUAGE (languageCode: "en" | "hi" | "te" | "ta" | "kn" | "mr"), SET_AI_VOICE (voiceName: "Kore" | "Fenrir" | "Puck" | "Zephyr" | "Charon"). ' +
              '5) AUTONOMOUS GPS & ORDERING: DETECT_LIVE_LOCATION, or PLACE_ORDER_WITH_PAYMENT_LINK (paymentMethod: "UPI" | "Cash on Delivery" | "Online Payment") combined with ADD_TO_CART for any named items to capture GPS, place order, generate payment link, and trigger confirmation call! ' +
              'Keep reply crisp, confident, Jarvis-like, and 1-2 natural sentences suitable for reading aloud.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Friendly spoken Jarvis-style response confirming all full-control actions executed.',
                },
                actions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description:
                          'One of ADD_TO_CART, UPDATE_CART_QTY, REMOVE_FROM_CART, CLEAR_CART, TOGGLE_WISHLIST, FILTER_CATEGORY, SEARCH, SET_SORT, TOGGLE_OFFERS, RESET_FILTERS, FIND_CHEAPEST, OPEN_PRODUCT, NAVIGATE_PAGE, OPEN_CART, CLOSE_CART, OPEN_CHECKOUT, OPEN_SMART_FUTURE, OPEN_SHARE_SYNC, SET_LANGUAGE, SET_AI_VOICE, DETECT_LIVE_LOCATION, PLACE_ORDER_WITH_PAYMENT_LINK, NONE',
                      },
                      productId: { type: Type.STRING },
                      quantity: { type: Type.INTEGER },
                      category: { type: Type.STRING },
                      searchQuery: { type: Type.STRING },
                      sortBy: { type: Type.STRING },
                      onlyOffers: { type: Type.BOOLEAN },
                      page: { type: Type.STRING },
                      smartTab: { type: Type.STRING },
                      languageCode: { type: Type.STRING },
                      voiceName: { type: Type.STRING },
                      paymentMethod: { type: Type.STRING },
                    },
                    required: ['type'],
                  },
                },
              },
              required: ['reply', 'actions'],
            },
          },
        });

        const raw = extractJsonText(response.text ?? '');
        if (!raw) {
          throw new Error('Empty AI response received.');
        }
        return JSON.parse(raw);
      });

      return res.json(parsed);
    } catch (err) {
      console.error('Voice AI error:', err);
      const message = err instanceof Error ? err.message : 'Failed to process voice request.';
      return res.status(502).json({ error: message, code: 'AI_UPSTREAM_ERROR' });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const messages: ChatMessageInput[] = Array.isArray(req.body?.messages)
      ? req.body.messages.slice(-14)
      : [];
    const catalog: CatalogSummaryItem[] = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 60) : [];
    const cartSummary = typeof req.body?.cartSummary === 'string' ? req.body.cartSummary : 'Empty cart';
    const liveLocationSummary =
      typeof req.body?.liveLocationSummary === 'string' && req.body.liveLocationSummary.trim()
        ? req.body.liveLocationSummary.trim().slice(0, 240)
        : 'Not detected yet (can be auto-detected via GPS)';
    const languageName =
      typeof req.body?.languageName === 'string' && req.body.languageName.trim()
        ? req.body.languageName.trim().slice(0, 60)
        : 'English';
    const allowedModes = ['fast', 'deep-think', 'chef-recipe', 'budget-planner'] as const;
    const chatMode =
      typeof req.body?.chatMode === 'string' && (allowedModes as readonly string[]).includes(req.body.chatMode)
        ? (req.body.chatMode as (typeof allowedModes)[number])
        : 'fast';
    const customInstructions =
      typeof req.body?.customInstructions === 'string' && req.body.customInstructions.trim()
        ? req.body.customInstructions.trim().slice(0, 400)
        : '';

    const rawImage = req.body?.attachedImage;
    let imagePart: { inlineData: { mimeType: string; data: string } } | null = null;
    if (
      rawImage &&
      typeof rawImage === 'object' &&
      typeof rawImage.mimeType === 'string' &&
      ['image/jpeg', 'image/png', 'image/webp'].includes(rawImage.mimeType) &&
      typeof rawImage.data === 'string' &&
      rawImage.data.length > 0 &&
      rawImage.data.length <= 7_000_000
    ) {
      imagePart = {
        inlineData: {
          mimeType: rawImage.mimeType,
          data: rawImage.data,
        },
      };
    }

    if (messages.length === 0) {
      return res.status(400).json({ error: 'Chat message history cannot be empty.' });
    }

    const catalogText = catalog
      .map(
        (p) =>
          `id=${p.id} | name=${p.name} | category=${p.category} | unit=${p.unit} | price=₹${p.price} | mrp=₹${p.mrp} | stock=${p.stock}`
      )
      .join('\n');

    const transcriptText = messages
      .map((m) => `${m.role === 'user' ? 'Customer' : 'VOICE DOST AI'}: ${String(m.text).slice(0, 900)}`)
      .join('\n');

    const appStateSummary =
      typeof req.body?.appStateSummary === 'string' && req.body.appStateSummary.trim()
        ? req.body.appStateSummary.trim().slice(0, 300)
        : 'page=shop | category=All | offersOnly=false | sort=featured';

    const modeDirective =
      chatMode === 'deep-think'
        ? 'MODE: DEEP THINK — Reason thoroughly across nutrition, Indian ₹ value, cooking time, and store offers. Format reply cleanly with Markdown headings (###), bullet points, or a Markdown comparison table when helpful, and write a concise 2-sentence reasoningSummary explaining your logic.'
        : chatMode === 'chef-recipe'
          ? 'MODE: CHEF & RECIPES — Provide structured Indian/global recipe steps using Markdown headings (###), numbered steps, and match all needed ingredients to exact Store Catalog items in shoppingListItems so the user can add them in 1 click.'
          : chatMode === 'budget-planner'
            ? 'MODE: BUDGET PLANNER (₹ INR) — Optimize strictly for Indian Rupee savings, show a crisp Markdown cost breakdown table (Item | Qty | Price ₹), and maximize MRP savings within the user budget.'
            : 'MODE: INSTANT — Give crisp, helpful ChatGPT-style answers formatted with Markdown (**bold**, bullets, or tables when comparing items) and execute requested store actions immediately.';

    const promptText =
      `Preferred response language: ${languageName}\n` +
      `${modeDirective}\n` +
      (customInstructions ? `Customer Custom Instructions (ALWAYS honor these preferences): ${customInstructions}\n` : '') +
      `Current App State: ${appStateSummary}\n` +
      `Store Catalog (Indian brands & prices strictly in ₹ INR):\n${catalogText}\n\n` +
      `Customer Current Cart: ${cartSummary}\n` +
      `Customer Live GPS Location: ${liveLocationSummary}\n\n` +
      (imagePart ? `Customer attached an image (inspect ingredients, labels, fridge contents, or handwritten grocery list carefully and match to Store Catalog).\n\n` : '') +
      `Conversation:\n${transcriptText}\n\n` +
      `Respond to the latest Customer message with clean Markdown formatting, follow-up suggestions, and any Full-Control AI actions requested.`;

    try {
      const chatModels =
        chatMode === 'deep-think'
          ? (['gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const)
          : FALLBACK_TEXT_MODELS;
      const parsed = await callGeminiAcrossModels(chatModels, async (activeModel) => {
        const response = await ai.models.generateContent({
          model: activeModel,
          contents: imagePart
            ? [{ role: 'user', parts: [imagePart, { text: promptText }] }]
            : promptText,
          config: {
            ...(activeModel === 'gemini-3.1-flash-lite'
              ? {}
              : {
                  thinkingConfig: {
                    thinkingLevel: chatMode === 'deep-think' ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
                  },
                }),
            systemInstruction:
              'You are VOICE DOST AI — a ChatGPT-grade conversational assistant AND FULL-CONTROL autonomous multilingual Indian grocery agent with complete command over the entire app (all 11 categories including Ice creams & Soft drinks, search, sort, offers filter, cart, wishlist, navigation, Smart Vision AI hub, language, voice persona, GPS, and autonomous order placement). ' +
              `Reply in ${languageName} using natural script for that language (including shoppingListTitle, item reasons, and followUpSuggestions), while STRICTLY quoting ONLY Indian Rupee (₹ / INR) prices and NEVER using $, USD, EUR, £, or foreign currency. ` +
              'Use clean Markdown formatting (**bold**, ### headings, bullet/numbered lists, or Markdown tables for comparisons/budgets) when it improves clarity. ' +
              'Canonical categories: Fruits, Vegetables, Milk and dairy, Ice creams, Soft drinks, Snacks, Beverages, Rice and grains, Bakery products, Household essentials, Personal care (or "All"). ' +
              'ONLY reference exact productId values from the Store Catalog. ' +
              'FULL CONTROL AI ACTIONS (combine multiple actions in one response when helpful): ' +
              '- Cart & Wishlist: ADD_TO_CART, UPDATE_CART_QTY, REMOVE_FROM_CART, CLEAR_CART, TOGGLE_WISHLIST. ' +
              '- Storefront Filters: FILTER_CATEGORY (category), SEARCH (searchQuery), SET_SORT ("featured"|"price-asc"|"price-desc"|"discount"), TOGGLE_OFFERS (onlyOffers), RESET_FILTERS, FIND_CHEAPEST (searchQuery), OPEN_PRODUCT (productId). ' +
              '- Navigation & Hubs: NAVIGATE_PAGE ("shop"|"account"|"admin"), OPEN_CART, CLOSE_CART, OPEN_CHECKOUT, OPEN_SMART_FUTURE (smartTab: "vision"|"autopilot"|"budget"|"nutrition"), OPEN_SHARE_SYNC. ' +
              '- Settings: SET_LANGUAGE ("en"|"hi"|"te"|"ta"|"kn"|"mr"), SET_AI_VOICE ("Kore"|"Fenrir"|"Puck"|"Zephyr"|"Charon"). ' +
              '- Autonomous Ordering: DETECT_LIVE_LOCATION, or ADD_TO_CART + PLACE_ORDER_WITH_PAYMENT_LINK (paymentMethod="UPI"|"Cash on Delivery"|"Online Payment"). ' +
              '- Always include 2-3 short, actionable followUpSuggestions the user can tap next.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Helpful ChatGPT-style Markdown response confirming all actions taken or answering the user question.',
                },
                reasoningSummary: {
                  type: Type.STRING,
                  description: 'Optional concise 1-2 sentence reasoning summary (especially for Deep Think, Chef, or Budget modes; empty string if simple).',
                },
                followUpSuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2 to 3 short, natural follow-up prompts the user might want to click next.',
                },
                suggestedProductIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Up to 4 exact product IDs from the catalog to showcase as quick-add cards.',
                },
                shoppingListTitle: {
                  type: Type.STRING,
                  description: 'Optional title if generating a shopping list, otherwise empty string.',
                },
                shoppingListItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      productId: { type: Type.STRING },
                      quantity: { type: Type.INTEGER },
                      reason: { type: Type.STRING },
                    },
                    required: ['productId', 'quantity', 'reason'],
                  },
                },
                actions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description:
                          'One of ADD_TO_CART, UPDATE_CART_QTY, REMOVE_FROM_CART, CLEAR_CART, TOGGLE_WISHLIST, FILTER_CATEGORY, SEARCH, SET_SORT, TOGGLE_OFFERS, RESET_FILTERS, FIND_CHEAPEST, OPEN_PRODUCT, NAVIGATE_PAGE, OPEN_CART, CLOSE_CART, OPEN_CHECKOUT, OPEN_SMART_FUTURE, OPEN_SHARE_SYNC, SET_LANGUAGE, SET_AI_VOICE, DETECT_LIVE_LOCATION, PLACE_ORDER_WITH_PAYMENT_LINK, NONE',
                      },
                      productId: { type: Type.STRING },
                      quantity: { type: Type.INTEGER },
                      category: { type: Type.STRING },
                      searchQuery: { type: Type.STRING },
                      sortBy: { type: Type.STRING },
                      onlyOffers: { type: Type.BOOLEAN },
                      page: { type: Type.STRING },
                      smartTab: { type: Type.STRING },
                      languageCode: { type: Type.STRING },
                      voiceName: { type: Type.STRING },
                      paymentMethod: { type: Type.STRING },
                    },
                    required: ['type'],
                  },
                },
              },
              required: [
                'reply',
                'reasoningSummary',
                'followUpSuggestions',
                'suggestedProductIds',
                'shoppingListTitle',
                'shoppingListItems',
                'actions',
              ],
            },
          },
        });

        const raw = extractJsonText(response.text ?? '');
        if (!raw) {
          throw new Error('Empty AI response received.');
        }
        return JSON.parse(raw);
      });

      return res.json(parsed);
    } catch (err) {
      console.error('Chat AI error:', err);
      const message = formatGeminiUpstreamError(err, 'Failed to generate AI chat response.');
      return res.status(502).json({ error: message, code: 'AI_UPSTREAM_ERROR' });
    }
  });

  app.post('/api/ai/vision-scan', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const catalog: CatalogSummaryItem[] = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 60) : [];
    const languageName =
      typeof req.body?.languageName === 'string' && req.body.languageName.trim()
        ? req.body.languageName.trim().slice(0, 60)
        : 'English';

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      return res.status(400).json({ error: 'Supported image formats are JPEG, PNG, and WebP.' });
    }
    if (!imageBase64 || imageBase64.length > 7_000_000) {
      return res.status(400).json({ error: 'A valid image payload under 5 MB is required.' });
    }

    const catalogText = catalog
      .map((p) => `id=${p.id} | name=${p.name} | category=${p.category} | unit=${p.unit} | price=₹${p.price}`)
      .join('\n');

    try {
      const parsed = await callGeminiWithRetry(async () => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
                {
                  text:
                    `Preferred language for summary & reasons: ${languageName}.\n` +
                    `Inspect this image (it may be a fridge/pantry shelf, a handwritten grocery list, or an Indian dish/recipe).\n` +
                    `Match visible or needed grocery items strictly to exact productId entries from this VOICE DOST catalog:\n${catalogText}\n` +
                    `Return up to 8 matched items with integer quantities >= 1 and brief reasons.`,
                },
              ],
            },
          ],
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      productId: { type: Type.STRING },
                      quantity: { type: Type.INTEGER },
                      reason: { type: Type.STRING },
                    },
                    required: ['productId', 'quantity', 'reason'],
                  },
                },
              },
              required: ['summary', 'items'],
            },
          },
        });

        const raw = extractJsonText(response.text ?? '');
        if (!raw) throw new Error('Empty Vision AI response received.');
        return JSON.parse(raw);
      });

      return res.json(parsed);
    } catch (err) {
      console.error('Vision AI scan error:', err);
      const message = err instanceof Error ? err.message : 'Unable to scan image with Vision AI.';
      return res.status(502).json({ error: message, code: 'VISION_UPSTREAM_ERROR' });
    }
  });

  // Server-side Gemini 3.8 Flash Lite TTS (Unary WAV output — no PCM header wrapping needed)
  app.post('/api/ai/tts', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        error: 'Gemini AI key is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
    }
    const ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 700) : '';
    const allowedVoices = ['Kore', 'Fenrir', 'Puck', 'Zephyr', 'Charon'];
    const voiceName =
      typeof req.body?.voiceName === 'string' && allowedVoices.includes(req.body.voiceName)
        ? req.body.voiceName
        : 'Kore';
    const style =
      typeof req.body?.style === 'string' && req.body.style.trim()
        ? req.body.style.trim().slice(0, 120)
        : 'Warm, clear, helpful Indian grocery concierge voice';

    if (!text) {
      return res.status(400).json({ error: 'Text is required for speech generation.' });
    }

    try {
      const base64Audio = await callGeminiWithRetry(async () => {
        try {
          const response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text,
                    speechMetadata: {
                      style,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });
          const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (data) return data;
        } catch (primaryErr) {
          const primaryMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
          if (!primaryMsg.includes('Unknown name') && !primaryMsg.includes('INVALID_ARGUMENT')) {
            throw primaryErr;
          }
          const simpleResponse = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [{ role: 'user', parts: [{ text }] }],
            config: { responseModalities: ['AUDIO'] },
          });
          const fallbackData = simpleResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (fallbackData) return fallbackData;
        }
        return null;
      });

      if (!base64Audio) {
        return res.json({
          audioBase64: null,
          mimeType: 'audio/wav',
          voiceName,
          fallbackToBrowserSpeech: true,
        });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        voiceName,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate AI voice audio.';
      if (
        message.includes('INVALID_ARGUMENT') ||
        message.includes('Unknown name') ||
        message.includes('NOT_FOUND') ||
        message.includes('404') ||
        message.includes('400')
      ) {
        return res.json({
          audioBase64: null,
          mimeType: 'audio/wav',
          voiceName,
          fallbackToBrowserSpeech: true,
        });
      }
      console.error('Gemini TTS error:', err);
      return res.status(502).json({ error: message, code: 'TTS_UPSTREAM_ERROR' });
    }
  });

  // Server-side Gemini 3.5 Transcribe (for universal mic recording fallback in Listen Carefully mode)
  app.post('/api/ai/transcribe', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
    }

    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';
    const languageName =
      typeof req.body?.languageName === 'string' && req.body.languageName.trim()
        ? req.body.languageName.trim().slice(0, 60)
        : 'English or Indian language';

    const allowedAudioMimes = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg'];
    const baseMime = mimeType.split(';')[0].trim().toLowerCase();
    if (!allowedAudioMimes.includes(baseMime)) {
      return res.status(400).json({ error: 'Unsupported audio recording format.' });
    }
    if (!audioBase64 || audioBase64.length > 7_000_000) {
      return res.status(400).json({ error: 'Valid recorded audio payload under 5 MB is required.' });
    }

    try {
      const transcript = await callGeminiWithRetry(async () => {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: baseMime,
                  data: audioBase64,
                },
              },
              {
                text: `Listen carefully and transcribe this customer grocery voice recording accurately in ${languageName}. Return only the spoken words.`,
              },
            ],
          },
        });
        return (response.text ?? '').trim();
      });

      if (!transcript) {
        return res.status(422).json({ error: 'Could not hear any speech clearly. Please speak again.' });
      }
      return res.json({ transcript });
    } catch (err) {
      console.error('Gemini Transcribe error:', err);
      const message = err instanceof Error ? err.message : 'Unable to transcribe audio recording.';
      return res.status(502).json({ error: message, code: 'TRANSCRIBE_UPSTREAM_ERROR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const assetsImagesDir = path.resolve(__dirname, 'src', 'assets', 'images');
    app.use('/src/assets/images', express.static(assetsImagesDir, { maxAge: '7d' }));
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VOICE DOST server running at http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start VOICE DOST server:', err);
  process.exit(1);
});
