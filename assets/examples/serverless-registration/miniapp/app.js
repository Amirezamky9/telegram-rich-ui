// Sample-data Mini App shell: list -> form -> receipt, BackButton stack.
// Live calls go through Telegram.WebApp.Serverless.call (platform
// verifies initData); outside Telegram it renders sample data only.
const tg = window.Telegram?.WebApp; tg?.ready(); tg?.expand();
const app = document.getElementById('app');
const SAMPLE = [{ id: 1, title: 'کارگاه نمونه', whenText: 'شنبه ۱۰:۰۰' }];
function renderList() {
  tg?.BackButton.hide();
  app.innerHTML = SAMPLE.map((e) => `<section class="card"><h2>${e.title}</h2>
    <p>${e.whenText}</p><button data-reg="${e.id}">ثبت‌نام نمونه</button></section>`).join('');
  app.querySelector('[data-reg]').onclick = renderForm;
}
function renderForm() {
  tg?.BackButton.show(); tg?.BackButton.onClick(renderList);
  app.innerHTML = `<section class="card"><h2>فرم نمونه</h2>
    <input id="name" placeholder="نام نمونه"><input id="phone" inputmode="tel" placeholder="09xxxxxxxxx">
    <button id="send">ثبت</button><p id="msg"></p></section>`;
  document.getElementById('send').onclick = () => {
    const payload = { action: 'register', eventId: 1,
      name: document.getElementById('name').value,
      phone: document.getElementById('phone').value,
      idempotencyKey: crypto.randomUUID() }; // double-tap guard
    if (!tg?.Serverless) { document.getElementById('msg').textContent = 'حالت نمونه خارج از تلگرام'; return; }
    tg.Serverless.call('miniapp', payload, (err, res) => {
      document.getElementById('msg').textContent = err ? err.message : `کد نمونه: ${res.reg?.code ?? res.error}`;
    });
  };
}
renderList();
