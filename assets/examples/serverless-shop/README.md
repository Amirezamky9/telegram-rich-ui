# Serverless shop — pattern demo

Minimal sanitized pattern extracted from a demo Telegram Serverless
(tgcloud) + Mini App shop bot. **Sample catalog and placeholder
payment text only** — no real card/IBAN, customers, orders or
branding. Pattern demo, not a deployable live bot: bring your own
bot, `npx tgcloud login`, Mini App URL and database layer (the
in-memory shop stands in for conditional SQL stock reservation).

Run offline tests (zero dependencies): `node --test tests/*.test.mjs`

| File | Skill rule it demonstrates |
| --- | --- |
| `tgcloud/lib/editRoute.js` | Edit-in-place for text/rich/media/caption; Bot API 10.5 `inline_message_id`; not-modified = success |
| `tgcloud/lib/rich.js` | Rich product/order cards, escaping, admin fields never in customer render |
| `tgcloud/lib/domain.js` | Server-side pricing, idempotent commit + stock, status transitions, order expiry, broadcast batching + `retry_after` |
| `tgcloud/handlers/*` | Text origin sends; button press edits same message |
| `tgcloud/endpoints/miniapp.js` | Platform-verified initData; client sends ids/qty only, never amounts |
| `tgcloud/tasks/broadcast.js` | 25/batch, cursor, 429 stop-before-recipient + retry_after |
| `tgcloud/tasks/expireOrders.js` | Expiry sketch; cleanup never prunes business records |
| `miniapp/` | fa/RTL shell, theme vars, locked button + idempotency key |
| `tests/` | Offline proof: edit routing, media edit, idempotency, expiry, batching |
