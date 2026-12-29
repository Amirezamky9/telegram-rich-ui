// Sample catalog -> checkout shell. Server decides price/stock; client
// sends only product ids + quantities + an idempotency key.
const tg = window.Telegram?.WebApp; tg?.ready(); tg?.expand();
const app = document.getElementById('app');
const SAMPLE = [{ id: 1, title: 'محصول نمونه الف', price: 100000 }];
app.innerHTML = SAMPLE.map((p) => `<section class="card"><h2>${p.title}</h2>
  <p>${p.price.toLocaleString('fa-IR')} تومان</p>
  <button id="buy">خرید نمونه</button><p id="msg"></p></section>`).join('');
const checkoutKey = crypto.randomUUID(); // one key per cart: retries reuse it
document.getElementById('buy').onclick = (e) => {
  e.target.disabled = true; // locked while in flight (double-tap guard)
  const payload = { action: 'checkout', items: [{ productId: 1, qty: 1 }],
    idempotencyKey: checkoutKey };
  if (!tg?.Serverless) {
    document.getElementById('msg').textContent = 'حالت نمونه خارج از تلگرام';
    e.target.disabled = false; return;
  }
  tg.Serverless.call('miniapp', payload, (err, res) => {
    document.getElementById('msg').textContent = err ? err.message : `کد سفارش نمونه: ${res.order?.code ?? res.error}`;
    if (err) e.target.disabled = false; // retry reuses the same idempotency key
  });
};
