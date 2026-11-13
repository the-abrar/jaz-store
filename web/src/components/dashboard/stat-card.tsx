'use client';

import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode;
  trend?: { value: number; label: string };
  className?: string;
}

export function StatCard({ label, value, icon, trend, className }: StatCardProps) {
  return (
    <div className={className}>
      <div className="glass rounded-card border p-4 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-muted text-sm font-medium">{label}</p>
            <p className="text-text mt-1 text-2xl font-bold">{value}</p>
            {trend && (
              <p
                className={`mt-1 text-xs ${trend.value >= 0 ? 'text-emerald-400' : 'text-red-400'}`}
              >
                {trend.value >= 0 ? '+' : ''}
                {trend.value}% {trend.label}
              </p>
            )}
          </div>
          {icon && (
            <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
              {icon}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
