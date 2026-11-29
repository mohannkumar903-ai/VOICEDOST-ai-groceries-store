import { Bike, CheckCircle2, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';

export interface ActiveDeliveryAnnouncement {
  orderId: string;
  text: string;
  status: 'speaking' | 'completed';
  isPreview?: boolean;
}

interface AiDeliveryAnnouncementBannerProps {
  announcement: ActiveDeliveryAnnouncement | null;
  autoVoiceEnabled: boolean;
  onReplay: () => void;
  onStop: () => void;
  onDismiss: () => void;
  onTrackOrder: (orderId: string) => void;
  onDisableAutoVoice: () => void;
}

export function AiDeliveryAnnouncementBanner({
  announcement,
  autoVoiceEnabled,
  onReplay,
  onStop,
  onDismiss,
  onTrackOrder,
  onDisableAutoVoice,
}: AiDeliveryAnnouncementBannerProps) {
  if (!announcement) return null;

  const isSpeaking = announcement.status === 'speaking';

  return (
    <aside
      role="status"
      aria-live="polite"
      data-testid="ai-delivery-announcement-banner"
      data-speaking={isSpeaking ? 'true' : 'false'}
      className="fixed bottom-5 left-5 z-40 w-[calc(100vw-2.5rem)] sm:w-[390px] rounded-2xl bg-white border border-[#BFE3CD] shadow-2xl overflow-hidden"
    >
      <div className="px-4 py-3 bg-[#0E4B2D] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            {isSpeaking ? (
              <Volume2 className="w-4 h-4 text-[#A7E3BE] animate-pulse" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#A7E3BE]" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-tight truncate">
              {announcement.isPreview
                ? 'VOICE DOST · AI Voice Preview'
                : `AI Voice Alert · Order #${announcement.orderId}`}
            </p>
            <p className="text-[11px] text-[#A7E3BE] truncate">
              {isSpeaking
                ? 'Speaking Out for Delivery announcement...'
                : 'Out for Delivery announcement ready'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss AI voice delivery announcement"
          data-testid="dismiss-voice-announcement-btn"
          className="p-1 rounded-md text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-4 space-y-3">
        <p
          data-testid="ai-delivery-announcement-text"
          className="text-xs sm:text-sm text-[#111814] leading-relaxed"
        >
          “{announcement.text}”
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStop}
                data-testid="stop-voice-announcement-btn"
                className="h-8 px-3 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-[#111814] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5 text-[#526058]" aria-hidden="true" />
                Stop Voice
              </button>
            ) : (
              <button
                type="button"
                onClick={onReplay}
                data-testid="replay-voice-announcement-btn"
                className="h-8 px-3 rounded-lg border border-[#BFE3CD] bg-[#EBF5EF] hover:bg-[#DCF0E4] text-xs font-semibold text-[#0B3D24] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                Replay
              </button>
            )}

            {!announcement.isPreview && (
              <button
                type="button"
                onClick={() => onTrackOrder(announcement.orderId)}
                data-testid="track-from-voice-banner-btn"
                className="h-8 px-3 rounded-lg bg-[#115E38] hover:bg-[#0B3D24] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bike className="w-3.5 h-3.5" aria-hidden="true" />
                Track Order
              </button>
            )}
          </div>

          {autoVoiceEnabled && (
            <button
              type="button"
              onClick={onDisableAutoVoice}
              data-testid="mute-auto-voice-btn"
              className="text-[11px] font-medium text-[#526058] hover:text-[#111814] underline underline-offset-2 cursor-pointer"
            >
              Mute auto-alerts
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
