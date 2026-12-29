import { EndpointError } from 'sdk';
import { SAMPLE_PRODUCTS, PLACEHOLDER_PAYMENT, createShop } from '../lib/domain.js';
// Platform-verified ctx.initData.user; prices/stock decided server-side,
// never from client-sent amounts. Demo shop is in-memory; live = DB.
const shop = createShop();
export default async function (input, ctx) {
  const user = ctx.initData?.user;
  if (!user) throw new EndpointError('Unauthorized', { code: 'UNAUTHORIZED' });
  if (input.action === 'bootstrap')
    return { products: SAMPLE_PRODUCTS, payment: PLACEHOLDER_PAYMENT, sample: true };
  if (input.action === 'checkout')
    return shop.commitOrder({ userId: user.id, items: input.items ?? [],
      idempotencyKey: input.idempotencyKey });
  throw new EndpointError('Unknown action', { code: 'BAD_ACTION' });
}
