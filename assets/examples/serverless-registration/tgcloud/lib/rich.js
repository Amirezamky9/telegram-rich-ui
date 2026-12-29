// Pure rich-message builders. Every dynamic value is escaped before it
// enters rich HTML; never interpolate untrusted text into attributes.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const kvTable = (pairs) =>
  `<table>${pairs.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;

export function eventCardHtml(event) { // SAMPLE data only
  return `<h2>${esc(event.title)}</h2><p>${esc(event.description)}</p>` +
    kvTable([['زمان', event.whenText], ['ظرفیت باقی‌مانده', event.remaining]]);
}
export function receiptHtml(reg) {
  return `<h2>ثبت‌نام نمونه انجام شد</h2>` +
    kvTable([['رویداد', reg.eventTitle], ['نام', reg.name], ['کد ثبت‌نام', reg.code]]);
}
export const classicReceipt = (reg) =>
  `ثبت‌نام نمونه انجام شد\nرویداد: ${reg.eventTitle}\nکد: <code>${esc(reg.code)}</code>`;
