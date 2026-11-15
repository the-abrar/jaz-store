'use client';

import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { NoIndex } from '@/components/ui/no-index';
import { SkeletonText } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth-provider';
import { usePathname, useRouter } from 'next/navigation';
import React, { ReactNode, useEffect } from 'react';

export default function SellerLayout({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    const role = user?.role;
    if (role !== 'SELLER' && role !== 'ADMIN') {
      router.replace('/login?returnUrl=' + encodeURIComponent(pathname));
    }
  }, [isLoading, user, router, pathname]);

  if (isLoading) {
    return (
      <div className="bg-background flex min-h-screen flex-col items-center justify-center">
        <SkeletonText lines={3} className="w-full max-w-md space-y-4" />
      </div>
    );
  }

  if (!user || (user.role !== 'SELLER' && user.role !== 'ADMIN')) {
    return null;
  }

  return (
    <>
      <NoIndex />
      <DashboardLayout userRole={user.role}>{children}</DashboardLayout>
    </>
  );
}
