'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Currency = 'LKR' | 'USD';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (val: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>(() => {
    if (typeof window === 'undefined') return 'LKR';
    const stored = localStorage.getItem('jaz_currency') as Currency | null;
    return stored === 'USD' ? 'USD' : 'LKR';
  });

  useEffect(() => {
    localStorage.setItem('jaz_currency', currency);
    document.cookie = `jaz_currency=${currency}; path=/; max-age=31536000`;
  }, [currency]);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) return { currency: 'LKR' as Currency, setCurrency: () => {} };
  return ctx;
}
