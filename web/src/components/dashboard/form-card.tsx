'use client';

import type { ReactNode } from 'react';

interface FormCardProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function FormCard({ title, description, children, className }: FormCardProps) {
  return (
    <div className={className}>
      <div className="glass rounded-card border p-4 md:p-6">
        {title && (
          <div className="mb-4">
            <h3 className="text-text text-lg font-semibold">{title}</h3>
            {description && <p className="text-muted mt-1 text-sm">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
