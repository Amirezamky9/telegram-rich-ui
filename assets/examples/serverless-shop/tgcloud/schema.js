import { table, integer, text } from 'sdk/db';
export const products = table('products', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(), price: integer('price').notNull(), stock: integer('stock').notNull().default(0),
});
export const orders = table('orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(), code: text('code').notNull().unique(),
  total: integer('total').notNull(), status: text('status').notNull().default('pending'),
  idempotencyKey: text('idempotency_key').unique(), expiresAt: integer('expires_at'),
});
