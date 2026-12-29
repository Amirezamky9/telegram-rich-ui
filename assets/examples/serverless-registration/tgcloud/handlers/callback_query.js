import { api } from 'sdk';
import { createShow, targetFromCallback } from '../lib/editRoute.js';
import { receiptHtml, classicReceipt } from '../lib/rich.js';
const { showRich } = createShow(api);
// Button press, no user text -> EDIT the same message (edit rule),
// including the Bot API 10.5 inline_message_id shape.
export default async function (cb) {
  await api.answerCallbackQuery({ callback_query_id: cb.id });
  const target = targetFromCallback(cb);
  const reg = { eventTitle: 'کارگاه نمونه', name: 'کاربر نمونه', code: 'REG-SAMPLE-1' };
  await showRich({ chatId: target?.chatId, html: receiptHtml(reg),
    classicText: classicReceipt(reg), target });
}
