# Examples

Sanitized, sample-data-only pattern demos extracted from real
Telegram Serverless (tgcloud) + Mini App bots. Each is self-contained
(zero runtime dependencies, offline `node --test`) and is a pattern
demo, not a deployable live bot without your own tgcloud setup.

- `serverless-registration/` — event registration: edit-in-place
  router, rich receipt, capacity/dedup/idempotency, announcement
  batching, Mini App form.
- `serverless-shop/` — shop: rich product/order cards, media/caption
  edit-in-place, idempotent checkout + stock, order expiry,
  broadcast with `retry_after`, Mini App checkout.

Choose the surface first (rich message vs widget vs Mini App vs
ephemeral — see the skill references); these demos cover the
rich-message + Mini App + serverless combination.
