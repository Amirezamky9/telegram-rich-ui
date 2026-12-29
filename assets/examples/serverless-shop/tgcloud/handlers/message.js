import { api } from 'sdk';
import { createShow } from '../lib/editRoute.js';
import { SAMPLE_PRODUCTS } from '../lib/domain.js';
import { productCardHtml } from '../lib/rich.js';
const { showRich } = createShow(api);
export default async function (message) { // text origin -> new message
  if (!message.text?.startsWith('/start')) return;
  const p = SAMPLE_PRODUCTS[0];
  await showRich({ chatId: message.chat.id, html: productCardHtml(p), classicText: p.title,
    replyMarkup: { inline_keyboard: [[
      { text: 'افزودن نمونه', callback_data: `add:${p.id}` },
      { text: 'مینی‌اپ فروشگاه', web_app: { url: 'https://example.invalid/miniapp' } },
    ]] } });
}
