import { DeliveryStatus, Order } from '../types';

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
