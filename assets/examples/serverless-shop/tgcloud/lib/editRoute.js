// Edit-in-place router (telegram-rich-ui skill rule):
// a button press with no user text EDITS the bot's existing message
// (same message_id), never sends a new one. New messages only for
// user text/command replies, notifications and file delivery.
// Bot API 10.5: with callback_query_mode a callback may carry
// inline_message_id instead of message — route that to
// editMessageText({ inline_message_id }). "message is not modified"
// is success. Replacement send is only the fallback when the message
// is no longer editable / the transition is unsupported, and only
// when a chat_id is known.
export function targetFromCallback(cb) {
  if (cb?.message) return { chatId: cb.message.chat.id, messageId: cb.message.message_id };
  if (cb?.inline_message_id) return { inlineMessageId: cb.inline_message_id };
  return null; // text/command origin: a new message is correct
}
const notModified = (e) => /not modified/i.test(e?.description ?? e?.message ?? '');
const stripStyles = (m) => m?.inline_keyboard
  ? { inline_keyboard: m.inline_keyboard.map((row) => row.map(({ style, icon_custom_emoji_id, ...b }) => b)) }
  : m;
const hasStyle = (m) => !!m?.inline_keyboard?.some((row) => row.some((b) => b.style || b.icon_custom_emoji_id));

export function createShow(api) {
  const editParams = (target, extra) => target.inlineMessageId
    ? { inline_message_id: target.inlineMessageId, ...extra }
    : { chat_id: target.chatId, message_id: target.messageId, ...extra };

  async function show({ chatId, text, replyMarkup, target }) {
    if (target) {
      const base = { text, parse_mode: 'HTML', ...(replyMarkup ? { reply_markup: replyMarkup } : {}) };
      try { return await api.editMessageText(editParams(target, base)); }
      catch (e) {
        if (notModified(e)) return { message_id: target.messageId ?? null };
        if (hasStyle(replyMarkup)) { // older Bot API may reject styles: retry once stripped, same message
          try { return await api.editMessageText(editParams(target, { ...base, reply_markup: stripStyles(replyMarkup) })); }
          catch (e2) { if (notModified(e2)) return { message_id: target.messageId ?? null }; }
        }
        if (!chatId) throw e; // inline target, no chat: no replacement possible
      }
    }
    try {
      return await api.sendMessage({ chat_id: chatId, text, parse_mode: 'HTML', ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
    } catch (e) {
      if (!hasStyle(replyMarkup)) throw e;
      return api.sendMessage({ chat_id: chatId, text, parse_mode: 'HTML', reply_markup: stripStyles(replyMarkup) });
    }
  }

  // Rich first; classic fallback edits the SAME message too.
  async function showRich({ chatId, html, classicText, replyMarkup, target }) {
    const rich = { html, is_rtl: true };
    try {
      if (target) return await api.editMessageText(editParams(target, { rich_message: rich, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) }));
      return await api.sendRichMessage({ chat_id: chatId, rich_message: rich, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
    } catch (e) {
      if (notModified(e)) return { message_id: target?.messageId ?? null };
      return show({ chatId, text: classicText, replyMarkup, target });
    }
  }

  // Media screens: replace media / caption in place, never delete+resend
  // a card just because its visual changed (album/inline limits apply).
  async function showMedia({ chatId, media, caption, replyMarkup, target }) {
    if (target?.messageId) {
      try {
        return await api.editMessageMedia({ chat_id: chatId, message_id: target.messageId,
          media: { ...media, ...(caption ? { caption, parse_mode: 'HTML' } : {}) },
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
      } catch (e) { if (notModified(e)) return { message_id: target.messageId }; }
    }
    return api.sendPhoto({ chat_id: chatId, photo: media.media, caption,
      parse_mode: 'HTML', ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
  }
  async function showCaption({ chatId, caption, replyMarkup, target }) {
    if (target) {
      try { return await api.editMessageCaption(editParams(target,
        { caption, parse_mode: 'HTML', ...(replyMarkup ? { reply_markup: replyMarkup } : {}) })); }
      catch (e) { if (notModified(e)) return { message_id: target.messageId ?? null }; if (!chatId) throw e; }
    }
    return api.sendMessage({ chat_id: chatId, text: caption, parse_mode: 'HTML',
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
  }
  return { show, showRich, showMedia, showCaption };
}
