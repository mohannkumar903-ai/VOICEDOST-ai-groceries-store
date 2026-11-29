export const DEFAULT_TRACKING_LINK_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface GeneratedTrackingLink {
  orderId: string;
  url: string;
  token: string;
  expiresAt: number;
  ttlMs: number;
}

export interface ParsedTrackingLink {
  status: 'active' | 'expired' | 'invalid';
  orderId: string;
  token: string;
  expiresAt: number;
}

export type BrowserShareOutcome =
  | { method: 'web-share'; status: 'shared' }
  | { method: 'web-share'; status: 'cancelled' }
  | { method: 'clipboard'; status: 'copied' }
  | { method: 'manual'; status: 'generated' };

const SAFE_ORDER_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;
const SAFE_TOKEN_RE = /^[a-f0-9]{12,64}$/i;

/**
 * Generates a cryptographically random hex token using the browser-native Web Crypto API.
 */
export function generateTrackingToken(byteLength = 8): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Safe fallback for environments without Web Crypto
  return Array.from({ length: byteLength * 2 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

/**
 * Builds a temporary deep link to a specific order's live tracking view
 * using browser-native URL and URLSearchParams APIs + Web Crypto token.
 */
export function createTemporaryTrackingLink(
  origin: string,
  orderId: string,
  options?: { nowMs?: number; ttlMs?: number; token?: string }
): GeneratedTrackingLink {
  const cleanOrderId = orderId.trim();
  if (!SAFE_ORDER_ID_RE.test(cleanOrderId)) {
    throw new Error('Invalid order ID for tracking link.');
  }

  const nowMs = options?.nowMs ?? Date.now();
  const ttlMs = Math.max(60_000, Math.min(7 * 24 * 60 * 60 * 1000, options?.ttlMs ?? DEFAULT_TRACKING_LINK_TTL_MS));
  const expiresAt = nowMs + ttlMs;
  const token = options?.token && SAFE_TOKEN_RE.test(options.token)
    ? options.token
    : generateTrackingToken(8);

  let baseUrl: URL;
  try {
    baseUrl = new URL(origin.trim() || 'http://localhost:3000');
  } catch {
    baseUrl = new URL('http://localhost:3000');
  }

  // Keep only http/https schemes and strip any existing query/hash parameters
  if (baseUrl.protocol !== 'http:' && baseUrl.protocol !== 'https:') {
    baseUrl = new URL('http://localhost:3000');
  }

  const params = new URLSearchParams();
  params.set('view', 'account');
  params.set('trackOrder', cleanOrderId);
  params.set('exp', String(expiresAt));
  params.set('tk', token);

  const deepLinkUrl = `${baseUrl.origin}${baseUrl.pathname}?${params.toString()}`;
  return {
    orderId: cleanOrderId,
    url: deepLinkUrl,
    token,
    expiresAt,
    ttlMs,
  };
}

/**
 * Parses and validates a temporary order tracking deep link from window.location.search.
 * Returns null if no trackOrder parameter is present.
 */
export function parseTemporaryTrackingLink(
  search: string,
  nowMs = Date.now()
): ParsedTrackingLink | null {
  const params = new URLSearchParams(search);
  const rawOrderId = params.get('trackOrder');
  if (!rawOrderId) return null;

  const orderId = rawOrderId.trim();
  const token = (params.get('tk') || '').trim();
  const expRaw = params.get('exp');
  const expiresAt = expRaw ? Number(expRaw) : NaN;

  if (
    !SAFE_ORDER_ID_RE.test(orderId) ||
    !SAFE_TOKEN_RE.test(token) ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= 0
  ) {
    return {
      status: 'invalid',
      orderId: SAFE_ORDER_ID_RE.test(orderId) ? orderId : '',
      token: '',
      expiresAt: 0,
    };
  }

  if (nowMs > expiresAt) {
    return {
      status: 'expired',
      orderId,
      token,
      expiresAt,
    };
  }

  return {
    status: 'active',
    orderId,
    token,
    expiresAt,
  };
}

/**
 * Formats the remaining validity duration of a temporary tracking link cleanly.
 */
export function formatRemainingLinkTime(expiresAt: number, nowMs = Date.now()): string {
  const diffMs = expiresAt - nowMs;
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return 'Expired';
  }
  const totalMinutes = Math.ceil(diffMs / 60_000);
  if (totalMinutes < 60) {
    return totalMinutes <= 1 ? '< 1m' : `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Shares a generated tracking deep link using the browser-native Web Share API
 * when available, gracefully falling back to the Clipboard API.
 */
export async function shareOrderTrackingViaBrowser(
  payload: { title: string; text: string; url: string },
  nav: Pick<Partial<Navigator>, 'share' | 'clipboard'> | undefined =
    typeof navigator !== 'undefined' ? navigator : undefined
): Promise<BrowserShareOutcome> {
  if (nav && typeof nav.share === 'function') {
    try {
      await nav.share(payload);
      return { method: 'web-share', status: 'shared' };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { method: 'web-share', status: 'cancelled' };
      }
      // Fall through to clipboard if Web Share is blocked in iframe/desktop context
    }
  }

  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(payload.url);
      return { method: 'clipboard', status: 'copied' };
    } catch {
      // Fall through to manual inline link display
    }
  }

  return { method: 'manual', status: 'generated' };
}
