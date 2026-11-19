'use client';

import { useCurrency } from '@/lib/contexts/currency-context';
import { cn, formatPrice } from '@/lib/utils';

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
        <span className="text-muted ml-1 text-[10px]">({lkr})</span>
      </span>
    );
  }
  return <span className={cn('text-text font-medium', className)}>{lkr}</span>;
}
