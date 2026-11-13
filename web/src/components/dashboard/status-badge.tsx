'use client';

import { cn } from '@/lib/utils';

type StatusType = 'order' | 'seller' | 'refund' | 'coupon' | 'product' | 'payment';

const STATUS_MAP: Record<StatusType, Record<string, string>> = {
  order: {
    PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
    PAID: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
    PROCESSING: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
    SHIPPED: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
    DELIVERED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    CANCELLED: 'text-red-400 border-red-500/20 bg-red-500/10',
    REFUNDED: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
  },
  seller: {
    PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
    APPROVED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    REJECTED: 'text-red-400 border-red-500/20 bg-red-500/10',
    SUSPENDED: 'text-red-400 border-red-500/20 bg-red-500/10',
    ACTIVE: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
  },
  refund: {
    PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
    APPROVED: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    REJECTED: 'text-red-400 border-red-500/20 bg-red-500/10',
    COMPLETED: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
  },
  coupon: {
    ACTIVE: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    INACTIVE: 'text-muted border-white/10 bg-white/5',
    EXPIRED: 'text-red-400 border-red-500/20 bg-red-500/10',
    EXHAUSTED: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
  },
  product: {
    ACTIVE: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    INACTIVE: 'text-muted border-white/10 bg-white/5',
    ARCHIVED: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
    HIDDEN: 'text-red-400 border-red-500/20 bg-red-500/10',
    OUT_OF_STOCK: 'text-red-400 border-red-500/20 bg-red-500/10',
  },
  payment: {
    PAID: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    PENDING: 'text-amber-400 border-amber-500/20 bg-amber-500/10',
    FAILED: 'text-red-400 border-red-500/20 bg-red-500/10',
    REFUNDED: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
  },
};

interface StatusBadgeProps {
  status: string;
  type?: StatusType;
  className?: string;
}

export function StatusBadge({ status, type = 'order', className }: StatusBadgeProps) {
  const colors = STATUS_MAP[type]?.[status] || 'text-muted border-white/10 bg-white/5';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        colors,
        className,
      )}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
