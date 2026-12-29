import test from 'node:test'; import assert from 'node:assert/strict';
import { createShow, targetFromCallback } from '../tgcloud/lib/editRoute.js';
const fake = () => { const calls = [];
  const mk = (n) => async (p) => { calls.push([n, p]); return { message_id: p.message_id ?? 9 }; };
  return { calls, api: { editMessageText: mk('edit'), sendMessage: mk('send'),
    sendRichMessage: mk('rich'), editMessageMedia: mk('media'),
    editMessageCaption: mk('caption'), sendPhoto: mk('photo') } }; };

test('button press edits same message; 10.5 inline id routed', async () => {
  const { api, calls } = fake();
  await createShow(api).show({ chatId: 5, text: 'x',
    target: targetFromCallback({ message: { chat: { id: 5 }, message_id: 7 } }) });
  await createShow(api).show({ text: 'y', target: targetFromCallback({ inline_message_id: 'z' }) });
  assert.deepEqual(calls.map(c => c[0]), ['edit', 'edit']);
  assert.equal(calls[1][1].inline_message_id, 'z');
});
test('media card replaced in place, not delete+resend', async () => {
  const { api, calls } = fake();
  await createShow(api).showMedia({ chatId: 5, target: { chatId: 5, messageId: 7 },
    media: { type: 'photo', media: 'file_id_sample' }, caption: 'c' });
  assert.deepEqual(calls.map(c => c[0]), ['media']);
  assert.equal(calls[0][1].media.caption, 'c');
});
test('caption-only change uses editMessageCaption', async () => {
  const { api, calls } = fake();
  await createShow(api).showCaption({ chatId: 5, caption: 'c', target: { chatId: 5, messageId: 7 } });
  assert.deepEqual(calls.map(c => c[0]), ['caption']);
});
