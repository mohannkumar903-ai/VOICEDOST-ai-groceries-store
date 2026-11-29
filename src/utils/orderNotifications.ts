import { DeliveryStatus, Order } from '../types';
import { formatINR } from './groceryEngine';
import { LanguageCode } from './i18n';

export interface OrderStatusNotification {
  id: string;
  orderId: string;
  fromStatus: DeliveryStatus;
  toStatus: DeliveryStatus;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  total: number;
  itemCount: number;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const OUT_FOR_DELIVERY_VOICE_PREF_KEY = 'voicedost.voice.outForDelivery.v1';

const PRE_DELIVERY_STATUSES: ReadonlySet<DeliveryStatus> = new Set<DeliveryStatus>([
  'Placed',
  'Processing',
  'Packed',
]);

/**
 * Snapshot map of orderId -> current deliveryStatus for transition detection.
 */
export function buildOrderStatusMap(orders: Order[]): Record<string, DeliveryStatus> {
  const map: Record<string, DeliveryStatus> = {};
  for (const order of orders) {
    map[order.id] = order.deliveryStatus;
  }
  return map;
}

/**
 * Detects orders whose deliveryStatus transitioned specifically from
 * 'Processing' to 'Out for Delivery' and returns unread notifications for them.
 */
export function detectProcessingToOutForDelivery(
  prevStatusByOrderId: Record<string, DeliveryStatus>,
  nextOrders: Order[],
  nowIso: string = new Date().toISOString()
): OrderStatusNotification[] {
  const alerts: OrderStatusNotification[] = [];

  for (const order of nextOrders) {
    const previousStatus = prevStatusByOrderId[order.id];
    if (previousStatus === 'Processing' && order.deliveryStatus === 'Out for Delivery') {
      const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
      alerts.push({
        id: `notif-${order.id}-${Date.parse(nowIso) || Date.now()}`,
        orderId: order.id,
        fromStatus: 'Processing',
        toStatus: 'Out for Delivery',
        title: `Order #${order.id} is Out for Delivery`,
        message: 'Status changed from Processing to Out for Delivery. Your delivery partner is on the way.',
        timestamp: nowIso,
        read: false,
        total: order.total,
        itemCount,
      });
    }
  }

  return alerts;
}

/**
 * Detects orders whose deliveryStatus transitioned from any pre-delivery stage
 * ('Placed', 'Processing', or 'Packed') to 'Out for Delivery'.
 * Ignores initial loads (missing previousStatus), unchanged 'Out for Delivery' orders,
 * and terminal statuses ('Delivered', 'Cancelled').
 */
export function detectTransitionToOutForDelivery(
  prevStatusByOrderId: Record<string, DeliveryStatus>,
  nextOrders: Order[],
  nowIso: string = new Date().toISOString()
): OrderStatusNotification[] {
  const alerts: OrderStatusNotification[] = [];

  for (const order of nextOrders) {
    const previousStatus = prevStatusByOrderId[order.id];
    if (
      previousStatus &&
      PRE_DELIVERY_STATUSES.has(previousStatus) &&
      order.deliveryStatus === 'Out for Delivery'
    ) {
      const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
      alerts.push({
        id: `notif-${order.id}-${Date.parse(nowIso) || Date.now()}`,
        orderId: order.id,
        fromStatus: previousStatus,
        toStatus: 'Out for Delivery',
        title: `Order #${order.id} is Out for Delivery`,
        message: `Status changed from ${previousStatus} to Out for Delivery. Your delivery partner is on the way.`,
        timestamp: nowIso,
        read: false,
        total: order.total,
        itemCount,
      });
    }
  }

  return alerts;
}

/**
 * Loads the user's optional preference for automatic AI voice announcements
 * when an order transitions to 'Out for Delivery'. Defaults to false (opt-in).
 */
export function loadOutForDeliveryVoiceEnabled(storage?: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(OUT_FOR_DELIVERY_VOICE_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persists the optional AI voice announcement preference safely.
 */
export function saveOutForDeliveryVoiceEnabled(
  storage: StorageLike | null | undefined,
  enabled: boolean
): void {
  if (!storage) return;
  try {
    storage.setItem(OUT_FOR_DELIVERY_VOICE_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage write errors in restricted contexts
  }
}

/**
 * Determines whether an automatic AI voice announcement should play for newly
 * transitioned 'Out for Delivery' orders.
 */
export function shouldAutoAnnounceOutForDelivery(
  voiceEnabled: boolean,
  newlyOutForDeliveryCount: number
): boolean {
  return voiceEnabled && newlyOutForDeliveryCount > 0;
}

export interface OutForDeliveryAnnouncementInput {
  orderId: string;
  customerName?: string;
  itemCount: number;
  total: number;
  deliveryAddress?: string;
}

/**
 * Builds a warm, concise localized AI voice announcement script for an order
 * that has just transitioned to 'Out for Delivery'.
 */
export function buildOutForDeliveryAnnouncement(
  input: OutForDeliveryAnnouncementInput,
  language: LanguageCode = 'en'
): string {
  const firstName = input.customerName?.trim().split(/\s+/)[0] || '';
  const totalText = formatINR(input.total);
  const count = Math.max(1, Math.round(input.itemCount));
  const itemLabelEn = count === 1 ? '1 item' : `${count} items`;

  switch (language) {
    case 'hi':
      return `${firstName ? `नमस्ते ${firstName}, ` : 'नमस्ते, '}आपका VOICE DOST ऑर्डर ${input.orderId} अब आउट फॉर डिलीवरी है। आपके ${count} आइटम, कुल ${totalText}, लेकर डिलीवरी पार्टनर रास्ते में हैं।`;
    case 'te':
      return `${firstName ? `నమస్కారం ${firstName}, ` : 'నమస్కారం, '}మీ VOICE DOST ఆర్డర్ ${input.orderId} ఇప్పుడు అవుట్ ఫర్ డెలివరీలో ఉంది. ${count} వస్తువులు, మొత్తం ${totalText}తో మా డెలివరీ పార్టనర్ వస్తున్నారు.`;
    case 'ta':
      return `${firstName ? `வணக்கம் ${firstName}, ` : 'வணக்கம், '}உங்கள் VOICE DOST ஆர்டர் ${input.orderId} இப்போது டெலிவரிக்கு புறப்பட்டுவிட்டது. ${count} பொருட்கள், மொத்தம் ${totalText} உடன் டெலிவரி பார்ட்னர் வந்துகொண்டிருக்கிறார்.`;
    case 'kn':
      return `${firstName ? `ನಮಸ್ಕಾರ ${firstName}, ` : 'ನಮಸ್ಕಾರ, '}ನಿಮ್ಮ VOICE DOST ಆರ್ಡರ್ ${input.orderId} ಈಗ ಔಟ್ ಫಾರ್ ಡೆಲಿವರಿಯಲ್ಲಿದೆ. ${count} ವಸ್ತುಗಳು, ಒಟ್ಟು ${totalText} ಜೊತೆ ಡೆಲಿವರಿ ಪಾರ್ಟ್ನರ್ ಬರುತ್ತಿದ್ದಾರೆ.`;
    case 'mr':
      return `${firstName ? `नमस्कार ${firstName}, ` : 'नमस्कार, '}तुमची VOICE DOST ऑर्डर ${input.orderId} आता आउट फॉर डिलिव्हरी आहे. ${count} वस्तू, एकूण ${totalText}, घेऊन डिलिव्हरी पार्टनर येत आहेत.`;
    case 'en':
    default:
      return `${firstName ? `Hi ${firstName}, ` : ''}great news from VOICE DOST! Your order ${input.orderId} with ${itemLabelEn} totaling ${totalText} is now Out for Delivery. Your delivery partner is on the way.`;
  }
}

export function countUnreadNotifications(notifications: OrderStatusNotification[]): number {
  return notifications.reduce((count, n) => (n.read ? count : count + 1), 0);
}

export function markNotificationAsRead(
  notifications: OrderStatusNotification[],
  notificationId: string
): OrderStatusNotification[] {
  return notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n));
}

export function markAllNotificationsAsRead(
  notifications: OrderStatusNotification[]
): OrderStatusNotification[] {
  return notifications.map((n) => (n.read ? n : { ...n, read: true }));
}

