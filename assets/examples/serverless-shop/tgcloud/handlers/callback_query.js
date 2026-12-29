import { api } from 'sdk';
import { createShow, targetFromCallback } from '../lib/editRoute.js';
import { orderHtml, classicOrder } from '../lib/rich.js';
const { showRich } = createShow(api);
// Button press -> edit same message (incl. 10.5 inline_message_id).
export default async function (cb) {
  await api.answerCallbackQuery({ callback_query_id: cb.id });
  const target = targetFromCallback(cb);
  const order = { code: 'ORD-SAMPLE-1', total: 100000, status: 'pending' };
  await showRich({ chatId: target?.chatId, html: orderHtml(order),
    classicText: classicOrder(order), target });
}
