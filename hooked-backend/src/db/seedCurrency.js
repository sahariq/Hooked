import { pathToFileURL } from 'node:url';
import { pool } from './pool.js';

// Prices are in PKR and Hooked delivers within Pakistan only.
const currencies = [
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs', rate: 1 },
];

// Delivery is Pakistan only. shippingFlatPkr is the flat shipping charge per order, in PKR.
const countries = [
  { code: 'PK', name: 'Pakistan', currency: 'PKR', cod: true, shippingFlatPkr: 250, sort: 1 },
];

async function seedCurrenciesAndCountries() {
  console.log('Seeding currency rates...');
  for (const c of currencies) {
    await pool.query(
      `INSERT INTO currency_rates (code, name, symbol, rate_to_pkr)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (code) DO UPDATE SET name=$2, symbol=$3, rate_to_pkr=$4, updated_at=now()`,
      [c.code, c.name, c.symbol, c.rate]
    );
  }

  console.log('Seeding countries...');
  for (const c of countries) {
    await pool.query(
      `INSERT INTO countries (code, name, default_currency, cod_available, shipping_flat_cents, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (code) DO UPDATE SET
         name=$2, default_currency=$3, cod_available=$4, shipping_flat_cents=$5, sort_order=$6`,
      [c.code, c.name, c.currency, c.cod, c.shippingFlatPkr * 100, c.sort]
    );
  }

  console.log('Currency + country seed complete.');
}

// allow running standalone: `node src/db/seedCurrency.js`
// pathToFileURL handles Windows drive letters and spaces; the old `file://${argv[1]}` comparison never matched
// on Windows, so `npm run seed:currency` exited "successfully" without seeding anything.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedCurrenciesAndCountries()
    .then(() => pool.end())
    .catch((err) => { console.error(err); process.exit(1); });
}

export { seedCurrenciesAndCountries };
