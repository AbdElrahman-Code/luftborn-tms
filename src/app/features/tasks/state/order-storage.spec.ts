import { EMPTY_ORDER, TaskOrder } from '../domain/task-order';
import { ORDER_STORAGE_KEY, readOrder, writeOrder } from './order-storage';

describe('order storage', () => {
  const order: TaskOrder = { todo: ['task-2', 'task-1'], in_progress: ['task-3'], done: [] };

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  describe('readOrder', () => {
    it('is "no explicit order" when nothing is stored', () => {
      expect(readOrder()).toBe(EMPTY_ORDER);
    });

    it('reads what writeOrder stored', () => {
      writeOrder(order);

      expect(readOrder()).toEqual(order);
    });

    it('uses the versioned key', () => {
      expect(ORDER_STORAGE_KEY).toBe('tms.order.v1');
    });

    it('ignores text that is not JSON, and says so', () => {
      localStorage.setItem(ORDER_STORAGE_KEY, '{not json');

      expect(readOrder()).toBe(EMPTY_ORDER);
      expect(console.warn).toHaveBeenCalledOnce();
    });

    it('degrades a stored value of the wrong shape to no explicit order', () => {
      localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(['task-1']));

      expect(readOrder()).toEqual(EMPTY_ORDER);
    });

    it('survives a storage that refuses to be read', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });

      expect(readOrder()).toBe(EMPTY_ORDER);
      expect(console.warn).toHaveBeenCalledOnce();
    });
  });

  describe('writeOrder', () => {
    it('stores the order as JSON under the key', () => {
      writeOrder(order);

      expect(JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) ?? 'null')).toEqual(order);
    });

    it('survives a full or unavailable storage', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });

      expect(() => writeOrder(order)).not.toThrow();
      expect(console.warn).toHaveBeenCalledOnce();
    });
  });
});
