import { api } from 'sdk';
import { createShow } from '../lib/editRoute.js';
import { SAMPLE_EVENTS } from '../lib/domain.js';
import { eventCardHtml } from '../lib/rich.js';
const { showRich } = createShow(api);
// Text/command origin -> a NEW message is correct (edit rule).
export default async function (message) {
  if (!message.text?.startsWith('/start')) return;
  const event = { ...SAMPLE_EVENTS[0], remaining: SAMPLE_EVENTS[0].capacity };
  await showRich({ chatId: message.chat.id, html: eventCardHtml(event),
    classicText: event.title,
    replyMarkup: { inline_keyboard: [[
      { text: 'ثبت‌نام نمونه', callback_data: `reg:${event.id}` },
      // Replace with your deployed Mini App URL after tgcloud push.
      { text: 'مینی‌اپ', web_app: { url: 'https://example.invalid/miniapp' } },
    ]] } });
}
