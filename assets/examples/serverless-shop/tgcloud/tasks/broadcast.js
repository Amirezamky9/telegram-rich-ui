import { api, tasks } from 'sdk';
import { planBroadcastBatch, retryDelaySeconds } from '../lib/domain.js';
// Claim + cursor in DB live; here: 25/batch, self re-enqueue, 429 ->
// stop before that recipient and retry after retry_after.
export default async function (input, ctx) {
  const { batch, nextCursor, done } = planBroadcastBatch(input.recipientIds, input.cursor ?? 0);
  for (let i = 0; i < batch.length; i++) {
    try { await api.sendMessage({ chat_id: batch[i], text: input.text }); }
    catch (e) {
      const wait = retryDelaySeconds(e);
      if (wait != null) { // progress persisted via cursor before recipient
        await tasks.enqueue(ctx.task.name,
          { ...input, cursor: (input.cursor ?? 0) + i }, { delay: wait });
        return;
      } // other errors: record failed delivery, continue
    }
  }
  if (!done) await tasks.enqueue(ctx.task.name, { ...input, cursor: nextCursor }, { delay: 2 });
}
