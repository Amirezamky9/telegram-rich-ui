// Pure rich-message builders; escape every dynamic value.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (toman) => `${Number(toman).toLocaleString('fa-IR')} تومان`;
export const kvTable = (pairs) =>
  `<table>${pairs.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;

// Customer render NEVER includes admin-only fields (e.g. cost): build
// from an explicit allow-list, not by deleting keys from a full row.
export function productCardHtml(p) { // SAMPLE product
  return `<h2>${esc(p.title)}</h2><p>${esc(p.description)}</p>` +
    kvTable([['قیمت', money(p.price)]]);
}
export function orderHtml(order) {
  return `<h2>سفارش نمونه</h2>` + kvTable([
    ['کد سفارش', order.code], ['مبلغ', money(order.total)], ['وضعیت', order.status]]);
}
export const classicOrder = (o) => `سفارش نمونه ${esc(o.code)} — ${money(o.total)}`;
