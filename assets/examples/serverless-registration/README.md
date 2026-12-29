# Serverless registration — pattern demo

Minimal sanitized pattern extracted from a live Telegram Serverless
(tgcloud) + Mini App event-registration bot. **Sample data only.**
This is a pattern demo, not a deployable live bot: you need your own
bot, your own `npx tgcloud login`, your own Mini App URL and a real
database layer (the in-memory registry here stands in for one
conditional SQL INSERT that decides capacity + dedup + idempotency
atomically). No real names, phones, IDs or branding are included.

Run offline tests (zero dependencies): `node --test tests/*.test.mjs`

| File | Skill rule it demonstrates |
| --- | --- |
| `tgcloud/lib/editRoute.js` | Edit-in-place: button press edits same `message_id`; Bot API 10.5 `inline_message_id` callbacks; not-modified = success; replacement only as fallback; rich→classic fallback on the same message |
| `tgcloud/lib/rich.js` | Rich HTML builders, escape all dynamic data |
| `tgcloud/lib/domain.js` | Digit normalization, validation, capacity/dedup/idempotency in one step, announcement batching with cursor |
| `tgcloud/handlers/message.js` | Text/command origin sends new; rich card + `web_app` button |
| `tgcloud/handlers/callback_query.js` | Answer callback promptly, then edit in place |
| `tgcloud/endpoints/miniapp.js` | Platform-verified `ctx.initData.user`; never trust `initDataUnsafe`; re-check roles per admin action |
| `tgcloud/tasks/sendAnnouncement.js` | Batched task, self re-enqueue (no timers), delivery-row retry policy |
| `miniapp/` | fa/RTL shell, Telegram theme vars, BackButton stack, idempotency key per submit |
| `tests/` | Offline proof of the edit rule, idempotency, batching, escaping |
