export const PAYMENT_LABELS = {
  cod: 'Cash on Delivery',
  easypaisa: 'Easypaisa',
  bank_transfer: 'Bank transfer',
  card: 'Card',
};

export const paymentLabel = (method) => PAYMENT_LABELS[method] || method;

export const isManualPayment = (method) => method === 'easypaisa' || method === 'bank_transfer';

/** Amounts customers send are always in PKR - that's what the Easypaisa / bank account receives. */
export const formatRs = (amount) =>
  `Rs ${Number(amount).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Payment methods to offer at checkout for a country. `manual` comes from GET /api/payment-methods. */
export function methodsForCountry(country, manual) {
  const out = [];
  if (country?.codAvailable) out.push({ id: 'cod', label: PAYMENT_LABELS.cod, hint: 'Pay the courier when your order arrives' });
  for (const m of manual) {
    if (m.countries === null || m.countries.includes(country?.code)) {
      out.push({
        id: m.id,
        label: m.label,
        hint: m.id === 'easypaisa' ? 'Send to our Easypaisa account, then enter your transaction ID' : 'Transfer to our bank account, then enter your reference number',
      });
    }
  }
  return out;
}
