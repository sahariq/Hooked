import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { api } from '../api/client';

/*
  Hooked delivers within Pakistan only, so prices are always shown in rupees and the
  shipping cost comes from the one country the shop delivers to. (This used to let shoppers
  pick a country and currency; the old saved choice in the browser is cleared below.)
*/

const CurrencyContext = createContext(null);
const OLD_STORAGE_KEY = 'hooked_country_currency';
const HOME_COUNTRY = 'PK';

export function CurrencyProvider({ children }) {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try { localStorage.removeItem(OLD_STORAGE_KEY); } catch { /* storage blocked: nothing to clear */ }
    api.getCountries()
      .then(setCountries)
      .catch(() => setCountries([]))
      .finally(() => setLoading(false));
  }, []);

  const country = useMemo(() => countries.find((c) => c.code === HOME_COUNTRY) || countries[0] || null, [countries]);

  const convert = useCallback((pkrAmount) => pkrAmount, []);
  const formatPrice = useCallback(
    (pkrAmount) => `Rs ${Number(pkrAmount).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`,
    []
  );

  const value = {
    countries, loading, country,
    countryCode: country?.code || HOME_COUNTRY,
    currencyCode: 'PKR',
    currency: { code: 'PKR', symbol: 'Rs' },
    convert, formatPrice,
  };

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
