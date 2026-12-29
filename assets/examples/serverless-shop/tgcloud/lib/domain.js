// Neutral shop domain (pattern from a demo tgcloud shop bot).
// SAMPLE catalog only; prices are illustrative, payment is a labelled
// placeholder — never put a real card/IBAN in a public demo.
export const SAMPLE_PRODUCTS = [
  { id: 1, title: 'محصول نمونه الف', description: 'توضیح نمونه', price: 100000, stock: 3 },
  { id: 2, title: 'محصول نمونه ب', description: 'توضیح نمونه', price: 250000, stock: 1 },
];
export const PLACEHOLDER_PAYMENT = 'شماره کارت نمونه: 0000-0000-0000-0000 (غیرواقعی)';

export const cartTotal = (items, products = SAMPLE_PRODUCTS) => items.reduce((sum, i) => {
  const p = products.find((x) => x.id === i.productId);
  return sum + (p ? p.price * i.qty : 0);
}, 0);

const TRANSITIONS = { pending: ['paid', 'expired', 'cancelled'], paid: ['shipped'], shipped: [], expired: [], cancelled: [] };
export const canTransition = (from, to) => (TRANSITIONS[from] ?? []).includes(to);

// Idempotent commit + stock reservation in one step (production: one
// conditional UPDATE/INSERT). Double-tap returns the same order.
export function createShop(products = structuredClone(SAMPLE_PRODUCTS)) {
  const orders = []; const byKey = new Map(); let seq = 0;
  return {
    commitOrder({ userId, items, idempotencyKey, now = Date.now(), ttlMs = 30 * 60e3 }) {
      if (idempotencyKey && byKey.has(idempotencyKey)) return byKey.get(idempotencyKey);
      let result;
      const lacking = items.find((i) => (products.find((p) => p.id === i.productId)?.stock ?? 0) < i.qty);
      if (!items.length) result = { ok: false, error: 'EMPTY_CART' };
      else if (lacking) result = { ok: false, error: 'OUT_OF_STOCK' };
      else {
        for (const i of items) products.find((p) => p.id === i.productId).stock -= i.qty;
        const order = { code: `ORD-SAMPLE-${++seq}`, userId, items,
          total: cartTotal(items, products), status: 'pending', expiresAt: now + ttlMs };
        orders.push(order); result = { ok: true, order };
      }
      if (idempotencyKey) byKey.set(idempotencyKey, result);
      return result;
    },
    // Expiry task pattern: only pending orders past TTL expire, stock returns.
    expireOrders(now = Date.now()) {
      let expired = 0;
      for (const o of orders) if (o.status === 'pending' && o.expiresAt <= now && canTransition(o.status, 'expired')) {
        o.status = 'expired'; expired++;
        for (const i of o.items) { const p = products.find((x) => x.id === i.productId); if (p) p.stock += i.qty; }
      }
      return expired;
    },
    stockOf: (id) => products.find((p) => p.id === id)?.stock,
  };
}

// Broadcast batching with flood handling: on 429 persist progress
// BEFORE the recipient and retry after retry_after (seconds).
export function planBroadcastBatch(recipientIds, cursor = 0, batchSize = 25) {
  const unique = [...new Set(recipientIds)];
  const batch = unique.slice(cursor, cursor + batchSize);
  const nextCursor = cursor + batch.length;
  return { batch, nextCursor, done: nextCursor >= unique.length, total: unique.length };
}
export const retryDelaySeconds = (err) =>
  err?.parameters?.retry_after ?? err?.retry_after ?? null;
