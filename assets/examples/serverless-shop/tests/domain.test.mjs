import test from 'node:test'; import assert from 'node:assert/strict';
import { createShop, cartTotal, canTransition, planBroadcastBatch, retryDelaySeconds } from '../tgcloud/lib/domain.js';
import { productCardHtml } from '../tgcloud/lib/rich.js';

test('idempotent commit reserves stock once', () => {
  const s = createShop([{ id: 1, title: 't', price: 100, stock: 2 }]);
  const a = s.commitOrder({ userId: 1, items: [{ productId: 1, qty: 2 }], idempotencyKey: 'k' });
  const b = s.commitOrder({ userId: 1, items: [{ productId: 1, qty: 2 }], idempotencyKey: 'k' });
  assert.equal(a.ok, true); assert.equal(b, a); assert.equal(s.stockOf(1), 0);
  assert.equal(s.commitOrder({ userId: 2, items: [{ productId: 1, qty: 1 }] }).error, 'OUT_OF_STOCK');
});
test('expiry returns stock, transitions guarded', () => {
  const s = createShop([{ id: 1, title: 't', price: 100, stock: 1 }]);
  s.commitOrder({ userId: 1, items: [{ productId: 1, qty: 1 }], now: 0, ttlMs: 1000 });
  assert.equal(s.expireOrders(2000), 1); assert.equal(s.stockOf(1), 1);
  assert.equal(canTransition('pending', 'expired'), true);
  assert.equal(canTransition('shipped', 'pending'), false);
});
test('cart total + broadcast batch + retry_after', () => {
  assert.equal(cartTotal([{ productId: 1, qty: 2 }], [{ id: 1, price: 50 }]), 100);
  assert.deepEqual(planBroadcastBatch([1, 1, 2], 0, 1).batch, [1]);
  assert.equal(retryDelaySeconds({ parameters: { retry_after: 7 } }), 7);
});
test('customer card escapes and hides admin fields', () => {
  const html = productCardHtml({ title: '<x>', description: 'd', price: 1, cost: 999 });
  assert.ok(!html.includes('<x>') && !html.includes('999'));
});
