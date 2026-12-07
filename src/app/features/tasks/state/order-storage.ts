import { logger } from '@core/logging/logger';
import { EMPTY_ORDER, parseOrder, TaskOrder } from '../domain/task-order';

/** localStorage key holding the card order. Bump the suffix when the stored shape changes. */
export const ORDER_STORAGE_KEY = 'tms.order.v1';

/** The persisted order, or "no explicit order" when nothing usable is stored. */
export function readOrder(): TaskOrder {
  try {
    const raw = localStorage.getItem(ORDER_STORAGE_KEY);
    return raw === null ? EMPTY_ORDER : parseOrder(JSON.parse(raw));
  } catch (error) {
    logger.warn('[tasks] ignoring unreadable card order', error);
    return EMPTY_ORDER;
  }
}

/** Best effort: a full or unavailable localStorage must never break moving a card. */
export function writeOrder(order: TaskOrder): void {
  try {
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch (error) {
    logger.warn('[tasks] could not persist the card order', error);
  }
}
