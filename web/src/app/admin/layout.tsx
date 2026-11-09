'use client';

import React from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { useAuth } from '@/lib/auth-provider';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const role = user?.role || 'BUYER';

  if (role !== 'ADMIN') {
    return (
      <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
        <div className="glass rounded-card shadow-card w-full max-w-md border p-8">
          <h1 className="text-text mb-2 text-3xl font-bold">Access Denied</h1>
          <p className="text-muted mb-6">Admin panel access required.</p>
        </div>
      </div>
    );
  }

  return <DashboardLayout userRole="ADMIN">{children}</DashboardLayout>;
}
