'use client';

import { pageTransition } from '@/components/animations/motion-variants';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow">
        <motion.div
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={pageTransition}
          className="min-h-screen"
        >
          {children}
        </motion.div>
      </main>
      <Footer />
    </div>
  );
}
