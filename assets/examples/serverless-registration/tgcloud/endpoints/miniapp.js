import { EndpointError } from 'sdk';
import { SAMPLE_EVENTS, validateRegistration, createRegistry } from '../lib/domain.js';
// Platform verifies initData; ctx.initData.user is the caller.
// Never trust initDataUnsafe. Role checks for admin actions belong
// here, re-checked on EVERY action (placeholder IDs in your config).
const registry = createRegistry(); // demo only: use DB + conditional INSERT live
export default async function (input, ctx) {
  const user = ctx.initData?.user;
  if (!user) throw new EndpointError('Unauthorized', { code: 'UNAUTHORIZED' });
  if (input.action === 'bootstrap') return { events: SAMPLE_EVENTS, sample: true };
  if (input.action === 'register') {
    const v = validateRegistration(input);
    if (!v.ok) throw new EndpointError(v.error, { code: 'INVALID' });
    return registry.register({ eventId: input.eventId, userId: user.id,
      ...v.value, idempotencyKey: input.idempotencyKey });
  }
  throw new EndpointError('Unknown action', { code: 'BAD_ACTION' });
}
