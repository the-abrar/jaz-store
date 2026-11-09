'use client';

import React from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { useAuth } from '@/lib/auth-provider';

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const role = user?.role || 'BUYER';

  if (role !== 'SELLER' && role !== 'ADMIN') {
    return (
      <div className="bg-background flex min-h-screen flex-col items-center justify-center">
        <h1 className="text-text text-3xl font-bold">Access Denied</h1>
        <p className="text-muted mt-2">Seller dashboard access required.</p>
      </div>
    );
  }

  return <DashboardLayout userRole={role}>{children}</DashboardLayout>;
}
