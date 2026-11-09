'use client';

import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/lib/auth-provider';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>
        <div className="bg-background flex min-h-screen items-center justify-center px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="glass rounded-card shadow-card w-full max-w-md border p-8 sm:p-10"
          >
            {children}
          </motion.div>
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
