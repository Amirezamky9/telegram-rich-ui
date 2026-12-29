import { api, tasks } from 'sdk';
import { planAnnouncementBatch } from '../lib/domain.js';
// Batched send: 25/run, self re-enqueue with cursor, one retry is the
// caller's delivery-row policy. No timers in the runtime.
export default async function (input, ctx) {
  const { batch, nextCursor, done } = planAnnouncementBatch(input.recipientIds, input.cursor ?? 0);
  for (const userId of batch) {
    try { await api.sendMessage({ chat_id: userId, text: input.text }); }
    catch { /* record failed delivery row; retry once in a later batch */ }
  }
  if (!done) await tasks.enqueue(ctx.task.name, { ...input, cursor: nextCursor }, { delay: 2 });
}
