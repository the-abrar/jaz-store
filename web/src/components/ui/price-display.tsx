'use client';

import { cn, formatPrice } from '@/lib/utils';
import { useCurrency } from '@/lib/contexts/currency-context';

interface PriceDisplayProps {
  amount: number | string;
  showUsd?: boolean;
  className?: string;
}

export function PriceDisplay({ amount, showUsd = true, className }: PriceDisplayProps) {
  const { currency } = useCurrency();
  const lkr = formatPrice(amount, 'LKR');
  if (currency === 'USD' && showUsd) {
    const usd = formatPrice(amount, 'USD');
    return (
      <span className={cn('text-text font-medium', className)}>
        {usd}
        <span className="text-[10px] text-muted ml-1">({lkr})</span>
      </span>
    );
  }
  return <span className={cn('text-text font-medium', className)}>{lkr}</span>;
}
