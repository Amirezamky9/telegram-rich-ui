# aiogram 3.34+ Python recipes

## Table of contents

- [Supported baseline](#supported-baseline)
- [Install](#install)
- [Send rich HTML](#send-rich-html)
- [Send a typed JSON block tree](#send-a-typed-json-block-tree)
- [Edit rich content](#edit-rich-content)
- [Edit media in place](#edit-media-in-place)
- [Stream a rich draft](#stream-a-rich-draft)
- [Handle stop generation](#handle-stop-generation)
- [Ephemeral rich message](#ephemeral-rich-message)
- [Bot settings and BotFullInfo (Bot API 10.5)](#bot-settings-and-botfullinfo-bot-api-105)
- [Callback edit routing](#callback-edit-routing)
- [HTML widgets](#html-widgets)
- [Safe HTML composition](#safe-html-composition)
- [Rate-limit handling](#rate-limit-handling)
- [Fallback policy](#fallback-policy)
- [Version notes](#version-notes)

## Supported baseline

This repository was reviewed against **aiogram 3.34.0** (Bot API 10.5) on **Python 3.11+**; aiogram 3.32 dropped Python 3.10.

aiogram 3.34.0 natively includes:

- `SendRichMessage`, `SendRichMessageDraft`, `InputRichMessage`
- generated rich block/input types, including `InputRichBlockExpandableBlockQuotation` with `blocks` (Bot API 10.5 replaced its `text` field; `text` is deprecated in aiogram)
- `MessageGenerationStopped`
- `SetMySettings` (`Bot.set_my_settings`), `BotFullInfo` as the `getMe` return type
- widget methods `SendWidget`, `SendSharedWidget`, `AnswerWidgetQuery`, `EditMessageWidgetData`, `EditSharedWidgetData` and observers `router.widget_query` / `router.shared_widget_query`
- ephemeral parameters with optional `receiver_user_id` (Bot API 10.4)

Do not define a custom `TelegramMethod` for these methods on this baseline.

Do not pin below 3.33.0: 3.33.0 is a security release (bot token no longer leaks in `TelegramNetworkError` / download errors, callback-data separator hardening, filter fixes; minimum pydantic 2.8.0). The old 3.31.0 pin is unsafe to keep. Note behavior changes on upgrade: root filters registered with `dp.update.filter(...)` are now actually enforced, and async-callable filters must be declared with `async def`.

## Install

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install "aiogram==3.34.0"  # Python >= 3.11
```

For a maintained application, update the pin deliberately after reviewing aiogram's changelog and Telegram Bot API changes.

## Send rich HTML

```python
from aiogram import Bot
from aiogram.types import InputRichMessage

async def send_card(bot: Bot, chat_id: int) -> None:
    rich = InputRichMessage(
        html=(
            "<h3>Order</h3>"
            "<p>Your order is ready.</p>"
            "<tg-button-row align=\"center\">"
            "<tg-button type=\"callback_data\" style=\"primary\" "
            "data=\"order:details\">Details</tg-button>"
            "</tg-button-row>"
        )
    )
    await bot.send_rich_message(chat_id=chat_id, rich_message=rich)
```

For a handler responding to an incoming `Message`, aiogram also exposes rich-message shortcuts such as `answer_rich`/`reply_rich` in the reviewed release. Use the explicit bot method when a recipe must remain obvious to readers.

## Send a typed JSON block tree

Prefer aiogram's generated models when your application builds structured blocks. They protect you from stale field names.

Illustrative table imports (check current generated signatures in your installed release):

```python
from aiogram.types import InputRichMessage, InputRichBlockTable, RichBlockTableCell

rich = InputRichMessage(
    blocks=[
        InputRichBlockTable(
            type="table",
            cells=[
                [
                    RichBlockTableCell(text="Item", is_header=True),
                    RichBlockTableCell(text="Qty", is_header=True, align="right"),
                ],
                [
                    RichBlockTableCell(text="Keyboard"),
                    RichBlockTableCell(text="1", align="right"),
                ],
            ],
            is_bordered=True,
            is_compact=True,
        )
    ]
)
```

Expandable block quotations use `InputRichBlockExpandableBlockQuotation(type="expandable_blockquote", blocks=[...], credit=...)` — arbitrary nested blocks, no `text` field (Bot API 10.5). Because generated `RichText` typing can evolve, let your IDE/type checker guide the exact cell `text` representation in the installed aiogram release. The Telegram table container field is `cells`, never `rows`.

## Edit rich content

Use Telegram's existing `editMessageText` method through aiogram's native `edit_message_text` API with the current `rich_message` parameter.

```python
from aiogram.types import InputRichMessage

await bot.edit_message_text(
    chat_id=chat_id,
    message_id=message_id,
    rich_message=InputRichMessage(html="<p><b>Updated</b></p>"),
)
```

Do not create or call `editRichMessageText` as though it were a Telegram endpoint.

## Edit media in place

For a photo/video/card UI screen, keep the original message and edit it instead of deleting and resending it.

```python
from aiogram.types import InputMediaPhoto

await bot.edit_message_media(
    chat_id=chat_id,
    message_id=message_id,
    media=InputMediaPhoto(
        media=new_photo_file_id,
        caption="Updated product card",
    ),
    reply_markup=updated_keyboard,
)
```

aiogram also exposes `Message.edit_media(...)` as a context-aware shortcut. The same Bot API method can replace a text or rich message with media.

Route narrower edits to narrower methods:

```python
await bot.edit_message_caption(
    chat_id=chat_id,
    message_id=message_id,
    caption="Updated caption only",
)

await bot.edit_message_reply_markup(
    chat_id=chat_id,
    message_id=message_id,
    reply_markup=updated_keyboard,
)
```

For inline messages, do not pass a newly uploaded file to `edit_message_media`; use a prior `file_id` or URL. Respect album-type restrictions and the documented business-message edit window. Fall back to delete/send only when the requested transition is not supported or the target is no longer editable.

## Stream a rich draft

```python
from aiogram.types import InputRichMessage

async def stream_phase(bot: Bot, chat_id: int, draft_id: int) -> None:
    await bot.send_rich_message_draft(
        chat_id=chat_id,
        draft_id=draft_id,
        rich_message=InputRichMessage(
            html="<tg-thinking>Analyzing...</tg-thinking>"
        ),
        can_stop=True,
        keep_on_stop=True,
    )

    # ...perform/cancelable work...

    await bot.send_rich_message(
        chat_id=chat_id,
        rich_message=InputRichMessage(html="<p>Analysis complete.</p>"),
    )
```

The draft method targets private chats and returns a Boolean. The final method returns the persistent message.

## Handle stop generation

The exact Router filter expression can change with aiogram ergonomics, so bind to the typed update field exposed by your installed release instead of parsing raw JSON strings in application logic.

Architecture:

```python
active_tasks: dict[tuple[int, int], asyncio.Task] = {}

async def handle_generation_stopped(chat_id: int, draft_id: int) -> None:
    task = active_tasks.pop((chat_id, draft_id), None)
    if task is not None and not task.done():
        task.cancel()
```

Your update handler should extract `chat.id` and `draft_id` from aiogram's `MessageGenerationStopped` object and call this function.

Cancellation must be idempotent.

## Ephemeral rich message

Use aiogram's generated `EphemeralMessageParameters`. Since Bot API 10.4, `receiver_user_id` is optional: an ephemeral reply to a callback query needs only `callback_query_id`, works in any chat except channel direct-messages chats, and the method's `chat_id` is ignored when `receiver_user_id` is omitted. aiogram `Bot.*` methods keep `chat_id` positional, so pass `None` explicitly:

```python
from aiogram.types import EphemeralMessageParameters, InputRichMessage

# Ephemeral reply to a button press: visible only to the presser.
await bot.send_rich_message(
    chat_id=None,
    rich_message=InputRichMessage(html="<p>Private result.</p>"),
    ephemeral_message_parameters=EphemeralMessageParameters(
        callback_query_id=query.id,
    ),
)
await query.answer()  # still required
```

Targeted delivery to a known user keeps both fields (`chat_id=group_chat_id`, `receiver_user_id=user_id`); if both are set, `receiver_user_id` must be the user who pressed the button. The same pattern applies to the other 13 send methods listed in `references/ephemeral-messages.md`. Do not place `login_url` rich buttons in an ephemeral message.

## Bot settings and BotFullInfo (Bot API 10.5)

`getMe` returns `BotFullInfo`, not `User`. Annotate accordingly; `BotFullInfo` has `full_name`, `url`, `mention_html()`, `mention_markdown()`, `active_usernames`, `inline_query_placeholder`, `needs_inline_query_location`, `has_topic_sidebar` — and no `last_name` or other `User` fields. It still cannot verify the bot owner's Premium status.

```python
from aiogram.types import BotFullInfo

me: BotFullInfo = await bot.get_me()   # Bot.me() returns the cached BotFullInfo
usernames = await bot.usernames()      # username + active_usernames, no getChat call

# Settings not specified remain unchanged. Operator-only: never expose
# set_my_settings to untrusted input.
await bot.set_my_settings(
    supports_inline_queries=True,
    inline_query_placeholder="Search…",
    has_topic_sidebar=True,
    callback_query_mode="auto",  # "default" | "auto" | "inline"
)
```

## Callback edit routing

With `callback_query_mode="inline"` (or `"auto"` on an inaccessible message), `CallbackQuery` carries `inline_message_id` instead of `message`. Edit-in-place handlers must branch; never assume `query.message` exists, and never delete-and-resend because the message object is absent:

```python
from aiogram.types import CallbackQuery, InputRichMessage, Message

async def refresh(query: CallbackQuery, bot: Bot) -> None:
    await query.answer()
    rich = InputRichMessage(html="<p><b>Updated</b></p>")
    if query.inline_message_id:
        await bot.edit_message_text(inline_message_id=query.inline_message_id, rich_message=rich)
    elif isinstance(query.message, Message):
        await bot.edit_message_text(
            chat_id=query.message.chat.id,
            message_id=query.message.message_id,
            rich_message=rich,
        )
```

`edit_message_caption`, `edit_message_reply_markup`, and `edit_message_widget_data` accept `inline_message_id` the same way. Direct upload of new files is not supported when editing an inline message; reuse a `file_id` or URL.

## HTML widgets

Native methods: `bot.send_widget`, `bot.send_shared_widget`, `bot.answer_widget_query`, `bot.edit_message_widget_data`, `bot.edit_shared_widget_data`; updates arrive on `router.widget_query` / `router.shared_widget_query` (add `widget_query` and `shared_widget_query` to `allowed_updates` if you list them explicitly). Widget HTML is immutable — there is no edit-widget method; only data, caption, and keyboard change. In production widgets go only to private chats, are always protected content, and can't be copied; verify availability with a canary bot before promising them. Answer widget queries within 15 seconds (`WidgetQuery.answer()` / `SharedWidgetQuery.answer()` shortcuts exist). Full contract: `references/html-widgets.md`.

## Safe HTML composition

Escape untrusted dynamic values:

```python
from html import escape


def text(value: object) -> str:
    return escape(str(value), quote=False)


def attr(value: object) -> str:
    return escape(str(value), quote=True)
```

Then:

```python
html = f"<p>Hello, <b>{text(user_name)}</b></p>"
```

Validate URL scheme/host separately; HTML escaping is not URL authorization.

Prefer rendering from a structured application model rather than concatenating dozens of arbitrary fragments.

## Rate-limit handling

aiogram exposes `aiogram.exceptions.TelegramRetryAfter`; its `retry_after` attribute carries the retry delay supplied by Telegram. Catch it at the boundary where you can safely retry/coalesce the operation rather than sleeping blindly inside every handler.

Do not hard-code a belief that draft updates every 300 ms can never be throttled.

Recommended stream scheduler:

- coalesce tiny token deltas;
- send meaningful phase/content updates;
- cap in-flight updates to one per draft;
- back off on rate-limit responses;
- let finalization proceed even if an intermediate preview update was skipped.

## Fallback policy

Do not use:

```python
rich_html.replace("<table", "<pre").replace("</table>", "</pre>")
```

That leaves table rows/cells and other unsupported rich tags behind.

Instead:

- generate plain/legacy output from your structured data model; or
- use `scripts/legacy_fallback.py` for a safe plain-text conversion.

Only trigger a fallback intentionally. An arbitrary `TelegramBadRequest` can indicate a real programming defect that should be fixed.

## Version notes

When upgrading aiogram:

1. read its changelog (3.32: Bot API 10.4, Python 3.11 floor, nested-rich validation hang fixed; 3.33: security release; 3.34: Bot API 10.5);
2. verify the supported Telegram Bot API version;
3. run the repository validator;
4. type-check application code (watch `BotFullInfo` annotations);
5. run a Telegram canary.

Offline canary option: `aiogram.test` (extra `aiogram[test]`, added in 3.33.0) is an **experimental** stateful fake Telegram with `Blueprint` and actors (`user.send`, `user.click`); it models rich and ephemeral messages. Its API is provisional and may change incompatibly in minor releases — pin the exact version and label it experimental in your project.

If the installed aiogram version predates native rich messages, prefer upgrading. Keep any raw/custom method compatibility shim isolated and explicitly version-gated rather than making it the normal path.
