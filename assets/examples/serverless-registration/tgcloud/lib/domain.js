// Neutral event-registration domain (pattern extracted from a live
// tgcloud registration bot; all data below is SAMPLE data).
export const SAMPLE_EVENTS = [
  { id: 1, title: 'کارگاه نمونه', description: 'رویداد نمونه برای دمو', whenText: 'شنبه ۱۰:۰۰', capacity: 2 },
  { id: 2, title: 'نشست نمونه', description: 'رویداد نمونه دوم', whenText: 'یکشنبه ۱۲:۰۰', capacity: 40 },
];
export const normalizeDigits = (s) => String(s ?? '')
  .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

export function validateRegistration(input) {
  const name = String(input?.name ?? '').trim();
  const phone = normalizeDigits(input?.phone).replace(/[\s-]/g, '');
  if (name.length < 2) return { ok: false, error: 'نام را کامل وارد کنید.' };
  if (!/^09\d{9}$/.test(phone)) return { ok: false, error: 'شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.' };
  return { ok: true, value: { name, phone } };
}

// In-memory stand-in for the SQL pattern: capacity + dedup + idempotency
// decided in ONE step, so a double-tap / retry can never double-register.
// In production this is one conditional INSERT (see README).
export function createRegistry(events = SAMPLE_EVENTS) {
  const regs = []; const byKey = new Map(); let seq = 0;
  return {
    register({ eventId, userId, name, phone, idempotencyKey }) {
      if (idempotencyKey && byKey.has(idempotencyKey)) return byKey.get(idempotencyKey);
      const event = events.find((e) => e.id === eventId);
      let result;
      if (!event) result = { ok: false, error: 'EVENT_NOT_FOUND' };
      else if (regs.some((r) => r.eventId === eventId && r.userId === userId))
        result = { ok: false, error: 'ALREADY_REGISTERED' };
      else if (regs.filter((r) => r.eventId === eventId).length >= event.capacity)
        result = { ok: false, error: 'FULL' };
      else {
        const reg = { eventId, eventTitle: event.title, userId, name, phone,
          code: `REG-SAMPLE-${++seq}` };
        regs.push(reg); result = { ok: true, reg };
      }
      if (idempotencyKey) byKey.set(idempotencyKey, result);
      return result;
    },
    remaining: (eventId) => {
      const e = events.find((x) => x.id === eventId);
      return e ? e.capacity - regs.filter((r) => r.eventId === eventId).length : 0;
    },
  };
}

// Announcement batching: dedupe recipients, fixed batch size, caller
// re-enqueues itself with the cursor (no timers in the runtime).
export function planAnnouncementBatch(recipientIds, cursor = 0, batchSize = 25) {
  const unique = [...new Set(recipientIds)];
  const batch = unique.slice(cursor, cursor + batchSize);
  const nextCursor = cursor + batch.length;
  return { batch, nextCursor, done: nextCursor >= unique.length, total: unique.length };
}
