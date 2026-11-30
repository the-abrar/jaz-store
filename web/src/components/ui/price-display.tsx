'use client';

import { useMoney } from '@/lib/currency';

interface PriceDisplayProps {
  amount: number | string;
  className?: string;
}

export function PriceDisplay({ amount, className }: PriceDisplayProps) {
  const { format } = useMoney();
  const { primary, secondary } = format(amount);
  return (
    <span className={className}>
      {primary}{secondary ? <span className="text-muted text-xs ml-1">({secondary})</span> : null}
    </span>
  );
}
