import { useEffect, useRef, useState } from 'react';
import { Bell, Bike, Check, Globe, Menu, ShoppingBag, Sparkles, X } from 'lucide-react';
import { ActivePage } from '../types';
import { formatINR } from '../utils/groceryEngine';
import { getTranslations, LanguageCode, SUPPORTED_LANGUAGES } from '../utils/i18n';
import {
  countUnreadNotifications,
  OrderStatusNotification,
} from '../utils/orderNotifications';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onJumpToCategories: () => void;
  onOpenVoice: () => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  notifications: OrderStatusNotification[];
  onMarkNotificationRead: (notificationId: string) => void;
  onMarkAllNotificationsRead: () => void;
  onOpenOrderTracking: (notificationId: string) => void;
}

export function Header({
  activePage,
  onNavigate,
  onJumpToCategories,
  onOpenVoice,
  cartCount,
  cartTotal,
  onOpenCart,
  language,
  onLanguageChange,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onOpenOrderTracking,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);
  const t = getTranslations(language);

  const unreadCount = countUnreadNotifications(notifications);

  useEffect(() => {
    if (!notifOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  const handleNav = (action: () => void) => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav(() => onNavigate('shop'))}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#115E38] rounded-md"
          aria-label="VOICE DOST Home"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="9" fill="#115E38" />
            <path
              d="M16 8.5C13.8 8.5 12 10.3 12 12.5V16.5C12 18.7 13.8 20.5 16 20.5C18.2 20.5 20 18.7 20 16.5V12.5C20 10.3 18.2 8.5 16 8.5Z"
              fill="#FFFFFF"
            />
            <path
              d="M9.5 16.2C9.5 19.8 12.4 22.7 16 22.7C19.6 22.7 22.5 19.8 22.5 16.2"
              stroke="#A7E3BE"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path d="M16 22.8V25.5" stroke="#A7E3BE" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111814] whitespace-nowrap">
            VOICE DOST
          </span>
        </button>

        {/* Zone 2: Desktop single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#526058]"
        >
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activePage === 'shop'
                ? 'text-[#115E38] border-[#115E38] font-semibold'
                : 'border-transparent hover:text-[#111814]'
            }`}
          >
            {t.nav.shop}
          </button>
          <button
            type="button"
            onClick={onJumpToCategories}
            className="py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 border-transparent hover:text-[#111814]"
          >
            {t.nav.categories}
          </button>
          <button
            type="button"
            onClick={onOpenVoice}
            className="py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 border-transparent text-[#115E38] hover:text-[#0B3D24] inline-flex items-center gap-1.5 font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {t.nav.aiAssistant}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activePage === 'account'
                ? 'text-[#115E38] border-[#115E38] font-semibold'
                : 'border-transparent hover:text-[#111814]'
            }`}
          >
            {t.nav.account}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activePage === 'admin'
                ? 'text-[#115E38] border-[#115E38] font-semibold'
                : 'border-transparent hover:text-[#111814]'
            }`}
          >
            {t.nav.admin}
          </button>
        </nav>

        {/* Zone 3: Language Selector + Order Notification Bell + Cart Action */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-neutral-200 bg-[#F7F9F7] text-xs font-medium text-[#111814]">
            <Globe className="w-3.5 h-3.5 text-[#115E38] shrink-0" aria-hidden="true" />
            <label htmlFor="header-language-select" className="sr-only">
              {t.nav.languageLabel}
            </label>
            <select
              id="header-language-select"
              aria-label={t.nav.languageLabel}
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-semibold text-[#111814] focus:outline-none cursor-pointer pr-1"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          {/* Order Delivery Notification Bell */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              data-testid="header-notification-bell"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={
                unreadCount > 0
                  ? `Order delivery notifications (${unreadCount} unread)`
                  : 'Order delivery notifications'
              }
              aria-expanded={notifOpen}
              aria-haspopup="true"
              className={`relative w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38] ${
                notifOpen
                  ? 'border-[#115E38] bg-[#EBF5EF] text-[#115E38]'
                  : 'border-neutral-200 bg-[#F7F9F7] text-[#111814] hover:bg-[#EBF5EF] hover:border-[#115E38]/30'
              }`}
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  data-testid="notification-red-badge"
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none inline-flex items-center justify-center ring-2 ring-white tabular-nums"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="region"
                aria-label="Delivery status notifications"
                data-testid="notification-popover"
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-neutral-200 shadow-xl z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between gap-2 bg-[#F7F9F7]">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#111814]">
                      Delivery Alerts
                    </span>
                    {unreadCount > 0 && (
                      <span className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-md tabular-nums">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-xs font-medium text-[#115E38] hover:text-[#0B3D24] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Mark all read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-7 text-center space-y-2">
                    <div className="w-9 h-9 rounded-lg bg-[#F7F9F7] border border-neutral-200 text-[#526058] mx-auto flex items-center justify-center">
                      <Bell className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-medium text-[#111814]">No new delivery alerts</p>
                    <p className="text-xs text-[#526058] max-w-xs mx-auto leading-relaxed">
                      You will see a red badge here whenever an order moves from Processing to Out for Delivery.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-neutral-100 max-h-80 overflow-y-auto">
                    {notifications.map((notif) => (
                      <li
                        key={notif.id}
                        className={`p-3.5 transition-colors ${
                          notif.read ? 'bg-white' : 'bg-[#F7FBF8]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#EBF5EF] text-[#115E38] flex items-center justify-center shrink-0 mt-0.5">
                            <Bike className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-[#111814] truncate">
                                {notif.title}
                              </p>
                              {!notif.read && (
                                <span
                                  className="w-2 h-2 rounded-full bg-red-600 shrink-0"
                                  aria-label="Unread alert"
                                />
                              )}
                            </div>
                            <p className="text-xs text-[#526058] leading-snug">
                              <span className="font-medium text-[#111814]">{notif.fromStatus}</span>
                              {' -> '}
                              <span className="font-semibold text-[#115E38]">{notif.toStatus}</span>
                              {' · '}
                              <span className="tabular-nums">{formatINR(notif.total)}</span>
                            </p>
                            <div className="flex items-center justify-between pt-1.5 gap-2">
                              <span className="text-[11px] text-[#526058] tabular-nums">
                                {new Date(notif.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              <div className="flex items-center gap-2">
                                {!notif.read && (
                                  <button
                                    type="button"
                                    onClick={() => onMarkNotificationRead(notif.id)}
                                    className="text-[11px] font-medium text-[#526058] hover:text-[#111814] cursor-pointer"
                                  >
                                    Dismiss
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNotifOpen(false);
                                    onOpenOrderTracking(notif.id);
                                  }}
                                  className="px-2.5 py-1 rounded-md bg-[#115E38] text-white text-[11px] font-semibold hover:bg-[#0B3D24] transition-colors cursor-pointer"
                                >
                                  Track Live Delivery
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg bg-[#115E38] text-white text-sm font-medium hover:bg-[#0B3D24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E38]"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {cartCount > 0
                ? `${t.nav.cart} (${cartCount}) · ${formatINR(cartTotal)}`
                : `${t.nav.cart} (0)`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-10 h-10 rounded-lg border border-neutral-200 flex items-center justify-center text-[#111814] hover:bg-neutral-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-neutral-200 bg-white px-4 py-3 flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F7F9F7] border border-neutral-200 mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526058]">
              <Globe className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
              {t.nav.languageLabel}
            </span>
            <select
              aria-label="Mobile language selector"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="bg-white border border-neutral-200 rounded-md px-2.5 py-1 text-xs font-semibold text-[#111814]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleNav(() => onNavigate('shop'))}
            className={`w-full text-left h-11 px-3 rounded-lg text-sm font-medium ${
              activePage === 'shop' ? 'bg-[#EBF5EF] text-[#115E38] font-semibold' : 'text-[#111814]'
            }`}
          >
            {t.nav.shop}
          </button>
          <button
            type="button"
            onClick={() => handleNav(onJumpToCategories)}
            className="w-full text-left h-11 px-3 rounded-lg text-sm font-medium text-[#111814]"
          >
            {t.nav.categories}
          </button>
          <button
            type="button"
            onClick={() => handleNav(onOpenVoice)}
            className="w-full text-left h-11 px-3 rounded-lg text-sm font-semibold text-[#115E38] inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {t.nav.aiAssistant}
          </button>
          <button
            type="button"
            onClick={() => handleNav(() => onNavigate('account'))}
            className={`w-full text-left h-11 px-3 rounded-lg text-sm font-medium ${
              activePage === 'account' ? 'bg-[#EBF5EF] text-[#115E38] font-semibold' : 'text-[#111814]'
            }`}
          >
            {t.nav.account}
          </button>
          <button
            type="button"
            onClick={() => handleNav(() => onNavigate('admin'))}
            className={`w-full text-left h-11 px-3 rounded-lg text-sm font-medium ${
              activePage === 'admin' ? 'bg-[#EBF5EF] text-[#115E38] font-semibold' : 'text-[#111814]'
            }`}
          >
            {t.nav.admin}
          </button>
        </nav>
      )}
    </header>
  );
}
