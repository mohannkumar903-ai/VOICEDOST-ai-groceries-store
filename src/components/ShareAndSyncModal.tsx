import { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  RefreshCw,
  Share2,
  Terminal,
  X,
} from 'lucide-react';
import {
  buildLiveAppLink,
  parseGitHubRepoUrl,
  ShareDeepLinkView,
} from '../utils/appSync';

interface ShareAndSyncModalProps {
  open: boolean;
  onClose: () => void;
  githubRepoUrl: string;
  onSaveGitHubRepoUrl: (url: string) => void;
  isCloudSignedIn: boolean;
  syncingNow: boolean;
  lastSyncedAt: string | null;
  syncedSummary: {
    cartCount: number;
    ordersCount: number;
    wishlistCount: number;
    dostPoints: number;
  };
  onSyncNow: () => Promise<void>;
}

const DEEP_LINK_VIEWS: { id: ShareDeepLinkView; label: string }[] = [
  { id: 'shop', label: 'Storefront' },
  { id: 'voice', label: 'AI Assistant' },
  { id: 'account', label: 'Account & Rewards' },
  { id: 'admin', label: 'Admin' },
];

export function ShareAndSyncModal({
  open,
  onClose,
  githubRepoUrl,
  onSaveGitHubRepoUrl,
  isCloudSignedIn,
  syncingNow,
  lastSyncedAt,
  syncedSummary,
  onSyncNow,
}: ShareAndSyncModalProps) {
  const [selectedView, setSelectedView] = useState<ShareDeepLinkView>('shop');
  const [repoInput, setRepoInput] = useState(githubRepoUrl);
  const [repoError, setRepoError] = useState('');
  const [copiedKey, setCopiedKey] = useState<'live' | 'repo' | 'clone' | null>(null);

  useEffect(() => {
    setRepoInput(githubRepoUrl);
  }, [githubRepoUrl, open]);

  if (!open) return null;

  const liveOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const liveAppUrl = buildLiveAppLink(liveOrigin, selectedView);
  const parsedRepo = githubRepoUrl ? parseGitHubRepoUrl(githubRepoUrl) : null;

  const copyText = async (text: string, key: 'live' | 'repo' | 'clone') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleSaveRepo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim()) {
      setRepoError('');
      onSaveGitHubRepoUrl('');
      return;
    }
    const parsed = parseGitHubRepoUrl(repoInput);
    if (!parsed.valid) {
      setRepoError(parsed.error || 'Enter a valid GitHub repository URL.');
      return;
    }
    setRepoError('');
    onSaveGitHubRepoUrl(parsed.url);
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Shop fresh Indian groceries in 10 mins with VOICE DOST AI: ${liveAppUrl}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Live App Link, GitHub Repository, and App Sync"
      data-testid="share-sync-modal"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 bg-[#F7F9F7] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#115E38] text-white flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#111814]">
                Live App Link, GitHub & Sync
              </h2>
              <p className="text-xs text-[#526058]">
                Share your live VOICE DOST link, connect your GitHub repository, and sync data across devices.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live App and GitHub modal"
            className="w-9 h-9 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-[#526058] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* 1. Live App Link */}
          <section className="space-y-3" data-testid="live-app-link-section">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111814] inline-flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                Live App Link
              </h3>
              <div className="flex flex-wrap gap-1">
                {DEEP_LINK_VIEWS.map((view) => (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => setSelectedView(view.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      selectedView === view.id
                        ? 'bg-[#115E38] text-white'
                        : 'bg-[#F7F9F7] text-[#526058] hover:text-[#111814]'
                    }`}
                  >
                    {view.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={liveAppUrl}
                aria-label="Live app URL"
                data-testid="live-app-url-input"
                className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 bg-[#F7F9F7] text-xs font-mono text-[#111814]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="copy-live-link-btn"
                  onClick={() => void copyText(liveAppUrl, 'live')}
                  className="h-10 px-3.5 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'live' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Link
                    </>
                  )}
                </button>
                <a
                  href={liveAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-lg border border-neutral-200 bg-white hover:bg-[#F7F9F7] text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                  Open
                </a>
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-lg border border-neutral-200 bg-white hover:bg-[#EBF5EF] text-xs font-semibold text-[#115E38] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>
          </section>

          {/* 2. GitHub Repository Link */}
          <section className="space-y-3 pt-5 border-t border-neutral-200" data-testid="github-link-section">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111814] inline-flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                GitHub Repository Link
              </h3>
              <span className="text-[11px] font-medium text-[#526058]">
                README.md ready for GitHub export
              </span>
            </div>

            <form onSubmit={handleSaveRepo} className="flex flex-col sm:flex-row gap-2" noValidate>
              <input
                type="url"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="https://github.com/username/voice-dost"
                aria-label="GitHub repository URL"
                data-testid="github-repo-input"
                className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-mono text-[#111814] focus:outline-none focus:border-[#115E38]"
              />
              <button
                type="submit"
                data-testid="save-github-repo-btn"
                className="h-10 px-4 rounded-lg bg-[#111814] hover:bg-neutral-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Save GitHub Link
              </button>
            </form>

            {repoError && (
              <p data-testid="github-repo-error" className="text-xs text-red-700">
                {repoError}
              </p>
            )}

            {parsedRepo?.valid ? (
              <div
                data-testid="github-repo-card"
                className="rounded-xl border border-neutral-200 bg-[#0D1117] text-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <GitBranch className="w-4 h-4 text-[#7EE787] shrink-0" aria-hidden="true" />
                    <a
                      href={parsedRepo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-mono font-semibold text-[#58A6FF] hover:underline truncate"
                    >
                      {parsedRepo.fullName}
                    </a>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-white/20 text-white/80">
                      main
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(parsedRepo.url, 'repo')}
                      className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'repo' ? (
                        <Check className="w-3 h-3 text-[#7EE787]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedKey === 'repo' ? 'Copied' : 'Copy URL'}
                    </button>
                    <a
                      href={parsedRepo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-md bg-[#238636] hover:bg-[#2EA043] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      Open GitHub
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg bg-white/5 border border-white/10 px-3 py-2">
                  <span className="text-[11px] font-mono text-white/80 truncate inline-flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5 text-white/60 shrink-0" aria-hidden="true" />
                    {parsedRepo.cloneCommand}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(parsedRepo.cloneCommand, 'clone')}
                    className="text-[11px] font-semibold text-[#7EE787] hover:underline shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'clone' ? 'Copied!' : 'Copy clone'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/75">
                  <span className="px-2 py-0.5 rounded bg-white/10">React + TypeScript</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Gemini AI</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Firebase Cloud</span>
                  <span className="px-2 py-0.5 rounded bg-white/10">Google Maps</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#526058]">
                Push this workspace to GitHub and paste your repository URL above (or enter{' '}
                <span className="font-mono text-[#111814]">username/voice-dost</span>) to display a
                clickable GitHub card and clone command across your synced sessions.
              </p>
            )}
          </section>

          {/* 3. App Sync Feature */}
          <section className="space-y-3 pt-5 border-t border-neutral-200" data-testid="app-sync-section">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#111814] inline-flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-[#115E38]" aria-hidden="true" />
                  App Sync ({isCloudSignedIn ? 'Firebase Cloud + Local Tabs' : 'Cross-Tab & Reload Sync'})
                </h3>
                <p className="text-xs text-[#526058] mt-0.5">
                  {lastSyncedAt
                    ? `Last synced at ${new Date(lastSyncedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}`
                    : 'Your cart, language, GitHub link, and rewards stay synchronized automatically.'}
                </p>
              </div>
              <button
                type="button"
                data-testid="sync-now-btn"
                disabled={syncingNow}
                onClick={() => void onSyncNow()}
                className="h-9 px-3.5 rounded-lg bg-[#EBF5EF] border border-[#BFE3CD] hover:bg-[#DCF0E4] text-[#0B3D24] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#115E38] ${syncingNow ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {syncingNow ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Cart Items', value: String(syncedSummary.cartCount) },
                { label: 'Orders', value: String(syncedSummary.ordersCount) },
                { label: 'Wishlist', value: String(syncedSummary.wishlistCount) },
                { label: 'Dost Points', value: `${syncedSummary.dostPoints} pts` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-[#F7F9F7] border border-neutral-200 px-3 py-2.5"
                >
                  <p className="text-[11px] text-[#526058]">{stat.label}</p>
                  <p className="text-sm font-bold text-[#111814] tabular-nums mt-0.5">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
