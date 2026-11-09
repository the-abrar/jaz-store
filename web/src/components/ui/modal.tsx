'use client';

import { cn } from '@/lib/utils';
import * as React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function Modal({ open, onClose, title, description, children }: ModalProps) {
  return (
    <motion.div
      initial={false}
      animate={open ? { opacity: 1 } : { opacity: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={cn('fixed inset-0 z-50 flex items-center justify-center', open ? '' : 'hidden')}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={open ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={open ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="glass rounded-card shadow-card text-text fixed left-[50%] top-[50%] z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 border p-6"
      >
        <button
          onClick={onClose}
          className="text-muted absolute right-4 top-4 rounded-full p-1.5 transition-colors hover:text-white"
          aria-label="Close"
        >
          <X size={20} strokeWidth={2.5} />
        </button>
        {title && (
          <div className="mb-2">
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="text-muted mt-1 text-sm">{description}</p>}
          </div>
        )}
        <div className="mt-6">{children}</div>
      </motion.div>
    </motion.div>
  );
}
