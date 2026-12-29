# HTML Widgets (Bot API 10.4)

## Table of contents

- [Model](#model)
- [Methods](#methods)
- [Types](#types)
- [Document and sandbox limits](#document-and-sandbox-limits)
- [Availability](#availability)
- [State, requests, and editing](#state-requests-and-editing)
- [Privacy and safety](#privacy-and-safety)
- [Wallet queries](#wallet-queries)
- [Design rules](#design-rules)

Official sources: https://core.telegram.org/bots/widgets and
https://core.telegram.org/bots/api#sendwidget. Telegram's documentation is
authoritative; this file is a routing summary, not a replacement.

## Model

A widget is fixed HTML/CSS/JS code plus changeable state, rendered inside the
message bubble. Only the bot writes state; the widget itself can only send a
request to the bot.

- `chat_data`: per-message state, visible in that chat only, never forwarded.
- `public_data`: shared state seen wherever the widget is shown. A forwarded
  static widget carries a copy from the forward moment; a shared widget has
  one state for all its messages and forwards.
- The widget reads state through `TelegramWidget.chatData` /
  `TelegramWidget.publicData` and the `chatDataChanged` /
  `publicDataChanged` events.
- Widget HTML is immutable after sending. A new layout means a new widget;
  a state change never does (see edit-in-place below).

## Methods

- `sendWidget`: required `chat_id`, `html` (1-32768 bytes, at most 4096 bytes
  after zlib compression at maximum level). Optional `width`, `height`,
  `public_data` and `chat_data` (0-1024 bytes each), `caption` (0-1024
  characters after entities parsing) with `parse_mode`/`caption_entities`,
  `show_caption_above_media`, `allow_queries`, `is_shared`, `reply_markup`,
  `reply_parameters`, and the usual notification/protection parameters.
  Returns the sent `Message`.
- `sendSharedWidget`: required `chat_id`, `widget_id`. Sends an existing
  shared widget again, like resending a photo by `file_id`. Code, size,
  `allow_queries`, and public state are fixed at creation.
- `answerWidgetQuery`: required `widget_query_id`, optional `data`
  (0-1024 bytes). Answer within 15 seconds. The answer reaches only the
  asking widget and does not change widget data.
- `editMessageWidgetData`: address by `chat_id` + `message_id` or by
  `inline_message_id`. Optional `public_data`/`chat_data`; empty string
  removes, omitted means unchanged. Shared public data changes at most once
  per second.
- `editSharedWidgetData`: required `widget_id`, `public_data`; optional
  `cache_time` (5-3600 seconds, default 30). At most one edit per second.

There is no method to replace widget HTML. Caption edits use
`editMessageCaption`; keyboard edits use `editMessageReplyMarkup`.

## Types

- `Widget`: `id` (optional, shared widgets only), `width`, `height`, `html`,
  `public_data`, `chat_data`. Carried by `Message.widget` and
  `ExternalReplyInfo.widget`.
- `Update.widget_query` (`WidgetQuery`) and `Update.shared_widget_query`
  (`SharedWidgetQuery`): add both to `allowed_updates` when widgets are used.
  Query `data` is 1-64 bytes; each user may send at most 5 queries per
  5 seconds across all of the bot's widgets.
- `WidgetQueryType` union: `WidgetQueryTypeData` (optional `wallet_card`),
  `WidgetQueryTypeSignData`, `WidgetQueryTypeSentTransaction`, with
  `WidgetQueryWallet` for wallet identity.
- `InputWidgetMessageContent` / `InputSharedWidgetMessageContent`: inline
  result forms. Widgets cannot be sent in response to inline queries in the
  production environment.

## Document and sandbox limits

- One self-contained HTML document, inline CSS/JS only, images only as
  `data:` URLs or inline SVG. At most 32768 bytes of UTF-8 HTML and 4096
  bytes after zlib level 9. Measure compression the way the server does;
  do not assume.
- The sandbox is QuickJS, never a WebView. No network at all, no external
  scripts/styles/fonts/images, no navigation. The only form control is
  `<button>`; inputs, selects, and textareas are removed.
- Widget profile 1 silently removes out-of-profile HTML/CSS/JS instead of
  failing. Feature-detect with `TelegramWidget.profile`,
  `isProfileAtLeast(n)`, and `CSS.supports`; outside Telegram
  `window.TelegramWidget` is undefined, so a browser preview is only a rough
  look.
- Bubble width is 200-600 px, height 50-600 px, content is clipped and
  nothing scrolls. Design for 320 px width and keep height under about
  560 px there. Keep controls clear of the time/status corner (left in RTL)
  and of the leading 20 px back-gesture edge (right edge in RTL).
- Resource limits are enforced (CPU, memory, DOM nodes, timers, canvas);
  exceeding them stops the widget. Keep the first state render synchronous
  and redraw from state plus Web Storage after recreation.

## Availability

In production, widgets work only in the private chat with the bot, are
automatically protected content, and cannot be forwarded. Groups, inline
mode, and forwards work on the test server. No production rollout date for
those surfaces is stated in the documentation; do not promise one.

Always send a caption: it serves the chat list, notifications, search,
unsupported clients, and accessibility. Widgets have no accessibility
semantics in this version.

Widget messages cannot be copied with `copyMessage`/`copyMessages`. In
groups (test server), sending widgets requires the `can_send_other_messages`
permission.

## State, requests, and editing

- Each state text is at most 1024 UTF-8 bytes and is not interpreted by the
  server; JSON with a revision counter is the recommended shape so stale
  shared-state polls can be ignored.
- `TelegramWidget.request(data)` sends 1-64 bytes; one request in flight;
  answer every query within 15 seconds, including on failure, with short
  showable text. Do slow work after answering.
- Query `data` is untrusted, like `callback_data`. `from` and `widget_id`
  cannot be forged. Key one-vote or paid actions on (`widget_id`, `from.id`)
  and keep authoritative state bot-side; a query does not carry state.
- Edit-in-place applies to widgets: change state with
  `editMessageWidgetData`/`editSharedWidgetData` and caption with
  `editMessageCaption`. Resending a widget for a state change is wrong.
  "Message is not modified" is success. Commit local state only after the
  edit succeeds, and coalesce rapid edits (shared widgets: one per second).

## Privacy and safety

- The bot learns only from requests. Treat widget code and shared state as
  public; group chat state is visible to all members. Never put secrets,
  tokens, or personal data in a widget or its state.
- `localStorage`/`sessionStorage` are 4 KB per area per message,
  device-local, never synced, and deleted with the message or chat.
- Links are tap-only and rate-limited per tap: `openLink` (https, user
  confirms) and `openTelegramLink` (t.me only).

## Wallet queries

Widget queries can carry TON wallet data (`wallet_card`), ask the user to
sign data, or report a sent transaction. Draw a pay button only when
`TelegramWidget.wallet` is present. After a transaction, verify on-chain
(sender, recipients, amounts, outcome); never trust `msg_hash` alone, and
after a timeout ask the bot instead of paying again blindly. This is a
payment surface: document the verification duties, not a full TON guide.

## Design rules

- Use theme variables, not hard-coded colors; relative units, not fixed
  sizes; system fonts only.
- Show progress and every outcome inside the widget; respect
  `prefers-reduced-motion`; do not rely on hover or keyboard input.
- Test both color schemes, outgoing bubble, largest text size, narrow
  phone, desktop mouse, caption above/below/none, and RTL.
