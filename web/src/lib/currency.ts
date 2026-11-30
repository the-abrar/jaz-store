import { useCallback } from 'react';
import { useCurrency } from './contexts/currency-context';

export type Currency = 'LKR' | 'USD';

export const USD_RATE_DEFAULT = 300;

/**
 * Read the USD conversion rate in exactly one place. Honours
 * NEXT_PUBLIC_USD_RATE when set, otherwise a sane default. Read on every call
 * (never cached at module level).
 */
export function getUsdRate(): number {
  return Number(process.env.NEXT_PUBLIC_USD_RATE) || USD_RATE_DEFAULT;
}

const nf = (n: number) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

/**
 * Format an amount stored in LKR for display. Primary text is in the requested
 * currency, secondary text is the approximate conversion. Prices are always LKR
 * at the source; USD is always shown as "approx".
 */
export function formatMoney(
  amountLkr: number | string,
  currency: Currency,
): { primary: string; secondary: string; rate: number } {
  const num = Number(amountLkr) || 0;
  const rate = getUsdRate();
  const usd = num / rate;
  const usdStr = `$${nf(usd)}`;
  const lkrStr = `Rs. ${nf(num)}`;
  if (currency === 'USD') {
    return { primary: `approx ${usdStr}`, secondary: lkrStr, rate };
  }
  return { primary: lkrStr, secondary: `≈ ${usdStr}`, rate };
}

/**
 * Hook that reads the currency context so the formatted output (including the
 * secondary "≈ USD" text) re-renders whenever the currency changes. No value is
 * cached at module level.
 */
export function useMoney() {
  const { currency } = useCurrency();
  const rate = getUsdRate();
  const format = useCallback(
    (amountLkr: number | string) => {
      const { primary, secondary } = formatMoney(amountLkr, currency);
      return { primary, secondary, rate };
    },
    [currency, rate],
  );
  return { currency, rate, format };
}
