// Customer + shop-owner emails via Resend (https://resend.com).
// Set RESEND_API_KEY and RESEND_FROM_EMAIL in .env to send real emails.
// Without a key, emails are just logged to the console so the flow can be built/tested locally.
//
// Every value that came from a customer is passed through esc() - these emails go out from the
// shop's own domain, so unescaped HTML would let anyone send branded phishing through the store.

import { frontendUrl, manualMethod, paymentWindowHours } from './paymentConfig.js';

const RESEND_URL = 'https://api.resend.com/emails';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const rs = (cents) => `Rs ${(Number(cents) / 100).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const firstName = (name) => esc(String(name || '').trim().split(/\s+/)[0] || 'there');

const METHOD_LABELS = { cod: 'Cash on Delivery', easypaisa: 'Easypaisa', bank_transfer: 'Bank transfer', card: 'Card' };
export const methodLabel = (m) => METHOD_LABELS[m] || m;

async function sendEmail({ to, subject, html }) {
  if (!to) return { mock: true };
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || 'Hooked <orders@hookedcrochet.com>';

  if (!apiKey) {
    console.log(`\n[email:mock] To: ${to}\n[email:mock] Subject: ${subject}\n[email:mock] (set RESEND_API_KEY to send for real)\n`);
    return { mock: true };
  }

  const res = await fetch(RESEND_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    console.error('[email] Resend request failed:', await res.text());
    return { mock: false, error: true };
  }
  return { mock: false, error: false };
}

const wrap = (inner) =>
  `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #4A3540; line-height: 1.55;">${inner}</div>`;

const orderLink = (order, token) =>
  `${frontendUrl()}/order/${encodeURIComponent(order.id)}${token ? `?token=${encodeURIComponent(token)}` : ''}`;

const itemTable = (items) =>
  `<table style="width: 100%; border-collapse: collapse; margin: 20px 0;">${items.map((i) =>
    `<tr><td style="padding:8px 0;">${esc(i.product_name)}${i.color ? ` (${esc(i.color)})` : ''} × ${Number(i.qty)}</td>
     <td style="padding:8px 0; text-align:right;">${rs(i.price_cents * i.qty)}</td></tr>`
  ).join('')}</table>`;

const detailRow = (label, value) =>
  value ? `<tr><td style="padding:4px 14px 4px 0; color:#7a7161;">${esc(label)}</td><td><strong>${esc(value)}</strong></td></tr>` : '';

/** COD orders: sent when placed. Easypaisa / bank transfer: sent once the admin confirms the money arrived. */
export async function sendOrderConfirmationEmail(order, items, token) {
  const paidManually = order.payment_method !== 'cod' && order.payment_status === 'paid';
  const html = wrap(`
    <h1 style="font-size: 22px;">Thank you, ${firstName(order.customer_name)}! 🎀</h1>
    <p>Your order <strong>${esc(order.order_number)}</strong> is confirmed${paidManually ? ' and your payment has been received' : ''}.</p>
    ${itemTable(items)}
    <p style="font-weight: 600;">Total: ${rs(order.total_cents)}</p>
    <p style="color: #7a7161; font-size: 13px;">
      Payment: ${esc(methodLabel(order.payment_method))}${order.payment_method === 'cod' ? ' - please keep the exact amount ready for the courier' : ''}<br/>
      We'll email you again once your order ships. <a href="${esc(orderLink(order, token))}">View your order</a>
    </p>`);
  return sendEmail({ to: order.customer_email, subject: `Order confirmed - ${order.order_number}`, html });
}

/** Easypaisa / bank transfer: sent right after the order is placed, with where to send the money. */
export async function sendPaymentInstructionsEmail(order, items, token) {
  const m = manualMethod(order.payment_method);
  const d = m?.details || {};
  const due = new Date(order.payment_due_at || Date.now() + paymentWindowHours() * 3600e3);
  const html = wrap(`
    <h1 style="font-size: 22px;">Almost there, ${firstName(order.customer_name)}!</h1>
    <p>Your order <strong>${esc(order.order_number)}</strong> is reserved. To confirm it, please send
    <strong>${rs(order.total_cents)}</strong> by ${esc(methodLabel(order.payment_method))} to:</p>
    <table>
      ${detailRow('Account title', d.accountTitle)}
      ${detailRow(order.payment_method === 'easypaisa' ? 'Easypaisa number' : 'Account no.', d.accountNumber)}
      ${detailRow('Bank', d.bankName)}${detailRow('IBAN', d.iban)}${detailRow('SWIFT', d.swift)}
      ${detailRow('Payment note / reference', order.order_number)}
    </table>
    ${d.notes ? `<p>${esc(d.notes)}</p>` : ''}
    ${itemTable(items)}
    <p>Once you've sent it, enter your transaction ID on <a href="${esc(orderLink(order, token))}">your order page</a>
    so we can match your payment. Please pay by <strong>${esc(due.toUTCString())}</strong> - unpaid orders are released after that.</p>`);
  return sendEmail({ to: order.customer_email, subject: `Order ${order.order_number}: how to pay`, html });
}

/** Sent when the admin couldn't find the payment the customer reported. */
export async function sendPaymentNotFoundEmail(order, token) {
  const html = wrap(`
    <h1 style="font-size: 22px;">We couldn't find your payment</h1>
    <p>Hi ${firstName(order.customer_name)}, we checked our ${esc(methodLabel(order.payment_method))} account but couldn't match
    a payment of <strong>${rs(order.total_cents)}</strong> to order <strong>${esc(order.order_number)}</strong>.</p>
    <p>Please double-check the transaction ID and submit it again on <a href="${esc(orderLink(order, token))}">your order page</a>,
    or reply to this email if you think there's a mistake.</p>`);
  return sendEmail({ to: order.customer_email, subject: `Payment not found for order ${order.order_number}`, html });
}

/** Tells the shop owner a customer says they've paid, so there's something to check in the Easypaisa / bank app. */
export async function notifyAdminPaymentClaimed(order) {
  const to = process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
  const html = wrap(`
    <p><strong>${esc(order.customer_name)}</strong> says they've paid order <strong>${esc(order.order_number)}</strong>
    (${rs(order.total_cents)}) by ${esc(methodLabel(order.payment_method))}.</p>
    <p>Transaction ID: <strong>${esc(order.payment_reference)}</strong>${order.payment_sender ? `<br/>Sent from: ${esc(order.payment_sender)}` : ''}</p>
    <p>Check your account. If the money is there, click <em>Confirm payment</em> on the order in the admin dashboard
    (<a href="${esc(frontendUrl())}/admin/orders">open orders</a>).</p>`);
  return sendEmail({ to, subject: `Payment to check: ${order.order_number}`, html });
}

export async function sendCustomOrderAckEmail(request) {
  const html = wrap(`
    <h1 style="font-size: 22px;">Got your request, ${firstName(request.name)}! ✂️</h1>
    <p>Thanks for reaching out about a custom piece. We'll review your request and follow up with a quote within 2 business days.</p>
    <p style="color:#7a7161; font-size: 13px;">Your note: "${esc(request.message)}"</p>`);
  return sendEmail({ to: request.email, subject: 'We got your custom order request - Hooked', html });
}
