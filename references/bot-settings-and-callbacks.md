# Bot settings, callbacks, and onboarding (Bot API 10.5)

## Table of contents

- [setMySettings](#setmysettings)
- [callback_query_mode and edit routing](#callback_query_mode-and-edit-routing)
- [BotFullInfo vs User](#botfullinfo-vs-user)
- [Owner invite links](#owner-invite-links)
- [Private-chat topics](#private-chat-topics)
- [Chat share themes](#chat-share-themes)
- [Service messages to recognize](#service-messages-to-recognize)

Official source: https://core.telegram.org/bots/api#setmysettings and the
linked reference sections. Verify parameter names here, not in third-party
changelogs.

## setMySettings

`setMySettings` changes bot settings from code; settings not specified remain
unchanged. It returns `True`. All parameters are optional:

| Parameter | Meaning |
| --- | --- |
| `supports_inline_queries` | Enable inline mode |
| `inline_query_placeholder` | Inline placeholder; empty string = default |
| `needs_inline_query_location` | Request user location with inline queries |
| `inline_feedback_share_denominator` | 1, 10, 100, or 1000; 0 stops chosen-inline-result feedback |
| `can_join_groups` | Bot can be added to groups |
| `can_read_all_group_messages` | `True` disables privacy mode |
| `can_connect_to_business` | Bot can connect to a business account |
| `can_manage_bots` | Bot can manage other bots |
| `supports_guest_queries` | Guest query support |
| `supports_join_request_queries` | Join-request query support |
| `has_topics_enabled` | Forum topic mode in private chats |
| `allows_users_to_create_topics` | Users may create and delete private-chat topics |
| `has_topic_sidebar` | Show private-chat topics in a sidebar |
| `can_communicate_with_bots` | Bot-to-bot communication |
| `callback_query_mode` | How callback queries address the message (below) |

Settings are operator configuration. Gate any admin route that calls
`setMySettings` behind bot-owner authorization; never expose it to regular
users, and log who changed what.

## callback_query_mode and edit routing

`callback_query_mode` controls how `CallbackQuery` addresses the message the
button belongs to:

- `"default"`: `message` is always used, containing an
  `InaccessibleMessage` when the message is inaccessible to the bot.
- `"auto"`: `inline_message_id` replaces `message` when the message is
  inaccessible; `message` may still be inaccessible if just deleted.
- `"inline"`: `inline_message_id` is always used instead of `message`.

Handlers must not assume `callback.message` exists. Edit through whichever
address the callback carries:

```text
callback.message        -> chat_id + message_id
callback.inline_message_id -> inline_message_id
```

`editMessageText` (including its `rich_message` parameter),
`editMessageCaption`, `editMessageReplyMarkup`, and
`editMessageWidgetData` all accept `inline_message_id`. Direct upload of new
files and upload by URL are not supported when editing an inline message;
reuse a `file_id` or a URL where the method allows it.

The edit-in-place hard rule is unchanged: a button press with no user text
edits the same message through whichever address form arrived. Always call
`answerCallbackQuery` promptly.

## BotFullInfo vs User

Since Bot API 10.5, `getMe` returns `BotFullInfo`, not `User`. Fields that
only `getMe` returned were removed from `User`.

- `BotFullInfo` adds `active_usernames` (all active bot usernames, secondary
  included), `inline_query_placeholder`, `needs_inline_query_location`, and
  `has_topic_sidebar`, alongside the capability flags
  (`can_join_groups`, `can_read_all_group_messages`,
  `supports_inline_queries`, `has_main_web_app`, `has_topics_enabled`, and
  similar).
- `BotFullInfo` has no `last_name`, `language_code`, or `is_premium`.
  `getMe` still cannot verify the bot owner's Premium status.
- `User` now carries only identity fields: `id`, `is_bot`, `first_name`,
  optional `last_name`, `username`, `language_code`, `is_premium`,
  `added_to_attachment_menu`.
- Update type annotations and cached bot-info payloads (for example a
  grammY `botInfo` value) to the `BotFullInfo` shape; regenerate cached
  `getMe` JSON instead of hand-editing it.

## Owner invite links

Bot owners can invite up to 10 users at once to private chats with the bot
through `https://t.me/botinvite/<bot_username>`. The bot may then send
messages to the invited users.

The `write_access_allowed` service message carries `WriteAccessAllowed`,
which gained `inviter` (the bot owner, when access came from an owner
invite). Treat `inviter` as a first-contact onboarding signal distinct from
`/start`: show the welcome UI once, and do not re-onboard on later service
messages.

## Private-chat topics

With `has_topics_enabled`, private chats can use forum topics;
`has_topic_sidebar` shows them in a sidebar, making topics a navigable UI
surface (for example one topic per order or support thread).

A topic link `https://t.me/<bot_username>/<message_thread_id>` opens the
topic only for the user in whose private chat it exists. Deep-link users
into the right topic instead of dropping them at the chat root.

## Chat share themes

`ChatFullInfo.share_theme` describes the theme of the share-link screen for
private chats, supergroups, and channels. `ChatShareTheme` is either
`ChatShareThemeEmoji` (0-6 `EmojiType` entries: `EmojiTypeEmoji` or
`EmojiTypeCustomEmoji`, plus optional `background_backdrop_id`) or
`ChatShareThemeUniqueGift`. `getChatShareThemeBackdrops` lists available
backdrops.

Share theming is read-only for bots; no setter method exists. Custom emoji
in share themes should come from the premium emoji registry like any other
UI cue.

## Service messages to recognize

- `PaidMessagesWaived` (`Message.paid_messages_waived`): the sender used a
  link that waives paid-message Stars; currently carries no information.
  Recognize and ignore.
- `TonWalletTransfer` (`Message.ton_wallet_transfer`): a TON wallet transfer
  notice (`transaction_id`, `peer_address`, `amount` in smallest units,
  optional `comment`). Display data only; verify on-chain before acting.
- `TonWalletCard` (`ChatFullInfo.ton_wallet_card`, widget query
  `wallet_card`): profile wallet display data (`address`, `amount`,
  stickers). Card/NFT internals are out of scope for this skill.
