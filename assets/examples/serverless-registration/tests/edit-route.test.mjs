import test from 'node:test'; import assert from 'node:assert/strict';
import { createShow, targetFromCallback } from '../tgcloud/lib/editRoute.js';
const fakeApi = (fail = {}) => { const calls = [];
  const mk = (name) => async (p) => { calls.push([name, p]);
    if (fail[name]) throw fail[name]; return { message_id: p.message_id ?? 99 }; };
  return { calls, api: { editMessageText: mk('edit'), sendMessage: mk('send'), sendRichMessage: mk('rich') } }; };

test('button press edits same message, never sends', async () => {
  const { api, calls } = fakeApi();
  const target = targetFromCallback({ message: { chat: { id: 5 }, message_id: 7 } });
  await createShow(api).show({ chatId: 5, text: 'x', target });
  assert.deepEqual(calls.map(c => c[0]), ['edit']);
  assert.equal(calls[0][1].message_id, 7);
});
test('Bot API 10.5 inline_message_id callback edits inline message', async () => {
  const { api, calls } = fakeApi();
  const target = targetFromCallback({ inline_message_id: 'abc' });
  await createShow(api).show({ text: 'x', target });
  assert.equal(calls[0][1].inline_message_id, 'abc');
  assert.equal(calls[0][1].chat_id, undefined);
});
test('not modified is success', async () => {
  const { api, calls } = fakeApi({ edit: { description: 'Bad Request: message is not modified' } });
  const r = await createShow(api).show({ chatId: 5, text: 'x', target: { chatId: 5, messageId: 7 } });
  assert.equal(r.message_id, 7); assert.equal(calls.length, 1);
});
test('text origin sends a new message', async () => {
  const { api, calls } = fakeApi();
  await createShow(api).show({ chatId: 5, text: 'x', target: null });
  assert.deepEqual(calls.map(c => c[0]), ['send']);
});
test('rich failure falls back to classic edit of SAME message', async () => {
  const calls = []; let n = 0;
  const api = { editMessageText: async (p) => { calls.push(p);
      if (++n === 1) throw { description: 'rich unsupported' }; return { message_id: 7 }; },
    sendMessage: async () => { throw new Error('must not send'); } };
  await createShow(api).showRich({ chatId: 5, html: '<b>x</b>', classicText: 'x', target: { chatId: 5, messageId: 7 } });
  assert.equal(calls.length, 2); assert.equal(calls[1].message_id, 7); assert.equal(calls[1].text, 'x');
});
