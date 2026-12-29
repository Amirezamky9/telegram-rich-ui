# Mini Apps and Telegram Serverless

## Table of contents

- [When a Mini App is the right surface](#when-a-mini-app-is-the-right-surface)
- [Launch surfaces](#launch-surfaces)
- [Serverless endpoints](#serverless-endpoints)
- [initData validation](#initdata-validation)
- [Origin protection](#origin-protection)
- [UI rules](#ui-rules)
- [Worked demos](#worked-demos)

Official source: https://core.telegram.org/bots/webapps. The Mini Apps page
lists no Bot API 10.4/10.5 changes; the Serverless object and origin
protection below are the current contract to build against.

## When a Mini App is the right surface

Choose the smallest surface that fits (see the decision matrix in
`references/ui-design-patterns.md`):

- Rich message: structured content and buttons inside the chat.
- HTML widget: small always-visible interactive card in the bubble, no
  network, fixed code plus bot-written state.
- Mini App: full interface in a WebView — forms, catalogs, carts, admin
  panels, anything needing keyboard input or many screens.
- Ephemeral message: per-user detail inside a shared chat.

## Launch surfaces

Mini Apps launch from the main Mini App profile button, a keyboard button,
an inline button, the bot menu button, inline mode, a direct link, or the
attachment menu. Put the entry where the user already looks: profile/main
button, menu button, and a clearly labelled button in the bot's start
message. The bot description shown before `/start` and the start message
itself are different surfaces; write each for its place, do not duplicate
one text into both.

Keyboard-button Mini Apps can return data with `Telegram.WebApp.sendData`
without an external server. Inline-button launches carry basic user info and
a `query_id`; the bot answers with `answerWebAppQuery`.

## Serverless endpoints

A Mini App hosted on Telegram Serverless calls bot endpoints through
`Telegram.WebApp.Serverless.call(name[, input][, callback])`. `input` is a
JSON-serializable object passed to the endpoint; the callback receives
`(error, result)`, where error carries `message`, optional `type` (for
example `ENDPOINT_ERROR`, `UNAUTHORIZED`), `status`, and optional
`parameters`.

Each call carries initData and the platform validates it before running the
endpoint, so the endpoint knows the calling user. Still authorize every
action server-side: re-check role/capability per endpoint action, never
trust client-sent prices, totals, IDs, or role claims, and make
state-changing actions idempotent or atomically guarded against double taps.

Serverless projects have no timers to rely on: schedule follow-up work as
self-re-enqueueing tasks with cursors and atomic claims, respect
`retry_after` on 429, and cap batch sizes.

## initData validation

On your own backend, validate the raw `Telegram.WebApp.initData` string;
never trust `initDataUnsafe`.

1. Build the data-check-string: all received fields except `hash`, sorted
   alphabetically as `key=<value>`, joined with line feeds.
2. Secret key: HMAC-SHA-256 with the constant string `WebAppData` as key and
   the bot token as message.
3. Valid iff hex(HMAC-SHA-256(data-check-string, secret key)) equals `hash`.
4. Check `auth_date` freshness so captured initData cannot be replayed.

Third-party validation (no bot token): verify `signature`, a base64url
Ed25519 signature over `<bot_id>:WebAppData` plus the sorted fields except
`hash`/`signature`, using Telegram's published Ed25519 public keys from the
Mini Apps page. Check `auth_date` the same way.

User IDs can need up to 52 significant bits; store them in a 64-bit type.

## Origin protection

Since Bot API 10.2, Mini App methods cannot be called from origins other
than the original Mini App domain. This is on by default for all Mini Apps;
the @BotFather opt-out makes the bot responsible for ensuring no links to
untrusted sites. Keep every `Telegram.WebApp` call on the Mini App domain;
pages opened through external links lose those methods.

## UI rules

- Mobile-first, native-looking components, theme colors followed in real
  time (light and dark), safe-area insets respected, 60 fps animations,
  labels for accessibility.
- Persian/RTL Mini Apps follow the same rules as bot UI: RTL layout,
  Persian digits in visible UI, Jalali dates, one coherent premium-emoji or
  icon family, no layout jump on render, scroll position preserved across
  in-app navigation, and a stepwise BackButton stack that mirrors in-app
  navigation before closing.
- Uploads from a Mini App: compress on the client, send bounded payloads,
  sniff magic bytes server-side, store the resulting Telegram `file_id`,
  and show preview/progress with locked buttons while uploading.
- No fake or test data in a live Mini App. Sample catalogs belong in demos
  and must be labelled as sample. Personal statistics and feedback are
  admin-only surfaces.

## Worked demos

Sanitized pattern demos extracted from production serverless bots live in
`assets/examples/`:

- `assets/examples/serverless-registration/`: registration flow, rich
  receipt, edit-in-place routing (including `inline_message_id`), idempotent
  admin actions, announcement batching.
- `assets/examples/serverless-shop/`: catalog/order flow, receipt upload
  pattern, order idempotency and expiry, broadcast task with atomic claim
  and `retry_after` handling.

Both use sample data only and offline tests. They are patterns to adapt,
not deployable live bots; wiring them to a real bot, database, and tgcloud
project is the reader's step.
