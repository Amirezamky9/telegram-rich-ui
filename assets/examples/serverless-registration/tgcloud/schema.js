// Minimal schema sketch (sdk/db). Integrity in app code: no FKs here.
import { table, integer, text, uniqueIndex } from 'sdk/db';
export const events = table('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(), capacity: integer('capacity').notNull().default(0),
});
export const registrations = table('registrations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  eventId: integer('event_id').notNull(), userId: integer('user_id').notNull(),
  code: text('code').notNull().unique(), idempotencyKey: text('idempotency_key').unique(),
}, (t) => ({ onePerUser: uniqueIndex('idx_reg_event_user').on(t.eventId, t.userId) }));
export const deliveries = table('deliveries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  announcementId: integer('announcement_id').notNull(),
  userId: integer('user_id').notNull(), status: text('status').notNull().default('pending'),
});
