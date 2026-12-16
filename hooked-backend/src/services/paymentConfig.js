// Which payment methods are on, and the account details shown to customers.
// Everything comes from environment variables, so no account numbers live in the code or the repo.
//
//   cod            Cash on Delivery. Availability per country comes from countries.cod_available.
//   easypaisa      Customer sends money to your Easypaisa mobile account, then enters the transaction ID.
//   bank_transfer  Customer sends money to your bank account (IBAN), then enters the transaction reference.
//
// The two manual methods turn on automatically once their account details are set.

export const MANUAL_METHODS = ['easypaisa', 'bank_transfer'];
export const ALL_METHODS = ['cod', ...MANUAL_METHODS];

const env = (k) => (process.env[k] || '').trim();
const list = (v) => v.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);

/** Hours a customer has to pay (and submit their transaction ID) before the order is released. */
export const paymentWindowHours = () => {
  const n = Number(env('PAYMENT_WINDOW_HOURS'));
  return Number.isFinite(n) && n > 0 ? n : 48;
};

function easypaisa() {
  if (!env('EASYPAISA_ACCOUNT_TITLE') || !env('EASYPAISA_NUMBER')) return null;
  return {
    id: 'easypaisa',
    label: 'Easypaisa',
    // Easypaisa accounts are Pakistani mobile wallets, so default to Pakistan only
    countries: list(env('EASYPAISA_COUNTRIES') || 'PK'),
    details: {
      accountTitle: env('EASYPAISA_ACCOUNT_TITLE'),
      accountNumber: env('EASYPAISA_NUMBER'),
    },
    referenceLabel: 'Easypaisa transaction ID',
  };
}

function bankTransfer() {
  if (!env('BANK_ACCOUNT_TITLE') || !(env('BANK_IBAN') || env('BANK_ACCOUNT_NUMBER'))) return null;
  const countries = list(env('BANK_TRANSFER_COUNTRIES'));
  return {
    id: 'bank_transfer',
    label: 'Bank transfer',
    countries: countries.length ? countries : null, // null = every country the shop ships to
    details: {
      accountTitle: env('BANK_ACCOUNT_TITLE'),
      bankName: env('BANK_NAME'),
      iban: env('BANK_IBAN'),
      accountNumber: env('BANK_ACCOUNT_NUMBER'),
      swift: env('BANK_SWIFT'),
      notes: env('BANK_NOTES'),
    },
    referenceLabel: 'Transaction / reference number',
  };
}

/** Manual methods that are configured, with the details customers need to pay. */
export function manualMethods() {
  return [easypaisa(), bankTransfer()].filter(Boolean);
}

export const manualMethod = (id) => manualMethods().find((m) => m.id === id) || null;

/** Is this manual method configured and offered for this country? */
export function manualMethodAvailable(id, countryCode) {
  const m = manualMethod(id);
  return !!m && (m.countries === null || m.countries.includes(String(countryCode).toUpperCase()));
}

export const frontendUrl = () =>
  (env('FRONTEND_URL') || (env('CORS_ORIGIN') || 'http://localhost:3000').split(',')[0]).trim().replace(/\/$/, '');
