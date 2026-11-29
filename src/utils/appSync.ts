import { ActivePage, CartItem } from '../types';
import { DEFAULT_LANGUAGE, isValidLanguageCode, LanguageCode } from './i18n';

export type ShareDeepLinkView = ActivePage | 'voice';

export interface ParsedGitHubRepo {
  valid: boolean;
  url: string;
  owner: string;
  repo: string;
  fullName: string;
  cloneCommand: string;
  error?: string;
}

export interface AppSyncSnapshot {
  cartItems: CartItem[];
  language: LanguageCode;
  githubRepoUrl: string;
  updatedAt: string;
  sourceTabId: string;
}

const LOCAL_SYNC_KEY = 'voicedost.sync.snapshot.v1';
const BROADCAST_CHANNEL_NAME = 'voicedost-sync-channel-v1';

export function parseGitHubRepoUrl(rawInput: string): ParsedGitHubRepo {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      url: '',
      owner: '',
      repo: '',
      fullName: '',
      cloneCommand: '',
      error: 'Enter a GitHub repository URL like https://github.com/username/voice-dost',
    };
  }

  let candidate = trimmed;
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(candidate)) {
    candidate = `https://github.com/${candidate}`;
  } else if (/^github\.com\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(candidate);
  } catch {
    return {
      valid: false,
      url: '',
      owner: '',
      repo: '',
      fullName: '',
      cloneCommand: '',
      error: 'Please enter a valid GitHub URL (https://github.com/owner/repo).',
    };
  }

  const host = parsedUrl.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    return {
      valid: false,
      url: '',
      owner: '',
      repo: '',
      fullName: '',
      cloneCommand: '',
      error: 'URL must be a github.com repository link.',
    };
  }

  const parts = parsedUrl.pathname
    .replace(/\.git$/i, '')
    .split('/')
    .filter(Boolean);

  if (parts.length < 2) {
    return {
      valid: false,
      url: '',
      owner: '',
      repo: '',
      fullName: '',
      cloneCommand: '',
      error: 'Include both owner and repository name (e.g. github.com/owner/voice-dost).',
    };
  }

  const [owner, repo] = parts;
  const slugPattern = /^[a-zA-Z0-9_.-]{1,100}$/;
  if (!slugPattern.test(owner) || !slugPattern.test(repo)) {
    return {
      valid: false,
      url: '',
      owner: '',
      repo: '',
      fullName: '',
      cloneCommand: '',
      error: 'GitHub owner and repo name contain unsupported characters.',
    };
  }

  const normalizedUrl = `https://github.com/${owner}/${repo}`;
  return {
    valid: true,
    url: normalizedUrl,
    owner,
    repo,
    fullName: `${owner}/${repo}`,
    cloneCommand: `git clone ${normalizedUrl}.git`,
  };
}

export function buildLiveAppLink(origin: string, view: ShareDeepLinkView = 'shop'): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, '') || 'http://localhost:3000';
  if (view === 'shop') {
    return cleanOrigin;
  }
  return `${cleanOrigin}/?view=${encodeURIComponent(view)}`;
}

export function parseInitialViewFromSearch(search: string): ShareDeepLinkView | null {
  try {
    const params = new URLSearchParams(search);
    const view = params.get('view');
    if (view === 'shop' || view === 'account' || view === 'admin' || view === 'voice') {
      return view;
    }
    return null;
  } catch {
    return null;
  }
}

export function mergeCartItems(localItems: CartItem[], remoteItems: CartItem[]): CartItem[] {
  const byId = new Map<string, CartItem>();

  for (const item of remoteItems) {
    if (!item?.product?.id || item.quantity <= 0) continue;
    const maxStock = Math.max(1, Number(item.product.stock || 99));
    byId.set(item.product.id, {
      product: item.product,
      quantity: Math.min(maxStock, Math.max(1, Math.round(item.quantity))),
    });
  }

  for (const item of localItems) {
    if (!item?.product?.id || item.quantity <= 0) continue;
    const maxStock = Math.max(1, Number(item.product.stock || 99));
    const existing = byId.get(item.product.id);
    if (existing) {
      byId.set(item.product.id, {
        product: item.product,
        quantity: Math.min(maxStock, Math.max(existing.quantity, Math.round(item.quantity))),
      });
    } else {
      byId.set(item.product.id, {
        product: item.product,
        quantity: Math.min(maxStock, Math.max(1, Math.round(item.quantity))),
      });
    }
  }

  return Array.from(byId.values());
}

export function createTabId(): string {
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadLocalSyncSnapshot(): AppSyncSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SYNC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppSyncSnapshot>;
    const cartItems = Array.isArray(parsed.cartItems)
      ? parsed.cartItems.filter(
          (i): i is CartItem =>
            Boolean(i && i.product && typeof i.product.id === 'string' && Number(i.quantity) > 0)
        )
      : [];
    const language =
      typeof parsed.language === 'string' && isValidLanguageCode(parsed.language)
        ? parsed.language
        : DEFAULT_LANGUAGE;
    const githubRepoUrl = typeof parsed.githubRepoUrl === 'string' ? parsed.githubRepoUrl : '';
    const updatedAt =
      typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString();
    const sourceTabId = typeof parsed.sourceTabId === 'string' ? parsed.sourceTabId : '';
    return { cartItems, language, githubRepoUrl, updatedAt, sourceTabId };
  } catch {
    return null;
  }
}

export function broadcastLocalSyncSnapshot(snapshot: AppSyncSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_SYNC_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in restricted iframe contexts
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage(snapshot);
      channel.close();
    } catch {
      // Ignore BroadcastChannel unavailability
    }
  }
}

export function subscribeCrossTabSync(
  currentTabId: string,
  onRemoteSnapshot: (snapshot: AppSyncSnapshot) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== LOCAL_SYNC_KEY || !event.newValue) return;
    const snapshot = loadLocalSyncSnapshot();
    if (snapshot && snapshot.sourceTabId !== currentTabId) {
      onRemoteSnapshot(snapshot);
    }
  };

  window.addEventListener('storage', handleStorage);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<AppSyncSnapshot>) => {
        const snapshot = event.data;
        if (snapshot && snapshot.sourceTabId !== currentTabId) {
          onRemoteSnapshot(snapshot);
        }
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    if (channel) {
      channel.close();
    }
  };
}
