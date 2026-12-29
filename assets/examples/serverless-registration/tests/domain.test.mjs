import test from 'node:test'; import assert from 'node:assert/strict';
import { validateRegistration, createRegistry, planAnnouncementBatch, normalizeDigits } from '../tgcloud/lib/domain.js';
import { receiptHtml, esc } from '../tgcloud/lib/rich.js';

test('validation normalizes Persian digits', () => {
  assert.equal(normalizeDigits('۰۹۱۲'), '0912');
  assert.equal(validateRegistration({ name: 'کاربر نمونه', phone: '۰۹۱۲۰۰۰۰۰۰۰' }).ok, true);
  assert.equal(validateRegistration({ name: 'x', phone: '123' }).ok, false);
});
test('capacity + dedup + double-tap idempotency', () => {
  const r = createRegistry([{ id: 1, title: 't', capacity: 1 }]);
  const a = r.register({ eventId: 1, userId: 10, name: 'a', phone: '09120000000', idempotencyKey: 'k1' });
  const again = r.register({ eventId: 1, userId: 10, name: 'a', phone: '09120000000', idempotencyKey: 'k1' });
  assert.equal(a.ok, true); assert.equal(again, a); // same result, no second row
  assert.equal(r.register({ eventId: 1, userId: 11, name: 'b', phone: '09120000000' }).error, 'FULL');
  assert.equal(r.remaining(1), 0);
});
test('announcement batch dedupes and cursors', () => {
  const ids = [1, 1, 2, 3, 4];
  const p1 = planAnnouncementBatch(ids, 0, 2);
  assert.deepEqual(p1.batch, [1, 2]); assert.equal(p1.done, false);
  const p2 = planAnnouncementBatch(ids, p1.nextCursor, 2);
  assert.deepEqual(p2.batch, [3, 4]); assert.equal(p2.done, true);
});
test('rich builders escape user data', () => {
  assert.equal(esc('<script>'), '&lt;script&gt;');
  assert.ok(!receiptHtml({ eventTitle: '<b>x</b>', name: 'n', code: 'c' }).includes('<b>x</b>'));
});
