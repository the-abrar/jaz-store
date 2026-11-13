'use client';

import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-card flex flex-col items-center justify-center border border-dashed border-white/10 p-12 text-center">
      {icon && <div className="text-muted mb-4">{icon}</div>}
      <h3 className="text-text text-lg font-semibold">{title}</h3>
      {description && <p className="text-muted mt-1 text-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
